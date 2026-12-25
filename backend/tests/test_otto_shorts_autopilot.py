import json
from pathlib import Path

from backend.app.media.otto_shorts_autopilot import (
    load_all_short_specs,
    pick_next_short_spec,
)

VALID_THEMES = {"electric_orange", "cyber_teal", "midnight_violet", "clean_pop", "solar_amber"}
VALID_POSES = {"wave", "point", "think", "excited", "wow"}
VALID_ICONS = {"zap", "clock", "check", "alert", "file", "bot", "spark", "shield"}


def test_short_topic_bank_quality_and_no_emojis():
    specs = load_all_short_specs()
    assert len(specs) >= 10
    ids = [s["id"] for s in specs]
    assert len(ids) == len(set(ids))
    for s in specs:
        assert s["theme"] in VALID_THEMES
        assert s.get("title") and s.get("caption") and s.get("hashtags")
        beats = s.get("beats") or []
        assert 3 <= len(beats) <= 6
        for b in beats:
            assert b.get("narration")
            assert b.get("pose", "wave") in VALID_POSES
            assert b.get("icon", "spark") in VALID_ICONS
            text = json.dumps(b, ensure_ascii=False)
            assert not any(ord(ch) > 0x2600 for ch in text), f"Unexpected emoji in {s['id']}"


def test_autopilot_avoids_repeat_topics_and_consecutive_themes(tmp_path: Path):
    hp = tmp_path / "shorts_history.json"
    picked_ids = []
    prev_theme = None
    hist = []
    for _ in range(5):
        hp.write_text(json.dumps(hist), encoding="utf-8")
        spec = pick_next_short_spec(history_path=hp)
        assert spec["id"] not in picked_ids
        if prev_theme is not None:
            assert spec["theme"] != prev_theme
        picked_ids.append(spec["id"])
        prev_theme = spec["theme"]
        hist.append({"id": spec["id"], "theme": spec["theme"]})
