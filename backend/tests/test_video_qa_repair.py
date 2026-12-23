"""
Unit and Integration Tests for Autonomous Video Quality Assurance,
Self-Repair Engine, and NVIDIA Nemotron 3 Ultra Provider Integration.
"""

import pytest
import os
import json
import shutil
from pathlib import Path
from PIL import Image

from backend.app.media.video_qa import VideoQAService, DefectSeverity, DefectCategory
from backend.app.media.video_renderer import VideoRenderer
from backend.app.engine.llm_provider import NemotronLLMProvider, LLMFactory, HeuristicLLMProvider
from backend.app.config import PROJECTS_DIR


@pytest.fixture
def sample_project_env(tmp_path):
    """Sets up an isolated project directory with production manifest and dummy media."""
    project_id = "test_qa_proj_99"
    proj_dir = tmp_path / project_id
    proj_dir.mkdir(parents=True, exist_ok=True)
    audio_dir = proj_dir / "audio"
    scenes_dir = proj_dir / "scenes"
    audio_dir.mkdir(exist_ok=True)
    scenes_dir.mkdir(exist_ok=True)

    manifest = {
        "project_id": project_id,
        "title": "UiPath Studio Automation Masterclass",
        "status": "draft",
        "total_duration": 30.0,
        "repair_attempts": 0,
        "quality_score": 0.0,
        "scenes": [
            {
                "scene_id": "scene_01",
                "scene_number": 1,
                "chapter": "Chapter 1: The Core Automation Challenge",
                "title": "Manual Repetition vs Intelligent RPA",
                "narration": "Welcome to UiPath Community AJIET. In this masterclass we automate invoices.",
                "duration": 15.0,
                "start_timestamp": 0.0,
                "end_timestamp": 15.0,
                "voiceover_asset": str(audio_dir / "scene_01.wav"),
                "generation_history": []
            },
            {
                "scene_id": "scene_02",
                "scene_number": 2,
                "chapter": "Chapter 2: UiPath Studio Architecture & Interface",
                "title": "Studio IDE Deep Dive & Package Configuration",
                "narration": "Let us explore the modern UI automation activities in UiPath Studio.",
                "duration": 15.0,
                "start_timestamp": 15.0,
                "end_timestamp": 30.0,
                "voiceover_asset": str(audio_dir / "scene_02.wav"),
                "generation_history": []
            }
        ],
        "defects": []
    }

    manifest_file = proj_dir / "production_manifest.json"
    manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Create dummy audio files
    (audio_dir / "scene_01.wav").write_bytes(b"RIFF" + b"\x00" * 1200)
    (audio_dir / "scene_02.wav").write_bytes(b"RIFF" + b"\x00" * 1200)

    # Create dummy srt
    srt_content = (
        "1\n00:00:01,000 --> 00:00:04,000\nWelcome to UiPath Community AJIET.\n\n"
        "2\n00:00:16,000 --> 00:00:20,000\nLet us explore UiPath Studio modern UI automation.\n\n"
    )
    (proj_dir / "subtitles.srt").write_text(srt_content, encoding="utf-8")

    # Mock PROJECTS_DIR redirection
    original_projects_dir = PROJECTS_DIR

    yield proj_dir, manifest

    shutil.rmtree(proj_dir, ignore_errors=True)


# =====================================================================
# 1. TEST NEMOTRON 3 ULTRA LLM PROVIDER
# =====================================================================

