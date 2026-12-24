"""Unit tests for Upgrades #1 (Motion Choreographer), #2 (Motion Density QA Gate), #4 (Non-Silent LLM Fallback)."""

from __future__ import annotations

import asyncio
from pathlib import Path
import subprocess

import pytest

from backend.app.config import FFMPEG_PATH
from backend.app.engine.llm_provider import LLMProviderError, NemotronLLMProvider
from backend.app.media.motion_choreographer import (
    compile_scene_choreography,
    enforce_monotonic_cues,
    find_word_cue,
)
from backend.app.media.video_qa import VideoQAService


def test_find_word_cue_and_monotonic_enforcement():
    timings = [
        {"text": "First", "offset_sec": 1.0},
        {"text": "String", "offset_sec": 1.5},
        {"text": "stores", "offset_sec": 2.0},
        {"text": "display", "offset_sec": 4.0},
        {"text": "Double", "offset_sec": 9.2},
        {"text": "display", "offset_sec": 15.6},
    ]
    assert find_word_cue(timings, "First String", fallback_sec=0.0) == 1.0
    assert find_word_cue(timings, "display", fallback_sec=0.0, start_after=10.0) == 15.6

    fixed = enforce_monotonic_cues({"a": 5.0, "b": 3.0, "c": 4.0}, ["a", "b", "c"], scene_duration=20.0, min_gap_sec=0.5)
    assert fixed["a"] == 5.0
    assert fixed["b"] >= 5.5
    assert fixed["c"] >= fixed["b"] + 0.5


def test_compile_scene_choreography_defaults():
    scenes = [{
        "scene_id": "scene_01",
        "scene_number": 1,
        "title": "Intro",
        "narration": "Welcome to UiPath Loops. First we cover For Each loops. Next we explore While loops. Finally we automate Excel rows.",
        "start_timestamp": 0.0,
        "duration": 20.0,
        "end_timestamp": 20.0,
        "word_timings": [
            {"text": "For", "offset_sec": 4.0},
            {"text": "Each", "offset_sec": 4.3},
            {"text": "While", "offset_sec": 9.5},
            {"text": "Excel", "offset_sec": 14.2},
        ],
    }]
    spec = compile_scene_choreography(scenes, total_duration_sec=20.0)
    assert spec["reveal_mode"] == "instant_crisp"
    assert spec["transition"]["in_sec"] == 0.22
    assert spec["motion"]["max_static_seconds"] == 5.0
    assert len(spec["scenes"]) == 1
    assert len(spec["scenes"][0]["cards"]) >= 2
    assert spec["scenes"][0]["cards"][-1]["end_sec"] == 20.0


def test_motion_density_qa_static_vs_moving(tmp_path: Path):
    static_mp4 = tmp_path / "static.mp4"
    moving_mp4 = tmp_path / "moving.mp4"

    # 8-second solid color static video -> MUST FAIL > 5s gate
    subprocess.run([
        FFMPEG_PATH, "-y", "-f", "lavfi", "-i", "color=c=white:s=320x180:d=8:r=10",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(static_mp4),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 8-second scrolling testsrc video -> MUST PASS > 5s gate
    subprocess.run([
        FFMPEG_PATH, "-y", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=10:duration=8",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(moving_mp4),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    qa = VideoQAService()
    res_static = qa.measure_motion_density(static_mp4, sample_fps=1.0, diff_threshold=1.5, max_static_seconds=5.0)
    assert res_static["passed"] is False
    assert res_static["longest_static_interval_sec"] > 5.0

    res_moving = qa.measure_motion_density(moving_mp4, sample_fps=1.0, diff_threshold=1.5, max_static_seconds=5.0)
    assert res_moving["passed"] is True
    assert res_moving["motion_pct"] >= 80.0


def test_nemotron_strict_no_silent_fallback():
    strict_provider = NemotronLLMProvider(api_key="", allow_fallback=False)
    with pytest.raises(LLMProviderError):
        asyncio.run(strict_provider.generate("Explain UiPath Loops"))
    assert strict_provider.last_usage is not None
    assert strict_provider.last_usage["used_fallback"] is False
    assert strict_provider.last_usage["requested_provider"] == "nemotron"
    assert strict_provider.last_usage["actual_provider"] is None

    fb_provider = NemotronLLMProvider(api_key="", allow_fallback=True)
    out = asyncio.run(fb_provider.generate("Explain UiPath Loops"))
    assert isinstance(out, str) and len(out) > 0
    assert fb_provider.last_usage is not None
    assert fb_provider.last_usage["used_fallback"] is True
    assert fb_provider.last_usage["fallback_warning"] is True
    assert fb_provider.last_usage["requested_provider"] == "nemotron"
    assert fb_provider.last_usage["actual_provider"] == "heuristic"
