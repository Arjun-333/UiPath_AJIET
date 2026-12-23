"""
Neural TTS Engine for Project Autonomia.
Synthesizes natural human voiceovers using Edge Neural TTS with selectable
voices, technical pronunciation normalization, and word-boundary timestamps
for accurate subtitle synchronization.
By default, production synthesis FAILS loudly instead of silently substituting
a sine-wave beep (allow_fallback=False).
"""

import asyncio
import concurrent.futures
import logging
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
from typing import Any, Dict, List, Optional, Tuple
import wave

import imageio_ffmpeg
import numpy as np

LOGGER = logging.getLogger(__name__)

APPROVED_KOKORO_VOICES: Dict[str, str] = {
    "kokoro_af_bella": "af_bella",
    "kokoro_am_michael": "am_michael",
}

AVAILABLE_VOICES: List[Dict[str, Any]] = [
    # Next-generation warm/conversational Edge Neural voices (natural YouTube creator delivery)
    {"id": "en-US-AndrewMultilingualNeural", "label": "Andrew Multilingual (US Male — Warm & Natural, Recommended)", "backend": "edge_tts", "locale": "en-US", "gender": "male", "word_timestamps": True},
    {"id": "en-US-BrianMultilingualNeural", "label": "Brian Multilingual (US Male — Casual & Approachable)", "backend": "edge_tts", "locale": "en-US", "gender": "male", "word_timestamps": True},
    {"id": "en-US-AvaMultilingualNeural", "label": "Ava Multilingual (US Female — Expressive & Friendly)", "backend": "edge_tts", "locale": "en-US", "gender": "female", "word_timestamps": True},
    {"id": "en-US-EmmaNeural", "label": "Emma (US Female — Clear & Conversational)", "backend": "edge_tts", "locale": "en-US", "gender": "female", "word_timestamps": True},
    {"id": "en-IN-NeerjaExpressiveNeural", "label": "Neerja Expressive (IN Female — Warm & Friendly)", "backend": "edge_tts", "locale": "en-IN", "gender": "female", "word_timestamps": True},
    # Classic Edge Neural voices (retained for backward compatibility)
    {"id": "en-US-ChristopherNeural", "label": "Christopher (US Male — Classic Announcer)", "backend": "edge_tts", "locale": "en-US", "gender": "male", "word_timestamps": True},
    {"id": "en-US-GuyNeural", "label": "Guy (US Male — Edge Neural)", "backend": "edge_tts", "locale": "en-US", "gender": "male", "word_timestamps": True},
    {"id": "en-US-AriaNeural", "label": "Aria (US Female — Edge Neural)", "backend": "edge_tts", "locale": "en-US", "gender": "female", "word_timestamps": True},
    {"id": "en-IN-PrabhatNeural", "label": "Prabhat (IN Male — Edge Neural)", "backend": "edge_tts", "locale": "en-IN", "gender": "male", "word_timestamps": True},
    {"id": "en-IN-NeerjaNeural", "label": "Neerja (IN Female — Edge Neural)", "backend": "edge_tts", "locale": "en-IN", "gender": "female", "word_timestamps": True},
    # Phase 2.14 approved local Kokoro profiles (no single default forced)
    {"id": "kokoro_af_bella", "label": "Bella (Kokoro Local AI — Female)", "backend": "kokoro", "locale": "en-US", "gender": "female", "word_timestamps": False},
    {"id": "kokoro_am_michael", "label": "Michael (Kokoro Local AI — Male)", "backend": "kokoro", "locale": "en-US", "gender": "male", "word_timestamps": False},
]

DEFAULT_VOICE = "en-US-AndrewMultilingualNeural"

# Subtle broadcast vocal-warmth mastering chain to soften hollow/metallic neural TTS tone
VOCAL_WARMTH_FILTER = (
    "highpass=f=75,"
    "equalizer=f=185:width_type=o:width=1.2:g=2.2,"
    "equalizer=f=3600:width_type=o:width=1.4:g=-1.8,"
    "highshelf=f=7500:g=1.4,"
    "acompressor=threshold=-20dB:ratio=2.4:attack=18:release=140:makeup=1.5dB"
)


