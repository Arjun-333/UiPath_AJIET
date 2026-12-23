"""
User-Supplied Draft Script Parser for Project Autonomia.

Converts pasted or uploaded `.txt`, `.md`, or structured `.json` draft scripts
into canonical script dictionaries ready for FactVerificationService,
StoryboardDirector (with nested `visual_beats`), PreProductionStudio review,
and full body-only YouTube rendering.
"""

from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional

DEFAULT_WPM = 145.0
MAX_DRAFT_BYTES = 2 * 1024 * 1024  # 2 MB safety cap

_HEADING_RE = re.compile(r"^\s*(?:#{1,3}\s+(.+?)|(scene|section|chapter)\s*\d*\s*[:.\-–—]\s*(.+?)|\[([^\]]{3,80})\])\s*$", re.IGNORECASE)
_HTML_COMMENT_RE = re.compile(r"<!--.*?-->", re.DOTALL)


_FILLER_LEAD_RE = re.compile(
    r"^(?:modern|most|crucially|conversely|equally important is|in practice|that is why|instead,?|however,?|meanwhile,?|notice that|remember that|today we|in this section,?)\s+",
    re.IGNORECASE,
)


def truncate_at_word_boundary(text: str, max_chars: int = 48, ellipsis: bool = False) -> str:
    """Truncates text strictly at a word boundary — never chops a word mid-character."""
    clean = " ".join((text or "").split()).strip(" ,;:-—")
    if len(clean) <= max_chars:
        return clean
    cutoff = max_chars - (1 if ellipsis else 0)
    part = clean[:cutoff].rsplit(" ", 1)[0].strip(" ,;:-—")
    if not part:
        part = clean[:cutoff].strip(" ,;:-—")
    return (part + "…") if ellipsis else part


def synthesize_concise_step(sentence: str, max_words: int = 8, max_chars: int = 50) -> str:
    """Produces a crisp editorial card label (<= 8 words, never truncated mid-word)."""
    s = " ".join((sentence or "").split()).strip(" -•\t.")
    s = _FILLER_LEAD_RE.sub("", s).strip()
    # Prefer the core clause before em-dash, colon, or semicolon when long
    for sep in ("—", ";", ":"):
        if sep in s and len(s) > max_chars:
            left = s.split(sep, 1)[0].strip()
            if 12 <= len(left) <= max_chars:
                s = left
                break
    words = s.split()
    if len(words) > max_words:
        s = " ".join(words[:max_words]).strip(" ,;:-—")
    # Remove trailing dangling articles/prepositions/conjunctions
    while s.split() and s.split()[-1].lower() in {
        "a", "an", "the", "to", "of", "in", "on", "at", "by", "for", "with", "and", "or", "as", "is", "are", "be", "if", "so", "that", "than", "treat",
    }:
        s = " ".join(s.split()[:-1]).strip(" ,;:-—")
    return truncate_at_word_boundary(s, max_chars=max_chars, ellipsis=False)


def _extract_steps_from_narration(narration: str, max_steps: int = 4) -> List[str]:
    """Derives up to 4 concise, non-duplicate editorial labels from narration sentences."""
    sentences = [
        " ".join(s.split()).strip(" -•\t")
        for s in re.split(r"(?<=[.!?])\s+", narration or "")
        if len(s.strip()) >= 14
    ]
    out: List[str] = []
    seen = set()
    for s in sentences:
        short = synthesize_concise_step(s, max_words=8, max_chars=50)
        key = short.lower()
        if short and len(short) >= 8 and key not in seen:
            seen.add(key)
            out.append(short)
        if len(out) >= max_steps:
            break
    return out


def _normalize_scene_dict(raw: Dict[str, Any], idx: int) -> Dict[str, Any]:
    narration = " ".join(str(raw.get("narration") or raw.get("text") or raw.get("script") or "").split()).strip()
    if not narration:
        raise ValueError(f"Scene {idx + 1} is missing narration text.")
    title = str(raw.get("title") or raw.get("heading") or f"Section {idx + 1}").strip()
    chapter = truncate_at_word_boundary(str(raw.get("chapter") or title).strip(), max_chars=44, ellipsis=False)
    wc = len(narration.split())
    est = float(raw.get("estimated_duration") or max(6.0, round((wc / DEFAULT_WPM) * 60.0, 2)))
    steps = raw.get("steps") or _extract_steps_from_narration(narration)
    if isinstance(steps, str):
        steps = [x.strip() for x in steps.splitlines() if x.strip()]
    on_screen = raw.get("on_screen_text") or steps[:3]
    if isinstance(on_screen, str):
        on_screen = [on_screen]

    out: Dict[str, Any] = {
        **{
            k: v
            for k, v in raw.items()
            if k in (
                "visual_type", "visual_strategy", "visual_beats", "hub_label", "flow_labels",
                "comparison", "code_title", "code_snippet", "demo_blueprint", "demo_required",
                "demo_instructions", "source_ids", "source_urls", "ai_visual_preferred",
                "image_style", "image_prompt", "visual_description", "part_of_sequence",
            )
        },
        "scene_id": str(raw.get("scene_id") or f"scene_{idx + 1:02d}"),
        "chapter": chapter,
        "title": title,
        "narration": narration,
        "word_count": wc,
        "estimated_duration": round(est, 2),
        "steps": [str(x).strip() for x in steps if str(x).strip()][:4],
        "on_screen_text": [str(x).strip() for x in on_screen if str(x).strip()][:5],
    }
    return out


