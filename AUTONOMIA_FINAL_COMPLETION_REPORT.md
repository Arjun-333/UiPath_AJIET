# AUTONOMIA — Final Completion & Production Readiness Report

**Authoritative Repository:** `/home/arjun/Desktop/UiPathAJIET` (branch `main`, HEAD `da11810`)
**Report Date:** `2026-12-22`
**Production Test Project:** `proj_e2e_queues_7m` (`data/projects/proj_e2e_queues_7m/`)

> [!IMPORTANT]
> **Status Definitions Used Strictly Throughout This Report**
> - **IMPLEMENTED** — Source code exists in `/home/arjun/Desktop/UiPathAJIET` and is wired into the pipeline.
> - **TESTED** — Verified by automated unit/integration tests (`pytest`, `tsc --noEmit`, `vite build`, or isolated smoke checks).
> - **E2E VERIFIED** — Executed and inspected end-to-end against real services (`docs.uipath.com`, live Nemotron, live Edge TTS, Chrome, FFmpeg, Video QA) with actual media output verified on disk and visually inspected.
> - **HUMAN APPROVED** — Explicitly approved by a human operator/CEO for publication. **No newly generated video in this session is HUMAN APPROVED (`publication_ready: false`).**

---

## 1. Executive Summary & Evidence-Based Completion Percentage

AUTONOMIA is integrated inside `/home/arjun/Desktop/UiPathAJIET` and has completed a **real, 7-minute 29-second end-to-end tutorial production** (`proj_e2e_queues_7m`) using live `docs.uipath.com` research, live `nvidia/nemotron-3-ultra-550b-a55b` script generation (including automatic word-count expansion retry), dynamic 8-scene storyboard generation, live Edge Neural TTS with real `WordBoundary` subtitles, procedural NumPy ambient music with the Phase 2.15.2 side-chain audio-tail fix, 1080p Headless Chrome rendering, topic-matched thumbnail generation, and full decoded audiovisual QA.

| Dimension | Score | Evidence Basis |
|---|---|---|
| Core Pipeline Engineering & Notebook Integration | **92%** | Phases 0–6, 9–12 implemented & tested; `75/75` pytest pass; `tsc --noEmit` & `vite build` pass. |
| End-to-End Media Production Verification | **82%** | Landscape `master_16x9.mp4` (`00:07:28.94`, `-16.0 LUFS`, `full_decode_ok=True`, QA `99.5/100`) & `thumbnail.png` E2E verified; `reel_9x16.mp4` tail patch awaits re-render; live Nemotron fact-check pass timed out. |
| Release / Publication Readiness | **60%** | Blocked on genuine Windows UiPath Studio recordings (`scene_5`, `scene_6`), repo `.venv` Kokoro/media-engine sync, minor caption/bullet polish, S06 rights sign-off, and final human release approval. |
| **Overall Evidence-Based Completion** | **~82%** | **Engineering complete for landscape production & review; NOT ready for unattended auto-publication (by design).** |

---

## 2. Implementation Checklist (Phases 0–14)

