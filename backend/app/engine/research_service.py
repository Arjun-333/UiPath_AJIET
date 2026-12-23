"""
Real, topic-dependent Research Intelligence Service for Project Autonomia.
Prioritizes official UiPath documentation (docs.uipath.com sitemaps & pages)
for UiPath topics and credible technical documentation APIs (Microsoft Learn, MDN)
for general topics. Grounds LLM synthesis strictly in retrieved sources and
surfaces retrieval failures or unverified claims transparently.
"""

from datetime import datetime, timezone
from html.parser import HTMLParser
import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple
import hashlib
from urllib.parse import quote_plus, urlparse, urlunparse

import httpx

from backend.app.engine.llm_provider import BaseLLMProvider, LLMFactory, _validate_json_response

LOGGER = logging.getLogger(__name__)

DEFAULT_USER_AGENT = "AutonomiaResearchBot/1.0 (+https://docs.uipath.com)"
UIPATH_SITEMAP_INDEX_URL = "https://docs.uipath.com/sitemap.xml"
UIPATH_PRODUCT_SITEMAP_TMPL = "https://docs.uipath.com/products/{product}/sitemaps/en/sitemap.xml"
MS_LEARN_SEARCH_URL = "https://learn.microsoft.com/api/search"
MDN_SEARCH_URL = "https://developer.mozilla.org/api/v1/search"

UIPATH_TOPIC_KEYWORDS = (
    "uipath", "orchestrator", "reframework", "re-framework", "document understanding",
    "action center", "studiox", "rpa", "xaml", "ai center", "attended robot",
    "unattended robot", "data service", "integration service", "taxonomy manager",
    "fuzzy selector", "computer vision", "queue item", "automation cloud", "activities",
)

UIPATH_PRODUCT_MAP: List[Tuple[Tuple[str, ...], str]] = [
    (("document understanding", "taxonomy", "ocr", "digitizer", "validation station", "invoice", "pdf"), "document-understanding"),
    (("orchestrator", "queue", "trigger", "asset", "tenant", "bucket", "job", "schedule"), "orchestrator"),
    (("action center", "human in the loop", "validation task"), "action-center"),
    (("ai center", "ml skill", "ml package", "dataset"), "ai-center"),
    (("studiox",), "studiox"),
    (("reframework", "re-framework", "studio", "selector", "xaml", "debug", "activity", "activities", "workflow"), "studio"),
    (("robot", "assistant", "attended", "unattended"), "robot"),
    (("data service", "entity", "entities"), "data-service"),
    (("process mining", "event log", "variant analysis", "bottleneck"), "process-mining"),
    (("task mining", "task capture"), "task-mining"),
    (("integration service", "connector", "api trigger"), "integration-service"),
    (("test suite", "test manager"), "test-suite"),
    (("apps",), "apps"),
]

WEB_TOPIC_KEYWORDS = (
    "html", "css", "javascript", "typescript", "dom", "http", "fetch", "cors",
    "flexbox", "grid", "mdn", "web api", "websocket", "browser", "react", "svg", "canvas",
)

STOP_WORDS = {
    "a", "an", "and", "are", "about", "build", "complete", "create", "edition",
    "explain", "explaining", "for", "from", "guide", "how", "in", "is", "make",
    "masterclass", "minute", "minutes", "of", "on", "or", "overview", "please",
    "produce", "short", "the", "to", "tutorial", "using", "video", "with", "write",
    "youtube", "yt", "uipath", "and",
}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _extract_query_terms(topic: str) -> List[str]:
    """Extracts meaningful search keywords from a user topic or prompt."""
    cleaned = re.sub(r"[^a-zA-Z0-9\s\-]", " ", (topic or "").lower())
    tokens = [t.strip("-") for t in cleaned.split() if len(t.strip("-")) >= 2]
    terms = [t for t in tokens if t not in STOP_WORDS]
    if not terms:
        terms = [t for t in tokens if len(t) >= 3]
    seen = set()
    unique: List[str] = []
    for t in terms:
        if t not in seen:
            seen.add(t)
            unique.append(t)
    return unique[:8]