@pytest.mark.asyncio
async def test_nemotron_provider_initialization_and_usage_tracking(monkeypatch):
    """Verifies Nemotron 3 Ultra configuration, mocked API calls, token telemetry, and fallback."""
    import httpx
    from unittest.mock import MagicMock, AsyncMock
    import backend.app.engine.llm_provider as llm_mod

    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)

    # 1. Unconfigured provider falls back to heuristic and reports honest zero-token usage
    unconf = NemotronLLMProvider(api_key="")
    assert unconf.model == "nvidia/nemotron-3-ultra-550b-a55b"
    assert unconf.base_url == "https://integrate.api.nvidia.com/v1"

    conn = await unconf.test_connection()
    assert conn["status"] == "unconfigured"

    res_fallback = await unconf.generate("Create a YouTube script about UiPath Automation", role="scriptwriter")
    parsed = json.loads(res_fallback)
    assert "title" in parsed
    assert "scenes" in parsed
    assert len(parsed["scenes"]) >= 5
    assert unconf.last_usage is not None
    assert unconf.last_usage["model_name"] == "heuristic-offline"
    assert unconf.last_usage["prompt_tokens"] == 0
    assert unconf.last_usage["completion_tokens"] == 0
    assert unconf.last_usage["cost_usd"] == 0.0
    assert unconf.last_usage["used_fallback"] is True

    # 2. Configured provider with mocked httpx.AsyncClient (no live network)
    usage_before = LLMFactory.get_nemotron_usage()
    mock_ping_resp = MagicMock()
    mock_ping_resp.status_code = 200
    mock_ping_resp.json.return_value = {
        "choices": [{"message": {"content": "PONG"}}],
        "usage": {"prompt_tokens": 10, "completion_tokens": 1, "total_tokens": 11},
    }
    mock_gen_resp = MagicMock()
    mock_gen_resp.status_code = 200
    mock_gen_resp.json.return_value = {
        "choices": [{"message": {"content": json.dumps({"title": "Mocked", "scenes": [{"scene_number": 1}]})}}],
        "usage": {"prompt_tokens": 120, "completion_tokens": 80, "total_tokens": 200},
    }

    mock_client = AsyncMock()
    mock_client.post.side_effect = [mock_ping_resp, mock_gen_resp]
    mock_cm = AsyncMock()
    mock_cm.__aenter__.return_value = mock_client
    mock_cm.__aexit__.return_value = None

    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: mock_cm)

    configured = NemotronLLMProvider(api_key="test-fake-nvidia-key")
    conn_live = await configured.test_connection()
    assert conn_live["status"] == "connected"
    assert conn_live["response"] == "PONG"

    gen_out = await configured.generate("Create a YouTube script about UiPath Queues", role="scriptwriter")
    assert json.loads(gen_out)["title"] == "Mocked"
    assert configured.last_usage is not None
    assert configured.last_usage["model_name"] == "nvidia/nemotron-3-ultra-550b-a55b"
    assert configured.last_usage["prompt_tokens"] == 120
    assert configured.last_usage["completion_tokens"] == 80
    assert configured.last_usage["total_tokens"] == 200
    assert configured.last_usage["used_fallback"] is False
    assert configured.last_usage["cost_usd"] == pytest.approx((200 / 1000.0) * llm_mod.ESTIMATED_COST_PER_1K_TOKENS)

    usage_after = LLMFactory.get_nemotron_usage()
    assert usage_after["prompt_tokens"] == usage_before["prompt_tokens"] + 120
    assert usage_after["completion_tokens"] == usage_before["completion_tokens"] + 80
    assert usage_after["total_tokens"] == usage_before["total_tokens"] + 200

    # 3. Network failure falls back cleanly and reports heuristic usage (never Nemotron tokens)
    mock_fail_client = AsyncMock()
    mock_fail_client.post.side_effect = httpx.ConnectError("mocked offline")
    mock_fail_cm = AsyncMock()
    mock_fail_cm.__aenter__.return_value = mock_fail_client
    mock_fail_cm.__aexit__.return_value = None
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: mock_fail_cm)

    failing = NemotronLLMProvider(api_key="test-fake-nvidia-key", max_retries=1)
    fallback_out = await failing.generate("Create a YouTube script about UiPath Selectors", role="scriptwriter")
    assert "scenes" in json.loads(fallback_out)
    assert failing.last_usage["model_name"] == "heuristic-offline"
    assert failing.last_usage["prompt_tokens"] == 0
    assert failing.last_usage["completion_tokens"] == 0
    assert failing.last_usage["used_fallback"] is True


