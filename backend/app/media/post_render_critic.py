"""
Deterministic Pre-Render Beat Auditor & Post-Render Quality Critic (v5_critic_tuned).

Purpose:
- Gives AUTONOMIA a safe, bounded cross-episode improvement loop WITHOUT self-modifying code.
- Pre-render: detects real SQL/XML-selector/expression snippets, removes duplicate headline/card
  copy, upgrades sparse single-row checklist beats, and cleans dangling connector words.
- Post-render: samples rendered frames, measures foreground fill ratio, checks motion/decode/audio,
  writes a structured `post_render_report.json`, appends rolling metrics to `data/evolution_history.json`,
  and safely nudges bounded layout/pacing parameters in `data/engine_tuning.json` for future episodes.
"""

from __future__ import annotations

import json
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

from backend.app.config import BASE_DIR, FFMPEG_PATH

DATA_DIR = BASE_DIR / "data"
ENGINE_TUNING_PATH = DATA_DIR / "engine_tuning.json"
EVOLUTION_LOG_PATH = DATA_DIR / "evolution_history.json"

DEFAULT_TUNING: Dict[str, Any] = {
    "beat_target_sec": 6.4,
    "content_scale": 1.0,
    "min_fill_ratio": 0.24,
    "max_render_workers": 3,
    "hero_chip_max_len": 32,
    "episodes_analyzed": 0,
    "last_project_id": "",
    "last_updated_at": "",
}

TUNING_BOUNDS: Dict[str, Tuple[float, float]] = {
    "beat_target_sec": (4.8, 7.8),
    "content_scale": (0.95, 1.16),
    "min_fill_ratio": (0.16, 0.45),
    "max_render_workers": (1, 4),
    "hero_chip_max_len": (24, 40),
}

_DANGLING_TAIL = {
    "the", "and", "or", "to", "of", "in", "a", "an", "for", "with", "from", "that",
    "this", "is", "are", "on", "at", "by", "as", "into", "we", "our", "it", "can",
    "will", "not", "be", "have", "has", "also", "using", "via", "like", "such",
    "including", "containing", "called", "named", "where", "when", "which",
}

_SQL_RE = re.compile(
    r"\b(SELECT\s+.+?\s+FROM\s+\w+(?:\s+WHERE\s+[^.;]+)?|INSERT\s+INTO\s+\w+[^;]*|UPDATE\s+\w+\s+SET\s+[^.;]+|DELETE\s+FROM\s+\w+(?:\s+WHERE\s+[^.;]+)?)",
    re.IGNORECASE,
)
_SELECTOR_RE = re.compile(r"(<(?:html|wnd|webctrl|ctrl|java|sap)\b[^>]{3,160}/?>)", re.IGNORECASE)
_EXPR_RE = re.compile(
    r'(\{["\'][^"\']+["\'](?:\s*,\s*["\'][^"\']+["\'])+\}|row\(["\'][^"\']+["\']\)(?:\.ToString\(\)?)?|[a-zA-Z_]\w*\.(?:ToString\(\)|Message|Length|Trim\(\)|Split\([^)]*\))|[a-zA-Z_]\w*\s*(?:<=|>=|==|<>|<|>)\s*\d+)',
)


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def load_engine_tuning(path: Optional[Path] = None) -> Dict[str, Any]:
    target = path or ENGINE_TUNING_PATH
    cfg = dict(DEFAULT_TUNING)
    if target.exists():
        try:
            loaded = json.loads(target.read_text(encoding="utf-8")) or {}
            if isinstance(loaded, dict):
                cfg.update(loaded)
        except Exception:
            pass
    for k, (lo, hi) in TUNING_BOUNDS.items():
        try:
            v = float(cfg.get(k, DEFAULT_TUNING[k]))
            v = _clamp(v, lo, hi)
            cfg[k] = int(round(v)) if isinstance(DEFAULT_TUNING[k], int) else round(v, 3)
        except Exception:
            cfg[k] = DEFAULT_TUNING[k]
    return cfg


