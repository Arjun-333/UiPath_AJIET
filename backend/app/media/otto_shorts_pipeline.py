"""
AUTONOMIA YouTube Shorts & Instagram Reels Pipeline (Otto-Only Vertical 9:16).
- Native 1080x1920, 30 fps, H.264 yuv420p, AAC 48 kHz stereo, -16.0 LUFS
- Snappy Otto host narration (+22% rate / +6Hz pitch, warmth EQ, A-J-I-E-T phonetic fix)
- Word-synced vertical karaoke captions kept strictly inside YT Shorts / IG Reels safe zones
- Fast 3-worker parallel Chromium rendering via otto_shorts_renderer.mjs
- Saves MP4 + companion posting metadata JSON (title, caption, hashtags, QA metrics)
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

from backend.app.config import BASE_DIR, FFMPEG_PATH, PROJECTS_DIR
from backend.app.media.audio_bed import generate_ambient_bed, mix_sfx_cues_into_bed
from backend.app.media.subtitle_generator import SubtitleGenerator
from backend.app.media.tts_engine import TTSEngine, apply_vocal_warmth_master
from backend.app.media.video_qa import VideoQAService

SHORTS_RENDERER_MJS = Path(__file__).resolve().parent / "otto_shorts_renderer.mjs"
SHORTS_EXPORT_DIR = BASE_DIR / "REELS"


def _safe_title_filename(title: str, fallback: str) -> str:
    # Keep catchy readable title for direct upload, stripping only unsafe filesystem chars
    s = re.sub(r'[\\/:*?"<>|—–]+', " - ", (title or "").strip())
    s = re.sub(r"\s+", " ", s).strip(" ._-")
    return (s[:110] or fallback)

DEFAULT_SHORT_VOICE = "en-IN-PrabhatNeural"
REEL_VOICE_POOL = [
    "en-IN-PrabhatNeural",            # Indian English male — relatable everyday stories
    "en-US-AndrewMultilingualNeural", # Warm, confident storyteller — Part 1 / Part 2 narratives
    "en-US-BrianMultilingualNeural",  # Casual friendly buddy — Otto banter & analogies
    "en-US-AvaMultilingualNeural",    # Expressive warm female — distinct from YT Neerja
]
DEFAULT_SHORT_RATE = "+6%"
DEFAULT_SHORT_PITCH = "+1Hz"


def pick_reel_voice(seed_key: str = "") -> str:
    """Rotates cleanly across the 4 free Reels voices (distinct from YT Neerja)."""
    if not seed_key:
        return DEFAULT_SHORT_VOICE
    return REEL_VOICE_POOL[sum(ord(c) for c in seed_key) % len(REEL_VOICE_POOL)]


def _wav_dur(p: Path) -> float:
    with wave.open(str(p), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def render_otto_short(short_spec: Dict[str, Any], out_dir: Path | None = None) -> Dict[str, Any]:
    """
    Renders a single vertical 9:16 Otto-only Short/Reel from a structured JSON spec:
      {
        "id": "s01_college_tasks",
        "title": "3 Boring College Tasks Bots Do in 60 Seconds",
        "theme": "electric_orange",
        "music_mood": "upbeat_synth",
        "handle": "@UiPathCommunityAJIET",
        "caption": "...",
        "hashtags": ["#UiPath", "#RPA", ...],
        "beats": [
          {"kicker": "STOP DOING THIS", "headline": "...", "sub": "...", "stat": "...",
           "icon": "zap", "pose": "wave", "narration": "..."}
        ]
      }
    """
    t0 = time.monotonic()
    sid = str(short_spec["id"])
    beats_in: List[Dict[str, Any]] = list(short_spec.get("beats") or [])
    if not beats_in:
        raise ValueError(f"Short '{sid}' has no beats.")

    work_dir = Path(PROJECTS_DIR) / f"short_{sid}"
    tmp_dir = work_dir / "_tmp"
    for d in (work_dir, tmp_dir):
        d.mkdir(parents=True, exist_ok=True)
    export_dir = Path(out_dir) if out_dir else SHORTS_EXPORT_DIR
    export_dir.mkdir(parents=True, exist_ok=True)

    tts = TTSEngine(
        voice=short_spec.get("voice") or pick_reel_voice(sid),
        rate=short_spec.get("rate") or DEFAULT_SHORT_RATE,
        pitch=short_spec.get("pitch") or DEFAULT_SHORT_PITCH,
        allow_fallback=False,
    )

    cursor = 0.0
    wavs: List[Path] = []
    sub_scenes: List[Dict[str, Any]] = []
    timed_beats: List[Dict[str, Any]] = []
    sfx_cues: List[float] = []

    for i, b in enumerate(beats_in):
        nar = str(b.get("narration") or b.get("headline") or "").strip()
        rm = tmp_dir / f"b_{i}.mp3"
        ww = tmp_dir / f"b_{i}_w.wav"
        pw = tmp_dir / f"b_{i}.wav"
        for att in range(4):
            try:
                _, timings = tts.synthesize_speech_with_timings(text=nar, output_path=rm, allow_fallback=False)
                break
            except Exception:
                if att == 3:
                    raise
                time.sleep(2.0 * (att + 1))
        apply_vocal_warmth_master(rm, ww, sample_rate=48000)
        pause = 0.10 if i < len(beats_in) - 1 else 0.45
        subprocess.run(
            [FFMPEG_PATH, "-y", "-i", str(ww),
             "-af", f"equalizer=f=2800:width_type=o:width=1.4:g=1.8,highshelf=f=8500:g=2.0,apad=pad_dur={pause:.2f}",
             "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(pw)],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
        rm.unlink(missing_ok=True)
        ww.unlink(missing_ok=True)

        d = _wav_dur(pw)
        if i > 0:
            sfx_cues.append(cursor)
        timed_beats.append({
            "start": round(cursor, 3),
            "end": round(cursor + d, 3),
            "kicker": b.get("kicker", ""),
            "headline": b.get("headline", ""),
            "sub": b.get("sub", ""),
            "stat": b.get("stat", ""),
            "icon": b.get("icon", "spark"),
            "pose": b.get("pose", "wave"),
        })
        sub_scenes.append({
            "scene_id": f"beat_{i:02d}",
            "narration": nar,
            "word_timings": timings,
            "start_timestamp": round(cursor, 3),
            "duration": round(d, 3),
            "end_timestamp": round(cursor + d, 3),
        })
        wavs.append(pw)
        cursor += d

    total_dur = round(cursor, 2)
    ass_p = work_dir / "subtitles.ass"
    SubtitleGenerator.generate_ass(
        sub_scenes, ass_p,
        width=1080, height=1920,
        chunk_words=4, margin_v=290, font_size=56,
    )

    vl = tmp_dir / "vl.txt"
    vl.write_text("".join(f"file '{w.resolve()}'\n" for w in wavs), encoding="utf-8")
    vm = tmp_dir / "vm.wav"
    subprocess.run(
        [FFMPEG_PATH, "-y", "-f", "concat", "-safe", "0", "-i", str(vl),
         "-af", f"apad=whole_dur={total_dur:.3f}", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(vm)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    bed = tmp_dir / "bed.wav"
    generate_ambient_bed(total_dur, bed, sample_rate=48000, mood=short_spec.get("music_mood", "upbeat_synth"))
    bsfx = tmp_dir / "bsfx.wav"
    mix_sfx_cues_into_bed(bed, sfx_cues, bsfx, sfx_gain_db=-24.0)
    mpre = tmp_dir / "mpre.wav"
    fs_t = max(0.0, total_dur - 0.8)
    fc = (
        f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[vm][vs];"
        f"[vs]apad=whole_dur={total_dur:.3f}[vsp];"
        f"[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.25,afade=t=in:st=0:d=0.3,afade=t=out:st={fs_t:.2f}:d=0.7[mp];"
        f"[mp][vsp]sidechaincompress=threshold=0.025:ratio=6:attack=30:release=280[md];"
        f"[vm][md]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,atrim=0:{total_dur:.3f},asetpts=N/SR/TB[aout]"
    )
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(vm), "-i", str(bsfx), "-filter_complex", fc,
         "-map", "[aout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mpre)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    p1 = subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(mpre), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    mj = re.search(r"\{[^{}]*input_i[^{}]*\}", p1.stderr, flags=re.DOTALL)
    mm = tmp_dir / "mm.wav"
    if mj:
        dl = json.loads(mj.group(0))
        af = (
            f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={dl['input_i']}:measured_TP={dl['input_tp']}:"
            f"measured_LRA={dl['input_lra']}:measured_thresh={dl['input_thresh']}:"
            f"offset={dl['target_offset']}:linear=true,aresample=48000:async=1:first_pts=0,"
            f"aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
        )
    else:
        af = "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(mpre), "-af", af, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mm)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )

    silent = tmp_dir / "silent.mp4"
    cfg = tmp_dir / "cfg.json"
    cfg.write_text(json.dumps({
        "ffmpegBin": FFMPEG_PATH,
        "outputVideoPath": str(silent),
        "theme": short_spec.get("theme", "electric_orange"),
        "format": short_spec.get("format", "countdown_list"),
        "handle": short_spec.get("handle", "@UiPathCommunityAJIET"),
        "beats": timed_beats,
        "totalDur": total_dur,
        "renderFps": 20,
        "outFps": 30,
    }), encoding="utf-8")
    subprocess.run([shutil.which("node") or "node", str(SHORTS_RENDERER_MJS), str(cfg)], check=True)

    file_stem = _safe_title_filename(short_spec.get("title", sid), sid)
    out_mp4 = export_dir / f"{file_stem}.mp4"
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

    shutil.rmtree(tmp_dir, ignore_errors=True)
    qa = VideoQAService()
    decode_ok = bool(qa.full_decode_ok(out_mp4))
    audio_metrics = qa.measure_audio_metrics(out_mp4)
    meta = {
        "id": sid,
        "title": short_spec.get("title", sid),
        "format": short_spec.get("format", "countdown_list"),
        "theme": short_spec.get("theme", "electric_orange"),
        "duration_sec": total_dur,
        "size_mb": round(out_mp4.stat().st_size / 1048576, 2),
        "resolution": "1080x1920",
        "fps": 30,
        "decode_ok": decode_ok,
        "audio_metrics": audio_metrics,
        "caption": short_spec.get("caption", ""),
        "hashtags": short_spec.get("hashtags", []),
        "elapsed_sec": round(time.monotonic() - t0, 2),
        "output_path": str(out_mp4),
    }
    (export_dir / f"{file_stem}.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    tags = " ".join(meta["hashtags"])
    (export_dir / f"{file_stem}.txt").write_text(
        f"TITLE:\n{meta['title']}\n\nCAPTION:\n{meta['caption']}\n\nHASHTAGS:\n{tags}\n",
        encoding="utf-8",
    )
    return meta
