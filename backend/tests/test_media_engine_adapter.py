"""
Tests for the AUTONOMIA Media Engine 1.0 host adapter and enhanced audio/QA integration.
"""

from pathlib import Path
import wave
import autonomia_media_engine as ame

from backend.app.media.audio_bed import generate_ambient_bed, pcm_rms_dbfs
from backend.app.media.engine_adapter import (
    _ensure_min_scenes,
    make_original_ambient_music,
    resolve_engine_config,
    script_to_scene_specs,
)


def test_autonomia_media_engine_installed():
    assert ame.__version__ == "1.0.0"
    cfg = resolve_engine_config()
    assert cfg.ffmpeg and Path(cfg.ffmpeg).exists()


def test_script_to_scene_specs_contiguous():
    script_data = {
        "title": "UiPath Orchestrator Triggers",
        "scenes": [
            {"title": "Introduction", "narration": "Welcome to UiPath Orchestrator."},
            {"title": "Cron Schedules", "narration": "Configure time triggers easily."},
            {"title": "Live HQ", "narration": "Monitor jobs in Virtual HQ."},
            {"title": "Summary", "narration": "Subscribe to UiPath Community AJIET."},
        ],
    }
    specs, narration = script_to_scene_specs(script_data, default_scene_seconds=6.0)
    assert len(specs) == 4
    assert specs[0].start == 0.0
    assert specs[-1].end == 24.0
    for spec in specs:
        spec.validate()
        assert spec.shot_id in narration


def test_audio_bed_and_pcm_rms_dbfs(tmp_path: Path):
    bed_path = tmp_path / "bed.wav"
    generate_ambient_bed(6.0, bed_path, sample_rate=24000)
    assert bed_path.is_file()
    with wave.open(str(bed_path), "rb") as wf:
        assert wf.getnframes() > 0

    rms = pcm_rms_dbfs(bed_path, 1.0, 4.0)
    assert rms > -60.0

    ame_bed = tmp_path / "ame_bed.wav"
    make_original_ambient_music(ame_bed, 5.0, sample_rate=48000)
    assert ame_bed.is_file()
    assert pcm_rms_dbfs(ame_bed, 1.0, 3.5) > -60.0


def test_ensure_min_scenes_short_and_full_video():
    base = [
        {"title": "Intro", "narration": "First sentence here. Second sentence here. Third sentence here."},
        {"title": "Core", "narration": "Fourth sentence here. Fifth sentence here. Sixth sentence here."},
    ]
    short_scenes = _ensure_min_scenes(base, 10, "YT Short Test")
    assert len(short_scenes) >= 10
    assert all(s["scene_id"].startswith("scene_") for s in short_scenes)

    full_scenes = _ensure_min_scenes(base, 25, "Full Tutorial Test")
    assert len(full_scenes) >= 25
