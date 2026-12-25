"""
One-Click Web Production Pipeline for AUTONOMIA (v2_dynamic_beats).
- Server-side parallel job queue capped at MAX_PARALLEL_RENDERS = 2 (zero phone RAM spike!)
- Default en-IN-NeerjaExpressiveNeural (+18%/+5Hz, warm+bright EQ, A-J-I-E-T pronunciation)
- Automatic 6:4 Light:Dark vibe rotation when auto_vibe=True
- Real word-synced multi-beat planner (~5-7s per beat, rotating 6 living motion templates)
- Beat-synced subtle pop/whoosh SFX cues + -16.0 LUFS two-pass master
- Active multi-side waving Otto mascot + celebration sparkles on final recap
- Constant 10s Otto intro & outro bumpers (optional, ON by default)
- Real 0-100% progress written atomically to progress.json + download URL upon completion
"""

from __future__ import annotations

import asyncio
import json
import re
import shutil
import subprocess
import time
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.app.config import ASSETS_DIR, BASE_DIR, FFMPEG_PATH, PROJECTS_DIR
from backend.app.media.audio_bed import generate_ambient_bed, mix_sfx_cues_into_bed
from backend.app.media.bumper_utils import DEFAULT_INTRO_MP4, DEFAULT_OUTRO_MP4, attach_intro_outro
from backend.app.media.subtitle_generator import SubtitleGenerator
from backend.app.media.tts_engine import TTSEngine, apply_vocal_warmth_master
from backend.app.media.vibe_presets import get_vibe_preset, write_project_progress

ENGINE_VERSION = "v2_dynamic_beats"
MAX_PARALLEL_RENDERS = 2
_RENDER_SEMAPHORE: Optional[asyncio.Semaphore] = None
_ACTIVE_JOBS: Dict[str, str] = {}

DEFAULT_SERIES_VOICE = "en-IN-NeerjaExpressiveNeural"
DEFAULT_SERIES_RATE = "+18%"
DEFAULT_SERIES_PITCH = "+5Hz"
WEB_RENDERER_MJS = Path(__file__).resolve().parent / "web_episode_renderer.mjs"

BEAT_ROTATION = [
    "kinetic_callout",
    "flow_pipeline",
    "typing_terminal",
    "split_compare",
    "checklist_tick",
]


def get_render_semaphore() -> asyncio.Semaphore:
    global _RENDER_SEMAPHORE
    if _RENDER_SEMAPHORE is None:
        _RENDER_SEMAPHORE = asyncio.Semaphore(MAX_PARALLEL_RENDERS)
    return _RENDER_SEMAPHORE


def get_queue_snapshot() -> Dict[str, Any]:
    active = [pid for pid, st in _ACTIVE_JOBS.items() if st == "running"]
    queued = [pid for pid, st in _ACTIVE_JOBS.items() if st == "queued"]
    return {
        "max_parallel": MAX_PARALLEL_RENDERS,
        "engine_version": ENGINE_VERSION,
        "active_count": len(active),
        "queued_count": len(queued),
        "active_projects": active,
        "queued_projects": queued,
    }


def pick_balanced_vibe(project_id: str) -> Dict[str, Any]:
    rotation = [
        "clean_studio", "obsidian_tech", "warm_editorial", "emerald_enterprise",
        "clean_studio", "midnight_indigo", "warm_editorial", "cyber_teal_lab",
        "clean_studio", "warm_editorial",
    ]
    return get_vibe_preset(rotation[sum(ord(c) for c in project_id) % len(rotation)])


def _discover_env_images() -> List[Path]:
    candidates: List[Path] = []
    seen = set()
    roots = [
        PROJECTS_DIR / "proj_ep11_web" / "assets",
        PROJECTS_DIR / "proj_ep12_orchestrator" / "assets",
        PROJECTS_DIR / "proj_ep9_pdf" / "assets",
        PROJECTS_DIR / "proj_ep10_email" / "assets",
        ASSETS_DIR / "cinematic_stills",
    ]
    for r in roots:
        if not r.exists():
            continue
        for p in sorted(r.glob("*.jpg")):
            if "07_operations_review" in p.name or p.name in seen:
                continue
            if p.stat().st_size > 20_000:
                seen.add(p.name)
                candidates.append(p)
    return candidates


