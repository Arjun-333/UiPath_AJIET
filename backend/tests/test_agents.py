"""
Tests for Project Autonomia Agent Registry and Departmental Agents (Custom Team).
"""

import pytest
import pytest_asyncio
from backend.app.agents.registry import GLOBAL_REGISTRY

@pytest.mark.asyncio
async def test_agent_registry_loads_all_departments():
    summary = GLOBAL_REGISTRY.get_roster_summary()
    assert summary["total_agents"] >= 12
    assert summary["floors_count"] == 6

    # Verify key custom team agents exist
    assert GLOBAL_REGISTRY.get_agent("auri_ceo_interface") is not None
    assert GLOBAL_REGISTRY.get_agent("coo_01") is not None

    # Tech Dept
    assert GLOBAL_REGISTRY.get_agent("pratham_cto") is not None
    assert GLOBAL_REGISTRY.get_agent("mallika_tech") is not None
    assert GLOBAL_REGISTRY.get_agent("vaibhav_devops") is not None
    assert GLOBAL_REGISTRY.get_agent("faazil_sysadmin") is not None

    # Media Dept
    assert GLOBAL_REGISTRY.get_agent("darshan_director") is not None
    assert GLOBAL_REGISTRY.get_agent("shrinithi_script") is not None
    assert GLOBAL_REGISTRY.get_agent("vaishnavi_design") is not None
    assert GLOBAL_REGISTRY.get_agent("shreyank_editor") is not None

    # Documentation Dept
    assert GLOBAL_REGISTRY.get_agent("iffah_doc") is not None
    assert GLOBAL_REGISTRY.get_agent("jiya_research") is not None
    assert GLOBAL_REGISTRY.get_agent("srijana_quality") is not None


@pytest.mark.asyncio
async def test_jiya_research_agent_execution(monkeypatch):
    import json
    agent = GLOBAL_REGISTRY.get_agent("jiya_research")
    assert agent is not None

    async def _fake_retrieve(topic):
        return (
            [{
                "source_id": "S1",
                "title": "Document Understanding Overview",
                "url": "https://docs.uipath.com/document-understanding/automation-cloud/latest/user-guide/introduction",
                "domain": "docs.uipath.com",
                "source_type": "official_uipath_docs",
                "content": "Document Understanding combines RPA and AI to extract structured data from documents.",
                "retrieved_at": "2026-12-22T00:00:00+00:00",
            }],
            [],
        )

    class _MockLLM:
        last_usage = None

        async def generate(self, prompt, system_prompt=None, role="general"):
            self.last_usage = {
                "provider": "nemotron",
                "model_name": "nvidia/nemotron-3-ultra-550b-a55b",
                "prompt_tokens": 50,
                "completion_tokens": 80,
                "total_tokens": 130,
                "cost_usd": 0.000195,
                "used_fallback": False,
            }
            return json.dumps({
                "subtopics": ["Taxonomy", "Extraction"],
                "verified_facts": [{
                    "fact": "Document Understanding combines RPA and AI to extract structured data.",
                    "source_id": "S1",
                    "source_url": "https://docs.uipath.com/document-understanding/automation-cloud/latest/user-guide/introduction",
                }],
                "terminology": [],
                "practical_examples": [],
                "common_misconceptions": [],
                "unverified_claims": [],
            })

    monkeypatch.setattr(agent.research_service.retriever, "retrieve", _fake_retrieve)
    monkeypatch.setattr(agent, "llm", _MockLLM())

    res = await agent.run({"topic": "UiPath Document Understanding"})
    assert res["status"] == "success"
    data = res["data"]
    assert "documentation_refs" in data
    assert len(data["documentation_refs"]) == 1
    assert data["verified"] is True
    assert data["retrieval_status"] == "completed"
    assert len(data["verified_facts"]) == 1


@pytest.mark.asyncio
async def test_shrinithi_scriptwriter_agent_execution():
    agent = GLOBAL_REGISTRY.get_agent("shrinithi_script")
    assert agent is not None
    res = await agent.run({"prompt": "UiPath Studio Automation"})
    assert res["status"] == "success"
    script = res["data"]["script"]
    assert "scenes" in script
    assert len(script["scenes"]) >= 3


@pytest.mark.asyncio
async def test_srijana_quality_review():
    agent = GLOBAL_REGISTRY.get_agent("srijana_quality")
    assert agent is not None
    res_pass = await agent.run({"output_data": {"master_16x9": "data/projects/test_proj_01/master_16x9.mp4"}})
    assert res_pass["status"] == "success"
    assert res_pass["data"]["quality_status"] == "APPROVED"