def apply_vocal_warmth_master(input_path: str | Path, output_path: str | Path, sample_rate: int = 48000) -> Path:
    """Applies gentle broadcast EQ + compression to make neural voiceovers sound warmer and less robotic."""
    from backend.app.config import FFMPEG_PATH
    ffmpeg_exe = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()
    inp = Path(input_path)
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            ffmpeg_exe, "-y", "-i", str(inp),
            "-af", VOCAL_WARMTH_FILTER,
            "-ar", str(sample_rate), "-ac", "2", str(out),
        ],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    return out


def detect_kokoro_available() -> Dict[str, Any]:
    """Reports honestly whether local Kokoro TTS runtime dependencies are importable in this Python env."""
    if not (3, 10) <= sys.version_info[:2] < (3, 13):
        return {
            "available": False,
            "approved_voices": sorted(APPROVED_KOKORO_VOICES.keys()),
            "reason": f"Kokoro requires Python 3.10–3.12; active interpreter is {sys.version.split()[0]}.",
        }
    missing = []
    for mod in ("espeakng_loader", "kokoro", "phonemizer"):
        try:
            __import__(mod)
        except ImportError:
            missing.append(mod)
    if missing:
        return {
            "available": False,
            "approved_voices": sorted(APPROVED_KOKORO_VOICES.keys()),
            "missing": missing,
            "reason": f"Missing Kokoro dependencies in active venv: {', '.join(missing)}.",
        }
    return {
        "available": True,
        "approved_voices": sorted(APPROVED_KOKORO_VOICES.keys()),
        "missing": [],
        "reason": None,
    }

PRONUNCIATION_MAP: List[Tuple[str, str]] = [
    (r"\bAJIET\b", "A-J-I-E-T"),
    (r"\bREFramework\b", "R E Framework"),
    (r"\bXAML\b", "Zamel"),
    (r"\bRPA\b", "R P A"),
    (r"\bAPI\b", "A P I"),
    (r"\bAPIs\b", "A P eyes"),
    (r"\bOCR\b", "O C R"),
    (r"\bSQL\b", "S Q L"),
    (r"\bJSON\b", "Jay-son"),
    (r"\bLUFS\b", "L U F S"),
    (r"\bSLA\b", "S L A"),
    (r"\bPDFs\b", "P D Fs"),
    (r"\bPDF\b", "P D F"),
    (r"\bCSV\b", "C S V"),
    (r"\bCLI\b", "C L I"),
    (r"\bIDE\b", "I D E"),
    (r"\bXML\b", "X M L"),
    (r"\bHTML\b", "H T M L"),
    (r"\bCSS\b", "C S S"),
    (r"\bURLs\b", "U R Ls"),
    (r"\bURL\b", "U R L"),
    (r"\bUUID\b", "U U I D"),
    (r"\bHTTP\b", "H T T P"),
]


class TTSSynthesisError(RuntimeError):
    """Raised when neural speech synthesis fails and silent fallback is disallowed."""


def normalize_pronunciation(text: str) -> str:
    """Applies safe technical acronym/term pronunciation normalization for TTS."""
    out = (text or "").strip()
    for pattern, replacement in PRONUNCIATION_MAP:
        out = re.sub(pattern, replacement, out)
    return out