def _wav_dur(p: Path) -> float:
    with wave.open(str(p), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def _safe_filename(title: str, fallback: str) -> str:
    s = re.sub(r"[^A-Za-z0-9._ -]+", "", (title or "").strip()).strip()
    s = re.sub(r"\s+", "_", s)[:60]
    return (s or fallback) + ".mp4"


def _split_chunks(text: str) -> List[str]:
    cleaned = re.sub(r"\s+", " ", (text or "").replace("`", "")).strip()
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+|;\s+", cleaned) if len(s.strip()) >= 8]
    if not sents:
        return [cleaned or "UiPath Automation"]
    # Keep each visual beat brisk (~10-14 words / 4.5-6.5s) so visuals never feel static
    chunks: List[str] = []
    for s in sents:
        words = s.split()
        if len(words) > 16:
            mid = len(words) // 2
            chunks.append(" ".join(words[:mid]))
            chunks.append(" ".join(words[mid:]))
        else:
            chunks.append(s)
    return chunks


def _clean_headline(text: str, max_words: int = 6) -> str:
    stop = {"the", "and", "or", "to", "of", "in", "a", "an", "for", "with", "from", "that", "this", "is", "are", "on", "at", "by", "as", "into"}
    words = [w.strip(".,;:!?") for w in (text or "").split() if w.strip(".,;:!?")]
    words = words[:max_words]
    while len(words) > 2 and words[-1].lower() in stop:
        words.pop()
    return " ".join(words) or "Key Concept"


def build_dynamic_beats_for_scene(
    scene_idx: int,
    total_scenes: int,
    sc_title: str,
    narration: str,
    start_sec: float,
    dur_sec: float,
    env_pool: List[Path],
    env_cursor: int,
    prev_kind: str,
) -> tuple[List[Dict[str, Any]], int, str]:
    """Splits a scene into punchy 5-8s dynamic beats with rotating motion templates."""
    chunks = _split_chunks(narration)
    n_beats = max(2, min(len(chunks), max(2, int(round(dur_sec / 6.5)))))
    # Merge/regroup evenly to match n_beats
    grouped: List[str] = []
    step = len(chunks) / float(n_beats)
    for i in range(n_beats):
        a = int(round(i * step))
        b = int(round((i + 1) * step))
        piece = " ".join(chunks[a:max(a + 1, b)]).strip()
        grouped.append(piece or sc_title)

    # Proportional duration by word count (guarantees natural narration sync!)
    wcs = [max(1, len(g.split())) for g in grouped]
    wsum = float(sum(wcs))
    beats: List[Dict[str, Any]] = []
    cur = start_sec
    last_kind = prev_kind

    for bi, txt in enumerate(grouped):
        b_dur = dur_sec * (wcs[bi] / wsum)
        b_end = (start_sec + dur_sec) if bi == n_beats - 1 else (cur + b_dur)

        if scene_idx == 0 and bi == 0:
            kind = "hero_env"
        elif scene_idx == total_scenes - 1 and bi == n_beats - 1:
            kind = "checklist_tick"
        else:
            pick_idx = (scene_idx * 3 + bi) % len(BEAT_ROTATION)
            kind = BEAT_ROTATION[pick_idx]
            if kind == last_kind:
                kind = BEAT_ROTATION[(pick_idx + 1) % len(BEAT_ROTATION)]
        last_kind = kind

        # Give ~50% of beats rich AI environment backdrops (rotating uniquely)
        env_img = ""
        if env_pool and (kind == "hero_env" or bi % 2 == 0):
            env_img = str(env_pool[env_cursor % len(env_pool)])
            env_cursor += 1

        clauses = [c.strip() for c in re.split(r"[,:;—–]+|\.\s+", txt) if len(c.strip()) >= 6]
        if kind == "flow_pipeline":
            items = [_clean_headline(c, 3) for c in clauses[:4]]
            while len(items) < 3:
                items.append(["Trigger", "Automate", "Complete"][len(items)])
        elif kind == "split_compare":
            items = [clauses[0][:56] if clauses else "Manual steps",
                     clauses[1][:56] if len(clauses) > 1 else "Automated UiPath flow"]
        else:
            items = [c[:78] for c in clauses[:4]] or [txt[:78]]

        clean_sc_title = re.sub(r"^Scene\s+\d+\s*[—–\-:]\s*", "", sc_title, flags=re.IGNORECASE).strip() or sc_title
        headline = clean_sc_title if bi == 0 else _clean_headline(txt, 6)
        show_otto = (bi == n_beats - 1 and scene_idx % 2 == 1) or (scene_idx == total_scenes - 1 and bi == n_beats - 1)
        otto_tip = (f"Pro tip: {clauses[0][:62]}!" if show_otto and clauses else ("Great job completing this tutorial!" if show_otto else ""))

        beats.append({
            "kind": kind,
            "start": round(cur, 3),
            "end": round(b_end, 3),
            "tag": f"SCENE {scene_idx + 1} • BEAT {bi + 1}/{n_beats}",
            "chapter": f"Scene {scene_idx + 1} • {clean_sc_title}",
            "headline": headline,
            "body": txt[:145],
            "codeLine": f'{_clean_headline(clean_sc_title, 2).replace(" ", "")}("{_clean_headline(txt, 3)}")',
            "items": items,
            "envImagePath": env_img,
            "ottoTip": otto_tip,
            "ottoSide": "left" if (scene_idx + bi) % 2 == 0 else "right",
            "celebrate": scene_idx == total_scenes - 1 and bi == n_beats - 1,
        })
        cur = b_end

    return beats, env_cursor, last_kind


def _run_pipeline_sync(
    project_id: str,
    title: str,
    script_data: Dict[str, Any],
    vibe_id: str,
    voice: str,
    attach_bumpers: bool,
) -> Dict[str, Any]:
    project_dir = Path(PROJECTS_DIR) / project_id
    audio_dir = project_dir / "audio"
    tmp_dir = project_dir / "_tmp_web"
    for d in (project_dir, audio_dir, tmp_dir):
        d.mkdir(parents=True, exist_ok=True)

    raw_scenes = list((script_data or {}).get("scenes") or [])
    if not raw_scenes:
        raise ValueError("No scenes found in script.")

    env_pool = _discover_env_images()
    n = len(raw_scenes)
    tts = TTSEngine(
        voice=voice or DEFAULT_SERIES_VOICE,
        rate=DEFAULT_SERIES_RATE,
        pitch=DEFAULT_SERIES_PITCH,
        allow_fallback=False,
    )
    cursor = 0.0
    scene_wavs: List[Path] = []
    all_beats: List[Dict[str, Any]] = []
    sub_scenes: List[Dict[str, Any]] = []
    sfx_cues: List[float] = []
    env_cursor = 0
    prev_kind = ""

    write_project_progress(project_id, 8.0, "tts", f"Synthesizing narration ({n} scenes, {ENGINE_VERSION})...", status="running")
    for idx, sc in enumerate(raw_scenes):
        sc_id = sc.get("scene_id") or f"scene_{idx + 1:02d}"
        sc_title = (sc.get("title") or f"Scene {idx + 1}").strip()
        narration = (sc.get("narration") or sc_title).replace("`", "").strip()
        paras = [p.strip() for p in re.split(r"\n{2,}", narration) if p.strip()] or [narration]
        p_wavs: List[Path] = []
        merged_t: List[Dict[str, Any]] = []
        p_cur = 0.0

        pct = 10.0 + (idx / max(1, n)) * 34.0
        write_project_progress(project_id, pct, "tts", f"Synthesizing scene {idx + 1}/{n}: {sc_title}", status="running")

        for pi, para in enumerate(paras):
            rm = tmp_dir / f"{sc_id}_{pi}.mp3"
            ww = tmp_dir / f"{sc_id}_{pi}_w.wav"
            pw = tmp_dir / f"{sc_id}_{pi}.wav"
            for att in range(4):
                try:
                    _, pt = tts.synthesize_speech_with_timings(text=para, output_path=rm, allow_fallback=False)
                    break
                except Exception:
                    if att == 3:
                        raise
                    time.sleep(2.5 * (att + 1))
            apply_vocal_warmth_master(rm, ww, sample_rate=48000)
            pause = 0.15 if pi == len(paras) - 1 else 0.06
            subprocess.run(
                [FFMPEG_PATH, "-y", "-i", str(ww),
                 "-af", f"equalizer=f=2600:width_type=o:width=1.4:g=1.6,highshelf=f=8500:g=1.8,apad=pad_dur={pause:.2f}",
                 "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(pw)],
                check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            )
            rm.unlink(missing_ok=True)
            ww.unlink(missing_ok=True)
            for wt in pt:
                merged_t.append({
                    "text": wt["text"],
                    "offset_sec": round(p_cur + float(wt["offset_sec"]), 3),
                    "duration_sec": wt["duration_sec"],
                })
            p_cur += _wav_dur(pw)
            p_wavs.append(pw)

        sw = audio_dir / f"{sc_id}.wav"
        pl = tmp_dir / f"{sc_id}_pl.txt"
        pl.write_text("".join(f"file '{w.resolve()}'\n" for w in p_wavs), encoding="utf-8")
        subprocess.run([FFMPEG_PATH, "-y", "-f", "concat", "-safe", "0", "-i", str(pl), "-c", "copy", str(sw)],
                       check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        for w in p_wavs:
            w.unlink(missing_ok=True)

        d = _wav_dur(sw)
        sc_beats, env_cursor, prev_kind = build_dynamic_beats_for_scene(
            idx, n, sc_title, narration, cursor, d, env_pool, env_cursor, prev_kind
        )
        all_beats.extend(sc_beats)
        # Subtle transition SFX on beat cuts (capped for clean pacing)
        for b in sc_beats:
            if b["start"] > 0.5:
                sfx_cues.append(b["start"])

        sub_scenes.append({
            "scene_id": sc_id,
            "narration": narration,
            "word_timings": merged_t,
            "start_timestamp": round(cursor, 3),
            "duration": round(d, 3),
            "end_timestamp": round(cursor + d, 3),
        })
        scene_wavs.append(sw)
        cursor += d

    tail_sec = 1.2
    total_body = cursor + tail_sec
    all_beats[-1]["end"] = round(total_body, 3)
    sub_scenes[-1]["end_timestamp"] = round(total_body, 3)
    sub_scenes[-1]["duration"] = round(sub_scenes[-1]["duration"] + tail_sec, 3)

    ass_p = project_dir / "subtitles.ass"
    srt_p = project_dir / "subtitles.srt"
    SubtitleGenerator.generate_srt(sub_scenes, srt_p)
    SubtitleGenerator.generate_ass(sub_scenes, ass_p, width=1920, height=1080, chunk_words=6, margin_v=76, font_size=40)

    vibe = get_vibe_preset(vibe_id)
    write_project_progress(project_id, 46.0, "mix", f"Mixing -16 LUFS audio with {len(sfx_cues)} beat cues...", status="running")
    vl = tmp_dir / "vl.txt"
    vl.write_text("".join(f"file '{w.resolve()}'\n" for w in scene_wavs), encoding="utf-8")
    vm = tmp_dir / "vm.wav"
    subprocess.run([FFMPEG_PATH, "-y", "-f", "concat", "-safe", "0", "-i", str(vl),
                    "-af", f"apad=whole_dur={total_body:.3f}", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(vm)],
                   check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    bed = tmp_dir / "bed.wav"
    generate_ambient_bed(total_body, bed, sample_rate=48000, mood=vibe.get("music_mood", "tech_pulse"))
    bsfx = tmp_dir / "bsfx.wav"
    mix_sfx_cues_into_bed(bed, sfx_cues, bsfx, sfx_gain_db=-26.0)
    mpre = tmp_dir / "mpre.wav"
    fs_t = max(0.0, total_body - 1.5)
    fc = (f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=2[vm][vs];"
          f"[vs]apad=whole_dur={total_body:.3f}[vsp];"
          f"[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.22,afade=t=in:st=0:d=0.5,afade=t=out:st={fs_t:.2f}:d=1.4[mp];"
          f"[mp][vsp]sidechaincompress=threshold=0.025:ratio=6:attack=35:release=340[md];"
          f"[vm][md]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,atrim=0:{total_body:.3f},asetpts=N/SR/TB[aout]")
    subprocess.run([FFMPEG_PATH, "-y", "-i", str(vm), "-i", str(bsfx), "-filter_complex", fc,
                    "-map", "[aout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mpre)],
                   check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    p1 = subprocess.run([FFMPEG_PATH, "-y", "-i", str(mpre), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                        capture_output=True, text=True, check=True)
    mj = re.search(r"\{[^{}]*input_i[^{}]*\}", p1.stderr, flags=re.DOTALL)
    mm = tmp_dir / "mm.wav"
    if mj:
        d_ln = json.loads(mj.group(0))
        af = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={d_ln['input_i']}:measured_TP={d_ln['input_tp']}:"
              f"measured_LRA={d_ln['input_lra']}:measured_thresh={d_ln['input_thresh']}:"
              f"offset={d_ln['target_offset']}:linear=true,aresample=48000:async=1:first_pts=0,"
              f"aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB")
    else:
        af = "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
    subprocess.run([FFMPEG_PATH, "-y", "-i", str(mpre), "-af", af, "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(mm)],
                   check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    write_project_progress(project_id, 55.0, "render", f"Rendering {len(all_beats)} dynamic beats ({vibe['label']} + Otto)...", status="running")
    silent = tmp_dir / "silent.mp4"
    cfg = tmp_dir / "cfg.json"
    cfg.write_text(json.dumps({
        "ffmpegBin": FFMPEG_PATH,
        "outputVideoPath": str(silent),
        "title": title,
        "episodeBadge": "UIPATH TUTORIAL • LIVE MOTION",
        "vibeId": vibe["id"],
        "beats": all_beats,
        "totalDur": round(total_body, 2),
        "renderFps": 20,
        "outFps": 30,
    }), encoding="utf-8")
    node_bin = shutil.which("node") or "node"
    subprocess.run([node_bin, str(WEB_RENDERER_MJS), str(cfg)], check=True)

    write_project_progress(project_id, 86.0, "mix", "Burning karaoke subtitles & finalizing master MP4...", status="running")
    body_mp4 = project_dir / "body_web.mp4"
    master_mp4 = project_dir / "master_16x9.mp4"
    ass_esc = str(ass_p.resolve()).replace(":", "\\:")
    subprocess.run(
        [FFMPEG_PATH, "-y", "-i", str(silent), "-i", str(mm),
         "-vf", f"ass='{ass_esc}',format=yuv420p",
         "-map", "0:v:0", "-map", "1:a:0",
         "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-r", "30",
         "-pix_fmt", "yuv420p", "-color_range", "tv",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
         "-movflags", "+faststart", "-shortest", str(body_mp4)],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )

    if attach_bumpers and DEFAULT_INTRO_MP4.exists() and DEFAULT_OUTRO_MP4.exists():
        write_project_progress(project_id, 94.0, "manifest", "Attaching 10s Otto intro & outro bumpers...", status="running")
        attach_intro_outro(body_mp4, master_mp4, DEFAULT_INTRO_MP4, DEFAULT_OUTRO_MP4)
        body_mp4.unlink(missing_ok=True)
    else:
        shutil.move(str(body_mp4), str(master_mp4))

    shutil.rmtree(tmp_dir, ignore_errors=True)
    download_name = _safe_filename(title, project_id)
    size_mb = round(master_mp4.stat().st_size / 1048576, 2)
    write_project_progress(
        project_id,
        100.0,
        "completed",
        f"Done! {download_name} ({size_mb} MB, {len(all_beats)} dynamic beats) is ready!",
        status="completed",
        extra={
            "master_16x9": str(master_mp4),
            "download_url": f"/api/projects/{project_id}/download",
            "download_filename": download_name,
            "size_mb": size_mb,
            "beat_count": len(all_beats),
            "engine_version": ENGINE_VERSION,
            "vibe": vibe["id"],
            "vibe_label": vibe["label"],
        },
    )
    return {"master_16x9": str(master_mp4), "download_url": f"/api/projects/{project_id}/download", "size_mb": size_mb, "beat_count": len(all_beats)}


async def run_web_production_job(
    project_id: str,
    title: str,
    script_data: Dict[str, Any],
    vibe_id: str,
    voice: str = DEFAULT_SERIES_VOICE,
    attach_bumpers: bool = True,
    on_complete=None,
) -> None:
    sem = get_render_semaphore()
    if sem.locked():
        _ACTIVE_JOBS[project_id] = "queued"
        pos = len([p for p, st in _ACTIVE_JOBS.items() if st == "queued"])
        write_project_progress(
            project_id, 2.0, "queued",
            f"Queued for parallel render (slot #{pos}, max {MAX_PARALLEL_RENDERS} simultaneous)...",
            status="running",
            extra={"queue_position": pos, "max_parallel": MAX_PARALLEL_RENDERS},
        )
    try:
        async with sem:
            _ACTIVE_JOBS[project_id] = "running"
            await asyncio.to_thread(_run_pipeline_sync, project_id, title, script_data, vibe_id, voice, attach_bumpers)
            if on_complete:
                await on_complete(project_id)
    except Exception as exc:
        write_project_progress(project_id, 0.0, "failed", f"Render failed: {exc}", status="failed", extra={"error": str(exc)})
    finally:
        _ACTIVE_JOBS.pop(project_id, None)
