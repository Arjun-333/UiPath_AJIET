"""
Unit tests for AUTONOMIA Research Intelligence — Phase 1.
Covers official UiPath retrieval, general technical docs retrieval,
HTML extraction, strict source attribution/grounding, empty results,
network failures, and heuristic fallback transparency.
All network calls are mocked (no live internet required).
"""

import json
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from backend.app.engine.research_service import (
    ResearchRetriever,
    ResearchService,
    _canonical_url,
    extract_html_content,
    _is_uipath_topic,
    _select_uipath_products,
)


def _http_resp(status_code: int, text: str = "", json_data=None):
    r = MagicMock()
    r.status_code = status_code
    r.text = text
    r.json.return_value = json_data if json_data is not None else {}

    def _raise():
        if status_code >= 400:
            raise httpx.HTTPStatusError(f"HTTP {status_code}", request=MagicMock(), response=r)

    r.raise_for_status.side_effect = _raise
    return r


def test_html_extraction_prefers_doc_markdown_and_strips_nav():
    html = """
    <html><head>
      <title>Orchestrator - About Queues</title>
      <meta name="description" content="Queues store unlimited items." />
      <style>.css-abc { color: red; }</style>
    </head><body>
      <nav><ul><li>Ignore Sidebar Item</li></ul></nav>
      <div class="theme-doc-markdown markdown">
        <h2>Queues Overview</h2>
        <p>A queue is a container that holds an unlimited number of items for processing.</p>
        <p>Queue items support priorities, deadlines, and retry policies in Orchestrator.</p>
      </div>
      <script>console.log("ignore me");</script>
    </body></html>
    """
    title, body = extract_html_content(html)
    assert title == "Orchestrator - About Queues"
    assert "container that holds an unlimited number of items" in body
    assert "Ignore Sidebar Item" not in body
    assert "console.log" not in body
    assert ".css-abc" not in body


def test_topic_routing_helpers():
    assert _is_uipath_topic("UiPath Orchestrator Queues") is True
    assert _is_uipath_topic("Python asyncio tasks") is False
    assert "orchestrator" in _select_uipath_products("UiPath Orchestrator Queues")
    assert "document-understanding" in _select_uipath_products("Document Understanding OCR")


@pytest.mark.asyncio
async def test_retriever_prioritizes_uipath_official_sitemap(monkeypatch):
    sitemap_xml = """
    <urlset>
      <url><loc>https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions</loc></url>
      <url><loc>https://docs.uipath.com/orchestrator/standalone/2020.10/release-notes/queues</loc></url>
    </urlset>
    """
    page_html = """
    <html><head><title>Orchestrator - About Queues and Transactions</title></head>
    <body><div class="theme-doc-markdown markdown">
      <p>Queues enable you to create large automation projects with transactional work items and retry tracking.</p>
      <p>Each queue item carries SpecificContent data and status transitions managed by Orchestrator.</p>
    </div></body></html>
    """

    requested_urls = []

    async def _fake_get(url):
        requested_urls.append(url)
        if "sitemap.xml" in url:
            return _http_resp(200, text=sitemap_xml)
        if "about-queues-and-transactions" in url:
            return _http_resp(200, text=page_html)
        return _http_resp(200, json_data={"results": []})

    mock_client = AsyncMock()
    mock_client.get.side_effect = _fake_get
    mock_cm = AsyncMock()
    mock_cm.__aenter__.return_value = mock_client
    mock_cm.__aexit__.return_value = None
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: mock_cm)

    retriever = ResearchRetriever(max_sources=2)
    sources, errors = await retriever.retrieve("UiPath Orchestrator Queues")

    assert any("products/orchestrator/sitemaps/en/sitemap.xml" in u for u in requested_urls)
    assert len(sources) == 1
    assert sources[0]["source_id"] == "S1"
    assert sources[0]["source_type"] == "official_uipath_docs"
    assert "about-queues-and-transactions" in sources[0]["url"]
    assert errors == []


