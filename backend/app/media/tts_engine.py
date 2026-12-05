"""
Neural TTS Engine for Project Autonomia.
Synthesizes natural, studio-quality human voiceovers using Edge Neural TTS
(en-US-ChristopherNeural, en-US-GuyNeural, en-IN-PrabhatNeural, etc.)
with zero-cost offline fallbacks.
Thread-safe and compatible with nested asyncio event loops.
"""

import asyncio
import concurrent.futures
from pathlib import Path
import subprocess
import math
import struct
import wave
import logging

LOGGER = logging.getLogger(__name__)
_KOKORO_SYNTH_CACHE = None


def _get_kokoro_synthesizer():
    global _KOKORO_SYNTH_CACHE
    if _KOKORO_SYNTH_CACHE is not None:
        return _KOKORO_SYNTH_CACHE
    from autonomia_media_engine.audio.kokoro import KokoroSynthesizer
    _KOKORO_SYNTH_CACHE = KokoroSynthesizer(offline=False)
    return _KOKORO_SYNTH_CACHE


class TTSEngine:
    def __init__(self, voice: str = "en-US-ChristopherNeural", sample_rate: int = 24000):
        self.voice = voice
        self.sample_rate = sample_rate

    def _kokoro_voice(self) -> str:
        if self.voice in ("af_bella", "am_michael"):
            return self.voice
        if any(tag in self.voice.lower() for tag in ("jenny", "aria", "bella", "female", "sonia")):
            return "af_bella"
        return "am_michael"

    def synthesize_speech(
        self,
        text: str,
        output_path: str | Path,
        duration_seconds: float = None,
        speed: float = 1.02,
    ) -> Path:
        """
        Synchronous and thread-safe entry point:
        1. Local Kokoro TTS (when installed/cached)
        2. Edge Neural TTS fallback
        3. Offline harmonic synthesizer fallback
        """
        out_p = Path(output_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)

        # 1. Try local Kokoro TTS first
        try:
            synth = _get_kokoro_synthesizer()
            synth.synthesize(text, self._kokoro_voice(), out_p, speed=speed)
            LOGGER.info("Synthesized speech via Kokoro TTS (%s, speed=%.2f)", self._kokoro_voice(), speed)
            return out_p
        except Exception as exc:
            LOGGER.warning("Kokoro TTS unavailable (%s); trying Edge Neural TTS.", exc)

        def _run_in_isolated_thread():
            new_loop = asyncio.new_event_loop()
            asyncio.set_event_loop(new_loop)
            try:
                return new_loop.run_until_complete(self._synthesize_edge_tts(text, out_p))
            finally:
                new_loop.close()

        try:
            with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                future = executor.submit(_run_in_isolated_thread)
                future.result(timeout=30)
            LOGGER.info("Successfully synthesized neural audio using voice %s", self.voice)
            return out_p
        except Exception as exc:
            LOGGER.warning("Edge Neural TTS failed (%s); falling back to local synthesizer.", exc)
            return self._fallback_local_synthesis(text, out_p, duration_seconds)

    async def _synthesize_edge_tts(self, text: str, output_path: Path):
        import edge_tts
        temp_mp3 = output_path.with_suffix(".mp3")
        communicate = edge_tts.Communicate(text, self.voice)
        await communicate.save(str(temp_mp3))

        # Convert to WAV using ffmpeg if output is .wav
        if output_path.suffix.lower() == ".wav":
            from backend.app.config import FFMPEG_PATH
            cmd = [
                FFMPEG_PATH, "-y",
                "-i", str(temp_mp3),
                "-ar", str(self.sample_rate),
                "-ac", "1",
                str(output_path)
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            temp_mp3.unlink(missing_ok=True)
        else:
            if temp_mp3 != output_path:
                temp_mp3.rename(output_path)

    def _fallback_local_synthesis(self, text: str, out_p: Path, duration_seconds: float = None) -> Path:
        """Offline fallback voice synthesizer."""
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
