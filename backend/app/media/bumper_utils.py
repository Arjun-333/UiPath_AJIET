"""
Reusable helper to attach the constant 10-second Otto Intro & Outro bumpers
to any generated body video (`1920x1080`, `30 fps`, AAC `48 kHz` stereo).
"""

from __future__ import annotations

from pathlib import Path
import subprocess
from typing import Optional

from backend.app.config import BASE_DIR, FFMPEG_PATH

BUMPERS_DIR = BASE_DIR / "data" / "bumpers"
DEFAULT_INTRO_MP4 = BUMPERS_DIR / "intro_otto_10s.mp4"
DEFAULT_OUTRO_MP4 = BUMPERS_DIR / "outro_otto_10s.mp4"


def attach_intro_outro(
    body_mp4: str | Path,
    output_mp4: str | Path,
    intro_mp4: Optional[str | Path] = None,
    outro_mp4: Optional[str | Path] = None,
) -> Path:
    """
    Concatenates `[intro] + [body] + [outro]` with normalized `1920x1080`, `30 fps`,
    `yuv420p` TV range, and `48 kHz` stereo audio via FFmpeg `concat` filter so
    timestamps remain completely gap-free with zero PTS jumps.
    """
    body_p = Path(body_mp4)
    out_p = Path(output_mp4)
    intro_p = Path(intro_mp4) if intro_mp4 else DEFAULT_INTRO_MP4
    outro_p = Path(outro_mp4) if outro_mp4 else DEFAULT_OUTRO_MP4

    segments = [p for p in (intro_p, body_p, outro_p) if p and p.exists()]
    if not body_p.exists():
        raise FileNotFoundError(f"Body video not found: {body_p}")
    if len(segments) == 1:
        raise FileNotFoundError("Neither intro nor outro bumper exists on disk yet.")

    cmd = [FFMPEG_PATH, "-y"]
    fc_parts = []
    concat_in = []
    for i, seg in enumerate(segments):
        cmd += ["-i", str(seg)]
        fc_parts.append(
            f"[{i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,"
            f"pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[v{i}];"
            f"[{i}:a]aresample=48000:async=1:first_pts=0,"
            f"aformat=sample_fmts=fltp:channel_layouts=stereo[a{i}];"
        )
        concat_in.append(f"[v{i}][a{i}]")

    fc = "".join(fc_parts) + f"{''.join(concat_in)}concat=n={len(segments)}:v=1:a=1[vout][aout]"
    out_p.parent.mkdir(parents=True, exist_ok=True)
    cmd += [
        "-filter_complex", fc,
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-r", "30",
        "-pix_fmt", "yuv420p", "-color_range", "tv",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart", str(out_p),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return out_p
