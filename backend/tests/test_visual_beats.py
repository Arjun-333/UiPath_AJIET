"""Unit tests for nested visual beats, pacing planner, and QA pacing telemetry."""

from __future__ import annotations

from pathlib import Path

from backend.app.engine.storyboard_director import StoryboardDirector
from backend.app.media.video_qa import VideoQAService


def test_auto_plan_hits_20_to_22_beats_for_7_to_8_min_video():
    scenes = [
        {
            "scene_id": f"scene_{i+1:02d}",
            "chapter": f"Section {i+1}",
            "title": f"Technical Concept {i+1}",
            "visual_type": ["ecosystem_pipeline", "document_scan_pipeline", "branching_router_flow", "comparison_matrix", "dark_rag_flow", "code_or_xml_walkthrough", "feedback_pipeline", "architecture_loop"][i],
            "estimated_duration": 57.5,  # 8 * 57.5 = 460s (7m40s)
            "steps": [f"Step A {i}", f"Step B {i}", f"Step C {i}", f"Step D {i}"],
            "narration": "word " * 140,
        }
        for i in range(8)
    ]
    sb = StoryboardDirector().build_storyboard({"title": "RAG Pipeline Guide", "scenes": scenes})
    ps = sb["pacing_summary"]
    assert sb["total_scenes"] == 8
    assert 20 <= sb["total_visual_beats"] <= 24
    assert 15.0 <= ps["avg_beat_duration_sec"] <= 25.0
    assert ps["within_target_range"] is True
    for s in sb["scenes"]:
        beat_sum = sum(b["duration_sec"] for b in s["visual_beats"])
        assert abs(beat_sum - s["estimated_duration"]) < 0.1


def test_explicit_nested_visual_beats_preserve_stage_progression():
    scenes = [
        {
            "scene_id": "scene_01",
            "title": "RAG Pipeline Overview",
            "visual_type": "dark_rag_flow",
            "estimated_duration": 60.0,
            "narration": "word " * 150,
            "visual_beats": [
                {"title": "1. Document Collection", "visual_type": "document_scan_pipeline", "weight": 20, "active_step": 0},
                {"title": "2. Chunking & Cleaning", "visual_type": "layered_stack_explainer", "weight": 20, "active_step": 1},
                {"title": "3. Vector Retrieval", "visual_type": "dark_rag_flow", "weight": 20, "active_step": 2},
            ],
        }
    ]
    sb = StoryboardDirector().build_storyboard({"title": "Explicit Beats", "scenes": scenes})
    beats = sb["scenes"][0]["visual_beats"]
    assert len(beats) == 3
    assert [b["title"] for b in beats] == ["1. Document Collection", "2. Chunking & Cleaning", "3. Vector Retrieval"]
    assert [b["reference_grammar"] for b in beats] == ["R03", "R07", "R06"]
    assert abs(sum(b["duration_sec"] for b in beats) - 60.0) < 0.05


def test_qa_pacing_telemetry_preserves_100pt_rubric(tmp_path: Path):
    manifest = {
        "factual_verification": {"critical_error_count": 0},
        "scenes": [
            {
                "scene_id": "scene_01",
                "visual_type": "dark_rag_flow",
                "illustration_label": "CONCEPTUAL ILLUSTRATION",
                "creative_rationale": "Shows dual-stream query convergence.",
                "motion_engine_used": "continuous_multi_beat_30fps",
                "duration": 60.0,
                "word_timings": [{"text": "RAG", "offset_sec": 0.1, "duration_sec": 0.3}],
                "visual_beats": [
                    {"beat_id": "scene_01_b01", "beat_type": "progressive_diagram", "visual_type": "document_scan_pipeline", "active_step": 0, "camera_mode": "static_focus", "duration_sec": 20.0},
                    {"beat_id": "scene_01_b02", "beat_type": "component_focus", "visual_type": "dark_rag_flow", "active_step": 2, "camera_mode": "static_focus", "duration_sec": 40.0},
                ],
            }
        ],
    }
    res = VideoQAService().evaluate_creative_quality(manifest, tmp_path)
    assert res["max_score"] == 100.0
    assert res["pacing"]["narrative_sections"] == 1
    assert res["pacing"]["total_visual_beats"] == 2
    assert res["pacing"]["avg_beat_duration_sec"] == 30.0
    assert res["pacing"]["long_beats_over_35s"] == ["scene_01_b02"]
    assert any("longer than 35s" in f for f in res["flags"])
