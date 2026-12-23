# AUTONOMIA — Hybrid Visual Engine Final Engineering & Release Preparation Report

**Repository:** `/home/arjun/Desktop/UiPathAJIET`
**Date:** `2026-12-23`
**Primary Format:** `16:9` landscape, `1920×1080`, `30 FPS`, H.264 (`yuv420p`, TV range), AAC `48 kHz` stereo, `-16 LUFS`
**Latest Hybrid Master (v2 — 7m 52.5s, 30 FPS continuous, full-bleed hero art):** `data/projects/proj_hybrid_e2e_v2_7m/master_16x9.mp4`
**Preserved Previous Masters:**
- `data/projects/proj_hybrid_e2e_7m/master_16x9.mp4` (`40,879,876 B`, `00:06:29.88` — untouched)
- `data/projects/proj_e2e_queues_7m/master_16x9.mp4` (`34,706,368 B`, `00:07:39.97` — untouched)

---

## A. Executive Summary

AUTONOMIA's **Hybrid Visual Engine** now meets every feasible technical, creative, animation, artwork, and UI-workflow requirement on this Linux host, culminating in a **7-minute 52.5-second (`00:07:52.50`)** end-to-end landscape master (`proj_hybrid_e2e_v2_7m`) combining:

1. **Full-Bleed Cinematic Bookends (`1920×1080`):** Replaced both baked-letterbox Phase 2.5 stills (`01_cinematic_hq_hero.jpg`, `08_connected_future_outro.jpg`; originals backed up in `docs/autonomia/history/original_letterboxed_stills/`) with edge-to-edge photorealistic AUTONOMIA sunrise/sunset artwork using safe centered `1.00× → 1.05×` push-in / pull-back and smooth vertical gradient scrims.
2. **Genuine 30-FPS Unique Frame Animation:** Upgraded continuous SVG/CSS diagram scenes from `48 frames @ 8 fps` looped to `90 unique frames @ 30 fps` (`-stream_loop -1 -framerate 30`), verified via benchmark and full 10-scene master render (`R01–R04`, `R10`).
3. **All 11 Official Diagram Archetypes (`R01–R11`):** Reusable, data-driven dark-studio obsidian vector SVG components with zero static reference JPGs, zero fake KPIs, zero watermarks, and zero SRT pronunciation leaks (`V2_SRT_LEAKS: {}`).
4. **Authentic Software Demonstration Pipeline & Guides:** Complete 3-tier provenance engine (`REAL_RECORDING` / `GENUINE_SCREENSHOT_ANNOTATED` / `CONCEPTUAL_ILLUSTRATION`), [OCR_SETUP_GUIDE.md](OCR_SETUP_GUIDE.md) (documenting Tesseract install steps since `sudo -n` requires a password on this host), and [WINDOWS_DEMO_CAPTURE_GUIDE.md](WINDOWS_DEMO_CAPTURE_GUIDE.md) detailing exact captures required for `scene_06` and `scene_08`.
5. **Live Headless Browser Validation (`PreProductionStudio`):** Exercised the real built app (`frontend/dist`) served by FastAPI via headless Chrome Playwright, discovered and fixed **4 real UX defects**, and re-verified cleanly with `0` page errors.
6. **5 Independent Release Gates & 100-Point Creative Rubric:** `technical_qa: passed`, `factual_verification: passed`, `creative_qa: passed (93.5/100 — Premium Ready)`, `demonstration_provenance: pending_real_demo` (`scene_06`, `scene_08`), `human_approval: pending` → **`publication_ready: false`**.

---

## B. Architecture Overview

```text
User Brief -> ResearchService (docs.uipath.com + canonical dedup)
           -> ShrinithiScriptAgent (Nemotron + expansion retry + clean prompt)
           -> FactVerificationService (deterministic + optional LLM)
           -> Hybrid Creative Director (StoryboardDirector)
                 ├── narrative_role, visual_treatment, reference_grammar (R01-R11)
                 ├── creative_rationale, motion_plan, camera_plan, transitions
                 └── provenance_tier & hybrid_rhythm compliance summary
           -> RendererAdapterRegistry (per-scene routing)
                 ├── cinematic_image_led    -> full-bleed 1920x1080 Ken Burns (1.00x-1.05x) + gradient scrim
                 ├── screenshot_walkthrough -> untouched user PNG/JPG + verified callout overlays
                 ├── chrome_tutorial (R01-R11) -> 90f/30fps continuous SVG/CSS loop
                 └── chrome_tutorial (fallback) -> 3-step Chrome keyframes -> Pillow fallback
           -> Audio & Subtitles
                 ├── Edge Neural TTS (display-aligned word timings) / Kokoro option
                 ├── NumPy ambient bed + -24 dBFS transition SFX cues
                 └── Race-free Phase 2.15.2 side-chain ducking (-16.1 LUFS, 48 kHz)
           -> VideoQAService (5 independent gates)
                 ├── Technical QA (stream, yuv420p tv, tail RMS, fade, full decode)
                 ├── Factual Verification
                 ├── Demonstration Provenance
                 ├── Creative QA (official 100-pt rubric + automated checks)
                 └── Human Approval (PreProductionStudio -> publication_ready gate)
```

