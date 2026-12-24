"""
Builds reusable 10-second constant Intro & Outro bumper MP4s starring Otto:
  - data/bumpers/intro_otto_10s.mp4
  - data/bumpers/outro_otto_10s.mp4

Specs: 1920x1080, 30 FPS, H.264 yuv420p (tv range), AAC 48 kHz stereo, -16 LUFS.
Includes cheerful original synthesized intro/outro music stings (NumPy).
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import wave

import numpy as np

REPO_ROOT = Path("/home/arjun/Desktop/UiPathAJIET")
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.app.config import FFMPEG_PATH

BUMPERS_DIR = REPO_ROOT / "data" / "bumpers"
LOGO_PATH = BUMPERS_DIR / "assets" / "uipath_community_ajiet_transparent.png"
SCRIPT_PATH = REPO_ROOT / "backend" / "app" / "media" / "otto_bumpers.mjs"
NODE_BIN = shutil.which("node") or "node"
SR = 48000
DUR = 10.0


def _synth_note(freq: float, start: float, dur: float, sr: int, amp: float = 0.2, bright: bool = True) -> tuple[int, np.ndarray]:
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float32) / sr
    attack = np.minimum(1.0, t / 0.018)
    decay = np.exp(-3.4 * t)
    env = attack * decay
    sig = np.sin(2 * np.pi * freq * t)
    if bright:
        sig += 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-5.0 * t)
        sig += 0.14 * np.sin(2 * np.pi * freq * 3.0 * t) * np.exp(-8.0 * t)
    return int(start * sr), (sig * env * amp).astype(np.float32)


def _write_stereo_wav(path: Path, mono: np.ndarray, sr: int = SR) -> None:
    # Subtle stereo width via tiny 12ms micro-shift
    shift = int(0.012 * sr)
    left = np.clip(mono, -0.98, 0.98)
    right = np.concatenate([np.zeros(shift, dtype=np.float32), left[:-shift]])
    inter = np.stack([left, right], axis=1).reshape(-1)
    pcm = (inter * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def generate_intro_sting(out_wav: Path) -> None:
    n = int(DUR * SR)
    t = np.arange(n, dtype=np.float32) / SR
    mix = np.zeros(n, dtype=np.float32)

    # Warm airy C-major pad swell underneath
    for f in (261.63, 329.63, 392.00, 493.88):
        pad_env = np.minimum(1.0, t / 0.8) * np.clip((DUR - t) / 1.4, 0.0, 1.0)
        mix += 0.045 * np.sin(2 * np.pi * f * t) * pad_env

    # Cheerful upbeat rising arpeggio + joyful landing chime
    melody = [
        (523.25, 0.15, 0.55), (659.25, 0.35, 0.55), (783.99, 0.55, 0.65),
        (1046.50, 0.85, 0.95),  # Otto pops in!
        (783.99, 1.40, 0.55), (880.00, 1.65, 0.55), (1046.50, 1.95, 1.25),
        (659.25, 3.10, 0.80), (783.99, 3.55, 0.80), (987.77, 4.00, 0.85),
        (1046.50, 4.55, 1.80),
        (783.99, 6.20, 1.00), (659.25, 6.80, 1.00), (523.25, 7.50, 2.20),
    ]
    for freq, st, d in melody:
        idx, chunk = _synth_note(freq, st, d, SR, amp=0.14)
        end = min(n, idx + len(chunk))
        mix[idx:end] += chunk[: end - idx]

    # Soft final fade
    fade = np.clip((DUR - t) / 0.9, 0.0, 1.0)
    _write_stereo_wav(out_wav, mix * fade * 0.85)


def generate_outro_sting(out_wav: Path) -> None:
    n = int(DUR * SR)
    t = np.arange(n, dtype=np.float32) / SR
    mix = np.zeros(n, dtype=np.float32)

    # Warm uplifting Fmaj7 -> G6 -> Cmaj9 pad resolution
    chords = [
        (0.0, 3.5, (174.61, 220.00, 261.63, 329.63)),
        (3.2, 3.5, (196.00, 246.94, 293.66, 392.00)),
        (6.4, 3.6, (261.63, 329.63, 392.00, 493.88)),
    ]
    for st, d, freqs in chords:
        mask = (t >= st) & (t < st + d)
        lt = t[mask] - st
        env = np.minimum(1.0, lt / 0.5) * np.clip((d - lt) / 0.7, 0.0, 1.0)
        for f in freqs:
            mix[mask] += 0.05 * np.sin(2 * np.pi * f * t[mask]) * env

    # Gentle sparkle notes + bright subscribe bell chime right at t=4.6s!
    notes = [
        (659.25, 0.25, 0.8), (783.99, 0.75, 0.8), (880.00, 1.25, 0.9),
        (783.99, 2.20, 1.0), (659.25, 2.80, 1.0),
        (1046.50, 4.60, 1.2), (1318.51, 4.72, 1.4),  # Subscribe bell sparkle!
        (783.99, 6.20, 1.1), (659.25, 6.85, 1.2), (523.25, 7.60, 2.2),
    ]
    for freq, st, d in notes:
        idx, chunk = _synth_note(freq, st, d, SR, amp=0.14)
        end = min(n, idx + len(chunk))
        mix[idx:end] += chunk[: end - idx]

    fade = np.clip((DUR - t) / 1.1, 0.0, 1.0)
    _write_stereo_wav(out_wav, mix * fade * 0.85)


def build_one(mode: str, audio_fn, out_mp4: Path, preview_times: list[float]) -> None:
    tmp = BUMPERS_DIR / f"_tmp_{mode}"
    tmp.mkdir(parents=True, exist_ok=True)
    silent = tmp / f"{mode}_silent.mp4"
    wav_p = tmp / f"{mode}.wav"
    cfg_p = tmp / f"{mode}_cfg.json"

    print(f"[{mode}] Rendering 10s 30fps animated Otto frames...")
    cfg_p.write_text(json.dumps({
        "mode": mode,
        "outMp4": str(silent),
        "ffmpegBin": FFMPEG_PATH,
        "logoPath": str(LOGO_PATH),
        "durationSec": DUR,
        "fps": 30,
    }, indent=2), encoding="utf-8")
    subprocess.run([NODE_BIN, str(SCRIPT_PATH), str(cfg_p)], check=True)

    print(f"[{mode}] Synthesizing 10s cheerful audio sting & mastering (-16 LUFS)...")
    audio_fn(wav_p)
    subprocess.run([
        FFMPEG_PATH, "-y",
        "-i", str(silent),
        "-i", str(wav_p),
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart", "-shortest", str(out_mp4),
    ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    # Extract inspection frames
    ev = BUMPERS_DIR / "previews"
    ev.mkdir(parents=True, exist_ok=True)
    for ts in preview_times:
        out_png = ev / f"{mode}_{ts:.1f}s.png"
        subprocess.run([
            FFMPEG_PATH, "-y", "-ss", f"{ts:.2f}", "-i", str(out_mp4),
            "-frames:v", "1", "-q:v", "2", str(out_png),
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    shutil.rmtree(tmp, ignore_errors=True)
    print(f"OK {out_mp4} ({round(out_mp4.stat().st_size / (1024 * 1024), 2)} MB)")


def main() -> None:
    BUMPERS_DIR.mkdir(parents=True, exist_ok=True)
    build_one("intro", generate_intro_sting, BUMPERS_DIR / "intro_otto_10s.mp4", [1.0, 2.8, 5.0])
    build_one("outro", generate_outro_sting, BUMPERS_DIR / "outro_otto_10s.mp4", [2.2, 5.0, 7.6])


if __name__ == "__main__":
    main()
