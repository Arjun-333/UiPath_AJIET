"""
Genuine Software Demonstration Capture & Recording Registry for Project Autonomia.
Strictly distinguishes real software recordings from conceptual illustrations.
- Supports validating & attaching user-supplied screen recordings (.mp4/.webm/.mov).
- Detects whether native UiPath Studio Desktop is installed on the host.
- Never fabricates simulated HTML portals disguised as real UiPath Studio runs.
"""

from datetime import datetime, timezone
from pathlib import Path
import re
import shutil
import subprocess
from typing import Any, Dict, Optional

import imageio_ffmpeg

from backend.app.config import FFMPEG_PATH
from backend.app.media.screenshot_demo import (
    PROVENANCE_CONCEPTUAL,
    PROVENANCE_REAL_RECORDING,
    PROVENANCE_SCREENSHOT_ANNOTATED,
)


def resolve_scene_provenance(scene: Dict[str, Any]) -> str:
    """Returns canonical 3-tier provenance label for any scene dict."""
    if scene.get("demo_video_path") and Path(str(scene["demo_video_path"])).exists():
        return PROVENANCE_REAL_RECORDING
    shots = scene.get("screenshots") or []
    if shots:
        return PROVENANCE_SCREENSHOT_ANNOTATED
    return PROVENANCE_CONCEPTUAL


def detect_uipath_studio_available() -> Dict[str, Any]:
    """Checks honestly whether native UiPath Studio Desktop is installed on this host."""
    exe = shutil.which("uipath") or shutil.which("uipath-studio") or shutil.which("UiPath.Studio")
    return {
        "available": bool(exe),
        "executable": exe,
        "reason": None if exe else (
            "UiPath Studio Desktop is not installed on this Linux host. "
            "Record genuine UiPath Studio/Orchestrator demonstrations on a licensed Windows machine "
            "and upload them via POST /api/projects/{project_id}/demo/upload."
        ),
    }


def probe_video_recording(file_path: Path) -> Dict[str, Any]:
    """Probes an uploaded or captured screen recording using FFmpeg."""
    if not file_path.exists() or file_path.stat().st_size < 1000:
        raise ValueError(f"Recording file missing or empty: {file_path}")
    ffmpeg_exe = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()
    res = subprocess.run([ffmpeg_exe, "-i", str(file_path), "-hide_banner"], stderr=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    out = res.stderr
    if "Video:" not in out:
        raise ValueError("Uploaded file does not contain a valid video stream.")
    dur_m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", out)
    duration = (float(dur_m.group(1)) * 3600 + float(dur_m.group(2)) * 60 + float(dur_m.group(3))) if dur_m else 0.0
    dim_m = re.search(r"Video:.*?(\d{3,4})x(\d{3,4})", out)
    width = int(dim_m.group(1)) if dim_m else 0
    height = int(dim_m.group(2)) if dim_m else 0
    return {
        "path": str(file_path),
        "duration_seconds": round(duration, 2),
        "width": width,
        "height": height,
        "size_bytes": file_path.stat().st_size,
    }


def register_user_recording(
    project_dir: Path,
    scene_id: str,
    raw_bytes: bytes,
    filename: str,
    description: str = "",
) -> Dict[str, Any]:
    """Saves, validates, and registers a genuine user-supplied screen recording for a scene."""
    ext = Path(filename or "demo.mp4").suffix.lower()
    if ext not in (".mp4", ".webm", ".mov", ".mkv"):
        raise ValueError("Unsupported recording format. Allowed: .mp4, .webm, .mov, .mkv")
    if not raw_bytes or len(raw_bytes) < 1000:
        raise ValueError("Recording payload is empty or too small.")

    demos_dir = project_dir / "demos"
    demos_dir.mkdir(parents=True, exist_ok=True)
    safe_scene = re.sub(r"[^A-Za-z0-9_-]+", "_", scene_id).strip("_") or "scene_demo"
    dest = demos_dir / f"{safe_scene}{ext}"
    dest.write_bytes(raw_bytes)

    try:
        meta = probe_video_recording(dest)
    except Exception:
        dest.unlink(missing_ok=True)
        raise

    return {
        "scene_id": scene_id,
        "status": "user_supplied",
        "source": "user_uploaded_recording",
        "description": description or f"User-supplied recording for {scene_id}",
        "recorded_at": datetime.now(timezone.utc).isoformat(),
        **meta,
    }
