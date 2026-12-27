"""
Batch runner for Cinematic Real-World Storytelling Reels (9:16 • 30 fps • WAV lip-sync).
Uses the consistent Character Bible (`data/reels_characters.json`) & 4 free Edge TTS voices.
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import time
import wave
from pathlib import Path
from typing import Any, Dict, List

import numpy as np

from backend.app.config import BASE_DIR, FFMPEG_PATH, PROJECTS_DIR
from backend.app.media.audio_bed import generate_ambient_bed, mix_sfx_cues_into_bed
from backend.app.media.otto_shorts_pipeline import _safe_title_filename
from backend.app.media.subtitle_generator import SubtitleGenerator
from backend.app.media.tts_engine import TTSEngine, apply_vocal_warmth_master
from backend.app.media.video_qa import VideoQAService

CHAR_BIBLE_PATH = BASE_DIR / "data" / "reels_characters.json"
REELS_DIR = BASE_DIR / "REELS"
ENGINE_MJS = Path(__file__).resolve().parent / "reel_story_universal.mjs"


def load_character_map() -> Dict[str, Dict[str, Any]]:
    data = json.loads(CHAR_BIBLE_PATH.read_text(encoding="utf-8"))
    out: Dict[str, Dict[str, Any]] = {}
    for group in ("core_cast", "expanded_cast"):
        for c in data.get(group, []):
            out[c["name"]] = c
    return out


def _write_story_sfx(
    path: Path,
    dur: float,
    buzz_times: List[float],
    ding_times: List[float],
    whoosh_times: List[float] | None = None,
    thud_times: List[float] | None = None,
    counter_windows: List[tuple[float, float]] | None = None,
    pop_times: List[float] | None = None,
    rain_windows: List[tuple[float, float]] | None = None,
    sr: int = 48000,
) -> None:
    rng = np.random.default_rng(42)
    n = int(dur * sr)
    buf = np.zeros(n, dtype=np.float32)

    # Soft filtered rain bed for rainy scenes
    for rs, re_t in (rain_windows or []):
        si, ei = max(0, int(rs * sr)), min(n, int(re_t * sr))
        if ei - si > sr // 4:
            ln = ei - si
            noise = rng.normal(0.0, 1.0, ln).astype(np.float32)
            # Simple moving-average smoothing -> gentle rain patter
            k = np.ones(14, dtype=np.float32) / 14.0
            rain = np.convolve(noise, k, mode="same")
            env = np.ones(ln, dtype=np.float32)
            fd = min(ln // 4, int(0.45 * sr))
            env[:fd] = np.linspace(0.0, 1.0, fd)
            env[-fd:] = np.linspace(1.0, 0.0, fd)
            buf[si:ei] += 0.095 * rain * env

    # Subtle cut whoosh on scene transitions
    for wt in (whoosh_times or []):
        wi, wl = int(max(0.0, wt - 0.14) * sr), int(0.28 * sr)
        if 0 <= wi and wi + wl < n:
            noise = rng.normal(0.0, 1.0, wl).astype(np.float32)
            k = np.ones(22, dtype=np.float32) / 22.0
            sw = np.convolve(noise, k, mode="same")
            env = np.sin(np.linspace(0, np.pi, wl)) ** 1.6
            buf[wi:wi + wl] += 0.18 * sw * env

    # Heavy stamp thud synced to ERROR! / CRASH! stamp pop
    for tt0 in (thud_times or []):
        ti, tl = int(tt0 * sr), int(0.24 * sr)
        if 0 <= ti and ti + tl < n:
            tt = np.linspace(0, 0.24, tl, endpoint=False)
            freq = 105.0 * np.exp(-tt * 9.0) + 38.0
            phase = 2 * np.pi * np.cumsum(freq) / sr
            buf[ti:ti + tl] += 0.30 * np.sin(phase) * np.exp(-tt * 14.0)

    # Dramatic riser right before counter_win payoff
    for cs, _cd in (counter_windows or []):
        rs_t = max(0.0, cs - 0.55)
        ri, rl = int(rs_t * sr), int(0.55 * sr)
        if 0 <= ri and ri + rl < n:
            tt = np.linspace(0, 0.55, rl, endpoint=False)
            freq = 220.0 * (2.6 ** (tt / 0.55))
            phase = 2 * np.pi * np.cumsum(freq) / sr
            buf[ri:ri + rl] += 0.14 * np.sin(phase) * (tt / 0.55) ** 1.4

    # Rapid ascending ticks while counter_win climbs
    for cs, cd in (counter_windows or []):
        tick_span = min(3.2, max(0.8, cd * 0.72))
        num_ticks = 14
        for k_i in range(num_ticks):
            tk = cs + 0.10 + (k_i / num_ticks) * tick_span
            ti, tl = int(tk * sr), int(0.045 * sr)
            if 0 <= ti and ti + tl < n:
                tt = np.linspace(0, 0.045, tl, endpoint=False)
                f_hz = 740.0 + k_i * 58.0
                buf[ti:ti + tl] += 0.11 * np.sin(2 * np.pi * f_hz * tt) * np.exp(-tt * 72.0)

    # Crisp confetti pop burst
    for pt in (pop_times or []):
        pi, pl = int(pt * sr), int(0.16 * sr)
        if 0 <= pi and pi + pl < n:
            noise = rng.normal(0.0, 1.0, pl).astype(np.float32)
            tt = np.linspace(0, 0.16, pl, endpoint=False)
            buf[pi:pi + pl] += 0.18 * noise * np.exp(-tt * 38.0) + 0.14 * np.sin(2 * np.pi * 520 * tt) * np.exp(-tt * 28.0)

    for bt in buzz_times:
        bi, bl = int(bt * sr), int(0.28 * sr)
        if 0 <= bi and bi + bl < n:
            tt = np.linspace(0, 0.28, bl, endpoint=False)
            buf[bi:bi + bl] += 0.22 * np.sin(2 * np.pi * 145 * tt) * np.exp(-tt * 7.0)
    for dt in ding_times:
        for off, freq in [(0.0, 1175), (0.11, 1568), (0.22, 2093)]:
            di, dl = int((dt + off) * sr), int(0.45 * sr)
            if 0 <= di and di + dl < n:
                tt = np.linspace(0, 0.45, dl, endpoint=False)
                buf[di:di + dl] += 0.20 * np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 8.5)
    pcm = (np.clip(buf, -0.95, 0.95) * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as ww:
        ww.setnchannels(2)
        ww.setsampwidth(2)
        ww.setframerate(sr)
        ww.writeframes(np.stack([pcm, pcm], axis=1).reshape(-1).tobytes())


def _scene_prosody(card_type: str, stressed: bool, base_rate: str, base_pitch: str) -> tuple[str, str]:
    """Vary speed & pitch by story beat so narration feels alive and human, never flat."""
    def _add_pct(val: str, delta: int) -> str:
        try:
            n = int(val.replace("%", "").replace("+", ""))
        except Exception:
            n = 4
        r = max(-6, min(14, n + delta))
        return f"+{r}%" if r >= 0 else f"{r}%"

    def _add_hz(val: str, delta: int) -> str:
        try:
            n = int(val.lower().replace("hz", "").replace("+", ""))
        except Exception:
            n = 0
        r = max(-6, min(8, n + delta))
        return f"+{r}Hz" if r >= 0 else f"{r}Hz"

    if card_type == "hook":
        return (_add_pct(base_rate, 3), _add_hz(base_pitch, 2))
    if card_type in ("ledger_error", "alert_row") or stressed:
        return (_add_pct(base_rate, 4), _add_hz(base_pitch, 1))
    if card_type == "auto_fix":
        # Slightly slower & neutral for crystal-clear comprehension
        return (_add_pct(base_rate, -3), _add_hz(base_pitch, 0))
    if card_type == "counter_win":
        return (_add_pct(base_rate, 2), _add_hz(base_pitch, 3))
    if card_type == "cliffhanger":
        return (_add_pct(base_rate, -4), _add_hz(base_pitch, -2))
    if card_type == "moral":
        return (_add_pct(base_rate, -3), _add_hz(base_pitch, 1))
    return (base_rate, base_pitch)


# Single crystal-clear phone-speaker studio vocal chain (no muddy double-EQ!)
REEL_STUDIO_VOCAL_AF = (
    "highpass=f=95,"
    "equalizer=f=230:width_type=o:width=1.4:g=-1.2,"
    "equalizer=f=3200:width_type=o:width=1.3:g=2.6,"
    "equalizer=f=6800:width_type=o:width=1.6:g=-1.5,"
    "highshelf=f=10500:g=1.8,"
    "acompressor=threshold=-18dB:ratio=2.8:attack=12:release=110:makeup=2.2dB,"
    "aecho=0.88:0.86:14:0.045"
)


def _speaker_voice_profile(
    speaker: str,
    characters: List[Dict[str, Any]],
    fallback_voice: str,
    base_rate: str,
    base_pitch: str,
) -> tuple[str, str, str]:
    """Return (voice, rate, pitch) for multi-voice storytelling — newest conversational Edge TTS."""
    if speaker == "otto":
        return ("en-US-BrianMultilingualNeural", "+5%", "+3Hz")
    if speaker == "b" and len(characters) > 1:
        b_voice = characters[1].get("default_voice") or "en-US-EmmaMultilingualNeural"
        if b_voice == fallback_voice:
            return ("en-US-EmmaMultilingualNeural", "+5%", "+2Hz")
        return (b_voice, "+5%", "+1Hz")
    return (fallback_voice, base_rate, base_pitch)


def render_story_reel(spec: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.monotonic()
    char_map = load_character_map()
    characters = [char_map[nm] for nm in spec.get("characters", []) if nm in char_map]
    sid = spec["id"]
    voice = spec.get("voice") or (characters[0]["default_voice"] if characters else "en-IN-PrabhatNeural")
    base_rate = spec.get("rate", "+6%")
    base_pitch = spec.get("pitch", "+0Hz")

    work = Path(PROJECTS_DIR) / f"story_{sid}"
    tmp = work / "_tmp"
    for d in (work, tmp, REELS_DIR):
        d.mkdir(parents=True, exist_ok=True)

    tts_cache: Dict[tuple[str, str, str], TTSEngine] = {}
    def get_tts(v: str, r: str, p: str) -> TTSEngine:
        key = (v, r, p)
        if key not in tts_cache:
            tts_cache[key] = TTSEngine(voice=v, rate=r, pitch=p, allow_fallback=False)
        return tts_cache[key]

    cursor, wavs, scenes, sub_scenes, sfx = 0.0, [], [], [], []
    buzz_t, ding_t, whoosh_t, thud_t, pop_t = [], [], [], [], []
    counter_win: List[tuple[float, float]] = []
    rain_win: List[tuple[float, float]] = []
    voices_used: List[str] = []

    for i, sc in enumerate(spec["scenes"]):
        nar = sc["narration"]
        spk = sc.get("speaker", "a")
        sv, sr_rate, sp = _speaker_voice_profile(spk, characters, voice, base_rate, base_pitch)
        sr_rate, sp = _scene_prosody(sc.get("cardType", ""), bool(sc.get("stressed")), sr_rate, sp)
        if sv not in voices_used:
            voices_used.append(sv)
        rm, pw = tmp / f"s{i}.mp3", tmp / f"s{i}.wav"
        timings = None
        for att in range(4):
            use_v, use_r, use_p = (sv, sr_rate, sp) if att < 2 else (voice, base_rate, base_pitch)
            try:
                _, timings = get_tts(use_v, use_r, use_p).synthesize_speech_with_timings(
                    text=nar, output_path=rm, allow_fallback=False
                )
                break
            except Exception:
                if att == 3:
                    raise
                time.sleep(2.0 * (att + 1))
        ct_p = sc.get("cardType", "")
        default_pause = 0.34 if ct_p in ("ledger_error", "alert_row", "cliffhanger") else (0.55 if i == len(spec["scenes"]) - 1 else 0.24)
        pause = float(sc.get("pause", default_pause))
        subprocess.run(
            [FFMPEG_PATH, "-y", "-i", str(rm),
             "-af", f"{REEL_STUDIO_VOCAL_AF},apad=pad_dur={pause:.2f}",
             "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(pw)],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
        with wave.open(str(pw), "rb") as w:
            d = w.getnframes() / float(w.getframerate())
        if i > 0:
            sfx.append(cursor)
            whoosh_t.append(cursor)
        ct = sc.get("cardType", "")
        if sc.get("sfx") == "buzz":
            buzz_t.append(cursor + 0.45)
        elif sc.get("sfx") == "ding":
            ding_t.append(cursor + 0.12)
        if ct in ("ledger_error", "alert_row"):
            thud_t.append(cursor + 0.35)
        if ct == "counter_win":
            counter_win.append((cursor, d))
        if sc.get("fx") == "confetti":
            pop_t.append(cursor + 0.18)
        if sc.get("fx") == "rain":
            rain_win.append((cursor, cursor + d))
        env_p = str((BASE_DIR / sc["env"]).resolve()) if sc.get("env") else ""
        scenes.append({
            **{k: v for k, v in sc.items() if k not in ("narration", "env", "pause", "sfx")},
            "start": round(cursor, 3),
            "end": round(cursor + d, 3),
            "envPath": env_p,
        })
        sub_scenes.append({
            "scene_id": f"s{i}",
            "narration": nar,
            "word_timings": timings,
            "start_timestamp": round(cursor, 3),
            "duration": round(d, 3),
            "end_timestamp": round(cursor + d, 3),
        })
        wavs.append(pw)
        cursor += d

    total = round(cursor, 2)
    ass_p = work / "subs.ass"
    SubtitleGenerator.generate_ass(sub_scenes, ass_p, width=1080, height=1920, chunk_words=4, margin_v=215, font_size=54)

    vl = tmp / "vl.txt"
    vl.write_text("".join(f"file '{w.resolve()}'\n" for w in wavs), encoding="utf-8")
    vm = tmp / "vm.wav"
    subprocess.run(
        [FFMPEG_PATH, "-y", "-f", "concat", "-safe", "0", "-i", str(vl),
         "-af", f"apad=whole_dur={total:.3f}", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(vm)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )

    render_fps = 30
    with wave.open(str(vm), "rb") as w:
        sr, ch = w.getframerate(), w.getnchannels()
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    if ch == 2:
        raw = raw.reshape(-1, 2).mean(axis=1)
    spf = max(1, int(sr / render_fps))
    rms = [
        float(np.sqrt(np.mean(raw[fi * spf:(fi + 1) * spf] ** 2))) if len(raw[fi * spf:(fi + 1) * spf]) else 0.0
        for fi in range(int(round(total * render_fps)))
    ]
    arr = np.array(rms, dtype=np.float32)
    p95 = float(np.percentile(arr, 95)) or 0.05
    norm = np.clip((arr - 0.015) / max(0.02, p95 - 0.015), 0.0, 1.0)
    mouth_env = [round(float(x), 3) for x in np.convolve(norm, np.array([0.2, 0.6, 0.2], dtype=np.float32), mode="same")]

    bed = tmp / "bed.wav"
    generate_ambient_bed(total, bed, sample_rate=48000, mood=spec.get("music_mood", "corporate_warm"))
    bsfx = tmp / "bsfx.wav"
    mix_sfx_cues_into_bed(bed, sfx, bsfx, sfx_gain_db=-24.0)
    ssfx = tmp / "story_sfx.wav"
    _write_story_sfx(
        ssfx, total, buzz_t, ding_t,
        whoosh_times=whoosh_t,
        thud_times=thud_t,
        counter_windows=counter_win,
        pop_times=pop_t,
        rain_windows=rain_win,
    )

    mpre = tmp / "mpre.wav"
    fs_t = max(0.0, total - 1.0)
    fc = (
        f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[vm][vs];"
        f"[vs]apad=whole_dur={total:.3f}[vsp];"
        f"[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.13,afade=t=in:st=0:d=0.4,afade=t=out:st={fs_t:.2f}:d=0.9[mp];"
        f"[mp][vsp]sidechaincompress=threshold=0.020:ratio=8:attack=20:release=280[md];"
        f"[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.44[sfx];"
        f"[vm][md][sfx]amix=inputs=3:duration=longest:dropout_transition=0:normalize=0,atrim=0:{total:.3f},asetpts=N/SR/TB[aout]"
    )
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(vm), "-i", str(bsfx), "-i", str(ssfx),
         "-filter_complex", fc, "-map", "[aout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mpre)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    p1 = subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(mpre), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    dl = json.loads(re.search(r"\{[^{}]*input_i[^{}]*\}", p1.stderr, flags=re.DOTALL).group(0))
    mm = tmp / "mm.wav"
    af = (
        f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={dl['input_i']}:measured_TP={dl['input_tp']}:"
        f"measured_LRA={dl['input_lra']}:measured_thresh={dl['input_thresh']}:"
        f"offset={dl['target_offset']}:linear=true,aresample=48000:async=1:first_pts=0,"
        f"aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
    )
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(mpre), "-af", af, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mm)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )

    silent = tmp / "silent.mp4"
    cfg = tmp / "cfg.json"
    cfg.write_text(json.dumps({
        "ffmpegBin": FFMPEG_PATH,
        "outputVideoPath": str(silent),
        "badge": spec.get("badge", "REAL STORY"),
        "showOtto": spec.get("showOtto", True),
        "characters": characters,
        "scenes": scenes,
        "totalDur": total,
        "mouthEnv": mouth_env,
        "renderFps": render_fps,
        "outFps": 30,
        "workers": 3,
    }), encoding="utf-8")
    subprocess.run([shutil.which("node") or "node", str(ENGINE_MJS), str(cfg)], check=True)

    stem = _safe_title_filename(spec["title"], sid)
    out_mp4 = REELS_DIR / f"{stem}.mp4"
    ass_esc = str(ass_p.resolve()).replace(":", "\\:")
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(silent), "-i", str(mm),
         "-vf", f"ass='{ass_esc}',format=yuv420p",
         "-map", "0:v:0", "-map", "1:a:0",
         "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-r", "30",
         "-pix_fmt", "yuv420p", "-color_range", "tv",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
         "-movflags", "+faststart", "-shortest", str(out_mp4)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    (REELS_DIR / f"{stem}.txt").write_text(
        f"TITLE:\n{spec['title']}\n\nCAPTION:\n{spec.get('caption','')}\n\nHASHTAGS:\n{' '.join(spec.get('hashtags',[]))}\n",
        encoding="utf-8",
    )
    shutil.rmtree(tmp, ignore_errors=True)
    qa = VideoQAService()
    return {
        "id": sid,
        "title": spec["title"],
        "voice": voice,
        "voices_used": voices_used,
        "characters": spec.get("characters", []),
        "duration_sec": total,
        "size_mb": round(out_mp4.stat().st_size / 1048576, 2),
        "decode_ok": bool(qa.full_decode_ok(out_mp4)),
        "audio_metrics": qa.measure_audio_metrics(out_mp4),
        "elapsed_sec": round(time.monotonic() - t0, 2),
        "output_path": str(out_mp4),
    }