---

## C. Implementation & Documentation Inventory

### New Artifacts Created During Final Completion
- `docs/autonomia/OCR_SETUP_GUIDE.md` — Tesseract OCR (`tesseract-ocr` `4.1.1-2.1build1` candidate) + `pytesseract` installation, verification, and anti-hallucination guarantees.
- `docs/autonomia/WINDOWS_DEMO_CAPTURE_GUIDE.md` — Exact Windows recording & screenshot checklist for `scene_06` and `scene_08`, plus UI and `curl` upload instructions.
- `docs/autonomia/history/original_letterboxed_stills/` — Preserved backups of original `01_cinematic_hq_hero.jpg` and `08_connected_future_outro.jpg`.
- `data/archetype_previews/_bench_30fps/` — Benchmark evidence (`benchmark_results.json`, `old_48f_8fps.mp4`, `new_90f_30fps.mp4`).
- `data/browser_validation/` — Live Playwright Chrome screenshots (`01_app_loaded.png` through `07_qa_5gates_tab.png`).
- `data/projects/proj_hybrid_e2e_v2_7m/` — Final 7m 52.5s hybrid v2 master and all delivery/QA artifacts.

### Files Modified During Final Completion
- `frontend/public/assets/cinematic_stills/01_cinematic_hq_hero.jpg` — Replaced with full-bleed `1920×1080` sunrise AUTONOMIA HQ (`465,319 B`).
- `frontend/public/assets/cinematic_stills/08_connected_future_outro.jpg` — Replaced with full-bleed `1920×1080` sunset engineer overlook (`428,001 B`).
- `backend/app/media/renderer_adapters.py` — Removed baked-letterbox crop (`crop=iw:ih*0.66:0:ih*0.17`) now that native full-bleed `1920×1080` hero stills are installed; preserved smooth vertical gradient scrim and centered `1.00×→1.05×` push-in/pull-back.
- `backend/app/media/video_renderer.py` — Upgraded continuous SVG/CSS diagram capture from `frame_count=48, fps=12` (`-framerate 8`) to genuine **`frame_count=90, fps=30` (`-framerate 30`)**.
- `frontend/src/components/PreProductionStudio.tsx` — Fixed **4 real browser-discovered UX defects**:
  1. Added saved annotations list (`#N label [x, y, w, h] • source`) with working **`Remove`** button (`handleDeleteAnnotation`).
  2. Prevented duplicate annotation creation when clicking `Verify` after `Add Box`, cleared label input automatically, and validated non-empty labels on `Add Box`.
  3. Kept all 5 stage tabs cleanly on a single row (`Research`, `Script`, `Factual Check`, `Storyboard & Demos`, `5-Gate QA`) with horizontal overflow guard.
  4. Cleared stale `notice`/`error` messages on tab switch and styled `failed` gates in red (`text-red-400`).

*(Core engine modules created in the prior Hybrid Visual Engine pass remain unchanged and documented in git status: `diagram_archetypes.mjs`, `screenshot_demo.py`, `storyboard_director.py`, `audio_bed.py`, `demo_capture.py`, `video_qa.py`, `main.py`, `test_hybrid_visual_engine.py`, `docs/autonomia/visual_references/*`, and `AUTONOMIA_VISUAL_PRODUCTION_STANDARD.md`.)*

---

## D. Feature Completion Matrix

