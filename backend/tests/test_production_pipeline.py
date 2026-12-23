"""
Unit & Integration Tests for AUTONOMIA Full Production Pipeline:
- FactVerificationService
- StoryboardDirector
- TTSEngine (voices, pronunciation, no silent sine fallback)
- NumPy audio_bed (8-minute performance & transition SFX)
- SubtitleGenerator (real word_timings synchronization)
- demo_capture (honest host detection & upload validation)
- VideoQAService (audio metrics & factual verification gate)
- Orchestrator production_plan persistence & pre-production approval gate
"""

import json
import wave
from unittest.mock import MagicMock

import pytest

from backend.app.engine.fact_verifier import FactVerificationService
from backend.app.engine.storyboard_director import StoryboardDirector, VISUAL_STYLES, select_creative_style
from backend.app.agents.departments import ShrinithiScriptAgent
from backend.app.media.tts_engine import (
    APPROVED_KOKORO_VOICES,
    TTSEngine,
    TTSSynthesisError,
    detect_kokoro_available,
    normalize_pronunciation,
)
from backend.app.media.audio_bed import generate_ambient_bed, generate_transition_sfx
from backend.app.media.subtitle_generator import SubtitleGenerator
from backend.app.media.demo_capture import detect_uipath_studio_available, register_user_recording
from backend.app.media.renderer_adapters import (
    CINEMATIC_STILLS_DIR,
    EXCLUDED_STILL_NAMES,
    CinematicImageLedAdapter,
    RendererAdapterRegistry,
    list_approved_stills,
)
from backend.app.media.video_qa import VideoQAService


@pytest.mark.asyncio
async def test_fact_verifier_blocks_fabricated_citations():
    research = {
        "topic": "UiPath Document Understanding",
        "sources": [{"source_id": "S1", "title": "DU Intro", "url": "https://docs.uipath.com/du"}],
        "verified_facts": [{"fact": "DU extracts structured data.", "source_id": "S1"}],
        "terminology": [],
    }
    script = {
        "title": "DU Tutorial",
        "scenes": [
            {
                "scene_id": "scene_01",
                "title": "Valid Scene",
                "narration": "UiPath Document Understanding helps teams automate complex document extraction across enterprise workflows reliably every single day.",
                "source_ids": ["S1"],
            },
            {
                "scene_id": "scene_02",
                "title": "Bad Citation Scene",
                "narration": "This scene cites a completely fabricated documentation reference that does not exist anywhere in the retrieved research sources.",
                "source_ids": ["S99"],
                "source_urls": ["https://fake.example.com/du"],
            },
        ],
    }

    class _NoopLLM:
        last_usage = None

        async def generate(self, *a, **kw):
            self.last_usage = {"provider": "heuristic", "model_name": "heuristic-offline", "used_fallback": True}
            return "{}"

    report = await FactVerificationService(llm_provider=_NoopLLM()).verify(script, research)
    assert report["critical_error_count"] >= 1
    assert report["approval_allowed"] is False
    assert report["status"] == "critical_errors"


def test_storyboard_director_dynamic_types_and_demo_status():
    script = {
        "title": "UiPath Queues Masterclass",
        "scenes": [
            {"scene_id": "scene_01", "title": "Intro", "narration": "Welcome to UiPath Orchestrator Queues tutorial.", "visual_type": "title_hook"},
            {"scene_id": "scene_02", "title": "Architecture", "narration": "Let us explore the queue architecture and components.", "visual_type": "architecture_flow"},
            {"scene_id": "scene_03", "title": "Live Demo", "narration": "Now observe creating a queue in Orchestrator.", "demo_required": True},
            {"scene_id": "scene_04", "title": "Wrap Up", "narration": "Key takeaways for reliable queues.", "visual_type": "key_takeaways_outro"},
        ],
    }
    sb = StoryboardDirector().build_storyboard(script, visual_style="high_contrast_orange", demo_recordings={"scene_03": "/tmp/real.mp4"})
    assert sb["visual_style"] == "high_contrast_orange"
    assert sb["total_scenes"] == 4
    types = [s["visual_type"] for s in sb["scenes"]]
    assert all(types[i] != types[i + 1] for i in range(len(types) - 1))
    assert sb["scenes"][2]["demo_status"] == "user_supplied"
    assert sb["scenes"][2]["illustration_label"] == "REAL RECORDING"
    assert sb["scenes"][1]["illustration_label"] == "CONCEPTUAL ILLUSTRATION"

    # Without recording attached, demo scene honestly requires user recording
    sb2 = StoryboardDirector().build_storyboard(script, visual_style="unknown_style")
    assert sb2["visual_style"] == "autonomia_dark"
    assert "scene_03" in sb2["demo_scenes_pending_recording"]
    assert sb2["scenes"][2]["demo_status"] == "requires_user_recording"