# =====================================================================
# 2. TEST DEFECT DETECTION AGENTS
# =====================================================================

def test_technical_inspector_missing_video(tmp_path):
    """Verifies Technical Inspector catches missing/corrupt exports."""
    qa = VideoQAService()
    fake_path = tmp_path / "non_existent.mp4"
    defects, score = qa.inspect_technical(fake_path)

    assert len(defects) > 0
    assert defects[0]["severity"] == DefectSeverity.CRITICAL
    assert defects[0]["category"] == DefectCategory.TECHNICAL
    assert score == 0.0


def test_story_inspector_sequence_and_scene_count():
    """Verifies Story Inspector enforces pedagogical continuity and scene thresholds."""
    qa = VideoQAService()

    # Incomplete scene count (< 3 scenes)
    incomplete_manifest = {"scenes": [{"scene_id": "scene_01", "scene_number": 1}]}
    defects, score = qa.inspect_story(incomplete_manifest)
    assert any(d["severity"] == DefectSeverity.CRITICAL for d in defects)
    assert score < 70.0

    # Sequence mismatch (scene 1, then scene 4)
    scrambled_manifest = {
        "scenes": [
            {"scene_id": "s1", "scene_number": 1},
            {"scene_id": "s2", "scene_number": 4},
            {"scene_id": "s3", "scene_number": 3}
        ]
    }
    defects2, score2 = qa.inspect_story(scrambled_manifest)
    assert any(d["category"] == DefectCategory.STORY for d in defects2)


def test_subtitle_inspector_detects_overlap_and_overflow(tmp_path):
    """Verifies Subtitle Inspector catches overlapping cues and line length overflow."""
    qa = VideoQAService()
    proj_dir = tmp_path / "sub_test"
    proj_dir.mkdir(parents=True)

    # Deliberately overlapping subtitle cues
    bad_srt = (
        "1\n00:00:01,000 --> 00:00:05,000\nFirst line caption that plays for 5 seconds.\n\n"
        "2\n00:00:04,000 --> 00:00:08,000\nThis line overlaps the previous one by a whole second and is excessively long exceeding safe margins.\n\n"
    )
    (proj_dir / "subtitles.srt").write_text(bad_srt, encoding="utf-8")

    manifest = {"scenes": [], "total_duration": 10.0}
    defects, score = qa.inspect_subtitles(manifest, proj_dir)

    assert len(defects) >= 1
    assert any(d["category"] == DefectCategory.SUBTITLE for d in defects)
    assert score < 100.0


def test_audio_inspector_detects_missing_voiceover(tmp_path):
    """Verifies Audio Inspector catches missing voiceover audio assets."""
    qa = VideoQAService()
    proj_dir = tmp_path / "audio_test"
    proj_dir.mkdir(parents=True)

    manifest = {
        "scenes": [
            {
                "scene_id": "scene_01",
                "chapter": "Chapter 1",
                "voiceover_asset": str(proj_dir / "missing_audio.wav"),
                "duration": 10.0
            }
        ]
    }
    defects, score = qa.inspect_audio(manifest, proj_dir)
    assert len(defects) >= 1
    assert defects[0]["severity"] == DefectSeverity.CRITICAL
    assert defects[0]["category"] == DefectCategory.AUDIO


# =====================================================================
# 3. TEST AUTONOMOUS SCENE REPAIR & INDEPENDENT RE-RENDERING
# =====================================================================

