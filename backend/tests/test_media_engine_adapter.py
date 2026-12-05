"""
Tests for the AUTONOMIA Media Engine 1.0 host adapter and enhanced audio/QA integration.
"""

from pathlib import Path
import wave
import autonomia_media_engine as ame

from backend.app.media.audio_bed import generate_ambient_bed, pcm_rms_dbfs
from backend.app.media.creative_director import CreativeDirector
from backend.app.media.engine_adapter import (
    _ensure_min_scenes,
    _render_custom_scene_images,
    make_original_ambient_music,
    resolve_engine_config,
    script_to_scene_specs,
    select_visual_format_from_narration,
)
from backend.app.media.video_qa import VideoQAService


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


def test_select_visual_format_from_narration_no_consecutive_repeats():
    scenes = [
        {"title": "2027 Stat", "narration": "By 2027, 85% of teams adopt RPA."},
        {"title": "Growth", "narration": "Over 70% productivity gain in 2027."},
        {"title": "Pipeline", "narration": "First the bot extracts data, then routes to AI."},
        {"title": "Myth", "narration": "Many fear robots replace jobs, but reality is different."},
        {"title": "Roadmap", "narration": "Step by step roadmap from 2025 to 2027."},
    ]
    chosen = []
    last = None
    for idx, sc in enumerate(scenes):
        fmt = select_visual_format_from_narration(sc, idx, last)
        chosen.append(fmt)
        last = fmt
    for i in range(1, len(chosen)):
        assert chosen[i] != chosen[i - 1]


def test_creative_qa_scoring():
    qa = VideoQAService()
    good_manifest = {
        "format": "youtube_short",
        "total_duration": 48.0,
        "scenes": [
            {
                "scene_id": f"scene_{i+1}",
                "visual_format": ["hero_stat", "pipeline_flow", "myth_vs_reality", "timeline_roadmap", "split_comparison"][i % 5],
                "motion_beats": 3,
                "on_screen_text": "Short punchy headline",
                "narration": "Concise narration driving this visual beat.",
            }
            for i in range(10)
        ],
    }
    score, breakdown, advisories = qa.inspect_creative_quality(good_manifest)
    assert score >= 95.0
    assert breakdown["visual_variety"] >= 90.0
    assert breakdown["motion_beats"] == 100.0
    assert advisories == []

    poor_manifest = {
        "format": "youtube_short",
        "total_duration": 75.0,
        "scenes": [
            {
                "scene_id": f"scene_{i+1}",
                "visual_format": "hero_stat",
                "motion_beats": 1,
                "on_screen_text": " ".join(["word"] * 22),
                "narration": "Same layout repeated.",
            }
            for i in range(4)
        ],
    }
    poor_score, _, poor_advisories = qa.inspect_creative_quality(poor_manifest)
    assert poor_score < 70.0
    assert len(poor_advisories) >= 3


def test_creative_director_pre_render_planning(tmp_path: Path):
    script_data = {
        "title": "How Automation & RPA Positively Impact Jobs in 2027",
        "scenes": [
            {"title": "2027 Shift", "narration": "By 2027, 85% of repetitive work is automated, freeing humans for creative strategy."},
            {"title": "The Myth", "narration": "Many fear robots replace workers, but the reality is human augmentation."},
            {"title": "How It Works", "narration": "First bots extract invoices, then humans review edge cases and approve."},
            {"title": "Roadmap to 2027", "narration": "From 2025 to 2027, upskilling turns operators into automation architects."},
            {"title": "Your Next Step", "narration": "Start learning UiPath Studio today to lead the 2027 workforce."},
        ],
    }
    director = CreativeDirector()
    plan, enriched = director.direct_project("proj_dir_test", script_data, tmp_path, is_short=True)

    assert (tmp_path / "creative_direction_plan.json").is_file()
    assert plan.format_type == "short"
    assert plan.tone_profile == "inspiring_editorial"
    assert len(enriched) == 5

    # Continuity: no consecutive identical visual_format or camera_motion
    for i in range(1, len(plan.scenes)):
        assert plan.scenes[i].visual_format != plan.scenes[i - 1].visual_format
        assert plan.scenes[i].camera_motion != plan.scenes[i - 1].camera_motion

    # Every scene has all 5 Creative Direction dimensions populated
    for sc in enriched:
        assert sc["narrative_purpose"]
        assert sc["visual_concept"]
        assert sc["emotional_direction"]
        assert sc["environment_theme"] in ("dark", "light", "neutral")
        assert len(sc["beat_plan"]) == 3
        assert sc["tts_speed"] >= 1.10

    # End-to-end 3-beat Chrome rendering on directed scenes (catches NameErrors like _CREATIVE_FORMATS)
    rendered = _render_custom_scene_images(plan.project_title, enriched[:2], tmp_path, width=1280, height=720)
    assert len(rendered) == 2
    for paths in rendered.values():
        assert len(paths) == 3
        assert all(p.is_file() and p.stat().st_size > 1000 for p in paths)