| Feature | Status | Notes |
|---|---|---|
| 1. Hybrid Master at 7–8 Minutes | **Complete** | `proj_hybrid_e2e_v2_7m`: **`00:07:52.50`** (`472.41s`, `1,049` meaningful spoken words across 10 scenes). |
| 2. Genuine 30-FPS Continuous Animation | **Complete** | Upgraded to `90` unique frames @ `30 fps`, benchmarked (`7.42s` vs `4.79s`), E2E verified across 5 continuous diagram scenes (`R01–R04`, `R10`). |
| 3. Local OCR (Tesseract) | **Blocked (sudo password)** / **Documented** | `apt-get install tesseract-ocr` requires interactive sudo password; [OCR_SETUP_GUIDE.md](OCR_SETUP_GUIDE.md) written; runtime honestly returns `ocr_unavailable_manual_required` with zero invented boxes. |
| 4. Full-Bleed `1920×1080` Cinematic Artwork | **Complete** | Both hero stills replaced, visually inspected, zero blur bands, zero top/bottom clipping, zero fabricated KPIs. |
| 5. Live Frontend Browser Validation | **Complete** | Tested built `frontend/dist` + FastAPI in headless Chrome; fixed 4 real UX defects; re-verified with `0` page errors. |
| 6. Genuine Demonstration Integration | **Ready / External Windows Dependency** | [WINDOWS_DEMO_CAPTURE_GUIDE.md](WINDOWS_DEMO_CAPTURE_GUIDE.md) written; upload, annotation, provenance & 5-gate API/UI validated; `scene_06` & `scene_08` remain honestly `pending_real_demo`. |
| 7. All 11 Diagram Archetypes (`R01–R11`) | **Complete** | All 33 PNG previews + contact sheet visually verified. |
| 8. Audio, `-24 dBFS` SFX & Caption Sync | **Complete** | `-16.1 LUFS`, `0` silence events, audible tail/fade, **`V2_SRT_LEAKS: {}`**. |
| 9. 5 Independent Gates & 100-pt Rubric | **Complete** | Tested and verified in backend + live browser UI. |

---

## E. Testing & Browser Validation Evidence

| Check | Command / Harness | Result |
|---|---|---|
| Full Backend Suite | `/home/arjun/Desktop/UiPathAJIET/.venv/bin/pytest -q` *(shebang uses `PROJECTS/UiPathAJIET/.venv/bin/python3`)* | **80 passed in 14.49s**, `0` failed, `0` skipped |
| Frontend TypeScript | `cd frontend && npx tsc --noEmit` | **Exit 0** (0 errors) |
| Frontend Production Build | `cd frontend && npm run build` | **`built in 531ms`** (0 errors; post-UX-fix rebuild) |
| Git Whitespace Check | `git diff --check` | **Exit 0** (clean) |
| API TestClient Validation | `/api/health`, `/api/media/capabilities`, screenshot upload (`400` bad ext, `400` low res, `404` missing proj, `200` valid PNG, draft box, human verify -> `screenshot_walkthrough_verified`), list, live QA gates | **All assertions passed** |
| Live Browser E2E Validation (`PreProductionStudio`) | Headless Chrome Playwright against live FastAPI serving `frontend/dist` on `:8012` | **`EXIT: 0`**, `page_errors: []`, invalid `.gif` error rendered cleanly, valid PNG uploaded, `#1 Orchestrator Node` saved & listed, verified -> `VERIFIED` / `screenshot_walkthrough_verified`, single-row 5-tab bar, red `failed` gate styling. *(Single console error was the expected HTTP 400 from the deliberate `.gif` error-state test.)* |

---

## F. Render Evidence & Visual Inspection (`proj_hybrid_e2e_v2_7m`)