@pytest.mark.asyncio
async def test_autonomous_scene_repair_preserves_unaffected_scenes(tmp_path, monkeypatch):
    """
    CRITICAL TEST:
    Verifies that autonomous repair:
    1. Identifies the defective scene (scene_02).
    2. Re-renders ONLY the defective scene.
    3. Preserves approved, unaffected scenes (scene_01 is untouched).
    4. Reassembles the full video and updates manifest.
    """
    project_id = "test_repair_pipeline"
    proj_dir = tmp_path / project_id
    proj_dir.mkdir(parents=True, exist_ok=True)
    scenes_dir = proj_dir / "scenes"
    audio_dir = proj_dir / "audio"
    scenes_dir.mkdir(exist_ok=True)
    audio_dir.mkdir(exist_ok=True)

    # Monkeypatch PROJECTS_DIR
    import backend.app.media.video_qa as vqa_module
    monkeypatch.setattr(vqa_module, "PROJECTS_DIR", tmp_path)

    # Scene 1 is approved and already rendered
    s1_file = scenes_dir / "scene_01.mp4"
    s1_file.write_bytes(b"EXISTING_VALID_SCENE_1_BYTES")
    s1_mtime_before = s1_file.stat().st_mtime

    # Scene 2 is defective (e.g. black frame defect)
    s2_file = scenes_dir / "scene_02.mp4"
    s2_file.write_bytes(b"DEFECTIVE_SCENE_2_BYTES")

    manifest = {
        "project_id": project_id,
        "title": "UiPath Test Automation",
        "status": "repair_required",
        "repair_attempts": 0,
        "quality_score": 65.0,
        "total_duration": 20.0,
        "scenes": [
            {
                "scene_id": "scene_01",
                "scene_number": 1,
                "chapter": "Chapter 1",
                "title": "Intro",
                "narration": "Intro narration",
                "duration": 10.0,
                "start_timestamp": 0.0,
                "end_timestamp": 10.0,
                "voiceover_asset": str(audio_dir / "scene_01.wav"),
                "generation_history": []
            },
            {
                "scene_id": "scene_02",
                "scene_number": 2,
                "chapter": "Chapter 2",
                "title": "Core Automation",
                "narration": "Core narration",
                "duration": 10.0,
                "start_timestamp": 10.0,
                "end_timestamp": 20.0,
                "voiceover_asset": str(audio_dir / "scene_02.wav"),
                "generation_history": []
            }
        ],
        "defects": [
            {
                "defect_id": "def_vis_sample",
                "scene_id": "scene_02",
                "timestamp_range": [10.0, 20.0],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.VISUAL,
                "explanation": "Black frame detected in scene_02.",
                "evidence": {"mean_luminance": 1.2},
                "recommended_correction": "Regenerate visual graphics.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected"
            }
        ]
    }

    manifest_file = proj_dir / "production_manifest.json"
    manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Mock video renderer to test preservation logic
    class MockVideoRenderer:
        def __init__(self):
            self.rendered_scenes = []

        async def render_single_scene(self, p_dir, sc, total_scenes=2):
            self.rendered_scenes.append(sc["scene_id"])
            repaired_file = Path(p_dir) / "scenes" / f"{sc['scene_id']}.mp4"
            repaired_file.write_bytes(b"REPAIRED_SCENE_NEW_BYTES")
            return repaired_file

        async def assemble_video_from_scenes(self, p_dir, scs):
            master_file = Path(p_dir) / "master_16x9.mp4"
            master_file.write_bytes(b"ASSEMBLED_MASTER_BYTES")
            return master_file

    qa_service = VideoQAService()
    mock_renderer = MockVideoRenderer()

    # Execute Autonomous Repair
    repair_result = await qa_service.autonomous_repair(project_id, mock_renderer)

    # 1. Verify that ONLY scene_02 was re-rendered
    assert "scene_02" in mock_renderer.rendered_scenes
    assert "scene_01" not in mock_renderer.rendered_scenes  # Scene 1 was preserved untouched!

    # 2. Verify Scene 1 file content was NOT overwritten
    assert s1_file.read_bytes() == b"EXISTING_VALID_SCENE_1_BYTES"

    # 3. Verify Scene 2 was updated with repaired content
    assert s2_file.read_bytes() == b"REPAIRED_SCENE_NEW_BYTES"

    # 4. Verify updated manifest attempts
    updated_manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    assert updated_manifest["repair_attempts"] == 1
    assert len(updated_manifest["scenes"][1]["generation_history"]) == 1
    assert updated_manifest["scenes"][1]["generation_history"][0]["action"] == "autonomous_repair_rerender"


