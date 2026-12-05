"""
Host Adapter for AUTONOMIA Media Engine 1.0 (`autonomia_media_engine`).

Bridges the existing AUTONOMIA FastAPI / Orchestrator / Media Vault / Video QA contracts
to `autonomia_media_engine` without breaking existing signatures or requiring heavyweight
PyTorch/Kokoro weights when running in CPU-only or CI environments.
"""

from __future__ import annotations

import logging
import os
import shutil
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import autonomia_media_engine as ame
from autonomia_media_engine.audio import mixer as _ame_mixer
from autonomia_media_engine.audio.generator import generate_scene_sfx, make_original_ambient_music
from autonomia_media_engine.audio.mixer import mix_voice_music_sfx, pcm_rms_dbfs

if not shutil.which("ffprobe") and not os.environ.get("FFPROBE_PATH"):
    def _wav_duration_fallback(path: Path, _config: Any = None) -> float:
        with wave.open(str(path), "rb") as wf:
            return wf.getnframes() / float(wf.getframerate() or 48000)

    _ame_mixer.probe_audio_duration = _wav_duration_fallback
from autonomia_media_engine.config import EngineConfig, _find_font
from autonomia_media_engine.ffmpeg import full_decode_ok, run_checked
from autonomia_media_engine.models import RenderRequest, SFXEvent, SceneSpec, VoiceTrack
from autonomia_media_engine.rendering.video import render_contact_sheet, render_visual_master
from autonomia_media_engine.subtitles.srt import write_srt

from backend.app.config import BASE_DIR, FFMPEG_PATH

LOGGER = logging.getLogger(__name__)

_PKG_DIR = Path(ame.__file__).resolve().parent
_STILLS_DIR = _PKG_DIR / "assets" / "cinematic_stills"
_DEFAULT_STILLS: List[Path] = sorted(_STILLS_DIR.glob("*.jpg")) if _STILLS_DIR.exists() else []
_PRODUCT_UI_PATH: Path = (
    BASE_DIR / "screenshots" / "autonomia_virtual_hq_1920x1080.png"
    if (BASE_DIR / "screenshots" / "autonomia_virtual_hq_1920x1080.png").is_file()
    else _PKG_DIR / "assets" / "product" / "s06_virtual_hq_ui.png"
)


def resolve_ffmpeg_exe() -> str:
    """Resolve FFmpeg binary from config, PATH, or imageio-ffmpeg."""
    if FFMPEG_PATH and Path(FFMPEG_PATH).exists():
        return str(FFMPEG_PATH)
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def resolve_engine_config(
    width: int = 1920,
    height: int = 1080,
    fps: int = 24,
    fade_out_start_seconds: float = 59.0,
) -> EngineConfig:
    """Build an EngineConfig without failing if standalone `ffprobe` is absent."""
    ffmpeg = resolve_ffmpeg_exe()
    ffprobe = os.environ.get("FFPROBE_PATH") or shutil.which("ffprobe") or ffmpeg
    bold = _find_font(bold=True) or "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf"
    regular = _find_font(bold=False) or bold
    return EngineConfig(
        width=width,
        height=height,
        fps=fps,
        voice_gain=2.2,
        music_gain=0.14,
        fade_out_start_seconds=fade_out_start_seconds,
        ffmpeg=ffmpeg,
        ffprobe=ffprobe,
        font_bold=bold if Path(bold).is_file() else None,
        font_regular=regular if Path(regular).is_file() else None,
    )


def kokoro_runtime_available() -> bool:
    """Return True only when the Kokoro TTS runtime is importable."""
    try:
        import kokoro  # noqa: F401
        return True
    except ImportError:
        return False


