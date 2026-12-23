"""
100% Free Procedural Ambient Audio & Transition Cue Generator for Project Autonomia.
Vectorized with NumPy so even 8–10 minute ambient beds synthesize in milliseconds.
"""

from pathlib import Path
from typing import List
import wave

import numpy as np


def generate_ambient_bed(
    duration_seconds: float,
    output_path: str | Path,
    sample_rate: int = 24000,
) -> Path:
    """
    Generates a warm, subtle ambient synth pad chord progression (Cmaj7 -> Am7 -> Fmaj7 -> G6)
    with smooth envelope shaping so it sits cleanly underneath voiceover narration.
    """
    out_p = Path(output_path)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    dur = max(float(duration_seconds), 2.0)
    num_samples = int(sample_rate * dur)

    t = np.arange(num_samples, dtype=np.float32) / float(sample_rate)
    chord_len = 8.0
    chords: List[List[float]] = [
        [130.81, 164.81, 196.00, 246.94],  # Cmaj7
        [110.00, 130.81, 164.81, 196.00],  # Am7
        [87.31,  130.81, 164.81, 220.00],  # Fmaj7
        [98.00,  146.83, 196.00, 246.94],  # G6
    ]

    chord_idx = (t / chord_len).astype(np.int32) % len(chords)
    local_t = np.mod(t, chord_len)

    # Smooth crossfade envelope within each chord
    chord_env = np.ones(num_samples, dtype=np.float32)
    rise_mask = local_t < 0.6
    fall_mask = local_t > (chord_len - 0.6)
    chord_env[rise_mask] = local_t[rise_mask] / 0.6
    chord_env[fall_mask] = (chord_len - local_t[fall_mask]) / 0.6

    # Global fade in/out
    fade_samples = min(int(sample_rate * 2.0), num_samples // 4)
    global_env = np.ones(num_samples, dtype=np.float32)
    if fade_samples > 0:
        ramp = np.linspace(0.0, 1.0, fade_samples, dtype=np.float32)
        global_env[:fade_samples] = ramp
        global_env[-fade_samples:] = ramp[::-1]

    # Gentle LFO shimmer
    lfo = 0.85 + 0.15 * np.sin(2.0 * np.pi * 0.25 * t)

    signal = np.zeros(num_samples, dtype=np.float32)
    for c_idx, freqs in enumerate(chords):
        mask = chord_idx == c_idx
        if not np.any(mask):
            continue
        tc = t[mask]
        chord_sig = np.zeros(tc.shape[0], dtype=np.float32)
        for idx_f, f in enumerate(freqs):
            detune = 1.0 + (0.0025 if idx_f % 2 == 0 else -0.0025)
            chord_sig += np.sin(2.0 * np.pi * f * tc)
            chord_sig += 0.35 * np.sin(2.0 * np.pi * (f * detune) * tc)
        signal[mask] = chord_sig / (len(freqs) * 1.35)

    # Keep subtle (-26 dB range before sidechain ducking)
    pcm = np.clip(signal * chord_env * global_env * lfo * 0.14, -1.0, 1.0)
    pcm_i16 = (pcm * 32767.0).astype("<i2")

    with wave.open(str(out_p), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_i16.tobytes())

    return out_p


def generate_transition_sfx(
    output_path: str | Path,
    sfx_type: str = "chime",
    duration_seconds: float = 0.45,
    sample_rate: int = 24000,
) -> Path:
    """Generates a subtle, non-distracting intro chime or scene transition whoosh."""
    out_p = Path(output_path)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    dur = max(0.15, float(duration_seconds))
    n = int(sample_rate * dur)
    t = np.arange(n, dtype=np.float32) / float(sample_rate)

    if sfx_type == "whoosh":
        rng = np.random.default_rng(42)
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        # Soft low-pass smoothing via moving average
        kernel = np.ones(18, dtype=np.float32) / 18.0
        filtered = np.convolve(noise, kernel, mode="same")
        env = np.sin(np.pi * (t / dur)) ** 2
        sig = filtered * env * 0.18
    else:
        # Warm dual-harmonic soft chime
        env = np.exp(-6.5 * t) * np.minimum(1.0, t / 0.015)
        sig = (0.65 * np.sin(2.0 * np.pi * 523.25 * t) + 0.35 * np.sin(2.0 * np.pi * 783.99 * t)) * env * 0.22

    pcm_i16 = (np.clip(sig, -1.0, 1.0) * 32767.0).astype("<i2")
    with wave.open(str(out_p), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_i16.tobytes())
    return out_p


def mix_sfx_cues_into_bed(
    bed_wav_path: str | Path,
    scene_start_times: List[float],
    output_path: str | Path,
    sfx_gain_db: float = -24.0,
) -> Path:
    """
    Mixes subtle, restrained transition SFX (~-24 dBFS peak) into an existing ambient bed WAV:
    - Soft chime at intro (0.05s) and final scene start
    - Soft filtered whoosh at intermediate scene boundaries
    Uses vectorized NumPy with zero extra FFmpeg inputs or EOF risk.
    """
    bed_p = Path(bed_wav_path)
    out_p = Path(output_path)
    with wave.open(str(bed_p), "rb") as wf:
        sr = wf.getframerate()
        nch = wf.getnchannels()
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    if nch > 1:
        raw = raw.reshape(-1, nch).mean(axis=1)

    total_n = raw.shape[0]
    amp = 10.0 ** (float(sfx_gain_db) / 20.0)  # -24 dBFS ≈ 0.063 linear peak

    def _make_cue(kind: str, dur: float = 0.45) -> np.ndarray:
        n = int(sr * dur)
        t = np.arange(n, dtype=np.float32) / float(sr)
        if kind == "whoosh":
            rng = np.random.default_rng(7)
            noise = rng.normal(0.0, 1.0, n).astype(np.float32)
            filtered = np.convolve(noise, np.ones(22, dtype=np.float32) / 22.0, mode="same")
            env = np.sin(np.pi * (t / dur)) ** 2
            sig = filtered * env
        else:
            env = np.exp(-6.5 * t) * np.minimum(1.0, t / 0.015)
            sig = 0.65 * np.sin(2.0 * np.pi * 523.25 * t) + 0.35 * np.sin(2.0 * np.pi * 783.99 * t)
            sig = sig * env
        pk = max(1e-6, float(np.max(np.abs(sig))))
        return (sig / pk) * amp

    chime = _make_cue("chime", 0.50)
    whoosh = _make_cue("whoosh", 0.42)
    times = sorted(float(ts) for ts in (scene_start_times or []) if float(ts) >= 0.0)
    for i, ts in enumerate(times):
        cue = chime if (i == 0 or i == len(times) - 1) else whoosh
        start_idx = max(0, int((ts + (0.05 if i == 0 else -0.10)) * sr))
        end_idx = min(total_n, start_idx + cue.shape[0])
        if end_idx > start_idx:
            raw[start_idx:end_idx] += cue[: end_idx - start_idx]

    pcm_i16 = (np.clip(raw, -1.0, 1.0) * 32767.0).astype("<i2")
    with wave.open(str(out_p), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm_i16.tobytes())
    return out_p