# =====================================================================
# 4. RESOLUTION, THUMBNAIL & CONFIG PATH REGRESSION TESTS
# =====================================================================

def test_technical_inspector_resolution_validation(tmp_path, monkeypatch):
    """Verifies VideoQA accepts 1920x1080 (16:9) and 1080x1920 (9:16), rejects 1280x720 for 16:9."""
    qa = VideoQAService()
    video_file = tmp_path / "sample.mp4"
    video_file.write_bytes(b"\x00" * 2048)
    monkeypatch.setattr(qa, "full_decode_ok", lambda p: True)

    # 1920x1080 passes for 16:9
    monkeypatch.setattr(qa, "get_probe_info", lambda p: {
        "has_video": True, "has_audio": True, "duration": 60.0, "width": 1920, "height": 1080, "fps": 30.0,
        "video_codec": "h264", "audio_codec": "aac"
    })
    defects_16x9, score_16x9 = qa.inspect_technical(video_file, expected_aspect="16:9")
    assert defects_16x9 == []
    assert score_16x9 == 100.0

    # 1080x1920 passes for 9:16
    monkeypatch.setattr(qa, "get_probe_info", lambda p: {
        "has_video": True, "has_audio": True, "duration": 30.0, "width": 1080, "height": 1920, "fps": 30.0,
        "video_codec": "h264", "audio_codec": "aac"
    })
    defects_9x16, score_9x16 = qa.inspect_technical(video_file, expected_aspect="9:16")
    assert defects_9x16 == []
    assert score_9x16 == 100.0

    # 1280x720 triggers resolution mismatch for 16:9
    monkeypatch.setattr(qa, "get_probe_info", lambda p: {
        "has_video": True, "has_audio": True, "duration": 60.0, "width": 1280, "height": 720, "fps": 30.0,
        "video_codec": "h264", "audio_codec": "aac"
    })
    defects_bad, score_bad = qa.inspect_technical(video_file, expected_aspect="16:9")
    assert len(defects_bad) == 1
    assert "1920x1080" in defects_bad[0]["explanation"]
    assert score_bad == 80.0