def test_tts_voices_pronunciation_and_no_silent_fallback(tmp_path, monkeypatch):
    voices = TTSEngine.list_voices()
    assert len(voices) >= 4
    assert any(v["id"] == "en-US-ChristopherNeural" for v in voices)

    norm = normalize_pronunciation("Use UiPath Community AJIET, REFramework with XAML, OCR, API, and LUFS checks.")
    assert "A-J-I-E-T" in norm
    assert "R E Framework" in norm
    assert "Zamel" in norm
    assert "O C R" in norm
    assert "A P I" in norm
    assert "L U F S" in norm

    engine = TTSEngine(allow_fallback=False)

    async def _boom(text, output_path):
        raise RuntimeError("mocked tts outage")

    monkeypatch.setattr(engine, "_synthesize_edge_tts", _boom)
    with pytest.raises(TTSSynthesisError):
        engine.synthesize_speech("Hello UiPath world", tmp_path / "fail.wav")
    assert not (tmp_path / "fail.wav").exists()


def test_numpy_ambient_bed_8_minutes_and_sfx(tmp_path):
    bed = generate_ambient_bed(480.0, tmp_path / "bed8.wav", sample_rate=24000)
    with wave.open(str(bed), "rb") as wf:
        assert wf.getframerate() == 24000
        assert wf.getnframes() == 480 * 24000

    chime = generate_transition_sfx(tmp_path / "chime.wav", sfx_type="chime")
    whoosh = generate_transition_sfx(tmp_path / "whoosh.wav", sfx_type="whoosh")
    assert chime.exists() and chime.stat().st_size > 1000
    assert whoosh.exists() and whoosh.stat().st_size > 1000


def test_subtitle_generator_uses_real_word_timings(tmp_path):
    scenes = [{
        "duration": 5.0,
        "narration": "UiPath queues handle retries cleanly.",
        "word_timings": [
            {"text": "UiPath", "offset_sec": 0.1, "duration_sec": 0.4},
            {"text": "queues", "offset_sec": 0.55, "duration_sec": 0.35},
            {"text": "handle", "offset_sec": 0.95, "duration_sec": 0.3},
            {"text": "retries", "offset_sec": 1.3, "duration_sec": 0.45},
            {"text": "cleanly.", "offset_sec": 1.8, "duration_sec": 0.4},
        ],
    }]
    srt = SubtitleGenerator.generate_srt(scenes, tmp_path / "word.srt").read_text()
    ass = SubtitleGenerator.generate_ass(scenes, tmp_path / "word.ass").read_text()
    assert "00:00:00,100 -->" in srt
    assert "UiPath queues handle retries cleanly." in srt
    assert "\\kf40" in ass


def test_demo_capture_honest_detection_and_validation(tmp_path):
    status = detect_uipath_studio_available()
    assert "available" in status and isinstance(status["available"], bool)

    with pytest.raises(ValueError, match="Unsupported recording format"):
        register_user_recording(tmp_path, "scene_01", b"x" * 2000, "bad.txt")
    with pytest.raises(ValueError, match="empty or too small"):
        register_user_recording(tmp_path, "scene_01", b"tiny", "demo.mp4")