def save_engine_tuning(cfg: Dict[str, Any], path: Optional[Path] = None) -> Path:
    target = path or ENGINE_TUNING_PATH
    clean = dict(DEFAULT_TUNING)
    clean.update(cfg or {})
    for k, (lo, hi) in TUNING_BOUNDS.items():
        v = _clamp(float(clean.get(k, DEFAULT_TUNING[k])), lo, hi)
        clean[k] = int(round(v)) if isinstance(DEFAULT_TUNING[k], int) else round(v, 3)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(clean, indent=2), encoding="utf-8")
    return target


def strip_dangling_tail(text: str, min_words: int = 2) -> str:
    words = [w.strip(".,;:!?—–-") for w in (text or "").split() if w.strip(".,;:!?—–-")]
    while len(words) > min_words and words[-1].lower() in _DANGLING_TAIL:
        words.pop()
    return " ".join(words).strip()


def extract_code_snippet(text: str) -> Optional[Dict[str, str]]:
    """Extracts a genuine SQL query, UI selector, or UiPath expression if present in narration."""
    raw = re.sub(r"\s+", " ", (text or "").replace("`", "")).strip()
    if not raw:
        return None
    m = _SQL_RE.search(raw)
    if m:
        code = m.group(1).strip().rstrip(".")
        if not code.endswith(";"):
            code += ";"
        return {"lang": "SQL", "code": code}
    m = _SELECTOR_RE.search(raw)
    if m:
        return {"lang": "SELECTOR", "code": m.group(1).strip()}
    m = _EXPR_RE.search(raw)
    if m:
        return {"lang": "EXPRESSION", "code": m.group(1).strip()}
    return None


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def _is_redundant(a: str, b: str) -> bool:
    na, nb = _norm(a), _norm(b)
    if not na or not nb:
        return True
    if na == nb:
        return True
    if (na in nb or nb in na) and min(len(na), len(nb)) / max(1, max(len(na), len(nb))) >= 0.72:
        return True
    wa, wb = set(na.split()), set(nb.split())
    if wa and wb and len(wa & wb) / len(wa | wb) >= 0.78:
        return True
    return False