| Phase | Capability | Status | Evidence / Remaining Limitation |
|---|---|---|---|
| 0 | Repository Audit & Safety | **E2E VERIFIED** | `AUTONOMIA_COMPLETE_PROJECT_DOCUMENTATION.md` produced; no user data deleted; 6 audit fixes applied. |
| 1 | Research Intelligence (`ResearchService`, `JiyaResearchAgent`) | **E2E VERIFIED** | `66.9s`, `verified=True`, `used_fallback=False`, **`3/3` unique canonical URLs** (`S1` `docs.uipath.com` + `S2`/`S3` Microsoft Learn fallback docs). |
| 2 | Intelligent Script Generation (`ShrinithiScriptAgent`) | **E2E VERIFIED** | `233.0s`, `nemotron`, `used_fallback=False`, `8` scenes, **`1,043/1,110` words (`meets_target=True`, `retry_used=True`)**, est. `422.84s`, `15,274` total tokens (`reasoning_tokens=200`). |
| 3 | Factual Verification (`FactVerificationService`) | **TESTED** *(live LLM fallback observed)* | Unit tests verify fabricated citation blocking. In `proj_e2e_queues_7m`, 3 Nemotron timeouts (`273.9s`) triggered transparent fallback to deterministic citation checks (`status=passed`, `critical=0`). |
| 4 | Pre-Production Approval Workflow | **TESTED** | `production_plan.json`, REST endpoints (`/plan`, `/preproduction/settings`, `/preproduction/approve`, `/demo/upload`, `/resume`), and orchestrator gate implemented. Not yet manually clicked through in browser against `proj_e2e_queues_7m`. |
| 5 | Creative Director & Dynamic Storyboard | **E2E VERIFIED** | 5 Phase 2.6 styles + 3 legacy UI themes, `select_creative_style()`, 9 visual types. E2E generated 8 distinct non-repeating visual types (`demo_scenes_pending_recording=['scene_5', 'scene_6']`). |
| 6 | Visual Production & Renderer Adapters | **E2E VERIFIED** *(Chrome)* / **TESTED** *(Cinematic)* | `RendererAdapterRegistry` wired into `video_renderer.py`. Chrome tutorial frames visually verified in `master_intro.png`, `master_mid.png`, `master_outro.png`. `CinematicImageLedAdapter` PNG render smoke-tested with 7 approved stills (`07_operations_review.jpg` excluded). |
| 7 | Real Software Demonstrations (`demo_capture.py`) | **IMPLEMENTED / TESTED** *(external blocker)* | Honestly detects UiPath Studio Desktop absent on Linux; upload validation tested; marks `scene_5`/`scene_6` as `requires_user_recording`. Requires Windows recordings. |
| 8 | Narration & Audio Production | **E2E VERIFIED** *(Edge TTS)* / **TESTED** *(Kokoro partial)* | Edge TTS produced all 8 `scene_*.wav` files with real `WordBoundary` timings and no sine-wave fallback. Kokoro `kokoro_am_michael` verified offline in `PROJECTS/UiPathAJIET/.venv` (`2.65s`, `127,244 B`, `word_timings_len=0`); `kokoro_af_bella` lacks cached HF weights offline. |
| 9 | Subtitles & Timeline Sync | **E2E VERIFIED** | `subtitles.srt` (11 KB) and `subtitles.ass` (27 KB) generated with real Edge `WordBoundary` karaoke tags (`\kf`) and rendered visibly in both `master_16x9.mp4` and `reel_9x16.mp4`. Minor polish: `Jay-son` pronunciation token leaked into captions. |
| 10 | Audiovisual QA & Auto Repair | **E2E VERIFIED** | Real FFmpeg `ebur128`/`volumedetect`/`silencedetect`, tail RMS, fade non-silence, full MP4 decode, frame sampling, factual gate, arbitrary-duration `check_timeline_conformance()`, and strict `publication_ready: false` gate. |
| 11 | Complete Pipeline Orchestration | **TESTED** | `WorkflowOrchestrator` supports resumable DAG, `select_creative_style()`, pre-production approval gate, real LLM telemetry, and `renderer_adapter` manifest tracking. |
| 12 | Frontend Experience (`PreProductionStudio.tsx`) | **TESTED** *(build)* | Wired into `CeoCommandCenter.tsx`; `npx tsc --noEmit` exit `0` and `vite build` `406ms` (0 errors). |
| 13 | Production Testing & 7–8 Min Video | **E2E VERIFIED** *(master)* / **PARTIAL** *(reel tail)* | `75/75` pytest pass; `master_16x9.mp4` passed full decode, audio, tail, fade, and visual checks. `reel_9x16.mp4` tail dropped to `-120.0 dBFS` at `447–449s` (patch applied to `cmd_vseg`, not yet re-rendered). |
| 14 | Final Delivery & Human Approval | **PENDING HUMAN APPROVAL** | `publication_ready: false`; final release remains strictly human-gated. |

---

## 3. Notebook & `autonomia_media_engine==1.0.0` Integration Matrix

Source inventory audited read-only in `/home/arjun/Downloads/` (`39` `AUTONOMIA*.ipynb` notebooks, `132` artifacts, `AUTONOMIA_MEDIA_ENGINE_v1.0.zip`). `/data/nithinh/legalai` does not exist on this host.

