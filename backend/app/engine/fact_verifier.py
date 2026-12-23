"""
Factual Verification Stage for Project Autonomia Scripts.
Validates generated script claims, citations, terminology, and internal consistency
against retrieved ResearchService evidence. Never silently rewrites technical facts.
"""

from datetime import datetime, timezone
import json
import logging
import re
from typing import Any, Dict, List, Optional

from backend.app.engine.llm_provider import BaseLLMProvider, LLMFactory, _validate_json_response

LOGGER = logging.getLogger(__name__)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _normalize_source_ids(raw: Any) -> List[str]:
    if isinstance(raw, list):
        return [str(x).strip().upper() for x in raw if str(x).strip()]
    if isinstance(raw, str) and raw.strip():
        return [raw.strip().upper()]
    return []


class FactVerificationService:
    """Verifies script narration against retrieved authoritative research sources."""

    def __init__(self, llm_provider: Optional[BaseLLMProvider] = None):
        self.llm = llm_provider or LLMFactory.get_provider()

    def _deterministic_checks(
        self,
        script: Dict[str, Any],
        research: Dict[str, Any],
    ) -> Dict[str, Any]:
        scenes = script.get("scenes") or []
        sources = research.get("sources") or []
        valid_ids = {str(s.get("source_id") or "").upper() for s in sources if s.get("source_id")}
        valid_urls = {str(s.get("url") or "").strip() for s in sources if s.get("url")}

        verified_claims: List[Dict[str, Any]] = []
        unsupported_claims: List[Dict[str, Any]] = []
        conflicting_evidence: List[Dict[str, Any]] = []
        corrections_required: List[Dict[str, Any]] = []
        critical_errors = 0

        if not scenes:
            critical_errors += 1
            corrections_required.append({
                "severity": "CRITICAL",
                "scene_id": "global",
                "issue": "Script contains zero scenes.",
                "suggestion": "Regenerate script with structured scenes.",
            })

        seen_narrations = set()
        for idx, sc in enumerate(scenes):
            sc_id = sc.get("scene_id") or f"scene_{idx + 1:02d}"
            narration = str(sc.get("narration") or "").strip()
            if len(narration.split()) < 15:
                critical_errors += 1
                corrections_required.append({
                    "severity": "CRITICAL",
                    "scene_id": sc_id,
                    "issue": f"Narration is too short or empty ({len(narration.split())} words).",
                    "suggestion": "Expand narration with technically grounded explanation.",
                })
                continue

            norm_narr = re.sub(r"\s+", " ", narration.lower())
            if norm_narr in seen_narrations:
                critical_errors += 1
                conflicting_evidence.append({
                    "scene_id": sc_id,
                    "issue": "Duplicate narration text repeated verbatim from another scene.",
                })
            seen_narrations.add(norm_narr)

            cited_ids = _normalize_source_ids(sc.get("source_ids"))
            cited_urls = [str(u).strip() for u in (sc.get("source_urls") or []) if str(u).strip()]

            bad_ids = [sid for sid in cited_ids if sid not in valid_ids]
            bad_urls = [u for u in cited_urls if u not in valid_urls]
            if bad_ids or bad_urls:
                critical_errors += 1
                unsupported_claims.append({
                    "scene_id": sc_id,
                    "claim": sc.get("title", sc_id),
                    "reason": f"Scene cites non-retrieved source(s): ids={bad_ids}, urls={bad_urls}",
                    "severity": "CRITICAL",
                })
                corrections_required.append({
                    "severity": "CRITICAL",
                    "scene_id": sc_id,
                    "issue": f"Invalid source citations: {bad_ids or bad_urls}",
                    "suggestion": "Remove fabricated citations or re-run research retrieval.",
                })
            elif cited_ids or cited_urls:
                verified_claims.append({
                    "scene_id": sc_id,
                    "claim": sc.get("title", sc_id),
                    "source_ids": cited_ids,
                    "evidence_status": "supported",
                    "verification_method": "explicit_citation_check",
                })
            elif valid_ids:
                # Deterministic claim-to-source lexical evidence matching for uncited user drafts
                sc_tokens = {
                    t for t in re.findall(r"[a-z0-9]{4,}", f"{sc.get('title', '')} {narration}".lower())
                    if t not in {"this", "that", "with", "from", "have", "will", "when", "where", "they", "them", "into", "more", "than", "then", "also", "very", "such", "some", "your", "each", "make", "only"}
                }
                best_matches: List[Dict[str, Any]] = []
                for src in sources:
                    src_txt = f"{src.get('title', '')} {src.get('content', '')}".lower()
                    src_tokens = {t for t in re.findall(r"[a-z0-9]{4,}", src_txt)}
                    overlap = sorted(sc_tokens & src_tokens)
                    if overlap:
                        best_matches.append({
                            "source_id": str(src.get("source_id") or "").upper(),
                            "title": src.get("title"),
                            "overlap_count": len(overlap),
                            "overlap_terms": overlap[:8],
                        })
                best_matches.sort(key=lambda m: m["overlap_count"], reverse=True)
                top = best_matches[0] if best_matches else None
                ratio = (top["overlap_count"] / max(1.0, min(len(sc_tokens), 18.0))) if top else 0.0
                if top and top["overlap_count"] >= 6 and ratio >= 0.35:
                    verified_claims.append({
                        "scene_id": sc_id,
                        "claim": sc.get("title", sc_id),
                        "source_ids": [m["source_id"] for m in best_matches[:2] if m["overlap_count"] >= 4],
                        "evidence_status": "partially_supported",
                        "matched_terms": top["overlap_terms"],
                        "overlap_score": round(min(1.0, ratio), 2),
                        "verification_method": "lexical_evidence_match_needs_human_review",
                    })
                else:
                    unsupported_claims.append({
                        "scene_id": sc_id,
                        "claim": sc.get("title", sc_id),
                        "reason": "Insufficient lexical overlap with retrieved sources; attach citation or verify manually.",
                        "severity": "MEDIUM",
                        "evidence_status": "unsupported",
                        "best_source_overlap": top["overlap_count"] if top else 0,
                    })

        # Flag if script claims live LLM while using heuristic fallback
        if script.get("used_fallback") or script.get("script_source") == "heuristic_fallback":
            unsupported_claims.append({
                "scene_id": "global",
                "claim": "Script generated by offline heuristic fallback template.",
                "reason": "Fallback template content is not grounded in retrieved documentation.",
                "severity": "HIGH",
            })

        return {
            "verified_claims": verified_claims,
            "unsupported_claims": unsupported_claims,
            "conflicting_evidence": conflicting_evidence,
            "corrections_required": corrections_required,
            "critical_error_count": critical_errors,
        }

    async def verify(self, script: Dict[str, Any], research: Dict[str, Any]) -> Dict[str, Any]:
        """Runs deterministic citation checks plus semantic LLM fact-checking when live LLM is active."""
        checked_at = _utc_now_iso()
        det = self._deterministic_checks(script, research)
        sources = research.get("sources") or []
        verified_facts = research.get("verified_facts") or []
        terminology = research.get("terminology") or []
        scenes = script.get("scenes") or []

        report: Dict[str, Any] = {
            "checked_at": checked_at,
            "topic": research.get("topic") or script.get("title") or "",
            "verified_claims": det["verified_claims"],
            "unsupported_claims": det["unsupported_claims"],
            "conflicting_evidence": det["conflicting_evidence"],
            "corrections_required": det["corrections_required"],
            "source_references": [
                {"source_id": s.get("source_id"), "title": s.get("title"), "url": s.get("url")}
                for s in sources
            ],
            "critical_error_count": det["critical_error_count"],
            "llm_verification": {
                "status": "skipped",
                "provider": None,
                "model_name": None,
                "used_fallback": False,
                "error": None,
            },
        }

        if not scenes or not sources or not verified_facts:
            if not sources:
                report["status"] = "unverified_no_sources"
            elif det["critical_error_count"] > 0:
                report["status"] = "critical_errors"
            elif det["unsupported_claims"]:
                report["status"] = "needs_review"
            else:
                report["status"] = "partially_supported"
            report["evidence_summary"] = {
                "supported": sum(1 for c in det["verified_claims"] if c.get("evidence_status") == "supported"),
                "partially_supported": sum(1 for c in det["verified_claims"] if c.get("evidence_status") == "partially_supported"),
                "unsupported": len(det["unsupported_claims"]),
                "critical_errors": det["critical_error_count"],
                "note": "Zero critical errors does NOT imply every claim is fully verified; lexical matches still require human review.",
            }
            report["approval_allowed"] = det["critical_error_count"] == 0
            return report

        # Semantic LLM fact verification
        sys_prompt = (
            "You are Srijana, Technical Fact-Checker for Project Autonomia. "
            "Audit every script scene against the provided verified facts and terminology. "
            "Flag unsupported claims, mischaracterized features, impossible examples, or contradictions. "
            "Do NOT rewrite the script. Return ONLY valid JSON with keys: "
            "verified_claims (list of {scene_id, claim, source_id}), "
            "unsupported_claims (list of {scene_id, claim, reason, severity}), "
            "conflicting_evidence (list of {scene_id, claim, evidence, severity}), "
            "corrections_required (list of {scene_id, severity, issue, suggestion}). "
            "Use severity values: CRITICAL, HIGH, MEDIUM, LOW."
        )
        scene_summaries = [
            {
                "scene_id": sc.get("scene_id"),
                "title": sc.get("title"),
                "source_ids": sc.get("source_ids", []),
                "narration": sc.get("narration", ""),
            }
            for sc in scenes
        ]
        user_prompt = json.dumps({
            "topic": research.get("topic"),
            "verified_facts": verified_facts,
            "terminology": terminology,
            "unverified_research_claims": research.get("unverified_claims", []),
            "scenes": scene_summaries,
        }, indent=2)

        try:
            raw = await self.llm.generate(user_prompt, system_prompt=sys_prompt, role="fact_check_json", expect_json=True)
            usage = dict(getattr(self.llm, "last_usage", None) or {})
            if usage.get("used_fallback") or usage.get("provider") == "heuristic" or usage.get("model_name") == "heuristic-offline":
                report["llm_verification"] = {
                    "status": "fallback_skipped",
                    "provider": usage.get("provider"),
                    "model_name": usage.get("model_name"),
                    "used_fallback": bool(usage.get("used_fallback", False)),
                    "error": usage.get("fallback_reason") or "Offline heuristic provider cannot perform semantic fact-checking.",
                }
            else:
                _validate_json_response(raw)
                cand = raw.strip()
                if cand.startswith("```"):
                    cand = "\n".join(cand.splitlines()[1:-1]).strip()
                parsed = json.loads(cand)
                if isinstance(parsed, dict):
                    valid_ids = {str(s.get("source_id") or "").upper() for s in sources}
                    for vc in (parsed.get("verified_claims") or []):
                        if isinstance(vc, dict) and str(vc.get("source_id") or "").upper() in valid_ids:
                            report["verified_claims"].append(vc)
                    for uc in (parsed.get("unsupported_claims") or []):
                        if isinstance(uc, dict):
                            report["unsupported_claims"].append(uc)
                            if str(uc.get("severity") or "").upper() == "CRITICAL":
                                report["critical_error_count"] += 1
                    for ce in (parsed.get("conflicting_evidence") or []):
                        if isinstance(ce, dict):
                            report["conflicting_evidence"].append(ce)
                            if str(ce.get("severity") or "").upper() == "CRITICAL":
                                report["critical_error_count"] += 1
                    for cr in (parsed.get("corrections_required") or []):
                        if isinstance(cr, dict):
                            report["corrections_required"].append(cr)
                            if str(cr.get("severity") or "").upper() == "CRITICAL":
                                report["critical_error_count"] += 1

                    report["llm_verification"] = {
                        "status": "completed",
                        "provider": usage.get("provider"),
                        "model_name": usage.get("model_name"),
                        "used_fallback": False,
                        "error": None,
                    }
        except Exception as exc:
            report["llm_verification"] = {
                "status": "failed",
                "provider": None,
                "model_name": None,
                "used_fallback": False,
                "error": str(exc),
            }

        if report["critical_error_count"] > 0:
            report["status"] = "critical_errors"
            report["approval_allowed"] = False
        elif report["unsupported_claims"] or report["conflicting_evidence"]:
            report["status"] = "needs_review"
            report["approval_allowed"] = True
        else:
            report["status"] = "passed"
            report["approval_allowed"] = True

        return report
