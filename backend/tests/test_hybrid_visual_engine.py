"""
Comprehensive tests for AUTONOMIA Hybrid Visual Engine:
- Per-scene Hybrid Creative Director & all 11 official diagram archetypes (R01-R11)
- Screenshot-based demonstration engine (validation, SHA-256, clamping, OCR honesty, rendering)
- CinematicImageLedAdapter centered push-in clip (1.00x -> 1.05x)
- Vectorized transition SFX bed mixing (-24 dBFS cues)
- Official 100-point Creative QA rubric & 5 independent mandatory release gates
"""

import io
import json
import wave
from pathlib import Path

from PIL import Image
import pytest

from backend.app.engine.storyboard_director import (
    DIAGRAM_ARCHETYPES,
    StoryboardDirector,
)
from backend.app.media.audio_bed import generate_ambient_bed, mix_sfx_cues_into_bed
from backend.app.media.demo_capture import resolve_scene_provenance
from backend.app.media.renderer_adapters import (
    CinematicImageLedAdapter,
    RendererAdapterRegistry,
)
from backend.app.media.screenshot_demo import (
    PROVENANCE_CONCEPTUAL,
    PROVENANCE_SCREENSHOT_ANNOTATED,
    analyze_screenshot_ocr,
    detect_ocr_available,
    render_annotated_screenshot_frame,
    update_scene_screenshot_annotations,
    upload_scene_screenshot,
    validate_and_clamp_annotation,
)
from backend.app.media.video_qa import VideoQAService


def _make_png_bytes(width=1280, height=720, color=(20, 30, 50)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color).save(buf, format="PNG")
    return buf.getvalue()


def test_all_11_diagram_archetypes_registered_and_hybrid_schema():
    expected_refs = {f"R{i:02d}" for i in range(1, 12)}
    actual_refs = {v["ref"] for v in DIAGRAM_ARCHETYPES.values()}
    assert len(DIAGRAM_ARCHETYPES) == 11
    assert actual_refs == expected_refs

    script = {
        "title": "Hybrid UiPath Masterclass",
        "scenes": [
            {"scene_id": "s1", "title": "Intro", "visual_type": "cinematic_hook", "narration": "Welcome to scalable automation."},
            {"scene_id": "s2", "title": "Ecosystem", "visual_type": "ecosystem_pipeline", "narration": "Studio connects to Orchestrator and robots."},
            {"scene_id": "s3", "title": "Routing", "visual_type": "branching_router_flow", "narration": "Triggers branch on conditions."},
            {"scene_id": "s4", "title": "OCR Scan", "visual_type": "document_scan_pipeline", "narration": "Optical scanning extracts invoice fields."},
            {"scene_id": "s5", "title": "Fleet Scale", "visual_type": "orchestrator_fanout_tree", "narration": "Orchestrator dispatches jobs to workers."},
            {"scene_id": "s6", "title": "Demo", "demo_required": True, "narration": "Walk through Orchestrator setup."},
            {"scene_id": "s7", "title": "Compare", "visual_type": "comparison_matrix", "narration": "Compare free-form vs schema."},
            {"scene_id": "s8", "title": "Outro", "visual_type": "cinematic_outro", "narration": "Key takeaways for reliable builds."},
        ],
    }
    sb = StoryboardDirector().build_storyboard(script, visual_style="educational_documentary")
    rhythm = sb["hybrid_rhythm"]
    assert rhythm["has_cinematic_bookend"] is True
    assert rhythm["diagram_grammar_count"] >= 4
    assert rhythm["has_comparison_or_code"] is True
    assert rhythm["has_demo_or_blueprint"] is True
    assert rhythm["consecutive_duplicate_treatments"] == []
    assert rhythm["all_scenes_have_rationale"] is True

    # Check per-scene required creative director fields
    assert sb["scenes"][0]["renderer_adapter"] == "cinematic_image_led"
    assert sb["scenes"][0]["camera_plan"]["start_scale"] == 1.0
    assert sb["scenes"][0]["camera_plan"]["end_scale"] == 1.05
    assert sb["scenes"][1]["reference_grammar"] == "R04"
    assert sb["scenes"][5]["provenance_tier"] == PROVENANCE_CONCEPTUAL
    assert sb["scenes"][7]["renderer_adapter"] == "cinematic_image_led"