def _is_uipath_topic(topic: str) -> bool:
    low = (topic or "").lower()
    return any(kw in low for kw in UIPATH_TOPIC_KEYWORDS)


def _is_web_topic(topic: str) -> bool:
    low = (topic or "").lower()
    return any(kw in low for kw in WEB_TOPIC_KEYWORDS)


def _select_uipath_products(topic: str) -> List[str]:
    low = (topic or "").lower()
    selected: List[str] = []
    for keywords, product in UIPATH_PRODUCT_MAP:
        if any(kw in low for kw in keywords) and product not in selected:
            selected.append(product)
    if not selected:
        selected = ["studio", "orchestrator", "document-understanding"]
    return selected[:3]


class _DocHTMLParser(HTMLParser):
    """Lightweight stdlib HTML text extractor prioritizing documentation content containers."""

    SKIP_TAGS = {"script", "style", "nav", "header", "footer", "svg", "noscript", "button", "aside"}
    BLOCK_TAGS = {"p", "li", "h1", "h2", "h3", "h4", "tr", "td", "th", "blockquote", "pre"}

    def __init__(self):
        super().__init__()
        self._skip_depth = 0
        self._in_title = False
        self._content_stack: List[bool] = []
        self._in_block = 0
        self.title_parts: List[str] = []
        self.meta_description: str = ""
        self.content_parts: List[str] = []
        self.fallback_parts: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]):
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if t == "meta":
            name = (attr_map.get("name") or attr_map.get("property") or "").lower()
            if name in ("description", "og:description") and attr_map.get("content") and not self.meta_description:
                self.meta_description = " ".join(attr_map["content"].split())
            elif name == "og:title" and attr_map.get("content") and not self.title_parts:
                self.title_parts.append(attr_map["content"])
            return

        if t in self.SKIP_TAGS:
            self._skip_depth += 1
            return

        if t == "title":
            self._in_title = True

        classes = attr_map.get("class", "").lower()
        role = attr_map.get("role", "").lower()
        is_doc_container = (
            t in ("article", "main")
            or role == "main"
            or "theme-doc-markdown" in classes
            or "markdown" in classes.split()
        )
        if is_doc_container or self._content_stack:
            self._content_stack.append(is_doc_container or (self._content_stack[-1] if self._content_stack else False))

        if t in self.BLOCK_TAGS:
            self._in_block += 1

    def handle_endtag(self, tag: str):
        t = tag.lower()
        if t in self.SKIP_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if t == "title":
            self._in_title = False
        if t in self.BLOCK_TAGS and self._in_block > 0:
            self._in_block -= 1
            if self._skip_depth == 0:
                if self._content_stack:
                    self.content_parts.append("\n")
                self.fallback_parts.append("\n")
        if self._content_stack and t in ("div", "article", "main", "section"):
            self._content_stack.pop()

    def handle_data(self, data: str):
        if self._in_title:
            self.title_parts.append(data)
        if self._skip_depth > 0:
            return
        cleaned = " ".join(data.split())
        if not cleaned or cleaned.startswith(".css-"):
            return
        if self._content_stack:
            self.content_parts.append(cleaned + " ")
        if self._in_block > 0:
            self.fallback_parts.append(cleaned + " ")

    def extract(self) -> Tuple[str, str]:
        title = " ".join(" ".join(self.title_parts).split()).strip()
        raw_text = "".join(self.content_parts).strip()
        if len(raw_text) < 200:
            raw_text = "".join(self.fallback_parts).strip()
        if len(raw_text) < 100 and self.meta_description:
            raw_text = f"{self.meta_description}\n{raw_text}".strip()
        lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
        deduped: List[str] = []
        seen = set()
        for line in lines:
            if line in seen or line.startswith(".css-"):
                continue
            seen.add(line)
            deduped.append(line)
        return title, "\n".join(deduped)


def extract_html_content(html: str, max_chars: int = 3500) -> Tuple[str, str]:
    """Extracts (page_title, clean_body_text) from an HTML document."""
    parser = _DocHTMLParser()
    parser.feed(html or "")
    title, body = parser.extract()
    if len(body) > max_chars:
        body = body[:max_chars].rsplit(" ", 1)[0] + "..."
    return title, body