def parse_plain_text_draft(
    draft_text: str,
    title: str,
    target_scenes: int = 8,
) -> Dict[str, Any]:
    """
    Splits Markdown or plain-text narration draft into narrative sections (`scenes`),
    preserving explicit headings/chapter markers when present or balancing paragraph
    groups into 6-9 narrative sections otherwise.
    """
    cleaned = _HTML_COMMENT_RE.sub("", draft_text or "").replace("\r\n", "\n").strip()
    if not cleaned:
        raise ValueError("Draft script text is empty.")
    if len(cleaned.encode("utf-8")) > MAX_DRAFT_BYTES:
        raise ValueError("Draft script exceeds 2 MB limit.")

    lines = cleaned.split("\n")
    sections: List[Dict[str, str]] = []
    cur_heading: Optional[str] = None
    cur_lines: List[str] = []

    def flush() -> None:
        body = "\n".join(cur_lines).strip()
        if body:
            sections.append({"heading": cur_heading or "", "body": body})

    found_headings = False
    for line in lines:
        m = _HEADING_RE.match(line)
        if m:
            found_headings = True
            flush()
            cur_heading = (m.group(1) or m.group(3) or m.group(4) or "").strip()
            cur_lines = []
        else:
            cur_lines.append(line)
    flush()

    # If no headings were present, group blank-line-separated paragraphs into balanced sections
    if not found_headings:
        raw_paras = [p.strip() for p in re.split(r"\n\s*\n+", cleaned) if p.strip()]
        # Strip leading markdown title line if it matches the project title
        if raw_paras and _HEADING_RE.match(raw_paras[0]):
            raw_paras = raw_paras[1:]
        if not raw_paras:
            raise ValueError("Draft script contains no narration paragraphs.")

        total_words = sum(len(p.split()) for p in raw_paras)
        desired = max(1, min(9, int(round(total_words / 120.0)) if total_words >= 240 else len(raw_paras)))
        if len(raw_paras) <= desired:
            groups = [[p] for p in raw_paras]
        else:
            desired = min(max(6, target_scenes), len(raw_paras)) if total_words >= 700 else desired
            per_group = total_words / float(desired)
            groups = []
            cur_g: List[str] = []
            cur_w = 0
            for i, p in enumerate(raw_paras):
                pw = len(p.split())
                if cur_g and len(groups) < desired - 1 and (cur_w + pw * 0.5 > per_group):
                    groups.append(cur_g)
                    cur_g = [p]
                    cur_w = pw
                else:
                    cur_g.append(p)
                    cur_w += pw
            if cur_g:
                groups.append(cur_g)

        sections = []
        for gi, grp in enumerate(groups):
            body = " ".join(grp)
            first_sent = re.split(r"(?<=[.!?])\s+", body)[0].strip()
            auto_title = synthesize_concise_step(first_sent, max_words=8, max_chars=52)
            sections.append({"heading": auto_title or f"Section {gi + 1}", "body": body})

    scenes: List[Dict[str, Any]] = []
    for idx, sec in enumerate(sections):
        narration = " ".join(sec["body"].split()).strip()
        if not narration:
            continue
        sec_title = sec["heading"].strip() or f"Section {idx + 1}"
        scenes.append(
            _normalize_scene_dict(
                {
                    "scene_id": f"scene_{len(scenes) + 1:02d}",
                    "chapter": truncate_at_word_boundary(sec_title, max_chars=44, ellipsis=False),
                    "title": sec_title,
                    "narration": narration,
                },
                len(scenes),
            )
        )

    if not scenes:
        raise ValueError("Could not extract any narration scenes from the draft script.")

    total_words = sum(s["word_count"] for s in scenes)
    return {
        "title": title.strip() or scenes[0]["title"],
        "script_source": "user_supplied_draft",
        "total_word_count": total_words,
        "estimated_duration_seconds": round(sum(s["estimated_duration"] for s in scenes), 2),
        "scenes": scenes,
    }


def parse_user_draft_script(
    title: str,
    draft_text: Optional[str] = None,
    script_json: Optional[Dict[str, Any]] = None,
    filename: str = "",
) -> Dict[str, Any]:
    """
    Unified entry point accepting either structured script JSON (`script_json` or `.json` text)
    or raw `.txt`/`.md` narration text (`draft_text`).
    """
    if script_json is not None:
        if not isinstance(script_json, dict) or not isinstance(script_json.get("scenes"), list) or not script_json["scenes"]:
            raise ValueError("Structured script JSON must contain a non-empty 'scenes' array.")
        scenes = [_normalize_scene_dict(s, i) for i, s in enumerate(script_json["scenes"])]
        total_words = sum(s["word_count"] for s in scenes)
        return {
            "title": (title or str(script_json.get("title") or "")).strip() or scenes[0]["title"],
            "script_source": "user_supplied_draft",
            "total_word_count": total_words,
            "estimated_duration_seconds": round(sum(s["estimated_duration"] for s in scenes), 2),
            "scenes": scenes,
        }

    raw = (draft_text or "").strip()
    if not raw:
        raise ValueError("Provide either draft_text or structured script JSON.")

    if filename.lower().endswith(".json") or raw.startswith("{"):
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid JSON draft script: {exc}") from exc
        if isinstance(parsed, dict) and isinstance(parsed.get("scenes"), list):
            return parse_user_draft_script(title=title, script_json=parsed)

    return parse_plain_text_draft(raw, title=title)