| Component | Notebook / Package Source | Repository Destination | Status | Notes |
|---|---|---|---|---|
| Phase 2.15.2 Side-chain Audio Tail Fix | `autonomia_media_engine/audio/mixer.py` | `backend/app/media/video_renderer.py` (`build_sidechain_mix_filter`) | **E2E VERIFIED** *(master)* | Race-free `apad=whole_dur={dur}` **before** `asplit=2`; arbitrary durations. Regression test reproduces bug & verifies `6s`/`8s`/`12s` + `448.88s` master. |
| Phase 2.15.2 Tail RMS & Full Decode QA | Phase 2.15.2 QA checks | `backend/app/media/video_qa.py` | **E2E VERIFIED** | `TAIL_AUDIBLE_FLOOR_DBFS = -75.0`, `TAIL_FADE_FLOOR_DBFS = -90.0`, `pcm_rms_dbfs()`, `full_decode_ok()`, `measure_audio_tail()`. |
| Phases 2.13–2.15 Kokoro TTS | `autonomia_media_engine/audio/kokoro.py` | `backend/app/media/tts_engine.py` | **TESTED** *(partial offline)* | `kokoro_af_bella`, `kokoro_am_michael` registered alongside Edge TTS (no forced default). Honest `word_timestamps: False`. `am_michael` synthesized offline in `PROJECTS/UiPathAJIET/.venv`; `af_bella` missing offline weights. |
| Phase 2.6 Creative Director (5 styles) | Phase 2.6 notebook | `backend/app/engine/storyboard_director.py` | **E2E VERIFIED** | All 5 styles (`corporate_cinematic`, `educational_documentary`, `motion_graphics`, `product_showcase`, `social_short_form`) + `select_creative_style()`. |
| Phase 2.7 Renderer Adapters | Phase 2.7 notebook | `backend/app/media/renderer_adapters.py` + `video_renderer.py` | **TESTED** / **E2E** (`chrome_tutorial`) | `ChromeTutorialAdapter`, `CinematicImageLedAdapter`, `SocialShortFormAdapter`, `RendererAdapterRegistry`. |
| Phases 2.5 / 2.9 / 2.13.2 Approved Stills | `AUTONOMIA_MEDIA_ENGINE_v1.0.zip` | `frontend/public/assets/cinematic_stills/` | **TESTED** | 7 approved JPGs copied (`01`–`06`, `08`). **`07_operations_review.jpg` strictly excluded** (fabricated sample KPIs) and asserted absent in tests. |
| Phase 2.12 Timeline Conformance | Phase 2.12 notebook | `backend/app/media/video_qa.py` (`check_timeline_conformance`) | **E2E VERIFIED** | Adapted for arbitrary duration (no hardcoded 7-shot/60s assumption). |
| Canonical Historical Reports | Phase 2.14 / 2.15.2 outputs | `docs/autonomia/history/` (4 files) | **ARCHIVED** | `phase2_14_canonical_production_manifest_approved.json`, `phase2_14_approval_update_report.json`, `phase2_15_2_execution_report.json`, `phase2_15_2_findings.md`. No duplicate MP4s or 39 notebooks copied. |

---

## 4. Exact Files Changed / Added in Repository

### Modified (`git status --short`)
- `backend/app/agents/base.py`
- `backend/app/agents/departments.py` *(ShrinithiScriptAgent expansion retry + real token accumulation + JiyaResearchAgent integration + ASSETS_DIR)*
- `backend/app/config.py` *(`.env` loading via `python-dotenv`, `NEMOTRON_MAX_TOKENS=8192`, `NEMOTRON_TIMEOUT_SECONDS=90.0`)*
- `backend/app/engine/llm_provider.py` *(configurable `max_tokens`, truncation/JSON validation, redaction, transparent fallback telemetry)*
- `backend/app/engine/orchestrator.py` *(`production_plan.json`, pre-production gate, resumable DAG, `select_creative_style()`, factual check + storyboard)*
- `backend/app/main.py` *(`/api/media/voices` with Kokoro & adapters, `/plan`, `/preproduction/*`, `/demo/upload`, `/resume`)*
- `backend/app/media/audio_bed.py` *(fast vectorized NumPy bed + transition SFX)*
- `backend/app/media/chrome_scene_renderer.mjs` *(9 visual types, 3 CSS themes, conceptual disclaimers)*
- `backend/app/media/subtitle_generator.py` *(real `word_timings` SRT/ASS support)*
- `backend/app/media/thumbnail_generator.py` *(fixed `"orchestrator" or "trigger"` bug -> `"and"`, added `"queue"` rule)*
- `backend/app/media/tts_engine.py` *(multi-voice Edge + Kokoro profiles, `detect_kokoro_available()`, pronunciation map, `allow_fallback=False`)*
- `backend/app/media/video_qa.py` *(resolution/thumbnail fixes, `ebur128`/`volumedetect`/`silencedetect`, tail RMS, full decode, timeline conformance, factual gate, `publication_ready` gate)*
- `backend/app/media/video_renderer.py` *(`build_sidechain_mix_filter()`, `RendererAdapterRegistry` wiring, `-ar 48000` + `apad` on Reel segments, `renderer_adapter` manifest field)*
- `backend/app/workforce/backfill.py` *(removed fabricated token telemetry)*
- `backend/tests/test_agents.py`, `backend/tests/test_orchestrator.py`, `backend/tests/test_video_qa_repair.py`, `backend/tests/test_workforce_data.py`, `conftest.py`
- `frontend/src/components/CeoCommandCenter.tsx`, `frontend/dist/*` *(rebuilt)*
- `requirements.txt`