@pytest.mark.asyncio
async def test_retriever_general_topic_uses_credible_apis(monkeypatch):
    async def _fake_get(url):
        if "developer.mozilla.org/api/v1/search" in url:
            return _http_resp(200, json_data={
                "documents": [{
                    "title": "CSS flexible box layout",
                    "mdn_url": "/en-US/docs/Web/CSS/CSS_flexible_box_layout",
                    "summary": "The CSS flexible box layout module provides efficient item alignment and spacing.",
                }]
            })
        if "learn.microsoft.com/api/search" in url:
            return _http_resp(200, json_data={
                "results": [{
                    "title": "Build responsive web layouts",
                    "url": "https://learn.microsoft.com/en-us/web/flexbox",
                    "description": "Learn how flexbox containers arrange items along main and cross axes.",
                }]
            })
        return _http_resp(404)

    mock_client = AsyncMock()
    mock_client.get.side_effect = _fake_get
    mock_cm = AsyncMock()
    mock_cm.__aenter__.return_value = mock_client
    mock_cm.__aexit__.return_value = None
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: mock_cm)

    retriever = ResearchRetriever(max_sources=3)
    sources, _ = await retriever.retrieve("CSS flexbox layout")
    domains = {s["domain"] for s in sources}
    assert "developer.mozilla.org" in domains
    assert "learn.microsoft.com" in domains


@pytest.mark.asyncio
async def test_research_service_downgrades_uncited_or_fabricated_sources():
    class _FakeRetriever:
        async def retrieve(self, topic):
            return ([{
                "source_id": "S1",
                "title": "About Queues",
                "url": "https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions",
                "domain": "docs.uipath.com",
                "source_type": "official_uipath_docs",
                "content": "Queues hold unlimited items for unattended robots.",
                "retrieved_at": "2026-12-22T00:00:00+00:00",
            }], [])

    class _FakeLLM:
        last_usage = None

        async def generate(self, prompt, system_prompt=None, role="general"):
            self.last_usage = {
                "provider": "nemotron",
                "model_name": "nvidia/nemotron-3-ultra-550b-a55b",
                "used_fallback": False,
            }
            return json.dumps({
                "subtopics": ["Queues"],
                "verified_facts": [
                    {
                        "fact": "Queues hold unlimited items.",
                        "source_id": "S1",
                        "source_url": "https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions",
                    },
                    {
                        "fact": "Invented claim with fake citation.",
                        "source_id": "S99",
                        "source_url": "https://fake.example.com/nope",
                    },
                ],
                "terminology": [{"term": "Queue", "definition": "Work item container.", "source_id": "S1"}],
                "practical_examples": [{"example": "Uncited example."}],
                "common_misconceptions": [],
                "unverified_claims": [{"claim": "Exact licensing cost per queue.", "reason": "Not in excerpt."}],
            })

    svc = ResearchService(retriever=_FakeRetriever(), llm_provider=_FakeLLM())
    result = await svc.research("UiPath Orchestrator Queues")

    assert result["verified"] is True
    assert result["retrieval_status"] == "completed"
    assert len(result["verified_facts"]) == 1
    assert result["verified_facts"][0]["source_title"] == "About Queues"
    assert len(result["terminology"]) == 1
    assert result["practical_examples"] == []
    # 1 originally unverified + 1 fabricated fact + 1 uncited example
    assert len(result["unverified_claims"]) == 3
    assert any("Invented claim" in u["claim"] for u in result["unverified_claims"])


@pytest.mark.asyncio
async def test_research_service_empty_results_and_no_llm_call():
    llm_called = {"count": 0}

    class _EmptyRetriever:
        async def retrieve(self, topic):
            return [], []

    class _SpyLLM:
        last_usage = None

        async def generate(self, *a, **kw):
            llm_called["count"] += 1
            return "{}"

    svc = ResearchService(retriever=_EmptyRetriever(), llm_provider=_SpyLLM())
    result = await svc.research("Completely Unknown Niche Topic")

    assert llm_called["count"] == 0
    assert result["verified"] is False
    assert result["retrieval_status"] == "no_sources_found"
    assert result["documentation_refs"] == []
    assert result["sources"] == []
    assert len(result["unverified_claims"]) == 1