def align_word_timings_to_display_text(
    original_text: str,
    raw_timings: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Maps Edge TTS WordBoundary timings (which echo normalized pronunciation strings like
    'Jay-son' or 'C S V' and strip punctuation) back onto the original display words
    (e.g. 'JSON', 'CSV', 'API', 'SLA', preserving punctuation).
    """
    orig_words = [w for w in (original_text or "").split() if w.strip()]
    if not orig_words or not raw_timings:
        return list(raw_timings or [])

    out: List[Dict[str, Any]] = []
    idx = 0
    total_raw = len(raw_timings)
    for w in orig_words:
        if idx >= total_raw:
            break
        spoken_parts = normalize_pronunciation(w).split()
        span = max(1, len(spoken_parts))
        end_idx = min(total_raw, idx + span)
        first = raw_timings[idx]
        last = raw_timings[end_idx - 1]
        offset = float(first.get("offset_sec", 0.0))
        end_sec = float(last.get("offset_sec", offset)) + float(last.get("duration_sec", 0.08))
        out.append({
            "text": w,
            "offset_sec": round(offset, 3),
            "duration_sec": round(max(0.05, end_sec - offset), 3),
        })
        idx = end_idx
    return out


class TTSEngine:
    def __init__(
        self,
        voice: str = DEFAULT_VOICE,
        sample_rate: int = 24000,
        rate: str = "-2%",
        pitch: str = "+0Hz",
        allow_fallback: bool = False,
        timeout_seconds: float = 90.0,
    ):
        self.voice = voice or DEFAULT_VOICE
        self.sample_rate = sample_rate
        self.rate = rate
        self.pitch = pitch
        self.allow_fallback = allow_fallback
        self.timeout_seconds = timeout_seconds

    @staticmethod
    def list_voices() -> List[Dict[str, str]]:
        return list(AVAILABLE_VOICES)

    def synthesize_speech(
        self,
        text: str,
        output_path: str | Path,
        duration_seconds: float = None,
        allow_fallback: Optional[bool] = None,
    ) -> Path:
        """Backward-compatible entry point returning the generated audio Path."""
        out_p, _ = self.synthesize_speech_with_timings(
            text=text,
            output_path=output_path,
            duration_seconds=duration_seconds,
            allow_fallback=allow_fallback,
        )
        return out_p

    def synthesize_speech_with_timings(
        self,
        text: str,
        output_path: str | Path,
        duration_seconds: float = None,
        allow_fallback: Optional[bool] = None,
    ) -> Tuple[Path, List[Dict[str, Any]]]:
        """
        Synthesizes speech via Edge Neural TTS in an isolated event loop and returns
        (output_path, word_timings) where each timing has {text, offset_sec, duration_sec}.
        Raises TTSSynthesisError on failure unless allow_fallback=True.
        """
        out_p = Path(output_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        spoken_text = normalize_pronunciation(text)
        if not spoken_text:
            raise TTSSynthesisError("Cannot synthesize empty narration text.")

        use_fallback = self.allow_fallback if allow_fallback is None else allow_fallback

        def _run_in_isolated_thread() -> List[Dict[str, Any]]:
            new_loop = asyncio.new_event_loop()
            asyncio.set_event_loop(new_loop)
            try:
                return new_loop.run_until_complete(self._synthesize_edge_tts(spoken_text, out_p))
            finally:
                new_loop.close()

        try:
            if self.voice in APPROVED_KOKORO_VOICES or self.voice in APPROVED_KOKORO_VOICES.values():
                kokoro_voice = APPROVED_KOKORO_VOICES.get(self.voice, self.voice)
                self._synthesize_kokoro(spoken_text, kokoro_voice, out_p)
                word_timings: List[Dict[str, Any]] = []  # Kokoro does not emit native word-level timestamps
                if not out_p.exists() or out_p.stat().st_size < 1000:
                    raise TTSSynthesisError(f"Kokoro synthesized audio missing or too small: {out_p}")
                LOGGER.info("Synthesized local Kokoro audio with voice=%s -> %s", kokoro_voice, out_p.name)
                return out_p, word_timings

            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                future = executor.submit(_run_in_isolated_thread)
                word_timings = align_word_timings_to_display_text(text, future.result(timeout=self.timeout_seconds))
            if not out_p.exists() or out_p.stat().st_size < 1000:
                raise TTSSynthesisError(f"Synthesized audio file is missing or too small: {out_p}")
            LOGGER.info(
                "Synthesized neural audio with voice=%s (%d word timings) -> %s",
                self.voice, len(word_timings), out_p.name,
            )
            return out_p, word_timings
        except Exception as exc:
            if not use_fallback:
                raise TTSSynthesisError(
                    f"TTS synthesis failed for voice '{self.voice}': {exc}. "
                    "Silent sine-wave substitution is disabled for production renders."
                ) from exc
            LOGGER.warning("TTS synthesis failed (%s); explicit allow_fallback=True using local synthesizer.", exc)
            return self._fallback_local_synthesis(text, out_p, duration_seconds), []

    def _synthesize_kokoro(self, text: str, kokoro_voice: str, output_path: Path, speed: float = 0.98) -> float:
        """Local Kokoro TTS synthesis (adapted from Phase 2.14/2.15 autonomia_media_engine.audio.kokoro)."""
        info = detect_kokoro_available()
        if not info["available"]:
            raise RuntimeError(info["reason"] or "Kokoro TTS runtime is unavailable.")

        os.environ.setdefault("HF_HUB_OFFLINE", "1")
        os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
        import espeakng_loader
        espeakng_loader.make_library_available()
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path())
        EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        from kokoro import KPipeline

        pipeline = KPipeline(lang_code="a")
        arrays = []
        for _g, _p, audio_chunk in pipeline(text, voice=kokoro_voice, speed=speed):
            if hasattr(audio_chunk, "detach"):
                audio_chunk = audio_chunk.detach().cpu().numpy()
            vals = np.asarray(audio_chunk, dtype=np.float32).reshape(-1)
            if vals.size:
                arrays.append(vals)
        if not arrays:
            raise RuntimeError(f"Kokoro returned no audio chunks for voice '{kokoro_voice}'.")

        audio = np.concatenate(arrays)
        pcm = (np.clip(audio, -1.0, 1.0) * 32767.0).astype("<i2")
        with wave.open(str(output_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(self.sample_rate)
            wf.writeframes(pcm.tobytes())
        return len(audio) / float(self.sample_rate)

    async def _synthesize_edge_tts(self, text: str, output_path: Path) -> List[Dict[str, Any]]:
        import edge_tts

        temp_mp3 = output_path.with_suffix(".mp3")
        word_timings: List[Dict[str, Any]] = []

        communicate = edge_tts.Communicate(
            text, self.voice, rate=self.rate, pitch=self.pitch, boundary="WordBoundary"
        )
        with open(temp_mp3, "wb") as audio_file:
            async for chunk in communicate.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    audio_file.write(chunk["data"])
                elif ctype == "WordBoundary":
                    offset_ticks = float(chunk.get("offset", 0))
                    dur_ticks = float(chunk.get("duration", 0))
                    word_text = str(chunk.get("text") or "").strip()
                    if word_text:
                        word_timings.append({
                            "text": word_text,
                            "offset_sec": round(offset_ticks / 10_000_000.0, 3),
                            "duration_sec": round(max(0.04, dur_ticks / 10_000_000.0), 3),
                        })

        if output_path.suffix.lower() == ".wav":
            from backend.app.config import FFMPEG_PATH
            ffmpeg_exe = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()
            cmd = [
                ffmpeg_exe, "-y",
                "-i", str(temp_mp3),
                "-ar", str(self.sample_rate),
                "-ac", "1",
                str(output_path),
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            temp_mp3.unlink(missing_ok=True)
        else:
            if temp_mp3 != output_path:
                temp_mp3.rename(output_path)

        return word_timings

    def _fallback_local_synthesis(self, text: str, out_p: Path, duration_seconds: float = None) -> Path:
        """Offline fallback synthesizer (only invoked when allow_fallback=True explicitly)."""
        words = text.strip().split()
        calculated_duration = max(len(words) / 2.3, 2.5)
        duration = duration_seconds if duration_seconds and duration_seconds > 0 else calculated_duration

        num_samples = int(self.sample_rate * duration)
        raw_samples = []
        base_freq = 150.0

        for i in range(num_samples):
            t = i / self.sample_rate
            f = base_freq * (1.0 + 0.05 * math.sin(2 * math.pi * 1.5 * t))
            s1 = 0.6 * math.sin(2 * math.pi * f * t)
            s2 = 0.3 * math.sin(2 * math.pi * 2 * f * t)
            cadence = 0.5 + 0.5 * (math.sin(2 * math.pi * 4.0 * t) ** 2)
            amp = (s1 + s2) * cadence * 0.6
            val = int(max(min(amp, 1.0), -1.0) * 26000)
            raw_samples.append(val)

        with wave.open(str(out_p), "w") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(self.sample_rate)
            data = struct.pack(f"<{len(raw_samples)}h", *raw_samples)
            wav_file.writeframes(data)

        return out_p