### Added (untracked)
- `AUTONOMIA_COMPLETE_PROJECT_DOCUMENTATION.md`
- `AUTONOMIA_FINAL_COMPLETION_REPORT.md` *(this file)*
- `backend/app/engine/fact_verifier.py`
- `backend/app/engine/research_service.py`
- `backend/app/engine/storyboard_director.py`
- `backend/app/media/demo_capture.py`
- `backend/app/media/renderer_adapters.py`
- `backend/tests/test_audio_tail_regression.py`
- `backend/tests/test_production_pipeline.py`
- `backend/tests/test_research_service.py`
- `docs/autonomia/PRODUCTION_CHECKLIST.md`
- `docs/autonomia/history/` *(4 canonical JSON/MD reports)*
- `frontend/public/assets/cinematic_stills/` *(7 approved JPG stills)*
- `frontend/src/components/PreProductionStudio.tsx`

---

## 5. Automated Test & Build Evidence

| Check | Command | Result |
|---|---|---|
| Backend Test Suite (full) | `/home/arjun/Desktop/UiPathAJIET/.venv/bin/pytest -q` *(note: shebang runs `PROJECTS/UiPathAJIET/.venv/bin/python3`)* | **75 passed in 12.04s** (after `thumbnail_generator.py` & `cmd_vseg` edits; prior `-v` run `75 passed in 12.16s`) |
| Frontend TypeScript | `cd frontend && npx tsc --noEmit` | **Exit 0** (0 errors) |
| Frontend Production Build | `cd frontend && npm run build` | **`vite build` succeeded in 406ms** (0 errors) |
| Git Whitespace Check | `git diff --check` | **Exit 0** (clean) |
| Kokoro Offline Check (`PROJECTS` venv) | `HF_HUB_OFFLINE=1 /home/arjun/Desktop/PROJECTS/UiPathAJIET/.venv/bin/python3` | `available=true`; `kokoro_am_michael`: **OK** (`2.65s`, `127,244 B`, `word_timings_len=0`); `kokoro_af_bella`: **Failed offline** (missing HF cache weights; threw `TTSSynthesisError` cleanly) |
| Kokoro Check (repo venv) | `/home/arjun/Desktop/UiPathAJIET/.venv/bin/python3` | `available=false`; missing `espeakng_loader`, `kokoro`, `phonemizer`, and `autonomia_media_engine` |

---

## 6. Genuine 7–8 Minute E2E Production Metrics (`proj_e2e_queues_7m`)

**Prompt:** `"Create a professional 7-8 minute YouTube tutorial explaining UiPath Orchestrator Queues and Transactions"`
**Total Pipeline Runtime:** `952.8s` (15m 53s)

### Stage Telemetry
- **Research (`66.9s`):** `status=completed`, `verified=True`, `used_fallback=False`, **`3/3` unique URLs**:
  - `S1`: `Orchestrator - About Queues and Transactions` (`https://docs.uipath.com/orchestrator/automation-cloud/latest/user-guide/about-queues-and-transactions`)
  - `S2`: `Microsoft Orleans documentation - .NET` (`https://learn.microsoft.com/en-us/dotnet/orleans`)
  - `S3`: `Saga Design Pattern - Azure Architecture Center` (`https://learn.microsoft.com/en-us/azure/architecture/patterns/saga`)
