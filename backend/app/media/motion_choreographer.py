"""
Generalized Word-Synced Motion Choreography Compiler for Project Autonomia.
Transforms ANY structured script + TTS word_timings into a deterministic JSON
choreography spec consumed by `universal_motion_renderer.mjs`.

Key guarantees:
- Zero slow-mo card reveals: cards render crisp and visible immediately.
- Snappy real-time transitions (default 0.22s directional slide).
- Continuous subtle camera drift + ambient VFX beat (no >5s static intervals).
- Monotonic exact word-timestamp cue resolution (`find_word_cue` + `enforce_monotonic_cues`).
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Sequence


DEFAULT_TRANSITION_IN_SEC = 0.22
DEFAULT_TRANSITION_OUT_SEC = 0.18
DEFAULT_BEAT_PERIOD_SEC = 4.0


def _norm_token(word: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (word or "").lower())


def find_word_cue(
    word_timings: Optional[Sequence[Dict[str, Any]]],
    phrase: str,
    fallback_sec: float,
    start_after: float = 0.0,
) -> float:
    """Finds the exact offset_sec of `phrase` in TTS word_timings (>= start_after)."""
    toks = [_norm_token(t) for t in (phrase or "").split() if _norm_token(t)]
    if not toks or not word_timings:
        return round(max(start_after, float(fallback_sec)), 2)

    normed = [_norm_token(str(wt.get("text", ""))) for wt in word_timings]
    for i in range(len(normed) - len(toks) + 1):
        off = float(word_timings[i].get("offset_sec", 0.0))
        if off < start_after:
            continue
        if normed[i : i + len(toks)] == toks:
            return round(off, 2)

    # First-word fallback if full phrase split across punctuation
    for wt in word_timings:
        off = float(wt.get("offset_sec", 0.0))
        if off >= start_after and _norm_token(str(wt.get("text", ""))) == toks[0]:
            return round(off, 2)

    return round(max(start_after, float(fallback_sec)), 2)


def enforce_monotonic_cues(
    cues: Dict[str, float],
    ordered_keys: Sequence[str],
    scene_duration: float,
    min_gap_sec: float = 0.4,
) -> Dict[str, float]:
    """Ensures ordered cue timestamps strictly increase inside [0, scene_duration]."""
    out = dict(cues)
    prev = 0.0
    for idx, key in enumerate(ordered_keys):
        if key not in out:
            continue
        val = max(0.0, min(scene_duration, float(out[key])))
        if idx > 0 and val < prev + min_gap_sec:
            val = min(scene_duration, prev + min_gap_sec)
        out[key] = round(val, 2)
        prev = val
    return out


def extract_visual_cards(scene: Dict[str, Any], max_cards: int = 4) -> List[Dict[str, str]]:
    """Extracts crisp, readable key-point cards from any scene object."""
    explicit = scene.get("cards") or scene.get("items") or scene.get("steps")
    if isinstance(explicit, list) and explicit:
        cards: List[Dict[str, str]] = []
        for idx, item in enumerate(explicit[:max_cards]):
            if isinstance(item, dict):
                cards.append({
                    "label": str(item.get("label") or f"POINT {idx + 1}")[:28],
                    "title": str(item.get("title") or item.get("text") or "")[:64],
                    "detail": str(item.get("detail") or item.get("description") or "")[:110],
                    "cue_phrase": str(item.get("cue_phrase") or ""),
                })
            else:
                txt = str(item).strip()
                cards.append({
                    "label": f"STEP {idx + 1}",
                    "title": txt[:64],
                    "detail": "",
                    "cue_phrase": " ".join(txt.split()[:3]),
                })
        return cards

    narration = str(scene.get("narration") or "").strip()
    sentences = [
        s.strip()
        for s in re.split(r"(?<=[.!?])\s+|\n+", narration)
        if len(s.strip().split()) >= 4
    ]
    if not sentences:
        title = str(scene.get("title") or "Key Concept")
        return [{"label": "KEY IDEA", "title": title[:64], "detail": "", "cue_phrase": ""}]

    picked: List[str] = []
    if len(sentences) <= max_cards:
        picked = sentences
    else:
        step = (len(sentences) - 1) / float(max_cards - 1)
        picked = [sentences[round(i * step)] for i in range(max_cards)]

    cards = []
    for idx, sent in enumerate(picked):
        words = sent.split()
        title = " ".join(words[:7]) + ("…" if len(words) > 7 else "")
        cards.append({
            "label": f"KEY POINT {idx + 1}",
            "title": title,
            "detail": sent[:115] + ("…" if len(sent) > 115 else ""),
            "cue_phrase": " ".join(words[:3]),
        })
    return cards


def compile_scene_choreography(
    scenes: Sequence[Dict[str, Any]],
    total_duration_sec: float,
    brand_title: str = "UiPath Community AJIET",
    episode_label: str = "AUTONOMIA TUTORIAL",
    theme: str = "clean_light_studio",
    render_fps: int = 20,
    out_fps: int = 30,
) -> Dict[str, Any]:
    """
    Compiles a list of script scenes (with optional word_timings) into a complete
    JSON choreography spec for `universal_motion_renderer.mjs`.
    """
    compiled_scenes: List[Dict[str, Any]] = []
    for idx, sc in enumerate(scenes):
        dur = max(0.5, float(sc.get("duration") or 10.0))
        start_ts = float(sc.get("start_timestamp") or 0.0)
        end_ts = float(sc.get("end_timestamp") or (start_ts + dur))
        timings = sc.get("word_timings") or []
        cards = extract_visual_cards(sc, max_cards=4)

        card_starts: List[float] = []
        cursor = 0.0
        for ci, card in enumerate(cards):
            fallback = (dur / float(max(1, len(cards)))) * ci
            cue_phrase = card.get("cue_phrase") or card.get("title", "")
            cue_t = find_word_cue(timings, cue_phrase, fallback_sec=fallback, start_after=cursor)
            cue_t = min(dur - 0.5, max(cursor, cue_t))
            card_starts.append(round(cue_t, 2))
            cursor = cue_t + 0.4
            card["start_sec"] = round(cue_t, 2)

        for ci, card in enumerate(cards):
            card["end_sec"] = round(card_starts[ci + 1] if ci + 1 < len(card_starts) else dur, 2)

        compiled_scenes.append({
            "scene_id": str(sc.get("scene_id") or f"scene_{idx + 1:02d}"),
            "scene_number": int(sc.get("scene_number") or (idx + 1)),
            "title": str(sc.get("title") or sc.get("chapter") or f"Scene {idx + 1}"),
            "chapter": str(sc.get("chapter") or f"Scene {idx + 1}"),
            "badge": str(sc.get("provenance_badge") or "PROGRAMMATIC_DIAGRAM"),
            "layout": str(sc.get("layout") or ("grid_4" if len(cards) >= 3 else "split_2")),
            "start_timestamp": round(start_ts, 3),
            "end_timestamp": round(end_ts, 3),
            "duration": round(dur, 3),
            "cards": cards,
            "cues": dict(sc.get("cues") or {}),
        })

    return {
        "schema_version": "2.0",
        "brand_title": brand_title,
        "episode_label": episode_label,
        "theme": theme,
        "reveal_mode": "instant_crisp",
        "transition": {
            "type": "slide_fade",
            "in_sec": DEFAULT_TRANSITION_IN_SEC,
            "out_sec": DEFAULT_TRANSITION_OUT_SEC,
        },
        "motion": {
            "beat_period_sec": DEFAULT_BEAT_PERIOD_SEC,
            "camera_drift_zoom": 0.022,
            "vfx_particles": 14,
            "max_static_seconds": 5.0,
        },
        "renderFps": int(render_fps),
        "outFps": int(out_fps),
        "totalDur": round(float(total_duration_sec), 3),
        "scenes": compiled_scenes,
    }