- **File:** `data/projects/proj_hybrid_e2e_v2_7m/master_16x9.mp4`
- **Size:** `54,764,988 B` (`52.23 MiB`) | **Bitrate:** `927 kb/s`
- **SHA-256:** `6f488c3ef992116aad772cd5c93573a587f979370f79fe693fc8bed45925d34a`
- **Duration:** **`00:07:52.50`** (`472.41s` manifest, **`1,049` spoken words**, 10 scenes)
- **Video Stream:** `h264 (High)`, **`yuv420p(tv, bt470bg/unknown/unknown, progressive)`**, **`1920×1080`**, **`30 fps`** (`SAR 1:1 DAR 16:9`), `725 kb/s`
- **Audio Stream:** `aac (LC)`, **`48000 Hz`**, stereo, `fltp`, `192 kb/s`
- **Audio Metrics:** `mean=-19.3 dB`, `max=-1.5 dB`, **`integrated_lufs=-16.1`**, **`silence_events=0`**
- **Tail & Fade RMS:** `468.41-469.41s: -20.27 dBFS`, `469.41-470.41s: -22.41 dBFS`, `470.41-471.41s: -19.20 dBFS`, **Fade RMS: `-53.78 dBFS`**
- **SRT Leak Scan:** **`V2_SRT_LEAKS: {}`** (zero leaks across all checked pronunciation tokens & persona names)
- **Delivery Artifacts Verified:** `master_16x9.mp4`, `thumbnail.png` (`791,230 B`), `subtitles.srt`, `subtitles.ass`, `chapters.txt`, `full_narration.wav`, `production_manifest.json`, `production_plan.json`, `research_manifest.json`, `qa_report.json`, `creative_qa_report.json`, `factual_verification_report.json`, `provenance_report.json`, `evidence/contact_sheet_hybrid_v2.png`, `evidence/scene_*_mid.png`.
- **Visual Inspection Findings:**
  - **`scene_01` (`cinematic_hook`):** Dramatic improvement over v1 — true edge-to-edge sunrise HQ, crisp unclipped `AUTONOMIA` signage, zero blur bands, zero seams, crisp lower-third typography & karaoke caption.
  - **`scene_10` (`cinematic_outro`):** Crisp full-bleed sunset overlook with glowing cyan/orange horizon arcs and luminous `A / AUTONOMIA` mark. *Minor non-blocking polish note:* the wide lower-third subtitle pill border slightly crosses over the engineer's legs on the right.
  - **`scene_02` (`R04`), `scene_03` (`R03`), `scene_04` (comparison), `scene_05` (`R02`), `scene_06` (code/properties), `scene_07` (`R10`), `scene_08` (4-card blueprint), `scene_09` (`R01`):** Sharp, balanced, unclipped, distinct, properly badged, crisp punctuated captions.
  - **`thumbnail.png`:** Clean `SCALABLE QUEUE BOTS — UiPath Orchestrator Queues & Transactions` with cyan/orange contrast and AURI mascot.

---

## G. Quality Assessment & 5 Independent Mandatory Gates

- **Technical QA Score:** **`99.5 / 100`** (`full_decode_ok=True`)
- **Creative QA Score:** **`93.5 / 100` — `Premium Ready`** (`0` creative flags, `0` blocking flags)
  - Storytelling & Composition: `20.0 / 20`
  - Visual Relevance & Accuracy: `20.0 / 20`
  - Motion & Animation: `13.5 / 15`
  - Scene Variety: `15.0 / 15`
  - Typography & Readability: `10.0 / 10`
  - Software Demonstration Quality: `5.0 / 10` *(honestly scored — `scene_06`, `scene_08` pending genuine capture)*
  - Sound & Visual Synchronization: `10.0 / 10`

| Mandatory Gate | State |
|---|---|
| 1. `technical_qa` | **`passed`** |
| 2. `factual_verification` | **`passed`** |
| 3. `demonstration_provenance` | **`pending_real_demo`** (`scene_06`, `scene_08`) |
| 4. `creative_qa` | **`passed`** (`93.5 / 100`) |
| 5. `human_approval` | **`pending`** |

**`publication_ready`:** **`false`**

---

## H. Animation Benchmark & Full Render Performance

### Old (`48f / 8fps`) vs. New (`90f / 30fps`) Single `R04` Scene Benchmark
| Config | Unique Frames | Capture FPS | Loop Duration | Chrome Capture | FFmpeg Encode | Total | Temp Frames | MP4 Size | Peak Child RSS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `old_48f_8fps` | 48 | 8 | 6.0s | 4.13s | 0.66s | **4.79s** | 6.40 MB | 131,356 B | 1,000.3 MB |
| `new_90f_30fps` | **90** | **30** | 3.0s | 6.85s | 0.57s | **7.42s** | 12.01 MB | 114,665 B | 1,000.3 MB |

*Result:* **3.75× higher temporal smoothness** (`8 fps → 30 fps` unique frames) with **zero extra peak memory**, slightly smaller H.264 output, and only `+2.63s` per scene (`+26s` across a 10-scene master).

### Full `proj_hybrid_e2e_v2_7m` Master Runtime (`348.8s` / `5m 49s`)
- Cinematic Ken Burns scenes (`scene_01`, `scene_10`): `17.1–19.5s` / scene
- Genuine 30-FPS continuous SVG/CSS diagrams (`R01`, `R02`, `R03`, `R04`, `R10`): `13.5–15.7s` / scene
- 3-step Chrome keyframes (`comparison`, `code`, `blueprint`): `9.0–9.6s` / scene
- Assembly + `-16.1 LUFS` side-chain mix + `-24 dBFS` SFX + ASS burn: **`78.2s`**