- **Script (`233.0s`):** `source=nemotron`, `used_fallback=False`, `8` scenes, **`1,043/1,110` words (`meets_target=True`, `word_count_retry_used=True`)**, estimated `422.84s`. Real usage: `prompt_tokens=7563`, `completion_tokens=7711`, `total_tokens=15274`, `reasoning_tokens=200`, `finish_reason=stop`, `cost_usd=0.022911`.
- **Factual Verification (`273.9s`):** 3 Nemotron timeouts -> transparent fallback to deterministic citation checks (`status=passed`, `critical=0`, `verified=8`, `unsupported=0`).
- **Storyboard:** `visual_style=educational_documentary`, `renderer_adapter=chrome_tutorial`, `8` non-repeating types (`title_hook`, `concept_diagram`, `architecture_flow`, `comparison_matrix`, `code_or_xml_walkthrough`, `demo_recording_pip`, `step_timeline`, `key_takeaways_outro`), `demo_scenes_pending_recording=['scene_5', 'scene_6']`.
- **Rendering (`335.4s`):** All 8 `scene_*.wav` & `scene_*.mp4`, `master_16x9.mp4`, `reel_9x16.mp4`, `subtitles.srt`, `subtitles.ass`, `chapters.txt`, `full_narration.wav`, `production_manifest.json`.

### Output File Specs & QA Probe
| Artifact | Location | Size | Measured Specs & Audio/Decode Checks |
|---|---|---|---|
| Landscape Master | `data/projects/proj_e2e_queues_7m/master_16x9.mp4` | `34,277,264 B` (32.7 MiB) | `00:07:28.94`, `1920x1080`, `30 fps`, `h264 (High)` `yuv420p`, `aac (LC)` `48000 Hz` stereo `192 kb/s`, **`full_decode_ok=True`**, `mean=-19.3 dB`, `max=-1.5 dB`, **`integrated_lufs=-16.0`**, **`silence_events=0`**. Tail RMS: `444.88-445.88s: -26.44 dBFS`, `445.88-446.88s: -17.53 dBFS`, `446.88-447.88s: -18.94 dBFS`, Fade `447.9-448.9s: -60.66 dBFS`. |
| Vertical Reel | `data/projects/proj_e2e_queues_7m/reel_9x16.mp4` | `20,839,317 B` (19.9 MiB) | `00:07:28.98`, `1080x1920`, `30 fps`, `h264 (High)` `yuv420p`, `aac (LC)` `48000 Hz` stereo `191 kb/s`, `full_decode_ok=True`. **DEFECT FOUND:** tail RMS `445.0-446.0s: -36.27 dBFS`, `446.0-447.0s: -43.19 dBFS`, **`447.0-448.0s: -120.0 dBFS`, `448.0-449.0s: -120.0 dBFS`**. `cmd_vseg` patched afterward with `apad=pad_dur=0.45` + `-ar 48000` (not yet re-rendered). |
| Thumbnail | `data/projects/proj_e2e_queues_7m/thumbnail.png` | `727,527 B` | Regenerated after fixing `thumbnail_generator.py`. Visually verified: **`SCALABLE QUEUE BOTS — UiPath Orchestrator Queues & Transactions`**. |
| Narration / Subs / Manifest | `data/projects/proj_e2e_queues_7m/` | `21 MB` WAV, `11 KB` SRT, `27 KB` ASS, `163 B` chapters, `148 KB` manifest, `53 KB` plan, `9.3 KB` research | All present and populated; `qa_report.json` saved; extracted frames in `qa_frames/`. |

### Video QA Score Breakdown (`qa_report.json`)
- **Passed:** `True` | **Publication Ready:** **`False`** | **Status:** `quality_approved` | **Overall Score:** **`99.5 / 100`** | **Critical Defects:** `0`
- Visual `100.0` | Audio `100.0` | Story `100.0` | Subtitle `100.0` | Technical `100.0` | Branding `95.0`
- Timeline Conformance: `passed=True` (`unique_shot_ids=True`, `positive_durations=True`, `contiguous_timeline=True`, `total_duration_aligned=True`, `no_pending_demo_placeholders=False`)
- Single reported defect: `[LOW] visual (scene_5): Genuine screen recording pending for scene(s): ['scene_5', 'scene_6'] (rendered as conceptual illustration).`