@pytest.mark.asyncio
async def test_research_service_surfaces_retrieval_failures_transparently():
    class _FailingRetriever:
        async def retrieve(self, topic):
            return [], ["Failed to fetch UiPath sitemap for 'orchestrator': timeout"]

    svc = ResearchService(retriever=_FailingRetriever(), llm_provider=MagicMock())
    result = await svc.research("UiPath Orchestrator Queues")

    assert result["verified"] is False
    assert result["retrieval_status"] == "failed"
    assert result["documentation_refs"] == []
    assert any("timeout" in e for e in result["retrieval_errors"])


@pytest.mark.asyncio
async def test_research_service_never_masks_heuristic_fallback_as_verified():
    class _OneSourceRetriever:
        async def retrieve(self, topic):
            return ([{
                "source_id": "S1",
                "title": "About Queues",
                "url": "https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions",
                "domain": "docs.uipath.com",
                "source_type": "official_uipath_docs",
                "content": "Queues store items.",
                "retrieved_at": "2026-12-22T00:00:00+00:00",
            }], [])

    class _FallbackLLM:
        last_usage = None

        async def generate(self, *a, **kw):
            self.last_usage = {
                "provider": "heuristic",
                "model_name": "heuristic-offline",
                "used_fallback": True,
                "fallback_reason": "NVIDIA_API_KEY not configured.",
                "error": "NVIDIA_API_KEY not configured.",
            }
            return json.dumps({"project_name": "template"})

    svc = ResearchService(retriever=_OneSourceRetriever(), llm_provider=_FallbackLLM())
    result = await svc.research("UiPath Orchestrator Queues")

    assert result["verified"] is False
    assert result["retrieval_status"] == "partial_unverified"
    assert len(result["documentation_refs"]) == 1
    assert result["llm_synthesis"]["used_fallback"] is True
    assert result["llm_synthesis"]["status"] == "fallback_unverified"
    assert result["verified_facts"] == []


@pytest.mark.asyncio
async def test_retriever_deduplicates_canonical_urls_titles_and_content_hashes(monkeypatch):
    assert _canonical_url("HTTPS://Docs.UiPath.com/orchestrator/latest/about-queues/?ref=1#top") == (
        "https://docs.uipath.com/orchestrator/latest/about-queues"
    )

    sitemap_xml = """
    <urlset>
      <url><loc>https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions/</loc></url>
      <url><loc>https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions?tab=cloud</loc></url>
      <url><loc>https://docs.uipath.com/orchestrator/standalone/2024.10/user-guide/about-queues-and-transactions</loc></url>
      <url><loc>https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/managing-queues-in-orchestrator</loc></url>
    </urlset>
    """
    same_html = """
    <html><head><title>Orchestrator - About Queues and Transactions</title></head>
    <body><div class="theme-doc-markdown markdown">
      <p>Queues enable you to create large automation projects with transactional work items and retry tracking.</p>
      <p>Each queue item carries SpecificContent data and status transitions managed cleanly by Orchestrator.</p>
    </div></body></html>
    """
    distinct_html = """
    <html><head><title>Orchestrator - Managing Queues in Orchestrator</title></head>
    <body><div class="theme-doc-markdown markdown">
      <p>Administrators create, edit, and monitor queue definitions, auto-retry settings, and SLA targets.</p>
      <p>Use Orchestrator folders and role-based permissions to isolate tenant queue workloads securely.</p>
    </div></body></html>
    """

    async def _fake_get(url):
        if "sitemap.xml" in url:
            return _http_resp(200, text=sitemap_xml)
        if "managing-queues-in-orchestrator" in url:
            return _http_resp(200, text=distinct_html)
        if "about-queues-and-transactions" in url:
            return _http_resp(200, text=same_html)
        return _http_resp(200, json_data={"results": []})

    mock_client = AsyncMock()
    mock_client.get.side_effect = _fake_get
    mock_cm = AsyncMock()
    mock_cm.__aenter__.return_value = mock_client
    mock_cm.__aexit__.return_value = None
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: mock_cm)

    retriever = ResearchRetriever(max_sources=3)
    sources, _ = await retriever.retrieve("UiPath Orchestrator Queues")

    assert len(sources) == 2
    urls = [s["url"] for s in sources]
    assert len(urls) == len(set(urls))
    titles = [s["title"] for s in sources]
    assert len(titles) == len(set(titles))
    assert any("managing-queues-in-orchestrator" in u for u in urls)
