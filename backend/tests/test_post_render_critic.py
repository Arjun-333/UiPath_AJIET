from pathlib import Path
import json
from PIL import Image, ImageDraw

from backend.app.media.post_render_critic import (
    DEFAULT_TUNING,
    TUNING_BOUNDS,
    audit_and_refine_beats,
    extract_code_snippet,
    load_engine_tuning,
    measure_frame_fill_ratio,
    run_post_render_critic,
    save_engine_tuning,
    strip_dangling_tail,
)


def test_strip_dangling_tail():
    assert strip_dangling_tail("Retrieving Records Using") == "Retrieving Records"
    assert strip_dangling_tail("Working with Data Tables and") == "Working with Data Tables"
    assert strip_dangling_tail("Clean Topic Name") == "Clean Topic Name"


def test_extract_code_snippet_sql_selector_expression():
    sql = extract_code_snippet("Configure the SQL command as: SELECT * FROM Students WHERE Marks > 50;")
    assert sql == {"lang": "SQL", "code": "SELECT * FROM Students WHERE Marks > 50;"}

    sel = extract_code_snippet('Use selector <html app="chrome.exe" title="Portal" /> to match.')
    assert sel["lang"] == "SELECTOR"
    assert sel["code"].startswith("<html")

    expr = extract_code_snippet("Display value using counter.ToString() inside Message Box.")
    assert expr == {"lang": "EXPRESSION", "code": "counter.ToString()"}


def test_audit_and_refine_beats_promotes_code_and_dedups():
    beats = [
        {
            "kind": "checklist_tick",
            "headline": "Configure the SQL command as",
            "body": "Configure the SQL command as SELECT * FROM Students;",
            "items": ["Configure the SQL command as"],
        },
        {
            "kind": "split_compare",
            "headline": "being processed",
            "body": "Dynamic selectors match changing rows. Static ones break often.",
            "items": ["being processed", "we can also use a dynamic selector"],
        },
        {
            "kind": "checklist_tick",
            "headline": "Delete test records",
            "body": "Remove the test entry safely.",
            "items": ["Delete test records"],
        },
        {
            "kind": "hero_env",
            "headline": "Intro",
            "body": "Welcome",
            "keywords": ["Retrieving Records Using", "Databases and SQL"],
        },
    ]
    refined, stats = audit_and_refine_beats(beats)

    assert refined[0]["kind"] == "code_block"
    assert refined[0]["codeLang"] == "SQL"
    assert refined[0]["headline"] == "Configure the SQL command"
    assert stats["code_beats_promoted"] == 1
    assert stats["dangling_headlines_cleaned"] >= 1

    assert refined[1]["items"][0] != "being processed"
    assert stats["duplicates_removed"] >= 1

    assert refined[2]["kind"] == "kinetic_callout"
    assert stats["sparse_checklists_upgraded"] == 1

    assert refined[3]["keywords"][0] == "Retrieving Records"


def test_tuning_bounds_and_fill_ratio(tmp_path: Path):
    tp = tmp_path / "engine_tuning.json"
    save_engine_tuning({"content_scale": 9.9, "beat_target_sec": 1.0, "max_render_workers": 99}, tp)
    loaded = load_engine_tuning(tp)
    assert loaded["content_scale"] == TUNING_BOUNDS["content_scale"][1]
    assert loaded["beat_target_sec"] == TUNING_BOUNDS["beat_target_sec"][0]
    assert loaded["max_render_workers"] == TUNING_BOUNDS["max_render_workers"][1]

    # Blank frame -> near-zero fill
    blank = tmp_path / "blank.png"
    Image.new("RGB", (640, 360), (15, 23, 42)).save(blank)
    assert measure_frame_fill_ratio(blank) < 0.05

    # Filled frame -> substantial fill
    filled = tmp_path / "filled.png"
    im = Image.new("RGB", (640, 360), (15, 23, 42))
    ImageDraw.Draw(im).rectangle((100, 60, 540, 260), fill=(56, 189, 248))
    im.save(filled)
    assert measure_frame_fill_ratio(filled) > 0.40


def test_run_post_render_critic_writes_report_and_history(tmp_path: Path):
    vid = tmp_path / "sample.mp4"
    vid.write_bytes(b"\x00" * 1024)
    tp = tmp_path / "tuning.json"
    lp = tmp_path / "history.json"
    report = run_post_render_critic(
        project_id="proj_unit",
        video_path=vid,
        pre_audit={"code_beats_promoted": 1, "duplicates_removed": 2},
        elapsed_sec=60.0,
        vibe_id="clean_studio",
        beat_count=12,
        tuning_path=tp,
        log_path=lp,
    )
    assert (tmp_path / "post_render_report.json").exists()
    assert tp.exists() and lp.exists()
    hist = json.loads(lp.read_text(encoding="utf-8"))
    assert len(hist) == 1 and hist[0]["project_id"] == "proj_unit"
    assert report["tuning_after_run"]["episodes_analyzed"] == DEFAULT_TUNING["episodes_analyzed"] + 1
