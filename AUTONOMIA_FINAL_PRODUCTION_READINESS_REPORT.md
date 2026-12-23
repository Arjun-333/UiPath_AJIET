# AUTONOMIA — Final Production Readiness Audit & Engineering Report

**Repository:** `/home/arjun/Desktop/UiPathAJIET`
**Date:** `2026-12-24`
**Default YouTube Format:** **Body-only landscape (`1920×1080`, `30 FPS`, H.264 `yuv420p`, AAC `48 kHz` stereo, `-16.0 LUFS`) — zero forced `AUTONOMIA` intro/outro or visible branding.**

> [!IMPORTANT]
> # **Executive Verdict: `CONDITIONALLY READY`**
>
> **NOT `PRODUCTION READY` yet.**
>
> - **Draft-to-Video & Curated Multi-Beat YouTube Body Production (Tests 1 & 2):** **Ready for repeatable supervised production** — `5m 12s – 5m 16s` wall-clock time per ~7-minute master (**11× faster than the 1-hour budget**), `8/8` verbatim draft preservation, `0` mid-word chapter truncations, `0` `AUTONOMIA` branding leaks, `0` AAC PTS jumps, `-16.0 LUFS`, `99.5` Tech QA, `100.0` Audio QA, `93.0–95.0` Creative QA (`Premium Ready`), and `98/98` passing backend tests.
> - **Autonomous Unattended Topic-to-Video (Test 3):** **Blocked by a verified critical bug** — `NemotronLLMProvider` (`nvidia/nemotron-3-ultra-550b-a55b`) timed out `3×90s` on a full 8-section script prompt and **silently fell back internally to `HeuristicLLMProvider`**, which injected a **fabricated KPI (`"Achieve 99.8% deterministic validation accuracy"`)** and raw prompt text (`"Retrieved"`) onto `B02` while still passing numerical QA (`95.0/100`).
> - **External Release Gates:** Genuine Windows UiPath Studio / Automation Cloud captures, runtime cloud image-generation credentials/unfiltered endpoint, Tesseract OCR (`sudo`), and mandatory human audio/visual approval remain pending (`publication_ready: false` on all outputs).

---

## 1. Architecture Changes Made in This Cycle

Zero unnecessary redesign — all changes extend existing modules cleanly:

