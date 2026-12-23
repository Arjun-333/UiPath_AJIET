"""Regression tests for production-readiness fixes: word-boundary labels, research noise filter,
claim-level evidence mapping, semantic beat pairing, and Preserve vs Improve My Draft."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

import pytest

from backend.app.engine.draft_script_parser import synthesize_concise_step, truncate_at_word_boundary
from backend.app.engine.fact_verifier import FactVerificationService
from backend.app.engine.storyboard_director import StoryboardDirector


def test_word_boundary_and_concise_step_never_truncate_mid_word():
    assert truncate_at_word_boundary("1. Why Standard Language Models Struggle With Private Facts", 44) == "1. Why Standard Language Models Struggle"
    step = synthesize_concise_step("The generation contract instructs the model to treat assembled chunks strictly as source evidence.")
    assert not step.lower().endswith("ass")
    assert not step.lower().endswith("treat")
    assert len(step.split()) <= 8


def test_semantic_beat_pairing_avoids_r10_on_non_fleet_topic():
    sb = StoryboardDirector().build_storyboard(
        {
            "title": "RAG Architecture & Retrieval-Augmented Generation",
            "scenes": [
                {
                    "scene_id": "scene_01",
                    "title": "1. Grounding With Private Facts",
                    "narration": "Retrieval-Augmented Generation keeps factual memory outside model weights using embeddings and vector retrieval across approved documents. " * 4,
                    "estimated_duration": 52.0,
                    "steps": ["Keep factual memory external", "Retrieve approved excerpts", "Cite supporting sources"],
                },
                {
                    "scene_id": "scene_02",
                    "title": "2. Live Evaluation Harness",
                    "narration": "To verify execution visually, capture a genuine evaluation trace screen recording and upload it before approving release. " * 4,
                    "estimated_duration": 50.0,
                    "steps": ["Track golden questions", "Measure citation fidelity", "Upload genuine trace recording"],
                },
            ],
        },
        visual_style="educational_documentary",
    )
    grammars = [b["reference_grammar"] for s in sb["scenes"] for b in s["visual_beats"]]
    assert "R10" not in grammars  # Orchestrator worker fan-out must NOT appear on non-fleet RAG topic
    s2 = sb["scenes"][1]
    assert s2["demo_required"] is True
    assert s2["recording_spec"] is not None
    assert "required_actions" in s2["recording_spec"]


@pytest.mark.asyncio
async def test_fact_verifier_lexical_evidence_mapping():
    fv = FactVerificationService()
    research = {
        "topic": "RAG Architecture",
        "sources": [
            {
                "source_id": "S1",
                "title": "RAG Solution Design Guide",
                "url": "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide",
                "content": (
                    "Retrieval-Augmented Generation uses document parsing, structure-aware chunking, overlap windows, "
                    "dense vector embeddings, hybrid BM25 retrieval, semantic reranking, relevance thresholds, and citation grounding "
                    "to reduce hallucinations and improve evaluation precision across enterprise knowledge bases."
                ),
            }
        ],
        "verified_facts": [],
    }
    script = {
        "title": "RAG Guide",
        "scenes": [
            {
                "scene_id": "scene_01",
                "title": "Chunking & Hybrid Retrieval",
                "narration": (
                    "Structure-aware chunking with overlap windows feeds dense vector embeddings and hybrid BM25 retrieval. "
                    "Semantic reranking and relevance thresholds support citation grounding and reduce hallucinations in evaluation."
                ),
            },
            {
                "scene_id": "scene_02",
                "title": "Quantum Satellite Telemetry",
                "narration": (
                    "Interplanetary laser communication links synchronize cryogenic gyroscopes orbiting Neptune using superconducting resonators "
                    "and relativistic Doppler compensation algorithms developed for deep-space navigation arrays."
                ),
            },
        ],
    }
    rep = await fv.verify(script, research)
    assert rep["critical_error_count"] == 0
    assert rep["evidence_summary"]["partially_supported"] == 1
    assert rep["evidence_summary"]["unsupported"] == 1
    assert rep["status"] == "needs_review"


@pytest.mark.asyncio
async def test_improve_draft_preserves_original_until_explicit_decision(tmp_path: Path):
    from httpx import ASGITransport, AsyncClient
    from backend.app.main import app

    with patch("backend.app.engine.orchestrator.PROJECTS_DIR", tmp_path):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            r = await client.post(
                "/api/projects/from-draft",
                json={
                    "title": "Preserve Test",
                    "draft_text": "## Intro\nShort intro text for testing preservation guarantees carefully.",
                    "body_only": True,
                    "run_research": False,
                },
            )
            assert r.status_code == 200
            pid = r.json()["project_id"]
            orig_nar = r.json()["plan"]["script"]["scenes"][0]["narration"]

            r_imp = await client.post(f"/api/projects/{pid}/script/improve-draft")
            assert r_imp.status_code == 200
            imp = r_imp.json()
            assert imp["pending_revision"] is not None
            assert imp["script"]["scenes"][0]["narration"] == orig_nar  # Original NEVER mutated!

            r_disc = await client.post(f"/api/projects/{pid}/script/accept-revision", json={"action": "discard"})
            assert r_disc.status_code == 200
            assert r_disc.json()["pending_revision"] is None
            assert r_disc.json()["script"]["scenes"][0]["narration"] == orig_nar

            await client.delete(f"/api/projects/{pid}")
