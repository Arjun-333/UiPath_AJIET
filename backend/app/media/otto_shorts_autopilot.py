"""
Zero-Topic Autopilot for Otto-Only YouTube Shorts & Instagram Reels.
- Picks a fresh, unused, catchy RPA/AI/student-tech Short automatically (no topic input needed!)
- Never repeats a topic until the full curated bank is exhausted
- Never uses the same visual theme twice in a row
- Renders native 1080x1920 vertical MP4 + posting metadata JSON (title, caption, hashtags)
- Usage:
    .venv/bin/python -m backend.app.media.otto_shorts_autopilot --count 1
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.app.config import BASE_DIR
from backend.app.media.otto_shorts_pipeline import SHORTS_EXPORT_DIR, render_otto_short

SCRIPTS_DIR = BASE_DIR / "data" / "shorts_scripts"
HISTORY_PATH = BASE_DIR / "data" / "shorts_history.json"


def load_all_short_specs(scripts_dir: Optional[Path] = None) -> List[Dict[str, Any]]:
    target = Path(scripts_dir) if scripts_dir else SCRIPTS_DIR
    specs: List[Dict[str, Any]] = []
    seen = set()
    for p in sorted(target.glob("*.json")):
        try:
            items = json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            continue
        if isinstance(items, dict):
            items = [items]
        for it in items:
            sid = str(it.get("id") or "").strip()
            if sid and sid not in seen:
                seen.add(sid)
                specs.append(it)
    return specs


def _load_history(path: Optional[Path] = None) -> List[Dict[str, Any]]:
    target = Path(path) if path else HISTORY_PATH
    if not target.exists():
        return []
    try:
        data = json.loads(target.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_history(entries: List[Dict[str, Any]], path: Optional[Path] = None) -> None:
    target = Path(path) if path else HISTORY_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(entries[-100:], indent=2), encoding="utf-8")


def pick_next_short_spec(
    scripts_dir: Optional[Path] = None,
    history_path: Optional[Path] = None,
    preferred_id: Optional[str] = None,
) -> Dict[str, Any]:
    specs = load_all_short_specs(scripts_dir)
    if not specs:
        raise ValueError("No Short specs found in data/shorts_scripts/.")
    if preferred_id:
        match = next((s for s in specs if s["id"] == preferred_id), None)
        if not match:
            raise ValueError(f"Short id '{preferred_id}' not found.")
        return match

    history = _load_history(history_path)
    used_ids = {str(h.get("id")) for h in history}
    last_theme = str(history[-1].get("theme") or "") if history else ""
    last_format = str(history[-1].get("format") or "") if history else ""

    unused = [s for s in specs if s["id"] not in used_ids]
    pool = unused if unused else specs

    # Prefer BOTH a different theme AND different video format than the previous Short
    both_diff = [s for s in pool if str(s.get("theme") or "") != last_theme and str(s.get("format") or "") != last_format]
    if both_diff:
        return both_diff[0]
    varied = [s for s in pool if str(s.get("theme") or "") != last_theme]
    return (varied or pool)[0]


def run_autopilot(
    count: int = 1,
    preferred_id: Optional[str] = None,
    out_dir: Optional[Path] = None,
    scripts_dir: Optional[Path] = None,
    history_path: Optional[Path] = None,
) -> List[Dict[str, Any]]:
    results: List[Dict[str, Any]] = []
    history = _load_history(history_path)

    for i in range(max(1, count)):
        spec = pick_next_short_spec(
            scripts_dir=scripts_dir,
            history_path=history_path,
            preferred_id=preferred_id if i == 0 else None,
        )
        print(f"[shorts-autopilot] Generating {spec['id']} ({spec['theme']}): {spec['title']}")
        meta = render_otto_short(spec, out_dir=out_dir or SHORTS_EXPORT_DIR)
        history.append({
            "id": spec["id"],
            "title": spec["title"],
            "format": spec.get("format", "countdown_list"),
            "theme": spec.get("theme", ""),
            "rendered_at": datetime.now(timezone.utc).isoformat(),
            "output_path": meta["output_path"],
            "duration_sec": meta["duration_sec"],
            "decode_ok": meta["decode_ok"],
        })
        _save_history(history, history_path)
        results.append(meta)
    return results


def main() -> None:
    ap = argparse.ArgumentParser(description="Auto-generate catchy Otto-only YT Shorts / IG Reels")
    ap.add_argument("--count", type=int, default=1, help="Number of Shorts to generate automatically")
    ap.add_argument("--id", type=str, default=None, help="Optional specific Short ID (e.g. S01_college_tasks)")
    ap.add_argument("--list", action="store_true", help="List available Short specs")
    args = ap.parse_args()

    if args.list:
        for s in load_all_short_specs():
            print(f"{s['id']:24s} [{s.get('theme',''):15s}] {s['title']}")
        return

    res = run_autopilot(count=args.count, preferred_id=args.id)
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