def audit_and_refine_beats(beats: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Cleans beat copy and promotes real SQL/selector/expression narration to `code_block` beats
    before rendering begins. Returns (refined_beats, pre_audit_stats).
    """
    refined: List[Dict[str, Any]] = []
    stats = {
        "total_beats": len(beats),
        "duplicates_removed": 0,
        "code_beats_promoted": 0,
        "sparse_checklists_upgraded": 0,
        "dangling_headlines_cleaned": 0,
    }

    for b in beats:
        nb = dict(b)
        kind = nb.get("kind", "kinetic_callout")
        raw_head = str(nb.get("headline") or "").strip()
        if kind != "hero_env":
            cleaned_head = strip_dangling_tail(raw_head, min_words=2)
            if cleaned_head and cleaned_head != raw_head:
                nb["headline"] = cleaned_head
                stats["dangling_headlines_cleaned"] += 1

        # Promote genuine code/SQL/selector narration into dedicated syntax-highlighted code_block
        full_src = f"{nb.get('body', '')} {' '.join(str(x) for x in (nb.get('items') or []))}"
        snippet = nb.get("codeSnippet") or extract_code_snippet(nb.get("rawNarration") or full_src)
        if snippet and kind in ("checklist_tick", "typing_terminal", "kinetic_callout"):
            nb["codeLang"] = snippet["lang"]
            nb["codeLine"] = snippet["code"]
            nb["kind"] = "code_block"
            kind = "code_block"
            stats["code_beats_promoted"] += 1

        # Deduplicate card items that simply repeat the headline
        headline = str(nb.get("headline") or "")
        items = [str(x).strip() for x in (nb.get("items") or []) if str(x).strip()]
        if kind == "checklist_tick":
            deduped = [it for it in items if not _is_redundant(it, headline)]
            if len(deduped) < len(items):
                stats["duplicates_removed"] += len(items) - len(deduped)
            nb["items"] = deduped
            if len(deduped) <= 1:
                # Single-row checklists look sparse; switch to punchy kinetic_callout
                nb["kind"] = "kinetic_callout"
                if deduped and not nb.get("body"):
                    nb["body"] = deduped[0]
                stats["sparse_checklists_upgraded"] += 1
        elif kind == "split_compare" and len(items) >= 2:
            if _is_redundant(items[0], headline):
                body_parts = [c.strip() for c in re.split(r"[.;!?]+", str(nb.get("body") or "")) if len(c.strip()) >= 10]
                alt = next((p for p in body_parts if not _is_redundant(p, headline) and not _is_redundant(p, items[1])), "")
                if alt:
                    items[0] = alt[:62].rstrip(".,;:")
                    nb["items"] = items
                    stats["duplicates_removed"] += 1
                else:
                    nb["kind"] = "kinetic_callout"
                    stats["duplicates_removed"] += 1
        elif kind == "hero_env":
            kws = [strip_dangling_tail(str(k), min_words=1) for k in (nb.get("keywords") or []) if str(k).strip()]
            nb["keywords"] = [k for k in kws if k]

        # Strip rawNarration helper key to keep cfg.json compact
        nb.pop("rawNarration", None)
        refined.append(nb)

    return refined, stats


def measure_frame_fill_ratio(image_path: Path) -> float:
    """
    Estimates how much of a 16:9 frame viewport carries active foreground content
    (works equally well on both dark and light themes by comparing to frame-edge median color).
    """
    img = Image.open(image_path).convert("RGB")
    w, h = img.size
    # Focus on the main stage viewport, excluding topbar (top 8%) and caption dock (bottom 20%)
    crop = img.crop((int(w * 0.03), int(h * 0.08), int(w * 0.97), int(h * 0.80)))
    arr = np.asarray(crop, dtype=np.float32)
    border = np.concatenate([
        arr[:8, :, :].reshape(-1, 3),
        arr[-8:, :, :].reshape(-1, 3),
        arr[:, :8, :].reshape(-1, 3),
        arr[:, -8:, :].reshape(-1, 3),
    ], axis=0)
    bg = np.median(border, axis=0)
    dist = np.sqrt(np.sum((arr - bg) ** 2, axis=2))
    active = dist > 20.0
    return round(float(np.mean(active)), 4)


def _probe_duration(video_path: Path) -> float:
    p = subprocess.run(
        [FFMPEG_PATH, "-i", str(video_path)],
        capture_output=True, text=True,
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", p.stderr or "")
    if not m:
        return 0.0
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def run_post_render_critic(
    project_id: str,
    video_path: Path,
    pre_audit: Dict[str, Any],
    elapsed_sec: float,
    vibe_id: str,
    beat_count: int,
    tuning_path: Optional[Path] = None,
    log_path: Optional[Path] = None,
    qa_service: Any = None,
) -> Dict[str, Any]:
    """
    Samples rendered frames, runs decode/audio/fill checks, logs a rolling report,
    and safely adjusts bounded layout/pacing parameters for the next episode.
    """
    video_path = Path(video_path)
    duration_sec = _probe_duration(video_path)
    size_mb = round(video_path.stat().st_size / 1048576, 2) if video_path.exists() else 0.0
    mb_per_min = round(size_mb / max(0.1, elapsed_sec / 60.0), 2)

    fills: List[float] = []
    if duration_sec > 25.0 and video_path.exists():
        # Skip 10s intro & 10s outro bumpers when measuring body content frames
        start_t = 12.0
        end_t = max(start_t + 2.0, duration_sec - 12.0)
        sample_ts = [round(start_t + (end_t - start_t) * f, 2) for f in (0.04, 0.22, 0.40, 0.58, 0.76, 0.92)]
        with tempfile.TemporaryDirectory(prefix="critic_") as td:
            for i, ts in enumerate(sample_ts):
                fp = Path(td) / f"f_{i}.jpg"
                r = subprocess.run(
                    [FFMPEG_PATH, "-y", "-ss", str(ts), "-i", str(video_path),
                     "-frames:v", "1", "-q:v", "3", str(fp)],
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                )
                if r.returncode == 0 and fp.exists():
                    fills.append(measure_frame_fill_ratio(fp))

    avg_fill = round(sum(fills) / len(fills), 4) if fills else 0.0
    decode_ok = True
    audio_metrics: Dict[str, Any] = {}
    motion_metrics: Dict[str, Any] = {}

    if qa_service is not None and video_path.exists():
        try:
            decode_ok = bool(qa_service.full_decode_ok(video_path))
        except Exception:
            decode_ok = False
        try:
            audio_metrics = qa_service.measure_audio_metrics(video_path) or {}
        except Exception:
            audio_metrics = {}
        try:
            if hasattr(qa_service, "measure_motion_density"):
                motion_metrics = qa_service.measure_motion_density(video_path) or {}
        except Exception:
            motion_metrics = {}

    tuning = load_engine_tuning(tuning_path)
    adjustments: List[str] = []
    recommendations: List[str] = []

    if fills and avg_fill < float(tuning["min_fill_ratio"]):
        old = float(tuning["content_scale"])
        new = _clamp(round(old + 0.03, 3), *TUNING_BOUNDS["content_scale"])
        if new != old:
            tuning["content_scale"] = new
            adjustments.append(f"content_scale: {old} -> {new} (avg_fill={avg_fill:.3f} below target {tuning['min_fill_ratio']})")
    elif fills and avg_fill > 0.68:
        old = float(tuning["content_scale"])
        new = _clamp(round(old - 0.02, 3), *TUNING_BOUNDS["content_scale"])
        if new != old:
            tuning["content_scale"] = new
            adjustments.append(f"content_scale: {old} -> {new} (avg_fill={avg_fill:.3f} crowded)")

    static_pct = float(motion_metrics.get("static_ratio", 0.0) or 0.0)
    if static_pct > 0.40:
        old_bt = float(tuning["beat_target_sec"])
        new_bt = _clamp(round(old_bt - 0.3, 2), *TUNING_BOUNDS["beat_target_sec"])
        if new_bt != old_bt:
            tuning["beat_target_sec"] = new_bt
            adjustments.append(f"beat_target_sec: {old_bt} -> {new_bt} (static_ratio={static_pct:.2f})")

    if int(audio_metrics.get("silence_events", 0) or 0) > 0:
        recommendations.append("Detected silence events in output audio; inspect TTS paragraph pauses.")
    if not decode_ok:
        recommendations.append("FFmpeg decode check failed; review render stderr before publishing.")
    if pre_audit.get("code_beats_promoted", 0) == 0:
        recommendations.append("No SQL/selector/expression code blocks detected; if script is hands-on, wrap code snippets verbatim.")

    tuning["episodes_analyzed"] = int(tuning.get("episodes_analyzed", 0)) + 1
    tuning["last_project_id"] = project_id
    tuning["last_updated_at"] = datetime.now(timezone.utc).isoformat()
    save_engine_tuning(tuning, tuning_path)

    report = {
        "project_id": project_id,
        "timestamp_utc": tuning["last_updated_at"],
        "vibe_id": vibe_id,
        "size_mb": size_mb,
        "duration_sec": round(duration_sec, 2),
        "elapsed_sec": round(elapsed_sec, 2),
        "throughput_mb_per_min": mb_per_min,
        "beat_count": beat_count,
        "decode_ok": decode_ok,
        "avg_fill_ratio": avg_fill,
        "sample_fill_ratios": fills,
        "audio_metrics": audio_metrics,
        "motion_metrics": motion_metrics,
        "pre_render_audit": pre_audit,
        "auto_adjustments_applied": adjustments,
        "recommendations": recommendations,
        "tuning_after_run": tuning,
    }

    report_path = video_path.parent / "post_render_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    hist_target = log_path or EVOLUTION_LOG_PATH
    hist: List[Dict[str, Any]] = []
    if hist_target.exists():
        try:
            loaded = json.loads(hist_target.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                hist = loaded
        except Exception:
            hist = []
    hist.append({
        "project_id": project_id,
        "timestamp_utc": tuning["last_updated_at"],
        "vibe_id": vibe_id,
        "beat_count": beat_count,
        "avg_fill_ratio": avg_fill,
        "decode_ok": decode_ok,
        "throughput_mb_per_min": mb_per_min,
        "pre_audit_fixes": (
            pre_audit.get("duplicates_removed", 0)
            + pre_audit.get("code_beats_promoted", 0)
            + pre_audit.get("sparse_checklists_upgraded", 0)
            + pre_audit.get("dangling_headlines_cleaned", 0)
        ),
        "adjustments": adjustments,
    })
    hist_target.parent.mkdir(parents=True, exist_ok=True)
    hist_target.write_text(json.dumps(hist[-50:], indent=2), encoding="utf-8")
    return report