def _render_custom_scene_images(
    project_title: str,
    scenes: List[Dict[str, Any]],
    out_dir: Path,
    width: int = 1920,
    height: int = 1080,
) -> Dict[str, Path]:
    """
    Render prompt-tailored visual slides per scene using `chrome_scene_renderer.mjs`
    with enforced visual_format variety and native 16:9 or 9:16 recomposition.
    """
    import json
    import re
    import subprocess

    chrome_script = Path(__file__).resolve().parent / "chrome_scene_renderer.mjs"
    if not chrome_script.is_file():
        return {}

    slides_dir = out_dir / f"custom_slides_{width}x{height}"
    slides_dir.mkdir(parents=True, exist_ok=True)
    jobs: List[Dict[str, Any]] = []
    mapping: Dict[str, Path] = {}
    total = len(scenes)
    format_cycle = ("hero_stat", "myth_vs_reality", "pipeline_flow", "timeline_roadmap", "kinetic_quote", "split_comparison")
    last_format = ""

    mascot_path = BASE_DIR / "frontend" / "public" / "assets" / "branding" / "auri_mascot_clean.jpg"
    for idx, sc in enumerate(scenes):
        shot_id = sc.get("scene_id") or f"scene_{idx + 1:02d}"
        out_png = slides_dir / f"{shot_id}.png"
        steps = sc.get("steps") or []
        if not steps and sc.get("narration"):
            sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", str(sc["narration"])) if len(s.strip()) > 12]
            steps = sents[:4]
        if not steps:
            steps = [str(sc.get("title") or project_title)]

        narration_str = str(sc.get("narration") or sc.get("title") or project_title).strip()
        first_sentence = re.split(r"(?<=[.!?])\s+", narration_str)[0][:130]

        fmt = str(sc.get("visual_format") or "").strip()
        if not fmt or fmt == last_format or fmt not in format_cycle + ("ui_showcase",):
            fmt = format_cycle[idx % len(format_cycle)]
            if fmt == last_format:
                fmt = format_cycle[(idx + 1) % len(format_cycle)]
        last_format = fmt

        jobs.append({
            "width": width,
            "height": height,
            "sceneIndex": idx,
            "totalScenes": total,
            "activeStep": 2,
            "isShort": total <= 4 or any(k in project_title.lower() for k in ("short", "reel", "2027", "job", "career")),
            "visualFormat": fmt,
            "keyStat": str(sc.get("key_stat") or ""),
            "topic": project_title,
            "chapter": sc.get("chapter") or f"Scene {idx + 1}",
            "title": sc.get("title") or project_title,
            "visualType": sc.get("visual_type") or "studio_ide_walkthrough",
            "points": [str(p)[:90] for p in steps[:4]],
            "narrationHook": first_sentence,
            "mascotPath": str(mascot_path) if mascot_path.is_file() else "",
            "outputPath": str(out_png),
        })
        mapping[shot_id] = out_png

    jobs_file = slides_dir / "jobs.json"
    jobs_file.write_text(json.dumps({"jobs": jobs}), encoding="utf-8")
    env = {**os.environ, "NODE_PATH": str(BASE_DIR / "frontend" / "node_modules")}
    try:
        proc = subprocess.run(
            ["node", str(chrome_script), str(jobs_file)],
            capture_output=True,
            text=True,
            timeout=90,
            env=env,
        )
        if proc.returncode != 0:
            LOGGER.warning("chrome_scene_renderer failed: %s", (proc.stderr or proc.stdout)[-400:])
            return {}
        return {k: v for k, v in mapping.items() if v.is_file() and v.stat().st_size > 0}
    except Exception as exc:
        LOGGER.warning("Custom scene slide rendering failed (%s); falling back to bundled stills.", exc)
        return {}


