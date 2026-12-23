"""
Phase 2.15.2 Synthetic Audio Tail & Full-Decode Regression Tests.
Uses real FFmpeg (via imageio-ffmpeg) with synthetic sine waves to:
1. Reproduce the ORIGINAL pre-fix sidechaincompress EOF bug (music drops out after voice ends).
2. Prove VideoRenderer.build_sidechain_mix_filter() fixes the bug across arbitrary durations (not hardcoded to 60s).
3. Verify VideoQAService.measure_audio_tail() and VideoQAService.full_decode_ok() catch real silent tails and corrupt MP4s.
"""

import subprocess
from pathlib import Path

import imageio_ffmpeg
import pytest

from backend.app.media.video_qa import (
    TAIL_AUDIBLE_FLOOR_DBFS,
    TAIL_FADE_FLOOR_DBFS,
    VideoQAService,
    pcm_rms_dbfs,
)
from backend.app.media.video_renderer import VideoRenderer


def _ffmpeg() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


def test_reproduces_original_bug_then_proves_fix(tmp_path):
    """Reproduces the exact pre-fix sidechain EOF drop, then proves VideoRenderer's fix keeps music audible."""
    ff = _ffmpeg()
    total_dur = 8.0
    voice_dur = 4.5  # Narration ends 3.5s BEFORE music/video ends

    # 1. Pre-fix broken filter graph (unpadded [sc] + duration=first)
    broken_wav = tmp_path / "broken_pre_fix.wav"
    broken_filter = (
        "[0:a]asplit=2[voice][sc];"
        "[1:a][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[ducked];"
        "[voice][ducked]amix=inputs=2:duration=first:weights=1 0.35[aout]"
    )
    subprocess.run(
        [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000:duration={voice_dur}",
            "-f", "lavfi", "-i", f"sine=frequency=440:sample_rate=48000:duration={total_dur}",
            "-filter_complex", broken_filter,
            "-map", "[aout]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(broken_wav),
        ],
        check=True,
    )
    broken_tail_rms = pcm_rms_dbfs(broken_wav, 5.5, 7.0)
    # Original bug: output ended at ~4.5s, so 5.5-7.0s is completely absent/silent (-120 dBFS)
    assert broken_tail_rms < TAIL_AUDIBLE_FLOOR_DBFS, f"Expected broken tail silent, got {broken_tail_rms:.2f} dBFS"

    # 2. Fixed Phase 2.15.2 filter graph via VideoRenderer.build_sidechain_mix_filter()
    fixed_wav = tmp_path / "fixed_phase2_15_2.wav"
    fixed_filter = VideoRenderer.build_sidechain_mix_filter(
        total_dur=total_dur,
        ass_escaped=None,
        apply_loudnorm=False,  # deterministic amplitude check without dynamic loudnorm shift
    )
    subprocess.run(
        [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000:duration={voice_dur}",
            "-f", "lavfi", "-i", f"sine=frequency=440:sample_rate=48000:duration={total_dur}",
            "-filter_complex", fixed_filter,
            "-map", "[aout]", "-t", f"{total_dur:.3f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(fixed_wav),
        ],
        check=True,
    )
    fixed_tail_rms = pcm_rms_dbfs(fixed_wav, 5.5, 7.0)
    fixed_fade_rms = pcm_rms_dbfs(fixed_wav, 7.0, 8.0)
    assert fixed_tail_rms >= -55.0, f"Music tail should be clearly audible after voice ends, got {fixed_tail_rms:.2f} dBFS"
    assert fixed_fade_rms >= TAIL_FADE_FLOOR_DBFS, f"Final fade window should be non-silent, got {fixed_fade_rms:.2f} dBFS"


@pytest.mark.parametrize("total_dur,voice_dur", [(6.0, 3.0), (12.0, 7.0)])
def test_sidechain_fix_supports_arbitrary_durations(tmp_path, total_dur, voice_dur):
    """Confirms no 60s hardcoding: post-voice tail stays audible at arbitrary durations."""
    ff = _ffmpeg()
    out_wav = tmp_path / f"mix_{int(total_dur)}s.wav"
    filt = VideoRenderer.build_sidechain_mix_filter(total_dur=total_dur, ass_escaped=None, apply_loudnorm=True)
    subprocess.run(
        [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000:duration={voice_dur}",
            "-f", "lavfi", "-i", f"sine=frequency=440:sample_rate=48000:duration={total_dur}",
            "-filter_complex", filt,
            "-map", "[aout]", "-t", f"{total_dur:.3f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ],
        check=True,
    )
    post_voice_rms = pcm_rms_dbfs(out_wav, voice_dur + 0.5, total_dur - 1.2)
    assert post_voice_rms >= TAIL_AUDIBLE_FLOOR_DBFS


def test_video_qa_tail_rms_and_full_decode_checks(tmp_path):
    """Verifies VideoQAService.measure_audio_tail() and full_decode_ok() on real MP4s."""
    ff = _ffmpeg()
    qa = VideoQAService()
    dur = 7.0

    # A. Healthy MP4 (full music tail)
    good_mp4 = tmp_path / "good_tail.mp4"
    filt = VideoRenderer.build_sidechain_mix_filter(total_dur=dur, ass_escaped=None, apply_loudnorm=False)
    subprocess.run(
        [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000:duration=3.0",
            "-f", "lavfi", "-i", f"sine=frequency=440:sample_rate=48000:duration={dur}",
            "-f", "lavfi", "-i", f"color=c=navy:s=320x180:r=30:d={dur}",
            "-filter_complex", filt,
            "-map", "2:v", "-map", "[aout]",
            "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
            "-t", f"{dur:.3f}",
            str(good_mp4),
        ],
        check=True,
    )
    assert qa.full_decode_ok(good_mp4) is True
    tail_good = qa.measure_audio_tail(good_mp4, expected_duration=dur)
    assert tail_good["decoded"] is True
    assert tail_good["audible_pre_fade_tail"] is True
    assert tail_good["non_silent_fade_window"] is True

    # B. Silent-tail MP4 (narration stops at 2.5s, silence fills to 7.0s)
    silent_mp4 = tmp_path / "silent_tail.mp4"
    subprocess.run(
        [
            ff, "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"color=c=navy:s=320x180:r=30:d={dur}",
            "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000:duration=2.5",
            "-filter_complex", f"[1:a]apad=whole_dur={dur}[aout]",
            "-map", "0:v", "-map", "[aout]",
            "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-ar", "48000", "-b:a", "128k",
            "-t", f"{dur:.3f}",
            str(silent_mp4),
        ],
        check=True,
    )
    tail_bad = qa.measure_audio_tail(silent_mp4, expected_duration=dur)
    assert tail_bad["decoded"] is True
    assert tail_bad["audible_pre_fade_tail"] is False
    assert tail_bad["non_silent_fade_window"] is False

    # C. Corrupted MP4 fails full decode
    corrupt_mp4 = tmp_path / "corrupt.mp4"
    corrupt_mp4.write_bytes(b"NOT_A_VALID_MP4_CONTAINER" * 200)
    assert qa.full_decode_ok(corrupt_mp4) is False