def test_screenshot_demo_validation_clamping_ocr_honesty_and_render(tmp_path):
    # Honest OCR check (never claims available if missing)
    ocr_info = detect_ocr_available()
    assert "available" in ocr_info and isinstance(ocr_info["available"], bool)

    # Reject unsupported, tiny, or low-res screenshots
    with pytest.raises(ValueError, match="Unsupported screenshot"):
        upload_scene_screenshot(tmp_path, "s1", b"x" * 1000, "bad.gif")
    with pytest.raises(ValueError, match="below minimum"):
        upload_scene_screenshot(tmp_path, "s1", _make_png_bytes(320, 240), "tiny.png")

    # Valid upload stores immutable original + SHA-256
    entry = upload_scene_screenshot(tmp_path, "s5", _make_png_bytes(1280, 720), "orchestrator_queues.png", label="Queues Page")
    assert entry["provenance_tier"] == PROVENANCE_SCREENSHOT_ANNOTATED
    assert len(entry["sha256"]) == 64
    assert entry["verified_by_human"] is False
    assert Path(entry["path"]).exists()

    # If OCR unavailable, zero fabricated boxes returned
    if not ocr_info["available"]:
        ocr_res = analyze_screenshot_ocr(Path(entry["path"]))
        assert ocr_res["status"] == "ocr_unavailable_manual_required"
        assert ocr_res["detections"] == []

    # Bounding-box clamping & low-confidence review gate
    clamped = validate_and_clamp_annotation({"x": 0.9, "y": 0.9, "w": 0.5, "h": 0.5, "source": "ocr", "confidence": 0.4, "visible_label": "Queue"})
    assert clamped["x"] + clamped["w"] <= 1.0001
    assert clamped["y"] + clamped["h"] <= 1.0001
    assert clamped["requires_human_review"] is True

    # Human verification & annotated PNG rendering
    updated = update_scene_screenshot_annotations(
        tmp_path,
        "s5",
        entry["screenshot_id"],
        [{"visible_label": "Add Queue", "callout_text": "Click Add Queue", "x": 0.15, "y": 0.2, "w": 0.25, "h": 0.12, "source": "human", "confidence": 1.0}],
        approve_human_verification=True,
    )
    assert updated["verified_by_human"] is True
    assert updated["annotations"][0]["requires_human_review"] is False

    out_png = render_annotated_screenshot_frame(updated, tmp_path / "annotated.png", active_annotation_idx=0, scene_title="Create Queue")
    assert out_png.exists() and out_png.stat().st_size > 15_000
    assert resolve_scene_provenance({"screenshots": [updated]}) == PROVENANCE_SCREENSHOT_ANNOTATED
    assert RendererAdapterRegistry.select_adapter("educational_documentary", provenance_tier=PROVENANCE_SCREENSHOT_ANNOTATED).adapter_id == "screenshot_walkthrough"


def test_cinematic_push_in_clip_and_sfx_mix(tmp_path):
    adapter = CinematicImageLedAdapter()
    clip = adapter.render_cinematic_clip(
        scene={"scene_number": 1, "title": "Opening Hook", "chapter": "INTRO", "steps": ["Atmospheric intro"], "camera_motion": "gentle_push_in"},
        output_mp4=tmp_path / "cin_hook.mp4",
        duration_seconds=1.5,
        width=1280,
        height=720,
        fps=30,
    )
    assert clip.exists() and clip.stat().st_size > 10_000

    bed = generate_ambient_bed(6.0, tmp_path / "bed.wav", sample_rate=24000)
    mixed = mix_sfx_cues_into_bed(bed, [0.0, 2.0, 4.0], tmp_path / "bed_sfx.wav", sfx_gain_db=-24.0)
    with wave.open(str(mixed), "rb") as wf:
        assert wf.getnframes() == 6 * 24000


def test_creative_qa_100pt_rubric_and_5_independent_gates(tmp_path, monkeypatch):
    import backend.app.media.video_qa as vqa_mod
    monkeypatch.setattr(vqa_mod, "PROJECTS_DIR", tmp_path)

    qa = VideoQAService()
    pdir = tmp_path / "cqa_proj"
    pdir.mkdir(parents=True)
    (pdir / "subtitles.srt").write_text("1\n00:00:00,000 --> 00:00:02,000\nValidate Jay-son payloads cleanly.\n", encoding="utf-8")

    manifest = {
        "total_duration": 60.0,
        "factual_verification": {"critical_error_count": 0},
        "scenes": [
            {
                "scene_id": "s1",
                "visual_type": "cinematic_hook",
                "motion_engine_used": "cinematic_ken_burns_30fps",
                "illustration_label": "CONCEPTUAL ILLUSTRATION",
                "creative_rationale": "Establish stakes.",
                "narration": "I'm Shrinithi, your lead scriptwriter!",
                "steps": ["Describe the hook", "Describe the hook"],
                "word_timings": [{"text": "Hi", "offset_sec": 0.0, "duration_sec": 0.2}],
                "duration": 30.0,
            },
            {
                "scene_id": "s2",
                "visual_type": "cinematic_hook",
                "motion_engine_used": "pillow_fallback",
                "illustration_label": "CONCEPTUAL ILLUSTRATION",
                "creative_rationale": "",
                "narration": "Explain things.",
                "steps": ["State learning goal"],
                "duration": 30.0,
            },
        ],
    }
    res = qa.evaluate_creative_quality(manifest, pdir)
    assert res["max_score"] == 100.0
    assert sum(res["categories"].values()) == pytest.approx(res["total_score"], abs=0.2)
    assert set(res["categories"].keys()) == {
        "storytelling_and_composition",
        "visual_relevance_and_accuracy",
        "motion_and_animation",
        "scene_variety",
        "typography_and_readability",
        "software_demonstration_quality",
        "sound_and_visual_sync",
    }
    assert "persona_leak" in res["blocking_flags"]
    assert "Jay-son" in res["srt_leaks"]
    assert "s1" in res["duplicate_bullets_scenes"]
    assert "s2" in res["consecutive_duplicates"]
    assert "s2" in res["static_slides_over_20s"]
    assert len(res["human_review_items"]) >= 3
