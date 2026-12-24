"""Tests for visual vibe presets, length-to-word-count planner, music moods, and 0-100% progress API."""

from pathlib import Path
from unittest.mock import patch

import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.app.media.audio_bed import MOOD_PROGRESSIONS, generate_ambient_bed
from backend.app.media.vibe_presets import (
    VIBE_PRESETS,
    compute_target_word_count,
    get_vibe_preset,
    read_project_progress,
    write_project_progress,
)


def test_vibe_presets_have_real_preview_images_and_distinct_moods():
    repo_root = Path(__file__).resolve().parents[2]
    assert len(VIBE_PRESETS) == 6
    ids = [v["id"] for v in VIBE_PRESETS]
    assert len(set(ids)) == 6
    moods = [v["music_mood"] for v in VIBE_PRESETS]
    assert len(set(moods)) == 6
    for v in VIBE_PRESETS:
        assert v["music_mood"] in MOOD_PROGRESSIONS
        preview_file = repo_root / "frontend" / "public" / v["preview_url"].lstrip("/")
        assert preview_file.exists(), f"Missing real preview image: {preview_file}"
        assert preview_file.stat().st_size > 10_000


def test_length_to_word_count_scales_monotonically():
    w1 = compute_target_word_count(1.0)
    w5 = compute_target_word_count(5.0)
    w8 = compute_target_word_count(8.0)
    assert w1["target_words"] < w5["target_words"] < w8["target_words"]
    assert w1["min_words"] <= w1["target_words"] <= w1["max_words"]
    assert w8["target_words"] == 8 * 145
    assert w1["recommended_sections"] < w8["recommended_sections"]


def test_ambient_bed_differs_by_music_mood(tmp_path: Path):
    p_a = generate_ambient_bed(3.0, tmp_path / "tech.wav", sample_rate=16000, mood="tech_pulse")
    p_b = generate_ambient_bed(3.0, tmp_path / "calm.wav", sample_rate=16000, mood="calm_acoustic")
    assert p_a.exists() and p_b.exists()
    assert not np.array_equal(
        np.frombuffer(p_a.read_bytes()[44:], dtype="<i2"),
        np.frombuffer(p_b.read_bytes()[44:], dtype="<i2"),
    )


def test_progress_tracker_roundtrip_and_api(tmp_path: Path):
    with patch("backend.app.media.vibe_presets.PROJECTS_DIR", tmp_path):
        idle = read_project_progress("proj_demo_x")
        assert idle["percent"] == 0.0 and idle["status"] == "idle"

        saved = write_project_progress("proj_demo_x", 57.4, "render", "Rendering scene 3/5", status="running")
        assert saved["percent"] == 57.4
        loaded = read_project_progress("proj_demo_x")
        assert loaded["percent"] == 57.4
        assert loaded["stage"] == "render"

        # Clamp bounds safely
        clamped = write_project_progress("proj_demo_x", 142.0, "completed", "Done", status="completed")
        assert clamped["percent"] == 100.0

    from backend.app.main import app
    client = TestClient(app)
    r = client.get("/api/media/vibes?duration_minutes=6.0")
    assert r.status_code == 200
    body = r.json()
    assert len(body["vibes"]) == 6
    assert body["word_plan"]["target_words"] == 6 * 145
    assert get_vibe_preset("warm_editorial")["is_light"] is True
