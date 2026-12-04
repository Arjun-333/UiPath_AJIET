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
from autonomia_media_engine.audio.generator import generate_scene_sfx, make_original_ambient_music
from autonomia_media_engine.audio.mixer import mix_voice_music_sfx, pcm_rms_dbfs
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


def script_to_scene_specs(
    script_data: Dict[str, Any],
    default_scene_seconds: float = 8.0,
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

        is_ui_shot = idx == len(raw_scenes) - 2 and _PRODUCT_UI_PATH.is_file()
        if is_ui_shot:
            img = _PRODUCT_UI_PATH
        elif _DEFAULT_STILLS:
            img = _DEFAULT_STILLS[idx % len(_DEFAULT_STILLS)]
        else:
            raise FileNotFoundError("No bundled cinematic stills found in autonomia_media_engine")

        spec = SceneSpec(
            shot_id=shot_id,
            start=start,
            end=end,
            images=(img,),
            title=(line1[:36], line2[:36]),
            support=str(sc.get("visual_description") or sc.get("chapter") or "UiPath Community AJIET")[:70],
            label=f"STEP {idx + 1:02d}",
            motions=(motions_cycle[idx % len(motions_cycle)],),
            transition_out="fade" if idx < len(raw_scenes) - 1 else None,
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