def script_to_scene_specs(
    script_data: Dict[str, Any],
    default_scene_seconds: float = 8.0,
    custom_images: Optional[Dict[str, Path]] = None,
) -> Tuple[List[SceneSpec], Dict[str, str]]:
    """Convert an AUTONOMIA `script_data` dict into ordered `SceneSpec`s + narration map."""
    raw_scenes = script_data.get("scenes", [])
    if not raw_scenes:
        raw_scenes = [{"title": script_data.get("title", "UiPath Automation"), "narration": script_data.get("title", "UiPath Automation")}]

    motions_cycle = ("push_in", "pan_right", "diagonal_drift", "pan_left", "pull_back", "ui_focus")
    specs: List[SceneSpec] = []
    narration_map: Dict[str, str] = {}
    cursor = 0.0

    for idx, sc in enumerate(raw_scenes):
        shot_id = sc.get("scene_id") or f"s{idx + 1:02d}"
        dur = float(sc.get("duration") or default_scene_seconds)
        dur = max(dur, 2.0)
        start = round(cursor, 3)
        end = round(cursor + dur, 3)
        cursor = end

        title_text = str(sc.get("title") or sc.get("chapter") or f"Scene {idx + 1}").strip()
        words = title_text.split()
        mid = max(1, len(words) // 2)
        line1 = " ".join(words[:mid]) if words else f"Scene {idx + 1}"
        line2 = " ".join(words[mid:]) if len(words) > 1 else "AUTONOMIA"

        if custom_images and shot_id in custom_images and custom_images[shot_id].is_file():
            img = custom_images[shot_id]
        else:
            is_ui_shot = idx == len(raw_scenes) - 2 and _PRODUCT_UI_PATH.is_file()
            if is_ui_shot:
                img = _PRODUCT_UI_PATH
            elif _DEFAULT_STILLS:
                img = _DEFAULT_STILLS[idx % len(_DEFAULT_STILLS)]
            else:
                raise FileNotFoundError("No bundled cinematic stills found in autonomia_media_engine")

        motion = str(sc.get("camera_motion") or motions_cycle[idx % len(motions_cycle)])
        if motion not in motions_cycle:
            motion = motions_cycle[idx % len(motions_cycle)]
        trans = sc.get("transition_out") or ("fade" if idx < len(raw_scenes) - 1 else None)
        if idx >= len(raw_scenes) - 1:
            trans = None

        spec = SceneSpec(
            shot_id=shot_id,
            start=start,
            end=end,
            images=(img,),
            title=(line1[:36], line2[:36]),
            support=str(sc.get("visual_description") or sc.get("chapter") or "UiPath Community AJIET")[:70],
            label=f"STEP {idx + 1:02d}",
            motions=(motion,),
            transition_out=trans,
        )
        specs.append(spec)
        narration_map[shot_id] = str(sc.get("narration") or title_text).strip()

    return specs, narration_map


def validate_decoded_audio_tail(video_path: Path, expected_duration: float, work_dir: Path) -> Dict[str, Any]:
    """
    Phase 2.15.2 decoded audio tail & full-decode QA check.
    Works without requiring standalone `ffprobe`.
    """
    cfg = resolve_engine_config()
    v_path = Path(video_path)
    w_dir = Path(work_dir)
    w_dir.mkdir(parents=True, exist_ok=True)

    full_ok = full_decode_ok(v_path, cfg.ffmpeg)
    decoded_wav = w_dir / f"{v_path.stem}_qa_audio.wav"
    tail_rms: Dict[str, float] = {}
    fade_rms = -120.0
    audio_duration = 0.0

    try:
        run_checked(
            [
                cfg.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(v_path), "-map", "0:a:0", "-vn",
                "-ac", "2", "-ar", str(cfg.sample_rate),
                "-c:a", "pcm_s16le", str(decoded_wav),
            ],
            f"Decode audio for QA {v_path.name}",
        )
        with wave.open(str(decoded_wav), "rb") as wf:
            audio_duration = wf.getnframes() / float(wf.getframerate() or cfg.sample_rate)

        dur = max(expected_duration, audio_duration, 1.0)
        if dur >= 4.0:
            windows = [(dur - 4.0, dur - 3.0), (dur - 3.0, dur - 2.0), (dur - 2.0, dur - 1.0)]
            tail_rms = {f"{int(a)}-{int(b)}s": round(pcm_rms_dbfs(decoded_wav, a, b), 2) for a, b in windows}
        fade_rms = round(pcm_rms_dbfs(decoded_wav, max(0.0, dur - 1.0), dur), 2)
    except Exception as exc:
        LOGGER.warning("Audio tail decode QA skipped for %s: %s", v_path.name, exc)
    finally:
        decoded_wav.unlink(missing_ok=True)

    audible_tail = bool(tail_rms) and all(v >= cfg.tail_audible_floor_dbfs for v in tail_rms.values())
    return {
        "full_decode_ok": full_ok,
        "decoded_audio_duration": round(audio_duration, 2),
        "decoded_tail_rms_dbfs": tail_rms,
        "decoded_fade_rms_dbfs": fade_rms,
        "audible_pre_fade_tail": audible_tail,
    }


def _ensure_min_scenes(
    scenes: List[Dict[str, Any]],
    min_scenes: int,
    project_title: str,
) -> List[Dict[str, Any]]:
    """Expand/split multi-sentence scenes cleanly so Shorts have >=10 scenes and Videos have >=25 scenes."""
    import re
    out = [dict(s) for s in scenes] if scenes else [{"title": project_title, "narration": project_title}]
    formats = ("hero_stat", "myth_vs_reality", "pipeline_flow", "timeline_roadmap", "kinetic_quote", "split_comparison")
    safety = 0
    while len(out) < min_scenes and safety < 60:
        safety += 1
        # Split the longest narration scene in half at sentence/word boundary
        idx = max(range(len(out)), key=lambda i: len(str(out[i].get("narration") or "")))
        src = out[idx]
        text = str(src.get("narration") or src.get("title") or project_title).strip()
        sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
        if len(sents) >= 2:
            mid = len(sents) // 2
            part1, part2 = " ".join(sents[:mid]), " ".join(sents[mid:])
        else:
            words = text.split()
            if len(words) >= 6:
                mid = len(words) // 2
                part1, part2 = " ".join(words[:mid]), " ".join(words[mid:])
            else:
                part1 = text
                part2 = f"{src.get('title') or project_title} — key insight for UiPath Community AJIET."

        s1 = dict(src)
        s1["narration"] = part1
        s2 = dict(src)
        s2["scene_id"] = None
        s2["title"] = f"{src.get('title') or project_title} (Part 2)" if "(Part" not in str(src.get("title") or "") else str(src.get("title"))
        s2["narration"] = part2
        s2["visual_format"] = formats[(idx + safety) % len(formats)]
        out[idx:idx + 1] = [s1, s2]

    for i, s in enumerate(out):
        s["scene_id"] = f"scene_{i + 1:02d}"
        s["scene_number"] = i + 1
    return out


def render_cinematic_project(
    project_id: str,
    script_data: Dict[str, Any],
    output_dir: str | Path,
    tts_engine: Any = None,
) -> Dict[str, str]:
    """
    Renders a full 16:9 Master + 9:16 Reel + SRT/ASS + Chapters + Manifest using
    `autonomia_media_engine`'s cinematic zoompan renderer and Phase 2.15.2 sidechain mixer.
    """
    import json
    from datetime import datetime
    from backend.app.media.subtitle_generator import SubtitleGenerator
    from backend.app.media.tts_engine import TTSEngine

    out_dir = Path(output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    run_dir = out_dir / ".ame_work"
    for sub in ("audio", "voice_tracks", "shot_clips", "image_beats", "text_layers", "reports", "visual_review"):
        (run_dir / sub).mkdir(parents=True, exist_ok=True)
    (out_dir / "audio").mkdir(parents=True, exist_ok=True)

    tts = tts_engine or TTSEngine()
    raw_title = script_data.get("title") or "UiPath Studio Masterclass"
    if isinstance(raw_title, dict):
        project_title = str(raw_title.get("main") or raw_title.get("thumbnail") or "UiPath Studio Masterclass")
    else:
        project_title = str(raw_title)
    raw_scenes = script_data.get("scenes", []) or [{"title": project_title, "narration": project_title}]
    is_short = any(k in project_title.lower() for k in ("short", "reel", "60s")) or (
        len(raw_scenes) <= 12 and any(k in str(script_data).lower() for k in ("yt short", "youtube short", "instagram reel"))
    )
    min_required_scenes = 10 if is_short else 25
    raw_scenes = _ensure_min_scenes(raw_scenes, min_required_scenes, project_title)
    tts_speed = 1.20 if is_short else 1.04

    # 1. Synthesize voiceovers and measure exact durations
    structured_scenes: List[Dict[str, Any]] = []
    voice_tracks: List[VoiceTrack] = []
    cursor = 0.0
    for idx, sc in enumerate(raw_scenes):
        sc_copy = dict(sc)
        scene_id = sc_copy.get("scene_id") or f"scene_{idx + 1:02d}"
        narration_text = str(sc_copy.get("narration") or sc_copy.get("title") or project_title).strip()
        audio_file = out_dir / "audio" / f"{scene_id}.wav"
        pacing = str(sc_copy.get("pacing") or "").lower()
        scene_speed = 1.20 if (is_short or pacing == "fast") else (0.96 if pacing == "slow" else tts_speed)
        tts.synthesize_speech(narration_text, audio_file, speed=scene_speed)

        with wave.open(str(audio_file), "rb") as wf:
            voice_dur = wf.getnframes() / float(wf.getframerate() or 24000)

        min_slot = 2.6 if is_short else 5.0
        pad = 0.25 if is_short else 0.75
        slot_dur = round(max(voice_dur + pad, min_slot), 3)
        start = round(cursor, 3)
        end = round(cursor + slot_dur, 3)
        cursor = end

        sc_copy["scene_id"] = scene_id
        sc_copy["scene_number"] = idx + 1
        sc_copy["duration"] = slot_dur
        sc_copy["start_timestamp"] = start
        sc_copy["end_timestamp"] = end
        sc_copy["voiceover_asset"] = str(audio_file)
        sc_copy["expected_narration"] = narration_text
        sc_copy["visual_description"] = sc_copy.get("chapter", sc_copy.get("title", ""))
        sc_copy.setdefault("generation_history", [{"action": "cinematic_media_engine", "timestamp": datetime.utcnow().isoformat()}])
        structured_scenes.append(sc_copy)

        voice_tracks.append(VoiceTrack(shot_id=scene_id, path=audio_file, start=start + 0.08, duration=voice_dur, text=narration_text))

    # Enforce duration contracts: Short <= 60s max, Full Video >= 300s (5 mins) min
    total_duration = round(cursor, 3)
    if is_short and total_duration > 59.0:
        scale = 58.0 / total_duration
        cursor = 0.0
        for idx, sc_copy in enumerate(structured_scenes):
            new_dur = round(max(2.2, sc_copy["duration"] * scale), 3)
            sc_copy["start_timestamp"] = round(cursor, 3)
            sc_copy["end_timestamp"] = round(cursor + new_dur, 3)
            sc_copy["duration"] = new_dur
            vt = voice_tracks[idx]
            voice_tracks[idx] = VoiceTrack(vt.shot_id, vt.path, sc_copy["start_timestamp"] + 0.05, min(vt.duration, new_dur - 0.1), vt.text)
            cursor = sc_copy["end_timestamp"]
        total_duration = round(cursor, 3)
    elif not is_short and total_duration < 300.0:
        extra_per_scene = (302.0 - total_duration) / len(structured_scenes)
        cursor = 0.0
        for idx, sc_copy in enumerate(structured_scenes):
            new_dur = round(sc_copy["duration"] + extra_per_scene, 3)
            sc_copy["start_timestamp"] = round(cursor, 3)
            sc_copy["end_timestamp"] = round(cursor + new_dur, 3)
            sc_copy["duration"] = new_dur
            vt = voice_tracks[idx]
            voice_tracks[idx] = VoiceTrack(vt.shot_id, vt.path, sc_copy["start_timestamp"] + 0.15, vt.duration, vt.text)
            cursor = sc_copy["end_timestamp"]
        total_duration = round(cursor, 3)
    cfg = resolve_engine_config(
        width=1920,
        height=1080,
        fps=24,
        fade_out_start_seconds=max(0.0, total_duration - 1.5),
    )
    custom_images = _render_custom_scene_images(project_title, structured_scenes, run_dir)
    specs, _ = script_to_scene_specs({"title": project_title, "scenes": structured_scenes}, custom_images=custom_images)

    # 2. Render cinematic 1080p visual master (zoompan + xfade)
    video_only = render_visual_master(specs, run_dir, cfg)

    # 3. Generate music + SFX + Phase 2.15.2 sidechain mix
    music_path = make_original_ambient_music(run_dir / "audio" / "original_ambient_music_bed.wav", total_duration, cfg.sample_rate)
    sfx = generate_scene_sfx(specs, run_dir, cfg.sample_rate, click_gain=cfg.click_gain, whoosh_gain=cfg.whoosh_gain)
    mixed_audio = out_dir / "full_narration.wav"
    mix_voice_music_sfx("autonomia", voice_tracks, music_path, sfx, mixed_audio, total_duration, cfg)

    # 4. Generate subtitles & chapters
    sub_gen = SubtitleGenerator()
    srt_path = out_dir / "subtitles.srt"
    ass_path = out_dir / "subtitles.ass"
    chapters_path = out_dir / "chapters.txt"
    sub_gen.generate_srt(structured_scenes, srt_path)
    sub_gen.generate_ass(structured_scenes, ass_path)
    chapters_lines = []
    for sc in structured_scenes:
        mins, secs = divmod(int(sc["start_timestamp"]), 60)
        chapters_lines.append(f"{mins:02d}:{secs:02d} {sc.get('chapter') or sc.get('title') or sc['scene_id']}")
    chapters_path.write_text("\n".join(chapters_lines), encoding="utf-8")

    # 5. Mux 16:9 Master (with -14 LUFS loudness normalization + cute AURI corner mascot) + 9:16 Vertical Reel
    master_mp4 = out_dir / "master_16x9.mp4"
    auri_gif = BASE_DIR / "frontend" / "public" / "assets" / "sprites" / "auri" / "orbi_waving.gif"
    if auri_gif.is_file():
        run_checked([
            cfg.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(video_only), "-i", str(mixed_audio),
            "-ignore_loop", "0", "-i", str(auri_gif),
            "-filter_complex",
            "[2:v]scale=116:116:flags=neighbor[auri];[0:v][auri]overlay=W-w-28:H-h-24:shortest=1[outv]",
            "-map", "[outv]", "-map", "1:a:0",
            "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a", "aac", "-b:a", "256k", "-ar", str(cfg.sample_rate), "-ac", "2",
            "-t", str(total_duration), "-movflags", "+faststart", str(master_mp4),
        ], "Mux cinematic 16:9 master with AURI mascot")
    else:
        run_checked([
            cfg.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(video_only), "-i", str(mixed_audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a", "aac", "-b:a", "256k", "-ar", str(cfg.sample_rate), "-ac", "2",
            "-t", str(total_duration), "-movflags", "+faststart", str(master_mp4),
        ], "Mux cinematic 16:9 master")

    reel_mp4 = out_dir / "reel_9x16.mp4"
    # Native 1080x1920 vertical recomposition (Section 13: never center-crop 16:9!)
    reel_images = _render_custom_scene_images(project_title, structured_scenes, run_dir, width=1080, height=1920)
    if reel_images:
        reel_cfg = resolve_engine_config(
            width=1080,
            height=1920,
            fps=24,
            fade_out_start_seconds=max(0.0, total_duration - 1.5),
        )
        reel_specs, _ = script_to_scene_specs({"title": project_title, "scenes": structured_scenes}, custom_images=reel_images)
        reel_run = run_dir / "reel_work"
        for sub in ("shot_clips", "image_beats", "text_layers"):
            (reel_run / sub).mkdir(parents=True, exist_ok=True)
        reel_video_only = render_visual_master(reel_specs, reel_run, reel_cfg)
        run_checked([
            cfg.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(reel_video_only), "-i", str(mixed_audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a", "aac", "-b:a", "256k", "-ar", str(cfg.sample_rate), "-ac", "2",
            "-t", str(total_duration), "-movflags", "+faststart", str(reel_mp4),
        ], "Mux native 9:16 vertical reel")
    else:
        run_checked([
            cfg.ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(master_mp4),
            "-vf", "crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=1080:1920",
            "-c:v", "libx264", "-preset", "fast", "-crf", "22", "-c:a", "copy",
            "-movflags", "+faststart", str(reel_mp4),
        ], "Render 9:16 vertical reel fallback")

    # 6. Write Production Manifest (with 5-pillar Creative & Release Gate metadata)
    manifest = {
        "project_id": project_id,
        "title": project_title,
        "engine": "autonomia_media_engine_1.0",
        "target_platform": "youtube_and_instagram",
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat(),
        "status": "draft",
        "total_duration": total_duration,
        "creative_plan": [
            {
                "scene_id": s.get("scene_id"),
                "chapter": s.get("chapter"),
                "visual_format": s.get("visual_format"),
                "emotion": s.get("emotion"),
                "pacing": s.get("pacing"),
                "camera_motion": s.get("camera_motion"),
                "transition_out": s.get("transition_out"),
            }
            for s in structured_scenes
        ],
        "release_gate": {
            "gate_label": "Ready for Manual Upload",
            "human_approval_required": True,
            "pillars": [
                "technical_validation",
                "visual_quality_validation",
                "audio_quality_validation",
                "narrative_pacing_validation",
                "human_ceo_approval",
            ],
        },
        "scenes": structured_scenes,
        "assembled_master_path": str(master_mp4),
        "assembled_reel_path": str(reel_mp4),
        "repair_attempts": 0,
        "quality_score": 0.0,
        "defects": [],
    }
    (out_dir / "production_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    shutil.rmtree(run_dir, ignore_errors=True)

    return {
        "master_16x9": f"/media/{project_id}/master_16x9.mp4",
        "reel_9x16": f"/media/{project_id}/reel_9x16.mp4",
        "subtitles": f"/media/{project_id}/subtitles.srt",
        "subtitles_ass": f"/media/{project_id}/subtitles.ass",
        "chapters": f"/media/{project_id}/chapters.txt",
        "narration_audio": f"/media/{project_id}/full_narration.wav",
        "manifest": f"/media/{project_id}/production_manifest.json",
    }


__all__ = [
    "EngineConfig",
    "RenderRequest",
    "SFXEvent",
    "SceneSpec",
    "VoiceTrack",
    "generate_scene_sfx",
    "kokoro_runtime_available",
    "make_original_ambient_music",
    "mix_voice_music_sfx",
    "pcm_rms_dbfs",
    "render_contact_sheet",
    "render_visual_master",
    "resolve_engine_config",
    "resolve_ffmpeg_exe",
    "script_to_scene_specs",
    "validate_decoded_audio_tail",
    "write_srt",
]