def test_video_qa_checks_audio_metrics_and_factual_errors(tmp_path, monkeypatch):
    import backend.app.media.video_qa as vqa_mod
    monkeypatch.setattr(vqa_mod, "PROJECTS_DIR", tmp_path)

    pid = "qa_metrics_proj"
    pdir = tmp_path / pid
    (pdir / "audio").mkdir(parents=True)
    wav = pdir / "audio" / "s1.wav"
    wav.write_bytes(b"RIFF" + b"\x00" * 2000)
    (pdir / "master_16x9.mp4").write_bytes(b"\x00" * 4096)
    (pdir / "thumbnail.png").write_bytes(b"PNG")
    manifest = {
        "project_id": pid,
        "title": "QA Test",
        "status": "draft",
        "total_duration": 30.0,
        "repair_attempts": 0,
        "factual_verification": {"status": "critical_errors", "critical_error_count": 2},
        "scenes": [
            {"scene_id": "s1", "scene_number": 1, "duration": 10.0, "start_timestamp": 0.0, "end_timestamp": 10.0, "voiceover_asset": str(wav)},
            {"scene_id": "s2", "scene_number": 2, "duration": 10.0, "start_timestamp": 10.0, "end_timestamp": 20.0, "voiceover_asset": str(wav)},
            {"scene_id": "s3", "scene_number": 3, "duration": 10.0, "start_timestamp": 20.0, "end_timestamp": 30.0, "voiceover_asset": str(wav)},
        ],
    }
    (pdir / "production_manifest.json").write_text(json.dumps(manifest), encoding="utf-8")

    qa = VideoQAService()
    monkeypatch.setattr(qa, "get_probe_info", lambda p: {
        "has_video": True, "has_audio": True, "duration": 10.0, "width": 1920, "height": 1080, "fps": 30.0
    })
    monkeypatch.setattr(qa, "measure_audio_metrics", lambda p: {
        "mean_volume_db": -38.0, "max_volume_db": 0.0, "integrated_lufs": -28.0, "silence_events": 4
    })
    monkeypatch.setattr(qa, "measure_audio_tail", lambda *a, **kw: {
        "decoded": True, "duration_seconds": 30.0, "tail_rms_dbfs": {"26.00-27.00s": -42.0}, "fade_rms_dbfs": -58.0,
        "audible_pre_fade_tail": True, "non_silent_fade_window": True,
    })
    monkeypatch.setattr(qa, "full_decode_ok", lambda p: True)
    monkeypatch.setattr(qa, "inspect_visuals", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_subtitles", lambda *a, **kw: ([], 100.0))

    rep = qa.inspect_video(pid)
    assert rep["passed"] is False
    exps = " ".join(d["explanation"].lower() for d in rep["defects"])
    assert "clipping" in exps
    assert "too low" in exps
    assert "loudness" in exps
    assert "silence" in exps
    assert "factual" in exps


@pytest.mark.asyncio
async def test_shrinithi_script_agent_expands_short_draft_and_accumulates_tokens():
    short_narration = " ".join(["queues"] * 40)
    expanded_narration = " ".join(["orchestrator"] * 220)

    class _TwoPassLLM:
        def __init__(self):
            self.calls = 0
            self.last_usage = None

        async def generate(self, prompt, system_prompt=None, role="general", expect_json=None, max_tokens=None):
            self.calls += 1
            if self.calls == 1:
                self.last_usage = {
                    "provider": "nemotron",
                    "model_name": "nvidia/nemotron-3-ultra-550b-a55b",
                    "used_fallback": False,
                    "prompt_tokens": 500,
                    "completion_tokens": 300,
                    "total_tokens": 800,
                    "cost_usd": 0.01,
                }
                scenes = [
                    {"scene_id": f"scene_{i+1:02d}", "title": f"S{i+1}", "narration": short_narration, "source_ids": ["S1"]}
                    for i in range(5)
                ]
            else:
                self.last_usage = {
                    "provider": "nemotron",
                    "model_name": "nvidia/nemotron-3-ultra-550b-a55b",
                    "used_fallback": False,
                    "prompt_tokens": 700,
                    "completion_tokens": 1100,
                    "total_tokens": 1800,
                    "cost_usd": 0.02,
                }
                scenes = [
                    {"scene_id": f"scene_{i+1:02d}", "title": f"S{i+1}", "narration": expanded_narration, "source_ids": ["S1"]}
                    for i in range(5)
                ]
            return json.dumps({"title": "Queues Guide", "scenes": scenes})

    agent = ShrinithiScriptAgent()
    fake_llm = _TwoPassLLM()
    agent.llm = fake_llm
    res = await agent.execute({
        "prompt": "UiPath Orchestrator Queues",
        "target_duration_minutes": 7.5,
        "sources": [{"source_id": "S1", "title": "About Queues", "url": "https://docs.uipath.com/orchestrator/about-queues"}],
        "verified_facts": [{"fact": "Queues hold work items.", "source_id": "S1"}],
    })
    script = res["script"]
    assert fake_llm.calls == 2
    assert script["word_count_retry_used"] is True
    assert script["total_word_count"] == 1100
    assert script["meets_word_count_target"] is True
    assert script["used_fallback"] is False
    assert fake_llm.last_usage["prompt_tokens"] == 1200
    assert fake_llm.last_usage["completion_tokens"] == 1400
    assert fake_llm.last_usage["total_tokens"] == 2600


def test_kokoro_voice_registration_and_missing_dep_error(tmp_path, monkeypatch):
    voices = TTSEngine.list_voices()
    ids = {v["id"] for v in voices}
    assert set(APPROVED_KOKORO_VOICES.keys()).issubset(ids)
    for vid in APPROVED_KOKORO_VOICES:
        entry = next(v for v in voices if v["id"] == vid)
        assert entry["backend"] == "kokoro"
        assert entry["word_timestamps"] is False

    info = detect_kokoro_available()
    assert "available" in info and "approved_voices" in info

    monkeypatch.setattr(
        "backend.app.media.tts_engine.detect_kokoro_available",
        lambda: {"available": False, "approved_voices": sorted(APPROVED_KOKORO_VOICES.keys()), "missing": ["kokoro"], "reason": "mock missing kokoro"},
    )
    engine = TTSEngine(voice="kokoro_af_bella", allow_fallback=False)
    with pytest.raises(TTSSynthesisError, match="mock missing kokoro"):
        engine.synthesize_speech("Test Kokoro voice", tmp_path / "k.wav")
    assert not (tmp_path / "k.wav").exists()


def test_phase26_styles_renderer_adapters_and_still_exclusion(tmp_path):
    expected_styles = {
        "corporate_cinematic",
        "educational_documentary",
        "motion_graphics",
        "product_showcase",
        "social_short_form",
    }
    assert expected_styles.issubset(set(VISUAL_STYLES.keys()))
    assert select_creative_style("Create an Instagram Reel", platform="instagram") == "social_short_form"
    assert select_creative_style("Product launch showcase for AUTONOMIA") == "product_showcase"
    assert select_creative_style("Corporate overview for executives") == "corporate_cinematic"
    assert select_creative_style("Animated infographic motion graphic") == "motion_graphics"
    assert select_creative_style("Explain UiPath Queues tutorial") == "educational_documentary"

    assert RendererAdapterRegistry.select_adapter("corporate_cinematic").adapter_id == "cinematic_image_led"
    assert RendererAdapterRegistry.select_adapter("product_showcase").adapter_id == "cinematic_image_led"
    assert RendererAdapterRegistry.select_adapter("educational_documentary").adapter_id == "chrome_tutorial"
    assert RendererAdapterRegistry.select_adapter("social_short_form").adapter_id == "social_short_form"

    stills = list_approved_stills()
    still_names = {p.name for p in stills}
    assert len(stills) == 7
    assert still_names.isdisjoint(EXCLUDED_STILL_NAMES)
    assert not (CINEMATIC_STILLS_DIR / "07_operations_review.jpg").exists()

    adapter = CinematicImageLedAdapter()
    out_png = adapter.render_frame(
        scene={"scene_number": 1, "title": "UiPath Showcase", "chapter": "INTRO", "on_screen_text": ["Conceptual visual"]},
        output_path=tmp_path / "cinematic_frame.png",
        width=1280,
        height=720,
    )
    assert out_png.exists() and out_png.stat().st_size > 10_000


def test_timeline_conformance_arbitrary_duration_and_publication_gate(tmp_path, monkeypatch):
    import backend.app.media.video_qa as vqa_mod
    monkeypatch.setattr(vqa_mod, "PROJECTS_DIR", tmp_path)

    qa = VideoQAService()
    valid_manifest = {
        "total_duration": 450.0,
        "scenes": [
            {"scene_id": "s1", "duration": 150.0, "start_timestamp": 0.0, "end_timestamp": 150.0, "demo_status": "not_required"},
            {"scene_id": "s2", "duration": 150.0, "start_timestamp": 150.0, "end_timestamp": 300.0, "demo_status": "not_required"},
            {"scene_id": "s3", "duration": 150.0, "start_timestamp": 300.0, "end_timestamp": 450.0, "demo_status": "not_required"},
        ],
    }
    res_ok = qa.check_timeline_conformance(valid_manifest, tmp_path)
    assert res_ok["passed"] is True
    assert all(res_ok["checks"].values())

    bad_manifest = {
        "total_duration": 100.0,
        "scenes": [
            {"scene_id": "dup", "duration": 50.0, "start_timestamp": 0.0, "end_timestamp": 50.0, "demo_status": "requires_user_recording"},
            {"scene_id": "dup", "duration": 0.0, "start_timestamp": 60.0, "end_timestamp": 60.0, "demo_status": "not_required"},
        ],
    }
    res_bad = qa.check_timeline_conformance(bad_manifest, tmp_path)
    assert res_bad["passed"] is False
    assert res_bad["checks"]["unique_shot_ids"] is False
    assert res_bad["checks"]["positive_durations"] is False
    assert res_bad["checks"]["contiguous_timeline"] is False
    assert res_bad["checks"]["no_pending_demo_placeholders"] is False

    # publication_ready must stay False until final human release approval AND zero pending demos
    pid = "gate_proj"
    pdir = tmp_path / pid
    (pdir / "audio").mkdir(parents=True)
    wav = pdir / "audio" / "s1.wav"
    wav.write_bytes(b"RIFF" + b"\x00" * 2000)
    (pdir / "master_16x9.mp4").write_bytes(b"\x00" * 4096)
    (pdir / "thumbnail.png").write_bytes(b"PNG")
    manifest = {
        "project_id": pid,
        "title": "Gate Test",
        "status": "draft",
        "total_duration": 30.0,
        "repair_attempts": 0,
        "human_approvals": {"final_release": "pending"},
        "scenes": [
            {"scene_id": "s1", "scene_number": 1, "duration": 10.0, "start_timestamp": 0.0, "end_timestamp": 10.0, "voiceover_asset": str(wav), "demo_status": "requires_user_recording"},
            {"scene_id": "s2", "scene_number": 2, "duration": 10.0, "start_timestamp": 10.0, "end_timestamp": 20.0, "voiceover_asset": str(wav)},
            {"scene_id": "s3", "scene_number": 3, "duration": 10.0, "start_timestamp": 20.0, "end_timestamp": 30.0, "voiceover_asset": str(wav)},
        ],
    }
    (pdir / "production_manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    monkeypatch.setattr(qa, "get_probe_info", lambda p: {
        "has_video": True, "has_audio": True, "duration": 30.0, "width": 1920, "height": 1080, "fps": 30.0
    })
    monkeypatch.setattr(qa, "measure_audio_metrics", lambda p: {
        "mean_volume_db": -18.0, "max_volume_db": -1.5, "integrated_lufs": -16.0, "silence_events": 0
    })
    monkeypatch.setattr(qa, "measure_audio_tail", lambda *a, **kw: {
        "decoded": True, "duration_seconds": 30.0, "tail_rms_dbfs": {"26.00-27.00s": -30.0}, "fade_rms_dbfs": -42.0,
        "audible_pre_fade_tail": True, "non_silent_fade_window": True,
    })
    monkeypatch.setattr(qa, "full_decode_ok", lambda p: True)
    monkeypatch.setattr(qa, "inspect_visuals", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_subtitles", lambda *a, **kw: ([], 100.0))
    rep = qa.inspect_video(pid)
    assert rep["passed"] is True
    assert rep["publication_ready"] is False
    assert rep["timeline_conformance"]["pending_demo_recordings"] == ["s1"]


def test_align_word_timings_restores_display_acronyms_and_punctuation():
    from backend.app.media.tts_engine import align_word_timings_to_display_text

    original = "Validate AJIET, JSON, CSV, and API payloads for SLA."
    raw = [
        {"text": "Validate", "offset_sec": 0.0, "duration_sec": 0.3},
        {"text": "A-J-I-E-T", "offset_sec": 0.31, "duration_sec": 0.85},
        {"text": "Jay-son", "offset_sec": 1.2, "duration_sec": 0.4},
        {"text": "C", "offset_sec": 1.65, "duration_sec": 0.1},
        {"text": "S", "offset_sec": 1.76, "duration_sec": 0.1},
        {"text": "V", "offset_sec": 1.87, "duration_sec": 0.15},
        {"text": "and", "offset_sec": 2.05, "duration_sec": 0.15},
        {"text": "A", "offset_sec": 2.22, "duration_sec": 0.1},
        {"text": "P", "offset_sec": 2.33, "duration_sec": 0.1},
        {"text": "I", "offset_sec": 2.44, "duration_sec": 0.12},
        {"text": "payloads", "offset_sec": 2.58, "duration_sec": 0.35},
        {"text": "for", "offset_sec": 2.95, "duration_sec": 0.12},
        {"text": "S", "offset_sec": 3.10, "duration_sec": 0.1},
        {"text": "L", "offset_sec": 3.21, "duration_sec": 0.1},
        {"text": "A", "offset_sec": 3.32, "duration_sec": 0.12},
    ]
    aligned = align_word_timings_to_display_text(original, raw)
    assert [t["text"] for t in aligned] == ["Validate", "AJIET,", "JSON,", "CSV,", "and", "API", "payloads", "for", "SLA."]
    assert aligned[1]["offset_sec"] == 0.31
    assert aligned[2]["offset_sec"] == 1.2
    assert aligned[3]["duration_sec"] == pytest.approx(0.37, abs=0.01)
    assert aligned[5]["duration_sec"] == pytest.approx(0.34, abs=0.01)