### Visual Inspection Findings (Actual Keyframes Opened)
- `master_intro.png`, `master_mid.png`, `master_outro.png`: Crisp 1080p dark-studio layout, readable typography, AURI mascot, orange progress bar, `CONCEPTUAL ILLUSTRATION` badge, accurate karaoke captions.
- `reel_10s.png`: Vertical 9:16 layout renders cleanly with crisp orange/white karaoke captions (`"unpack Orchestrator Queues"`).
- **Content polish defects caught by eye:**
  1. `master_intro.png` duplicates bullet #3 into bullet #4 (`"Preview demo and invoice example"`) because `_extract_topic_points()` repeats the last bullet when `< 4` items exist.
  2. `master_intro.png` caption says `"Shrinithi your lead scriptwriter"` (persona self-reference in tutorial narration).
  3. `master_mid.png` code card shows generic pseudo-XML `<step id="1">Show Add Queue Item properties</step>` instead of real UiPath activity properties.
  4. `subtitles.ass` shows `"Jay-son"` because Edge TTS `WordBoundary` echoes `normalize_pronunciation()` output instead of display text `JSON`.

---

## 7. Unresolved Issues, External Dependencies & Human Approvals

1. **Windows UiPath Studio Desktop Capture (External Dependency):** Host OS is Linux (`DISPLAY=:0`); genuine recordings for `scene_5` and `scene_6` must be captured on Windows and uploaded via `POST /api/projects/proj_e2e_queues_7m/demo/upload`.
2. **Repo `.venv` Packaging Mismatch:** `/home/arjun/Desktop/UiPathAJIET/.venv/bin/pip` and `pytest` have stale copied shebangs pointing to `/home/arjun/Desktop/PROJECTS/UiPathAJIET/.venv/bin/python3`. Repo `.venv/bin/python3` itself lacks `kokoro`, `espeakng_loader`, `phonemizer`, and `autonomia_media_engine`. Rebuild or reinstall into the repo `.venv` when ready for standalone deployment.
3. **Kokoro Offline Weights:** `kokoro_af_bella` voice weights are missing from the local HuggingFace cache (`kokoro_am_michael` works offline).
4. **`reel_9x16.mp4` Tail Re-render:** `cmd_vseg` in `video_renderer.py` was patched (`apad=pad_dur=0.45`, `-ar 48000`) after the E2E run detected `-120.0 dBFS` at `447–449s` on `reel_9x16.mp4`; re-render the Reel to verify its tail rises above `-75.0 dBFS`.
5. **Live Nemotron Factual Verification Timeout:** Step 3 timed out (3×90s) during `proj_e2e_queues_7m` and fell back to deterministic checks; consider shortening the fact-check prompt or using a dedicated lighter model/timeout budget.
6. **Research Source Mix:** For `"UiPath Orchestrator Queues and Transactions"`, only 1 of 3 sources was `docs.uipath.com` (2 came from Microsoft Learn fallback); tuning `_score_uipath_url` / sitemap matching will raise official UiPath coverage.
7. **S06 HQ Screenshot Rights & Human Release Approval:** Confirm external-use rights for `s06_virtual_hq_ui.png` / `autonomia_virtual_hq_1920x1080.png` before external publication. Final release approval remains **PENDING** (`publication_ready: false`).
8. **Minor Visual/Caption Polish:** Fix duplicated 4th bullet in `_extract_topic_points`, map `WordBoundary` display text back to original script tokens (preventing `"Jay-son"`), suppress scriptwriter self-introduction in `ShrinithiScriptAgent`'s prompt, and provide real XML snippets for `code_or_xml_walkthrough` scenes.

---

## 8. Recommended Next Actions

1. Re-render `reel_9x16.mp4` for `proj_e2e_queues_7m` (using patched `cmd_vseg`) and confirm `measure_audio_tail()` passes.
2. Fix the 4 minor visual/caption polish items above and tighten `_score_uipath_url()` so UiPath topics return 2–3 distinct `docs.uipath.com` pages.
3. Capture & upload genuine UiPath Studio/Orchestrator recordings for `scene_5` and `scene_6` on a Windows host, then approve `research`, `script`, `storyboard`, `voice`, and `final_release` in `PreProductionStudio`.
4. Fix the stale `.venv` shebangs so `/home/arjun/Desktop/UiPathAJIET/.venv/bin/python3` is self-contained with all required dependencies (and optionally pre-cache `kokoro_af_bella` weights).