---

## I. Remaining External Blockers & Minor Notes

1. **Genuine Windows UiPath Studio/Orchestrator Captures (`scene_06`, `scene_08`):** External dependency — Linux host lacks UiPath Studio Desktop. Follow [WINDOWS_DEMO_CAPTURE_GUIDE.md](WINDOWS_DEMO_CAPTURE_GUIDE.md) to record or screenshot and upload via `PreProductionStudio`.
2. **Local Tesseract OCR Binary (`sudo` required):** Run `sudo apt-get install -y tesseract-ocr tesseract-ocr-eng` and `pip install pytesseract` per [OCR_SETUP_GUIDE.md](OCR_SETUP_GUIDE.md) to enable auto-OCR pre-population.
3. **Human Listen-Through & Final Release Approval:** Audio metrics, waveforms, and captions pass programmatically, but human review and CEO manual publication approval remain mandatory (`human_approval: "pending"`).
4. **Repository `.venv` Shebang Discrepancy:** Carried over from prior audit (`PROJECTS/UiPathAJIET/.venv` holds `kokoro` & `autonomia_media_engine`; `kokoro_af_bella` lacks cached offline HF weights).
5. **Tiny Optional Visual Polish:** Shorten the lower-third subtitle pill width on `scene_10` so it clears the engineer silhouette on the right.

---

## J. Publication Readiness Statement

- **Technically valid:** **YES** (`00:07:52.50`, `1920×1080`, `30 fps`, H.264 `yuv420p(tv)`, AAC `48 kHz`, `-16.1 LUFS`, `0` silence dropouts, audible tail & fade, `full_decode_ok=True`).
- **Factually verified:** **YES** (grounded in official `docs.uipath.com`, `0` critical errors, `0` fabricated KPIs).
- **Demonstration-authentic:** **NO** (`scene_06` & `scene_08` honestly flagged `pending_real_demo` / `CONCEPTUAL ILLUSTRATION`).
- **Creatively approved (automated):** **YES** (`93.5 / 100 — Premium Ready`, `0` flags).
- **Awaiting human approval:** **YES** (`human_approval: "pending"`).
- **Publication-ready:** **NO (`false`)** — strictly gated until genuine Windows evidence and human sign-off are supplied.

---

## K. Evidence-Based Completion Percentages

| Area | Completion | Basis |
|---|---:|---|
| Hybrid Creative Director & Schema | **96%** | All 11 treatments, `R01–R11`, rationales, `hybrid_rhythm`, tested & E2E verified. |
| Genuine 30-FPS Motion Engine & 11 Archetypes | **96%** | Upgraded to `90f / 30fps`, benchmarked, visually verified across all 11 archetypes + v2 master. |
| Full-Bleed Cinematic Artwork & Camera | **95%** | Clean full-bleed `1920×1080` hero stills, smooth gradient scrim, zero blur/clipping (minor `scene_10` pill width polish optional). |
| Screenshot Demo Engine & Guides | **88%** | Upload, SHA-256, clamping, verification, rendering, API, UI & Windows/OCR guides complete; host lacks `sudo`-installed Tesseract binary. |
| Audio, `-24 dBFS` SFX & Subtitle Sync | **96%** | `-16.1 LUFS`, tail/fade fix, SFX cues, **`V2_SRT_LEAKS: {}`**. |
| Creative QA & 5-Gate Governance | **97%** | Exact 100-pt rubric, automated checks, 5 independent gates tested & verified in browser. |
| Frontend `PreProductionStudio` | **95%** | Live headless Chrome validated, 4 UX defects fixed & re-verified, `0` page errors. |
| Final 7–8 Min Hybrid Master (`proj_hybrid_e2e_v2_7m`) | **92%** | **`00:07:52.50`**, `1,049` words, all 14 delivery artifacts verified; awaiting real Windows captures (`scene_06`, `scene_08`) & human approval. |
| **Overall Project (Release Preparation)** | **~93%** | **All autonomous engineering, artwork, animation, UI & E2E work complete; remaining ~7% = `sudo` Tesseract install, Windows UiPath Studio/Orchestrator captures, and human release sign-off.** |