def test_inspect_video_recognises_thumbnail_png(tmp_path, monkeypatch):
    """Verifies VideoQA accepts thumbnail.png (and flags missing thumbnail when neither png nor jpg exists)."""
    import backend.app.media.video_qa as vqa_module
    monkeypatch.setattr(vqa_module, "PROJECTS_DIR", tmp_path)

    proj_id = "thumb_check_proj"
    proj_dir = tmp_path / proj_id
    proj_dir.mkdir(parents=True)
    manifest = {
        "project_id": proj_id,
        "title": "Thumb Check",
        "status": "draft",
        "total_duration": 10.0,
        "repair_attempts": 0,
        "scenes": [
            {"scene_id": "s1", "scene_number": 1, "duration": 4.0, "start_timestamp": 0.0, "end_timestamp": 4.0},
            {"scene_id": "s2", "scene_number": 2, "duration": 3.0, "start_timestamp": 4.0, "end_timestamp": 7.0},
            {"scene_id": "s3", "scene_number": 3, "duration": 3.0, "start_timestamp": 7.0, "end_timestamp": 10.0},
        ],
    }
    (proj_dir / "production_manifest.json").write_text(json.dumps(manifest), encoding="utf-8")

    qa = VideoQAService()
    monkeypatch.setattr(qa, "inspect_technical", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_visuals", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_audio", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_subtitles", lambda *a, **kw: ([], 100.0))
    monkeypatch.setattr(qa, "inspect_story", lambda *a, **kw: ([], 100.0))

    # Missing both -> flags defect
    report_missing = qa.inspect_video(proj_id)
    assert report_missing["score_breakdown"]["branding_presentation"] == 70.0
    assert any("thumbnail" in d["explanation"].lower() for d in report_missing["defects"])

    # With thumbnail.png -> passes branding check
    (proj_dir / "thumbnail.png").write_bytes(b"PNG")
    report_png = qa.inspect_video(proj_id)
    assert report_png["score_breakdown"]["branding_presentation"] == 95.0
    assert not any("thumbnail" in d["explanation"].lower() for d in report_png["defects"])


@pytest.mark.asyncio
async def test_config_based_asset_paths(monkeypatch, tmp_path):
    """Verifies media modules resolve assets from config.ASSETS_DIR instead of hardcoded desktop paths."""
    import backend.app.config as cfg
    import backend.app.media.video_renderer as vr
    import backend.app.agents.departments as dept

    assert vr.AURI_WORKING_GIF == cfg.ASSETS_DIR / "sprites" / "auri" / "orbi_working.gif"
    assert "/home/arjun/Desktop/PROJECTS/" not in str(vr.AURI_WORKING_GIF)

    captured = {}

    class DummyThumbGen:
        def create_thumbnail(self, title, subtitle, output_path, mascot_path=None):
            captured["mascot_path"] = mascot_path
            captured["output_path"] = output_path
            return output_path

    monkeypatch.setattr(dept, "PROJECTS_DIR", tmp_path)
    agent = dept.VaishnaviDesignAgent()
    agent.generator = DummyThumbGen()
    res = await agent.execute({"project_id": "p1", "title": "Test Title"})

    assert captured["mascot_path"] == cfg.ASSETS_DIR / "branding" / "auri_mascot_clean.jpg"
    assert "/home/arjun/Desktop/PROJECTS/" not in str(captured["mascot_path"])
    assert captured["output_path"] == tmp_path / "p1" / "thumbnail.png"
    assert res["thumbnail"].endswith("thumbnail.png")


# =====================================================================
# 5. NEMOTRON HARDENING REGRESSION TESTS
# =====================================================================

def test_env_loading_and_provider_selection(tmp_path, monkeypatch):
    """Verifies .env loading honors override=False and LLMFactory respects LLM_PROVIDER."""
    from dotenv import load_dotenv
    import backend.app.config as cfg

    assert cfg.NEMOTRON_MAX_TOKENS == 8192

    fake_env = tmp_path / ".env"
    fake_env.write_text("TEST_AUTONOMIA_NEW=loaded\nTEST_AUTONOMIA_KEEP=from_file\n", encoding="utf-8")
    monkeypatch.delenv("TEST_AUTONOMIA_NEW", raising=False)
    monkeypatch.setenv("TEST_AUTONOMIA_KEEP", "from_shell")
    load_dotenv(fake_env, override=False)
    assert os.getenv("TEST_AUTONOMIA_NEW") == "loaded"
    assert os.getenv("TEST_AUTONOMIA_KEEP") == "from_shell"

    monkeypatch.setenv("LLM_PROVIDER", "nemotron")
    assert isinstance(LLMFactory.get_provider(), NemotronLLMProvider)

    monkeypatch.setenv("LLM_PROVIDER", "heuristic")
    assert isinstance(LLMFactory.get_provider(), HeuristicLLMProvider)


@pytest.mark.asyncio
async def test_nemotron_max_tokens_null_content_truncation_and_redaction(monkeypatch):
    """Verifies max_tokens defaults/overrides, null content, truncation, invalid JSON, and secret redaction."""
    import httpx
    from unittest.mock import MagicMock, AsyncMock
    import backend.app.engine.llm_provider as llm_mod

    fake_secret = "nvapi-SUPER-SECRET-TEST-KEY-98765"
    captured_payloads = []

    def _make_client_cm(responses):
        resp_iter = iter(responses)
        mock_client = AsyncMock()

        async def _fake_post(url, headers=None, json=None):
            captured_payloads.append(json)
            return next(resp_iter)

        mock_client.post.side_effect = _fake_post
        mock_cm = AsyncMock()
        mock_cm.__aenter__.return_value = mock_client
        mock_cm.__aexit__.return_value = None
        return mock_cm

    def _resp(status_code, body=None, text=""):
        r = MagicMock()
        r.status_code = status_code
        r.text = text
        r.json.return_value = body or {}
        return r

    # 1. Default max_tokens=8192 and test_connection uses max_tokens=128
    provider = NemotronLLMProvider(api_key=fake_secret, max_retries=1)
    assert provider.max_tokens == 8192

    # test_connection with null content must NOT report "connected"
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(200, {
            "choices": [{"message": {"content": None}, "finish_reason": "length"}],
            "usage": {"prompt_tokens": 20, "completion_tokens": 128, "total_tokens": 148},
        })
    ]))
    conn_null = await provider.test_connection()
    assert conn_null["status"] == "error"
    assert "null" in conn_null["error"].lower()
    assert captured_payloads[-1]["max_tokens"] == 128

    # 2. generate() with null content falls back transparently
    stats_before = LLMFactory.get_nemotron_usage()
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(200, {
            "choices": [{"message": {"content": None}, "finish_reason": "stop"}],
            "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
        })
    ]))
    await provider.generate("Explain queues", role="scriptwriter")
    assert captured_payloads[-1]["max_tokens"] == 8192
    assert provider.last_usage["used_fallback"] is True
    assert provider.last_usage["model_name"] == "heuristic-offline"
    assert "empty or null" in provider.last_usage["fallback_reason"].lower()
    assert LLMFactory.get_nemotron_usage()["successful_requests"] == stats_before["successful_requests"]

    # 3. Truncated response (finish_reason=length) with per-call max_tokens override
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(200, {
            "choices": [{"message": {"content": '{"title": "Partial'}, "finish_reason": "length"}],
            "usage": {
                "prompt_tokens": 50, "completion_tokens": 256, "total_tokens": 306,
                "completion_tokens_details": {"reasoning_tokens": 200},
            },
        })
    ]))
    await provider.generate("Create a script", role="scriptwriter", max_tokens=256)
    assert captured_payloads[-1]["max_tokens"] == 256
    assert provider.last_usage["used_fallback"] is True
    assert provider.last_usage["finish_reason"] == "length"
    assert provider.last_usage["reasoning_tokens"] == 200
    assert "truncated" in provider.last_usage["fallback_reason"].lower()

    # 4. Incomplete/invalid JSON with finish_reason=stop triggers fallback
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(200, {
            "choices": [{"message": {"content": '{"title": "Broken JSON'}, "finish_reason": "stop"}],
            "usage": {"prompt_tokens": 30, "completion_tokens": 10, "total_tokens": 40},
        })
    ]))
    await provider.generate("Create a script", role="scriptwriter")
    assert provider.last_usage["used_fallback"] is True
    assert "json" in provider.last_usage["fallback_reason"].lower()

    # 5. Valid fenced JSON succeeds with used_fallback=False
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(200, {
            "choices": [{"message": {"content": '```json\n{"title": "OK", "scenes": []}\n```'}, "finish_reason": "stop"}],
            "usage": {"prompt_tokens": 40, "completion_tokens": 20, "total_tokens": 60},
        })
    ]))
    ok_out = await provider.generate("Create a script", role="scriptwriter")
    assert "OK" in ok_out
    assert provider.last_usage["used_fallback"] is False
    assert provider.last_usage["model_name"] == llm_mod.NemotronLLMProvider().model
    assert provider.last_usage["finish_reason"] == "stop"

    # 6. API error echoing secret key is redacted in telemetry
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: _make_client_cm([
        _resp(401, text=f"Unauthorized for key {fake_secret}")
    ]))
    await provider.generate("Create a script", role="scriptwriter")
    assert provider.last_usage["used_fallback"] is True
    assert fake_secret not in (provider.last_usage["error"] or "")
    assert "[REDACTED]" in (provider.last_usage["error"] or "")
    assert fake_secret not in (LLMFactory.get_nemotron_usage()["last_error"] or "")