def _canonical_url(url: str) -> str:
    """Normalizes URLs (scheme/host lowercase, no query/fragment/trailing slash) for reliable deduping."""
    parsed = urlparse((url or "").strip())
    scheme = parsed.scheme.lower() or "https"
    netloc = parsed.netloc.lower()
    path = re.sub(r"/{2,}", "/", parsed.path).rstrip("/")
    return urlunparse((scheme, netloc, path, "", "", ""))


def _score_uipath_url(url: str, terms: List[str], product: str = "") -> int:
    low = url.lower()
    if any(skip in low for skip in ("release-notes", "/install-guide/", "/troubleshooting/", "api-guide/openapi", "removed")):
        return -10
    slug = urlparse(url).path.lower().split("/")[-1]
    score = 0
    if "/latest/" in low:
        score += 5
    if "/user-guide/" in low:
        score += 4
    if "/automation-cloud/" in low:
        score += 3
    if any(word in slug for word in ("about-", "introduction", "overview")):
        score += 3
    prod_words = set((product or "").lower().split("-"))
    specific_terms = [t for t in terms if t not in prod_words] or terms
    specific_hits = 0
    for t in specific_terms:
        if t in slug:
            score += 10
            specific_hits += 1
        elif t in low:
            score += 4
            specific_hits += 1
    if specific_terms and specific_hits == 0:
        return -1
    for t in terms:
        if t in prod_words and t in slug:
            score += 2
    return score


