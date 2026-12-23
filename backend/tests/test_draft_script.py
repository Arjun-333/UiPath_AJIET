"""Unit & integration tests for the user-supplied Draft Script core workflow."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import patch

import pytest

from backend.app.engine.draft_script_parser import parse_plain_text_draft, parse_user_draft_script
from backend.app.engine.storyboard_director import StoryboardDirector


def test_markdown_headings_preserved_and_duration_computed():
    md = """
    <!-- internal director note stripped -->
    ## 1. The Grounding Problem
    Large language models sound confident even when guessing about private enterprise policies. Retrieval-Augmented Generation keeps answers anchored in verified internal records without retraining model weights weekly.

    ## 2. Document Collection & Extraction
    Teams collect authoritative PDFs, DOCX guides, and CSV catalogs inside Orchestrator storage buckets. Native PDFs extract directly while scanned pages use OCR to recover readable text and page coordinates.
    """
    parsed = parse_plain_text_draft(md, title="Custom RAG Guide")
    assert parsed["script_source"] == "user_supplied_draft"
    assert len(parsed["scenes"]) == 2
    assert parsed["scenes"][0]["title"] == "1. The Grounding Problem"
    assert "director note" not in parsed["scenes"][0]["narration"]
    assert parsed["total_word_count"] > 45
    assert parsed["estimated_duration_seconds"] > 10.0

    sb = StoryboardDirector().build_storyboard(parsed)
    assert sb["total_scenes"] == 2
    assert sb["total_visual_beats"] >= 2


def test_plain_paragraphs_auto_group_into_balanced_sections():
    # ~1,000-word plain draft (no headings) auto-groups into 6-9 narrative sections
    long_para = " ".join(["This paragraph explains a real technical automation stage with concrete engineering steps and practical production guidance."] * 5)
    paras = [f"Part {i+1}. {long_para}" for i in range(14)]
    text = "\n\n".join(paras)
    parsed = parse_plain_text_draft(text, title="Plain Draft")
    assert 6 <= len(parsed["scenes"]) <= 9
    assert parsed["total_word_count"] == sum(s["word_count"] for s in parsed["scenes"])


def test_structured_json_draft_preserves_explicit_visual_beats():
    payload = {
        "title": "Structured JSON Video",
        "scenes": [
            {
                "scene_id": "scene_01",
                "title": "RAG Overview",
                "visual_type": "dark_rag_flow",
                "narration": "This scene walks through collection, extraction, and retrieval step by step with concrete examples.",
                "visual_beats": [
                    {"title": "Collect", "visual_type": "ecosystem_pipeline", "weight": 20},
                    {"title": "Retrieve", "visual_type": "dark_rag_flow", "weight": 20},
                ],
            }
        ],
    }
    parsed = parse_user_draft_script(title="", draft_text=json.dumps(payload), filename="draft.json")
    assert parsed["title"] == "Structured JSON Video"
    assert len(parsed["scenes"][0]["visual_beats"]) == 2
    sb = StoryboardDirector().build_storyboard(parsed)
    assert sb["total_visual_beats"] == 2
    assert [b["reference_grammar"] for b in sb["scenes"][0]["visual_beats"]] == ["R04", "R06"]


def test_invalid_drafts_rejected():
    with pytest.raises(ValueError):
        parse_user_draft_script(title="Empty", draft_text="   ")
    with pytest.raises(ValueError):
        parse_user_draft_script(title="Bad JSON", draft_text="{not valid json", filename="draft.json")
    with pytest.raises(ValueError):
        parse_user_draft_script(title="Missing scenes", script_json={"title": "Oops", "scenes": []})


@pytest.mark.asyncio
async def test_api_from_draft_and_replace_roundtrip(tmp_path: Path):
    from httpx import ASGITransport, AsyncClient
    from backend.app.main import app
    from backend.app.engine.orchestrator import GLOBAL_ORCHESTRATOR

    # Patch PROJECTS_DIR to tmp_path so tests never pollute repo data/projects
    with patch("backend.app.engine.orchestrator.PROJECTS_DIR", tmp_path):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            r = await client.post(
                "/api/projects/from-draft",
                json={
                    "title": "Test Draft Pipeline",
                    "draft_text": "## Intro\nHello builders, today we design reliable UiPath queues.\n\n## Scale\nOrchestrator dispatches items cleanly across robot fleets.",
                    "voice": "en-US-AndrewNeural",
                    "visual_style": "educational_documentary",
                    "body_only": True,
                    "run_research": False,
                },
            )
            assert r.status_code == 200, r.text
            data = r.json()
            pid = data["project_id"]
            assert data["script_source"] == "user_supplied_draft"
            assert data["body_only"] is True
            assert data["total_scenes"] == 2
            assert data["total_visual_beats"] >= 2
            assert (tmp_path / pid / "production_plan.json").exists()

            # Replace draft script on same project
            r2 = await client.post(
                f"/api/projects/{pid}/script/replace-draft",
                json={"draft_text": "## Revised Intro\nUpdated narration with clear technical steps and verified architecture details."},
            )
            assert r2.status_code == 200, r2.text
            assert r2.json()["script"]["scenes"][0]["title"] == "Revised Intro"

            # Clean up DB row from isolated test DB
            await client.delete(f"/api/projects/{pid}")