| File | Targeted Change |
|---|---|
| [draft_script_parser.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/engine/draft_script_parser.py) | Added `truncate_at_word_boundary()` and `synthesize_concise_step()` (`<= 8` words, never truncating mid-word or leaving dangling prepositions/`treat`/`ass`). Fixed single-heading Markdown parsing bug. |
| [research_service.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/engine/research_service.py) | Filtered Microsoft Learn exam/certification study-guide noise (`Exam AI-500`, `AB-620`, `/credentials/certifications/`) and added `process-mining` / `task-mining` / `api trigger` mappings in `UIPATH_PRODUCT_MAP`. |
| [fact_verifier.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/engine/fact_verifier.py) | Added deterministic lexical claim-to-source evidence matching (`supported` / `partially_supported` / `unsupported`) and explicit `evidence_summary` clarifying that `critical_errors == 0` does **not** mean every claim is verified. |
| [storyboard_director.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/engine/storyboard_director.py) | Added `_detect_demo_requirement()` for raw Markdown narration cues, `_build_recording_spec()` (application, start state, actions, expected output), `_select_complementary_beat_type()` (never forcing `R10` onto non-fleet topics), word-boundary beat titles, and automatic semantic `REUSABLE_ASSET` assignment on plain Markdown/TXT drafts (`min_score=0.40`, no duplicate hashes). |
| [video_renderer.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/media/video_renderer.py) | Word-boundary `chapters.txt` (`max_chars=56`, zero mid-word chops), isolated PCM two-pass audio mix (`mixed_master.wav`), monotonic PTS post-`loudnorm` resample, `out_range=tv` on master filter, Path 0 multi-beat rendering with per-beat `focus_text` pill. |
| [orchestrator.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/engine/orchestrator.py) & [departments.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/agents/departments.py) | Added `create_project_from_draft()` with safe non-overwrite optional `project_id`, and forwarded `body_only` / `render_reel` flags to `render_project_video()`. |
| [main.py](file:///home/arjun/Desktop/UiPathAJIET/backend/app/main.py) | Added `POST /api/projects/from-draft`, `/upload`, `/script/replace-draft`, **`/script/improve-draft`**, and **`/script/accept-revision`** (approval-based revision workflow; never mutates original draft). Removed duplicate route copy caught during editing. |
| [DraftScriptModal.tsx](file:///home/arjun/Desktop/UiPathAJIET/frontend/src/components/DraftScriptModal.tsx) & [PreProductionStudio.tsx](file:///home/arjun/Desktop/UiPathAJIET/frontend/src/components/PreProductionStudio.tsx) | Fixed Voice select padding (`pr-8 truncate`), added explicit verbatim-preservation notice, wired **Improve My Draft** + **Pending Revision (`Accept Revision` / `Discard`)** panel inside Script tab. |
| [test_production_readiness_fixes.py](file:///home/arjun/Desktop/UiPathAJIET/backend/tests/test_production_readiness_fixes.py) | Added regression tests for word-boundary labels, non-fleet `R10` avoidance + `recording_spec`, lexical fact verification, and `Preserve` vs `Improve My Draft` roundtrip. |

---

## 2. Features Implemented vs Status

| Feature | Status | Evidence |
|---|---|---|
| Body-only YouTube workflow (zero `AUTONOMIA` intro/outro/branding) | **Implemented & Tested** | `autonomia_in_srt: 0` across all validation masters |
| Preserve My Draft (verbatim `.md`/`.txt`/`.json` upload & paste) | **Implemented & Tested** | Test 1: `8/8` exact narration match |
| Improve My Draft (approval-gated, original preserved) | **Implemented & Tested** | API regression test + UI panel (`vite build` clean) |
| Nested visual beats (`~15–25s/beat`, `6–9` sections) | **Implemented & Tested** | Test 1: `8` sections / `20` beats (`21.98s` avg); Test 2: `9` / `18` (`23.07s` avg) |
| Automatic reusable AI visuals on plain Markdown drafts | **Implemented & Tested** | Test 1 auto-assigned `lib_4a6b8fc0539f` (`0.599`) & `lib_6c222fc13d5f` (`0.470`) |
| Semantic beat pairing (no `R10` on non-fleet topics) | **Implemented & Tested** | Test 1 used `R01, R02, R03, R06, R07, R08, R11` (zero `R10`) |
| Word-boundary chapter titles & concise card labels | **Implemented & Tested** | Zero mid-word chops in Test 1 & Test 2 `chapters.txt` |
| Research relevance filtering + UiPath Process/Task Mining map | **Implemented & Tested** | Test 1: 3/3 RAG guides; Test 2: 3/3 Process/Task Mining docs; Test 3: 3/3 Integration Service docs |
| Isolated PCM two-pass audio mix (`-16.0 LUFS`, `pts_jumps: 0`) | **Implemented & Tested** | `pts_jumps: 0`, `audio_quality: 100.0` on all 3 new videos |
| Genuine `recording_spec` & demo cue auto-detection | **Implemented & Tested** | Test 1 `scene_08` auto-detected & gated `pending_real_demo` |
| Live LLM topic-to-video script generation (`Nemotron`) | **Blocked / Defect** | Cold `generate()` worked on tiny prompt (`56.4s`), but timed out `3×90s` on full 8-section script & silently fell back to `HeuristicLLMProvider` |
| Runtime cloud image-gen API | **Blocked (External)** | NVIDIA `flux.1-*` `HTTP 410 EOL`; `flux.2-klein-4b`/`flux-3-image-klein` return pure-black `CONTENT_FILTERED` placeholders; `OPENAI_API_KEY` & `GEMINI_API_KEY` unset |
| Genuine Windows UiPath Studio / Orchestrator recordings | **Blocked (External)** | Linux host lacks UiPath Studio Desktop |
| Tesseract OCR auto-detection | **Blocked (External)** | `sudo apt-get install` requires password |
| Automated YouTube publishing | **Disabled by Design** | Human approval + manual upload required |

---

## 3. Defects Discovered & Fixed (vs Remaining)

### Fixed & Verified in This Cycle
1. **`"treat ass"` / mid-word card truncation (`proj_draft_to_video_acceptance_01` `B18`)** → Fixed via `synthesize_concise_step()`. Verified `B18` in Test 1 reads `"The generation contract instructs the model"`.
2. **Mid-word `chapters.txt` truncation (`"1. Why Standard Language Models Stru"`)** → Fixed via `truncate_at_word_boundary(..., 56)`. Verified all chapters in Tests 1 & 2 end cleanly on whole words.
3. **Inappropriate `R10` Orchestrator Worker diagram on generic RAG drafts** → Fixed in `_select_complementary_beat_type()`. Zero `R10` in Test 1.
4. **Missing demo cue auto-detection on raw Markdown drafts** → Fixed via `_detect_demo_requirement()` + `_build_recording_spec()`. Test 1 `scene_08` auto-flagged `demo_required: true`.
5. **No auto-assigned AI visuals on plain Markdown drafts** → Fixed via `allow_auto_reusable=True` inside `StoryboardDirector.build_storyboard()`. Test 1 auto-assigned `B10` (chunking tiles) and `B15` (reranking prisms).
6. **Microsoft Learn cert/exam noise (`Exam AI-500`, `Study guide AB-620`)** → Filtered cleanly in `research_service.py`. Test 1 returned 3/3 laser-relevant RAG guides; Test 2 returned 3/3 real UiPath Process/Task Mining docs.
7. **Duplicate `improve-draft` / `accept-revision` route copy in `main.py`** → Removed cleanly (confirmed count `= 1`).
8. **Cosmetic Voice select arrow touch in `DraftScriptModal.tsx`** → Fixed with `pr-8 truncate`.

### Remaining Known Defects *(Honest Audit)*
1. **CRITICAL — Silent `HeuristicLLMProvider` fallback & fabricated KPI (`Test 3` `B02`):** `NemotronLLMProvider.generate()` catches its own timeouts internally (`llm_provider.py:350`) and returns `HeuristicLLMProvider` output containing **`"Achieve 99.8% deterministic validation accuracy"`** and leaked prompt text (`"Retrieved"`), while numerical QA still scored it `95.0/100`. **Required fix:** Stop silent fallback in `generate()` when strict mode is enabled, add a fast Ollama/smaller-model option (`nemotron-3.5-lightning-30b-a3b` or local `qwen2.5:7b`), remove fabricated KPI strings from `HeuristicLLMProvider`, and have `VideoQAService` hard-flag `used_fallback: true` / fabricated `%` KPIs!
2. **MEDIUM — Lexical fact-verifier recall on short search snippets (`Test 1`):** `evidence_summary` reported `unsupported: 8` (`critical: 0`) because retrieved Azure HTML pages yielded compact extracted text compared against rich technical prose.
3. **MINOR — `B17` trailing word / `B01` subtitle overflow:** One Test 1 card ended on `"instructs"` from the 8-word cap; Test 1 `video_stream` reports `yuv420p(progressive)` (FFmpeg omitted explicit `(tv)` tag on that encode, whereas Tests 2 & 3 reported explicit `yuv420p(tv)`).
4. **MINOR — `Test 3` `29.99 fps` rounding:** `ffprobe`/FFmpeg header showed `29.99 fps, 30 tbr` on `proj_mpr_t3_topic_to_video_7m`.
5. **MINOR — `Test 2` `18` beats vs `[20, 22]` target:** `00:06:55.34` with 9 sections × 2 beats produced `18` beats (`avg 23.07s` — crisp pacing, just below 20 because duration was 5s shy of 7m).

---

## 4. Test Results

- **Backend pytest (`.venv/bin/pytest -q`):** **`98 passed in 11.94s`** *(re-run at end of cycle below)*
- **Frontend TypeScript + Production Build (`tsc --noEmit && npm run build`):** **`✓ built in 396ms`** (`0` errors)
- **`git diff --check`:** Clean
- **Live Headless Chrome Validation:** Verified previously for `PreProductionStudio` asset management (`0` page errors) and `DraftScriptModal` (`0` page errors, `script_source: "user_supplied_draft"`, `body_only: true`).

---

## 5. Three Full-Length Video Acceptance Results

*(All 3 rendered with brand-new project IDs; all earlier masters preserved untouched.)*

| Metric | Test 1: Supplied Markdown Draft (`vs proj_draft_to_video_acceptance_01`) | Test 2: Different Topic (`Process Mining & Task Mining`) | Test 3: Topic-to-Video (`NO supplied script`) |
|---|---|---|---|
| **Project ID** | **`proj_mpr_t1_rag_draft_v2`** | **`proj_mpr_t2_process_mining_7m`** | **`proj_mpr_t3_topic_to_video_7m`** |
| **Voice** | `en-US-ChristopherNeural` | `en-US-AriaNeural` | `en-US-AndrewNeural` |
| **Script Source** | `user_supplied_draft` (`8/8` verbatim!) | `curated_verified_technical_script` | **`HeuristicLLMProvider` fallback** *(Nemotron timed out 3×90s!)* |
| **Duration / Words** | **`00:07:19.56`** / `987w` | **`00:06:55.34`** / `853w` | `00:04:40.54` / `649w` |
| **Sections / Visual Beats** | **`8` / `20`** (`avg 21.98s`, `14/20` in 15–25s) | **`9` / `18`** (`avg 23.07s`, `15/18` in 15–25s) | `6` / `12` (`avg 23.38s`) |
| **File Size / SHA-256** | `59.6 MB` (`cf8e61825403`) | `53.9 MB` (`c66cc33eb194`) | `34.5 MB` (`f4deadc8600c`) |
| **Video / Audio** | `1920×1080`, `30 fps`, `yuv420p`, `AAC 48 kHz` | `1920×1080`, `30 fps`, `yuv420p(tv)`, `AAC 48 kHz` | `1920×1080`, `29.99 fps`, `yuv420p(tv)`, `AAC 48 kHz` |
| **LUFS / PTS Jumps** | **`-16.0 LUFS`** / **`0`** | **`-16.0 LUFS`** / **`0`** | **`-16.0 LUFS`** / **`0`** |
| **Tail RMS / Fade RMS** | `-19.59 / -18.85 / -21.23` / `-51.63 dBFS` | `-20.36 / -21.20 / -22.61` / `-50.05 dBFS` | `-18.76 / -23.38 / -15.62` / `-26.45 dBFS` |
| **AI Images / Reused** | `0` new / **`2` auto-reused** (`0.599`, `0.470`) | **`2` new** / **`1` reused** | `1` new / `0` reused |
| **Diagrams Used** | `R01, R02, R03, R06, R07, R08, R11` (**0 `R10`!**) | `R01, R02, R03, R04, R07, R08, R11` + Matrix + JSON | `R04, R05, R06, R10, R11` + Matrix |
| **Tech / Audio / Creative QA** | **`99.5`** / **`100.0`** / **`93.0` (`Premium Ready`)** | **`99.5`** / **`100.0`** / **`95.0` (`Premium Ready`)** | `99.5` / `100.0` / `95.0` *(**inflated** — missed fallback KPI!)* |
| **Research Sources** | 3/3 relevant Microsoft Learn RAG guides | 3/3 real UiPath Process/Task Mining docs | 3/3 real UiPath Integration Service docs |
| **Factual Status** | `needs_review` (`critical: 0`, `unsupported: 8`) | `partially_supported` (`critical: 0`) | `needs_review` (`critical: 0`) |
| **Demo Gate / `pub_ready`** | `pending_real_demo` (`scene_08`) / **`false`** | `pending_real_demo` (`scene_08`) / **`false`** | `pending_real_demo` (`scene_05`) / **`false`** |
| **AUTONOMIA in SRT** | **`0`** | **`0`** | **`0`** |
| **Master Video** | [master_16x9.mp4](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t1_rag_draft_v2/master_16x9.mp4) | [master_16x9.mp4](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t2_process_mining_7m/master_16x9.mp4) | [master_16x9.mp4](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t3_topic_to_video_7m/master_16x9.mp4) |
| **Contact Sheet** | [contact_sheet_all_beats.png](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t1_rag_draft_v2/evidence/contact_sheet_all_beats.png) | [contact_sheet_all_beats.png](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t2_process_mining_7m/evidence/contact_sheet_all_beats.png) | [contact_sheet_all_beats.png](file:///home/arjun/Desktop/UiPathAJIET/data/projects/proj_mpr_t3_topic_to_video_7m/evidence/contact_sheet_all_beats.png) |

---

## 6. Actual Contact-Sheet Visual Inspection Notes

*(Honest scope note: Full 18–20-beat contact sheets, technical decode, stream headers, subtitle text, and decoded audio tail RMS were inspected; complete real-time human listen-through of all ~19 minutes of narration was NOT performed by an AI model and remains a mandatory human step.)*

- **Test 1 (`20` beats):** Huge upgrade over `proj_draft_to_video_acceptance_01`. `B10` and `B15` auto-displayed relevant chunking tiles and reranking prisms; `B18` reads cleanly (`"The generation contract instructs the model"`); `B19`→`B20` pairs honest demo blueprint with `R11` evaluation pillars; zero `R10`, zero `AUTONOMIA`, clean chapters.
- **Test 2 (`18` beats):** Strongest visual quality produced so far. Crisp Process Mining critical-path still (`B01`), Event Log JSON schema (`B03`), Happy Path vs Variants (`B05`), dynamic `R07` labels (`PRIVACY FILTER` / `TASK MINING` / `PROCESS MINING`, `B07`), Task Mining lens (`B09`), Backlog Matrix (`B10`), Conformance Loop (`B11`), Reused Infrastructure (`B13`), honest demo blueprint (`B15`), clean CTA (`B17`).
- **Test 3 (`12` beats):** Visual rendering itself is crisp, **BUT content inspection caught the critical fallback defect**: `B02` visibly prints **`"Achieve 99.8% deterministic validation accuracy"`**, and `B01`/`B03`/`B05`/`B07`/`B09` leak `"Topic: ... Retrieved"`. **Do NOT publish Test 3.**

---

## 7. Measured Production Timings & Resource Usage

| Stage | Test 1 (`7m 20s`) | Test 2 (`6m 55s`) | Test 3 (`4m 41s`) |
|---|---:|---:|---:|
| Research / Upload / Plan | `1.35s` *(upload+research+plan)* | `5.48s` research + `0.70s` imgs | `5.23s` research + `0.28s` plan |
| Script Generation (LLM) | N/A *(user draft)* | N/A *(curated script)* | `274.11s` *(3×90s timeouts → fallback)* |
| TTS + Render + Audio Mix + Subtitles | `276.22s` (`4m 36s`) | `268.24s` (`4m 28s`) | `214.74s` (`3m 35s`) |
| Thumbnail + QA + Contact Sheet + Pack | `38.18s` | `38.33s` | `25.79s` |
| **Total Measured Wall-Clock Time** | **`315.76s` (`5m 16s`)** | **`312.74s` (`5m 13s`)** | **`520.14s` (`8m 40s`)** |

- **Budget Compliance:** `5.2–8.7 min` measured vs `60 min` budget (**7–11× headroom**).
- **Disk Usage:** Root filesystem is **`96%` used (`7.9 GB` free)** — archive superseded old validation drafts before scaling to dozens more videos.
- **Preserved Historical Masters:** All 9 masters (`proj_e2e_queues_7m`, `proj_hybrid_e2e_7m`, `proj_hybrid_e2e_v2_7m`, `proj_yt_queues_body`, `proj_val_rag_beats_7m_v2`, `proj_draft_to_video_acceptance_01`, `proj_mpr_t1_rag_draft_v2`, `proj_mpr_t2_process_mining_7m`, `proj_mpr_t3_topic_to_video_7m`) verified intact.

---

## 8. Final Recommendation & Required Next Actions

**Verdict: `CONDITIONALLY READY`**

1. **Ready to use now (supervised):** **Draft-to-Video (`Preserve My Draft`)** and **Curated Multi-Beat YouTube Body Production** (Tests 1 & 2) — upload your `.md`/`.txt`/`.json` draft, review in `PreProductionStudio`, attach your own intro/outro, and listen through before publishing.
2. **Must fix before calling Topic-to-Video `PRODUCTION READY`:**
   - Disable silent fallback inside `NemotronLLMProvider.generate()`, switch default topic-script model to a faster verified model (or wire local `Ollama qwen2.5:7b`), strip fabricated `%` KPIs from `HeuristicLLMProvider`, and penalize `used_fallback: true` inside `VideoQAService`.
3. **External dependencies / human actions:**
   - Upload genuine Windows UiPath Studio / Automation Cloud captures for pending demo scenes (`scene_08` in Tests 1 & 2; `scene_05`/`07` in `proj_yt_queues_body`; `scene_06`/`09` in `proj_val_doc_understanding`).
   - Optionally configure `OPENAI_API_KEY` or `GEMINI_API_KEY` in `.env` for runtime cloud image generation, and install Tesseract OCR (`sudo apt-get install -y tesseract-ocr tesseract-ocr-eng && .venv/bin/pip install pytesseract`).
   - Free disk space (`7.9 GB` left) by archiving old unneeded drafts externally.
   - Complete human audio/visual listen-through and explicit approval prior to manual YouTube upload.