class ResearchRetriever:
    """Fetches real pages from official documentation sources without fabricating URLs."""

    def __init__(self, timeout_seconds: float = 12.0, max_sources: int = 3):
        self.timeout_seconds = timeout_seconds
        self.max_sources = max_sources
        self._sitemap_cache: Dict[str, List[str]] = {}

    async def _fetch_text(self, client: httpx.AsyncClient, url: str) -> str:
        resp = await client.get(url)
        resp.raise_for_status()
        return resp.text

    async def _load_uipath_sitemap_urls(self, client: httpx.AsyncClient, product: str) -> List[str]:
        if product in self._sitemap_cache:
            return self._sitemap_cache[product]
        url = UIPATH_PRODUCT_SITEMAP_TMPL.format(product=product)
        xml_text = await self._fetch_text(client, url)
        locs = re.findall(r"<loc>(https://docs\.uipath\.com/[^<]+)</loc>", xml_text)
        self._sitemap_cache[product] = locs
        return locs

    async def _retrieve_uipath_docs(
        self,
        client: httpx.AsyncClient,
        topic: str,
        terms: List[str],
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        errors: List[str] = []
        candidates: List[Tuple[int, str]] = []
        products = _select_uipath_products(topic)

        for product in products:
            try:
                urls = await self._load_uipath_sitemap_urls(client, product)
            except Exception as exc:
                msg = f"Failed to fetch UiPath sitemap for '{product}': {exc}"
                LOGGER.warning(msg)
                errors.append(msg)
                continue

            for u in urls:
                if terms:
                    score = _score_uipath_url(u, terms, product=product)
                    if score >= 14 or (len(terms) == 1 and terms[0] in u.lower() and score >= 8):
                        candidates.append((score, u))
                elif "/latest/user-guide/" in u.lower() and any(k in u.lower() for k in ("introduction", "about-")):
                    candidates.append((10, u))

        # Deduplicate preserving highest score using canonicalized URL
        best_by_url: Dict[str, Tuple[int, str]] = {}
        for score, u in candidates:
            canon = _canonical_url(u)
            if canon not in best_by_url or score > best_by_url[canon][0]:
                best_by_url[canon] = (score, u)
        ranked_urls = [
            orig for _, orig in sorted(best_by_url.values(), key=lambda kv: kv[0], reverse=True)
        ][: self.max_sources * 2]

        sources: List[Dict[str, Any]] = []
        seen_titles = set()
        seen_hashes = set()
        for u in ranked_urls:
            if len(sources) >= self.max_sources:
                break
            try:
                html = await self._fetch_text(client, u)
                title, content = extract_html_content(html, max_chars=2200)
                if "(removed)" in title.lower() or "deprecated" in title.lower():
                    continue
                if len(content) < 80:
                    errors.append(f"Retrieved UiPath page had insufficient readable content: {u}")
                    continue
                norm_title = re.sub(r"\s+", " ", title.lower()).strip()
                content_hash = hashlib.md5(content[:500].lower().encode("utf-8")).hexdigest()
                if (norm_title and norm_title in seen_titles) or content_hash in seen_hashes:
                    continue
                if norm_title:
                    seen_titles.add(norm_title)
                seen_hashes.add(content_hash)
                sources.append({
                    "title": title or u.rsplit("/", 1)[-1].replace("-", " ").title(),
                    "url": _canonical_url(u),
                    "domain": urlparse(u).netloc.lower(),
                    "source_type": "official_uipath_docs",
                    "content": content,
                    "retrieved_at": _utc_now_iso(),
                })
            except Exception as exc:
                msg = f"Failed to fetch UiPath page '{u}': {exc}"
                LOGGER.warning(msg)
                errors.append(msg)

        return sources, errors

    async def _retrieve_ms_learn(
        self,
        client: httpx.AsyncClient,
        query: str,
        limit: int = 3,
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        errors: List[str] = []
        sources: List[Dict[str, Any]] = []
        try:
            q_terms = set(_extract_query_terms(query))
            fetch_n = max(limit * 4, 12)
            url = f"{MS_LEARN_SEARCH_URL}?search={quote_plus(query)}&locale=en-us&$top={fetch_n}"
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
            raw_items = data.get("results") or []
            noise_markers = ("/credentials/certifications/", "/certifications/exams/", "study guide for exam", "exam ai-", "exam ab-", "exam az-", "practice assessment")
            scored_items: List[Tuple[int, Dict[str, Any]]] = []
            for item in raw_items:
                page_url = str(item.get("url") or "")
                title = (item.get("title") or "").strip()
                desc = (item.get("description") or "").strip()
                if not page_url or not title:
                    continue
                low_combo = f"{title} {page_url}".lower()
                if any(nm in low_combo for nm in noise_markers):
                    continue
                url_title_tokens = set(_extract_query_terms(f"{title} {page_url.replace('/', ' ')}"))
                desc_tokens = set(_extract_query_terms(desc))
                score = len(q_terms & url_title_tokens) * 5 + len(q_terms & desc_tokens) * 2
                if "/architecture/" in low_combo or "/guide/" in low_combo or "/concepts/" in low_combo or "/overview" in low_combo:
                    score += 3
                scored_items.append((score, item))
            scored_items.sort(key=lambda kv: kv[0], reverse=True)
            for _, item in scored_items:
                if len(sources) >= limit:
                    break
                page_url = item.get("url")
                title = (item.get("title") or "").strip()
                desc = (item.get("description") or "").strip()
                content = desc
                try:
                    page_html = await self._fetch_text(client, page_url)
                    _, body = extract_html_content(page_html, max_chars=3000)
                    if len(body) >= 120:
                        content = body
                except Exception:
                    # Keep API description if full page fetch fails
                    pass
                if len(content) < 40:
                    continue
                sources.append({
                    "title": title,
                    "url": page_url,
                    "domain": urlparse(page_url).netloc,
                    "source_type": "microsoft_learn_docs",
                    "content": content,
                    "retrieved_at": _utc_now_iso(),
                })
        except Exception as exc:
            msg = f"Failed to query Microsoft Learn docs API: {exc}"
            LOGGER.warning(msg)
            errors.append(msg)
        return sources, errors

    async def _retrieve_mdn(
        self,
        client: httpx.AsyncClient,
        query: str,
        limit: int = 2,
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        errors: List[str] = []
        sources: List[Dict[str, Any]] = []
        try:
            url = f"{MDN_SEARCH_URL}?q={quote_plus(query)}&size={limit}"
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
            for doc in (data.get("documents") or [])[:limit]:
                mdn_path = doc.get("mdn_url")
                title = (doc.get("title") or "").strip()
                summary = (doc.get("summary") or "").strip()
                if not mdn_path or not title or len(summary) < 30:
                    continue
                full_url = f"https://developer.mozilla.org{mdn_path}" if mdn_path.startswith("/") else mdn_path
                sources.append({
                    "title": title,
                    "url": full_url,
                    "domain": urlparse(full_url).netloc,
                    "source_type": "mdn_web_docs",
                    "content": summary,
                    "retrieved_at": _utc_now_iso(),
                })
        except Exception as exc:
            msg = f"Failed to query MDN search API: {exc}"
            LOGGER.warning(msg)
            errors.append(msg)
        return sources, errors

    async def retrieve(self, topic: str) -> Tuple[List[Dict[str, Any]], List[str]]:
        """Retrieves real documentation sources for the given topic."""
        clean_topic = (topic or "").strip()
        if not clean_topic:
            return [], ["Empty research topic provided."]

        terms = _extract_query_terms(clean_topic)
        query_str = " ".join(terms) if terms else clean_topic
        sources: List[Dict[str, Any]] = []
        errors: List[str] = []

        async with httpx.AsyncClient(
            timeout=self.timeout_seconds,
            follow_redirects=True,
            headers={"User-Agent": DEFAULT_USER_AGENT},
        ) as client:
            if _is_uipath_topic(clean_topic):
                up_sources, up_errors = await self._retrieve_uipath_docs(client, clean_topic, terms)
                sources.extend(up_sources)
                errors.extend(up_errors)
                if len(sources) < 2:
                    ms_sources, ms_errors = await self._retrieve_ms_learn(
                        client, f"UiPath {query_str}", limit=max(1, self.max_sources - len(sources))
                    )
                    sources.extend(ms_sources)
                    errors.extend(ms_errors)
            else:
                if _is_web_topic(clean_topic):
                    mdn_sources, mdn_errors = await self._retrieve_mdn(client, query_str, limit=2)
                    sources.extend(mdn_sources)
                    errors.extend(mdn_errors)
                ms_sources, ms_errors = await self._retrieve_ms_learn(
                    client, query_str, limit=max(1, self.max_sources - len(sources))
                )
                sources.extend(ms_sources)
                errors.extend(ms_errors)

        # Deduplicate by canonical URL, normalized title, and content hash; assign stable IDs (S1, S2, ...)
        unique_sources: List[Dict[str, Any]] = []
        seen_urls = set()
        seen_titles = set()
        seen_hashes = set()
        for src in sources:
            canon = _canonical_url(src["url"])
            norm_title = re.sub(r"\s+", " ", (src.get("title") or "").lower()).strip()
            content_hash = hashlib.md5((src.get("content") or "")[:500].lower().encode("utf-8")).hexdigest()
            if canon in seen_urls or (norm_title and norm_title in seen_titles) or content_hash in seen_hashes:
                continue
            seen_urls.add(canon)
            if norm_title:
                seen_titles.add(norm_title)
            seen_hashes.add(content_hash)
            src["url"] = canon
            src["source_id"] = f"S{len(unique_sources) + 1}"
            unique_sources.append(src)
            if len(unique_sources) >= self.max_sources:
                break

        return unique_sources, errors


def _ground_items(
    items: Any,
    source_map: Dict[str, Dict[str, Any]],
    url_map: Dict[str, Dict[str, Any]],
    label_key: str,
    unverified_out: List[Dict[str, str]],
) -> List[Dict[str, str]]:
    """
    Validates that every synthesized item cites an actually retrieved source.
    Any item missing a valid source reference is downgraded to unverified_claims.
    """
    if not isinstance(items, list):
        return []
    grounded: List[Dict[str, str]] = []
    for entry in items:
        if not isinstance(entry, dict):
            continue
        text = str(entry.get(label_key) or "").strip()
        if not text:
            continue
        sid = str(entry.get("source_id") or "").strip().upper()
        surl = str(entry.get("source_url") or "").strip()
        matched = source_map.get(sid) or url_map.get(surl)
        if not matched:
            unverified_out.append({
                "claim": text,
                "reason": "Source citation missing or did not match any retrieved document.",
            })
            continue
        clean_entry = dict(entry)
        clean_entry["source_id"] = matched["source_id"]
        clean_entry["source_url"] = matched["url"]
        clean_entry["source_title"] = matched["title"]
        grounded.append(clean_entry)
    return grounded


class ResearchService:
    """Coordinates real document retrieval and source-grounded Nemotron synthesis."""

    def __init__(
        self,
        retriever: Optional[ResearchRetriever] = None,
        llm_provider: Optional[BaseLLMProvider] = None,
    ):
        self.retriever = retriever or ResearchRetriever()
        self.llm = llm_provider or LLMFactory.get_provider()

    def _build_synthesis_prompt(self, topic: str, sources: List[Dict[str, Any]]) -> Tuple[str, str]:
        system_prompt = (
            "You are Jiya, Research & Technical Documentation Specialist for Project Autonomia. "
            "Synthesize ONLY facts strictly supported by the provided retrieved documentation excerpts. "
            "Do NOT invent URLs, sources, or unsupported technical claims. "
            "Every entry in verified_facts, terminology, practical_examples, and common_misconceptions "
            "MUST include exact source_id (e.g. 'S1') and source_url copied verbatim from the provided sources. "
            "Place any topic claim that cannot be verified from the excerpts into unverified_claims. "
            "Return ONLY valid JSON (keep items concise: up to 6 verified_facts, 6 terminology, 3 practical_examples, 3 common_misconceptions) with keys: "
            "subtopics (list of strings), "
            "verified_facts (list of {fact, source_id, source_url}), "
            "terminology (list of {term, definition, source_id, source_url}), "
            "practical_examples (list of {example, source_id, source_url}), "
            "common_misconceptions (list of {misconception, clarification, source_id, source_url}), "
            "unverified_claims (list of {claim, reason})."
        )

        blocks = []
        for s in sources:
            blocks.append(
                f"[{s['source_id']}] TITLE: {s['title']}\n"
                f"URL: {s['url']}\n"
                f"TYPE: {s['source_type']}\n"
                f"EXCERPT:\n{s['content']}\n"
            )
        user_prompt = (
            f"TOPIC: {topic}\n\n"
            f"RETRIEVED SOURCES ({len(sources)}):\n\n"
            + "\n---\n".join(blocks)
            + "\nReturn ONLY the grounded JSON object."
        )
        return system_prompt, user_prompt

    async def research(self, topic: str) -> Dict[str, Any]:
        clean_topic = (topic or "").strip()
        retrieval_ts = _utc_now_iso()
        sources, retrieval_errors = await self.retriever.retrieve(clean_topic)

        # Strip full body text from returned metadata payload so DB/UI stay compact
        source_metadata = [
            {
                "source_id": s["source_id"],
                "title": s["title"],
                "url": s["url"],
                "domain": s["domain"],
                "source_type": s["source_type"],
                "excerpt_chars": len(s.get("content") or ""),
                "retrieved_at": s["retrieved_at"],
            }
            for s in sources
        ]
        doc_refs = [f"{s['title']} ({s['url']})" for s in sources]

        base_result: Dict[str, Any] = {
            "topic": clean_topic,
            "subtopics": [],
            "verified_facts": [],
            "terminology": [],
            "practical_examples": [],
            "common_misconceptions": [],
            "unverified_claims": [],
            "sources": source_metadata,
            "documentation_refs": doc_refs,
            "retrieval_timestamp": retrieval_ts,
            "retrieval_errors": retrieval_errors,
            "verified": False,
        }

        if not sources:
            status = "failed" if retrieval_errors else "no_sources_found"
            base_result["retrieval_status"] = status
            base_result["unverified_claims"] = [{
                "claim": f"Technical facts for '{clean_topic}' could not be verified.",
                "reason": "No credible documentation sources were retrieved.",
            }]
            base_result["llm_synthesis"] = {
                "status": "skipped_no_sources",
                "provider": None,
                "model_name": None,
                "used_fallback": False,
                "fallback_reason": None,
                "error": None,
            }
            return base_result

        # Synthesize strictly from retrieved evidence via LLMFactory provider
        sys_prompt, user_prompt = self._build_synthesis_prompt(clean_topic, sources)
        try:
            raw = await self.llm.generate(
                user_prompt,
                system_prompt=sys_prompt,
                role="research_json",
            )
        except Exception as exc:
            base_result["retrieval_status"] = "partial_unverified"
            base_result["retrieval_errors"].append(f"LLM synthesis error: {exc}")
            base_result["llm_synthesis"] = {
                "status": "failed",
                "provider": None,
                "model_name": None,
                "used_fallback": False,
                "fallback_reason": None,
                "error": str(exc),
            }
            return base_result

        usage = dict(getattr(self.llm, "last_usage", None) or {})
        used_fallback = bool(usage.get("used_fallback", False))
        provider_name = usage.get("provider")
        model_name = usage.get("model_name")

        # Never treat heuristic fallback templates as grounded research synthesis
        if used_fallback or provider_name == "heuristic" or model_name == "heuristic-offline":
            reason = usage.get("fallback_reason") or "Heuristic offline provider cannot synthesize retrieved sources."
            base_result["retrieval_status"] = "partial_unverified"
            base_result["unverified_claims"] = [{
                "claim": f"Retrieved {len(sources)} source(s) for '{clean_topic}', but LLM evidence synthesis was unavailable.",
                "reason": reason,
            }]
            base_result["llm_synthesis"] = {
                "status": "fallback_unverified",
                "provider": provider_name,
                "model_name": model_name,
                "used_fallback": used_fallback,
                "fallback_reason": reason,
                "error": usage.get("error"),
            }
            return base_result

        # Parse and validate JSON output
        try:
            _validate_json_response(raw)
            candidate = raw.strip()
            if candidate.startswith("```"):
                candidate = "\n".join(candidate.splitlines()[1:-1]).strip()
            parsed = json.loads(candidate)
            if not isinstance(parsed, dict):
                raise ValueError("Expected JSON object from research synthesis.")
        except Exception as exc:
            err_msg = f"Research synthesis returned invalid JSON: {exc}"
            base_result["retrieval_status"] = "partial_unverified"
            base_result["retrieval_errors"].append(err_msg)
            base_result["llm_synthesis"] = {
                "status": "invalid_json",
                "provider": provider_name,
                "model_name": model_name,
                "used_fallback": False,
                "fallback_reason": None,
                "error": err_msg,
            }
            return base_result

        source_map = {s["source_id"].upper(): s for s in source_metadata}
        url_map = {s["url"]: s for s in source_metadata}

        unverified: List[Dict[str, str]] = []
        for entry in (parsed.get("unverified_claims") or []):
            if isinstance(entry, dict) and str(entry.get("claim") or "").strip():
                unverified.append({
                    "claim": str(entry["claim"]).strip(),
                    "reason": str(entry.get("reason") or "Not supported by retrieved excerpts.").strip(),
                })
            elif isinstance(entry, str) and entry.strip():
                unverified.append({"claim": entry.strip(), "reason": "Not supported by retrieved excerpts."})

        verified_facts = _ground_items(parsed.get("verified_facts"), source_map, url_map, "fact", unverified)
        terminology = _ground_items(parsed.get("terminology"), source_map, url_map, "term", unverified)
        practical_examples = _ground_items(parsed.get("practical_examples"), source_map, url_map, "example", unverified)
        misconceptions = _ground_items(parsed.get("common_misconceptions"), source_map, url_map, "misconception", unverified)
        subtopics = [str(st).strip() for st in (parsed.get("subtopics") or []) if str(st).strip()]

        is_verified = len(verified_facts) > 0
        base_result.update({
            "subtopics": subtopics,
            "verified_facts": verified_facts,
            "terminology": terminology,
            "practical_examples": practical_examples,
            "common_misconceptions": misconceptions,
            "unverified_claims": unverified,
            "verified": is_verified,
            "retrieval_status": "completed" if is_verified else "partial_unverified",
            "llm_synthesis": {
                "status": "completed" if is_verified else "no_verified_facts",
                "provider": provider_name,
                "model_name": model_name,
                "used_fallback": False,
                "fallback_reason": None,
                "error": None,
            },
        })
        return base_result
