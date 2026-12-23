# AUTONOMIA — Official Visual Production Standard

**Document Type:** Official Product-Level Creative & Technical Specification
**Effective Date:** `2026-12-22`
**Repository:** `/home/arjun/Desktop/UiPathAJIET`
**Implementation Status:** **SPECIFICATION & REFERENCE LIBRARY COMPLETE — NOT YET FULLY IMPLEMENTED IN RENDERER**

> [!IMPORTANT]
> **Official Creative Direction (Locked)**
> - **Visual Direction:** **Hybrid** (Cinematic Storytelling + Animated Motion Graphics + Genuine Software Demonstrations)
> - **Quality Target:** Premium professional YouTube production
> - **Primary Format:** `16:9` landscape, `1920×1080`, `30 FPS`, H.264 (`yuv420p`), AAC `48 kHz` stereo, `-16.0 LUFS`
> - **Brand Identity:** AUTONOMIA obsidian dark studio (`#080c14`), UiPath/AUTONOMIA Orange (`#fa4616`), restrained complementary colors (cyan `#38bdf8`, emerald `#10b981`, slate `#94a3b8`, sparing amber `#fbbf24`), and the **AURI** mascot.

This standard governs how every future AUTONOMIA video is directed, designed, animated, demonstrated, scored, and gated before human publication approval. Complete reference material lives in [docs/autonomia/visual_references/README.md](docs/autonomia/visual_references/README.md).

---

## 1. Official Hybrid Visual Production Language

Every 7–8 minute YouTube production blends three complementary pillars — choosing the right pillar **per scene**, never forcing an entire tutorial into one rigid template:

### A. Cinematic Storytelling *(Atmospheric Framing & Narrative Arc)*
- Opens with concrete operational friction and ends with a crisp synthesis + CTA.
- Uses visual metaphors (durable inbox, optical scanner, central control tower, dual-stream convergence) and subtle depth/lighting (`#080c14` obsidian + soft radial ambient glow `<= 14%` opacity).
- Approved hero stills (`frontend/public/assets/cinematic_stills/` — `01`–`06`, `08`; `07_operations_review.jpg` permanently excluded) may anchor cinematic openers/transitions with gentle centered push-in (`1.00× → 1.05×`).
- Full rules: [cinematic_storytelling.md](docs/autonomia/visual_references/cinematic_storytelling.md).

### B. Animated Motion Graphics *(Dynamic Technical Clarity)*
- Replaces flat text slides with **programmatic, data-bound, animated SVG / HTML5-CSS / Canvas visuals** driven by narration cues.
- Core diagram grammars distilled from the **11 archived reference diagrams (`R01–R11`)**:
  - Continuous enterprise loop (`R01`), branching trigger/IF-ELSE router (`R02`), optical scan pipeline (`R03`), 3-node UiPath ecosystem (`R04`), AI agent hub-and-spoke (`R05`), dark dual-stream RAG flow (`R06`), stacked isometric transformer layers (`R07`), ML/retry feedback arc (`R08`), 2.5D UI extraction flow (`R09`), top-down Orchestrator fan-out tree (`R10`), and 3-pillar mechanics (`R11`).
- **Strict Reference Policy:** Never paste static reference JPGs into rendered videos, never reproduce AI-garbled labels, watermarks, or fabricated KPI numbers (`99.8%`, `12x`, `4,120`, `+240% ROI`). Re-theme light-canvas concepts onto AUTONOMIA dark studio.
- Full rules: [motion_graphics.md](docs/autonomia/visual_references/motion_graphics.md), [animated_diagrams.md](docs/autonomia/visual_references/animated_diagrams.md).

### C. Genuine Software Demonstrations *(Trust & Technical Proof)*
- Strict 3-tier provenance hierarchy:
  1. `REAL RECORDING` (genuine `.mp4`/`.webm`/`.mov` capture)
  2. `GENUINE SCREENSHOT — ANNOTATED` *(planned Phase 4 — untouched user screenshots + SVG zoom/highlight/callout choreography)*
  3. `CONCEPTUAL ILLUSTRATION` (honestly labeled programmatic diagram/blueprint when real captures are absent; flags `publication_ready: false` if `demo_required: true`).
- Zero fake HTML clones disguised as real UiPath Studio/Orchestrator execution.
- Full rules: [software_demonstrations.md](docs/autonomia/visual_references/software_demonstrations.md).

---

## 2. Reference Library & Uploaded Diagrams Summary

Full catalog with preserved URLs: [reference_catalog.md](docs/autonomia/visual_references/reference_catalog.md).

- **External Studios Benchmarked (principles only — zero asset copying):**
  - **Broadcast2World (`b2w.tv`) — Aiven SaaS explainer:** Friction-first hook, fluid enterprise architecture flow, outcome-oriented storytelling.
  - **Digital Brew (`digitalbrew.com`) — Mixed-media tech explainer:** Layering real environments/UI with crisp animated overlays & disciplined pre-production gates.
  - **Clapstick Media (`clapstickmedia.com`) — 2D/3D hybrid explainer:** Strategic 2.5D/3D depth for structural clarity while keeping flat 2D readability and budget efficiency.
  - **Envato (`elements.envato.com`) — Explainer styles taxonomy:** Modular token-driven scene builders, Vox-style documentary layouts, infographics, device mockups, and VO-first pacing.
- **11 User-Provided Reference Diagrams (`docs/autonomia/visual_references/reference_analysis/`):**
  - Archived as **non-shipping study material** (`ref_01`–`ref_11`, all `1344×756`).
  - Complete per-image teardown of visual strengths, defects/watermarks/fabricated metrics to block, and programmatic dark-studio animation translations lives in [uploaded_diagrams_analysis.md](docs/autonomia/visual_references/reference_analysis/uploaded_diagrams_analysis.md).

---

## 3. Scene-Level Creative Intelligence Specification

The **Creative Director** must select a distinct visual treatment **for each individual scene** based on pedagogical purpose, spoken content, available real assets, and neighboring scenes.

### Required Scene-Level Creative Schema Extension *(Future Implementation Target)*
```json
{
  "scene_id": "scene_03",
  "narrative_role": "concept_explanation",
  "visual_treatment": "branching_router_flow",
  "renderer_adapter": "chrome_tutorial",
  "reference_grammar": "R02",
  "creative_rationale": "Narration explains conditional routing between BusinessException, ApplicationException retry, and Successful outcome; a branching router clarifies paths better than bullets.",
  "motion_plan": {
    "camera": "static_focus",
    "primary_animation": "packet_enter_then_split_active_branch",
    "cue_sync_mode": "word_boundary_offsets"
  },
  "transition_in": "cross_dissolve",
  "provenance_tier": "CONCEPTUAL_ILLUSTRATION",
  "asset_requirements": []
}
```

### Approved Scene Treatments & Selection Rules
| Narrative Need | Preferred Treatment | Recommended Reference Grammar | Renderer Adapter |
|---|---|---|---|
| Opening hook / problem framing | **Cinematic Opening** (`cinematic_hook` / `title_hook`) | Broadcast2World + approved still | `cinematic_image_led` or `chrome_tutorial` |
| High-level platform / concept intro | **Full-Screen Animated Concept** (`ecosystem_pipeline`, `architecture_loop`, `agent_hub_spoke`) | `R01`, `R04`, `R05` | `chrome_tutorial` (SVG/CSS motion) |
| Data flow, grounding, or multi-stage system | **Architecture Visualization** (`dark_rag_flow`, `orchestrator_fanout_tree`, `layered_stack_explainer`) | `R06`, `R07`, `R10` | `chrome_tutorial` (SVG/CSS 3D) |
| Conditional logic, triggers, retries | **Branching / Feedback Flow** (`branching_router_flow`, `feedback_pipeline`) | `R02`, `R08` | `chrome_tutorial` |
| OCR / document / extraction mechanics | **Optical Scan Pipeline** (`document_scan_pipeline`, `ui_extraction_conceptual`) | `R03`, `R09` | `chrome_tutorial` |
| Contrasting two options / misconceptions | **Comparison Animation** (`comparison_matrix`) | `R11` / Envato infographic | `chrome_tutorial` |
| Verified stats / queue breakdowns | **Data-Driven Infographic** (`data_metrics_chart`) | Envato infographic *(real/labeled data only)* | `chrome_tutorial` |
| Code, JSON Schema, XAML, activity props | **Code Walkthrough** (`code_or_xml_walkthrough`) | Clean syntax highlight + spotlight | `chrome_tutorial` |
| Live software task with video capture | **Detailed Software UI Walkthrough** (`demo_recording_pip`) | Digital Brew layered UI | `chrome_tutorial` + FFmpeg PiP |
| Live software task with static screenshots | **Screenshot-Led Demonstration** (`annotated_screenshot_demo`) | `R09` bounding boxes + Envato mockup | `screenshot_walkthrough` *(planned)* |
| Ending recap & next steps | **Cinematic Conclusion** (`key_takeaways_outro` / cinematic still) | Approved outro still + CTA card | `cinematic_image_led` or `chrome_tutorial` |

### Anti-Repetition & Creative Coherence Rules
1. **No consecutive duplicate treatments** unless continuing a multi-part walkthrough with explicit `part_of_sequence: true`.
2. **Every scene carries a `creative_rationale`** explaining *why* that visual serves the spoken concept.
3. **Hybrid rhythm target for 7–8 min videos (8–10 scenes):** At least **1 cinematic opener/closer**, **3+ distinct diagram grammars**, **1 comparison or code/spec beat**, and **1+ software demonstration** (or honestly gated blueprint).
4. **No unclipped outer-chrome pans** (detailed in [transitions_and_camera_motion.md](docs/autonomia/visual_references/transitions_and_camera_motion.md)).

---

## 4. Visual Quality Gates & 100-Point Creative Rubric

Full rubric & checklists: [production_quality_checklist.md](docs/autonomia/visual_references/production_quality_checklist.md).

### Summary Scoring Weights (`100` Points Total)
- **Storytelling & Composition:** `20`
- **Visual Relevance & Accuracy:** `20`
- **Motion & Animation:** `15`
- **Scene Variety:** `15`
- **Typography & Readability:** `10`
- **Software Demonstration Quality:** `10`
- **Sound & Visual Synchronization:** `10`

**Thresholds:** `85–100` Premium Ready | `70–84` Review / Polish | `< 70` Revise Before Release.

**Critical Defect Override:** **Technical QA** (`video_qa.py`) and **Factual Verification** (`fact_verifier.py`) remain **separate mandatory PASS/FAIL gates**, plus the **Provenance/Demo Gate** and **Human Approval Gate**. A score of `95/100` **never** overrides a critical defect, missing demo, fabricated KPI, or unapproved claim.

---

## 5. Gap Analysis Against Existing AUTONOMIA Repository

Verified directly against current codebase files (no source code modified during this specification task):

| Component & File | Already Supports (Verified Today) | Missing vs. Official Hybrid Standard | Gap Status |
|---|---|---|---|
| **Creative Director** (`select_creative_style()` in `backend/app/engine/storyboard_director.py`) | Selects 1 of 5 Phase 2.6 styles (`corporate_cinematic`, `educational_documentary`, `motion_graphics`, `product_showcase`, `social_short_form`) from prompt/platform. | Only selects **video-level** style, not **per-scene** hybrid treatment, `narrative_role`, `reference_grammar` (`R01–R11`), or `creative_rationale`. Does not enforce hybrid rhythm (cinematic opener + diagrams + demo + cinematic closer). | **PARTIAL** |
| **Storyboard Director** (`StoryboardDirector` in `backend/app/engine/storyboard_director.py`) | Assigns 9 distinct `visual_type` values, prevents adjacent duplicates, attaches camera/transition tags, provenance labels, and `demo_status`. | Lacks the 11 new diagram archetypes (`R01–R11`), `motion_plan` word-boundary cue triggers, and automatic hybrid routing mixing `cinematic_image_led` openers/closers into `educational_documentary` videos. | **PARTIAL** |
| **Renderer Adapter Registry** (`backend/app/media/renderer_adapters.py`) | Maps styles to `chrome_tutorial`, `cinematic_image_led`, and `social_short_form`; enforces `07_operations_review.jpg` exclusion. | No `screenshot_walkthrough` adapter yet; selection is keyed by `visual_style` rather than `(scene.visual_treatment, scene.provenance_tier)`. | **PARTIAL** |
| **Chrome Renderer** (`backend/app/media/chrome_scene_renderer.mjs` + `video_renderer.py`) | Crisp 1080p HTML5/CSS cards, dark studio palette, unclipped header/footer, 9 layouts, deduplicated points, `codeSnippet`, `comparison`, `hubLabel`, `demoBlueprint`, live waveform, AURI corner overlay, karaoke captions. | Renders **3 static PNG step frames per scene** instead of continuous 30 FPS animated SVG/CSS motion (glowing conduit packets, optical scan beam, isometric layer stack, branching router animation, smooth CSS 3D transitions). No SFX cues yet. | **PARTIAL** *(major upgrade area)* |
| **Cinematic Image-Led Renderer** (`CinematicImageLedAdapter` in `renderer_adapters.py`) | Loads 7 approved stills (`01`–`06`, `08`), adds dark scrim, conceptual badge, lower-third title & step card. | Uses Pillow static composition with no gentle centered `1.00→1.05×` zoom, no atmospheric vignette/particle depth, no dynamic scene-matched lighting, and `video_renderer.py` only invokes it when the *whole scene style* is `corporate_cinematic` or `product_showcase`. | **PARTIAL** |
| **Screenshot / Demo Capture** (`backend/app/media/demo_capture.py`) | Honestly detects UiPath Studio absent on Linux, validates uploaded `.mp4`/`.webm`/`.mov`/`.mkv` recordings, probes metadata via FFmpeg. | **No screenshot upload endpoint, no bounding-box annotation schema, no vision UI analyzer, no animated SVG callout/zoom compositor.** Only video uploads or conceptual blueprints exist. | **MISSING** *(planned Phase 4)* |
| **Video QA System** (`backend/app/media/video_qa.py`) | Technical stream checks, `-16 LUFS`/`volumedetect`/`silencedetect`, Phase 2.15.2 tail RMS & fade checks, `full_decode_ok`, frozen-frame check, timeline conformance, factual critical error check, `publication_ready` gate. | Does **not** yet compute or store the **100-point creative-quality rubric**, detect duplicate bullets/stage directions/caption pronunciation leaks (`Jay-son`), check topbar/footer clipping, or measure intra-scene visual energy / static-slide duration. | **PARTIAL** |
| **Audio & Caption Sync** (`tts_engine.py`, `subtitle_generator.py`, `audio_bed.py`) | Multi-voice Edge + Kokoro, `allow_fallback=False`, `align_word_timings_to_display_text()` (0 leaks verified), fast NumPy bed, race-free side-chain ducking & tail fix. | No automatic subtle SFX placement (`whoosh`/`chime`/`tick` synced to scene transitions & node highlights); no automated hook binding `word_timings` directly to SVG animation keyframes. | **PARTIAL** *(strong baseline)* |

---

## 6. Recommended Phased Implementation Roadmap *(Future Work — Do Not Start Unapproved)*

1. **Standard Phase A — Per-Scene Hybrid Creative Director:** Extend `StoryboardDirector` to output `creative_rationale`, `reference_grammar`, `motion_plan`, and hybrid per-scene `renderer_adapter` (e.g., `cinematic_image_led` opener/closer + `chrome_tutorial` core diagrams + real demo/screenshot slot).
2. **Standard Phase B — True Continuous SVG/HTML Motion Engine:** Upgrade `chrome_scene_renderer.mjs` to capture smooth animated frames (starting with top 4 high-impact archetypes: `R04 ecosystem_pipeline`, `R02 branching_router_flow`, `R03 document_scan_pipeline`, `R10 orchestrator_fanout_tree`, then remaining 7) with glowing conduit pulses and optical scan beams — strictly on `#080c14` obsidian without static JPG copying.
3. **Standard Phase C — Screenshot-Based Annotated Demonstrations:** Build `backend/app/media/screenshot_demo.py`, upload/annotation endpoints, `PreProductionStudio` box reviewer, and `screenshot_walkthrough` adapter (`GENUINE SCREENSHOT — ANNOTATED`).
4. **Standard Phase D — Cinematic Zoom & SFX Sync:** Add safe centered `1.00→1.05×` push-in on `CinematicImageLedAdapter` hero frames (no chrome clipping!) and subtle `-24 dBFS` transition/node SFX cues synced to scene boundaries & cue offsets.
5. **Standard Phase E — Automated Creative-Quality QA Checks:** Extend `video_qa.py` to detect duplicate bullets, writer stage directions, pronunciation leaks (`Jay-son`, `C S V`, `A P I`), static-slide duration `> 20s`, and chrome clipping, outputting structured 100-point rubric score sheets alongside mandatory technical/factual gates.

---

## 7. Quick Reference to Library Files
- [docs/autonomia/visual_references/README.md](docs/autonomia/visual_references/README.md)
- [docs/autonomia/visual_references/reference_catalog.md](docs/autonomia/visual_references/reference_catalog.md)
- [docs/autonomia/visual_references/cinematic_storytelling.md](docs/autonomia/visual_references/cinematic_storytelling.md)
- [docs/autonomia/visual_references/motion_graphics.md](docs/autonomia/visual_references/motion_graphics.md)
- [docs/autonomia/visual_references/software_demonstrations.md](docs/autonomia/visual_references/software_demonstrations.md)
- [docs/autonomia/visual_references/animated_diagrams.md](docs/autonomia/visual_references/animated_diagrams.md)
- [docs/autonomia/visual_references/typography_and_composition.md](docs/autonomia/visual_references/typography_and_composition.md)
- [docs/autonomia/visual_references/transitions_and_camera_motion.md](docs/autonomia/visual_references/transitions_and_camera_motion.md)
- [docs/autonomia/visual_references/sound_design.md](docs/autonomia/visual_references/sound_design.md)
- [docs/autonomia/visual_references/production_quality_checklist.md](docs/autonomia/visual_references/production_quality_checklist.md)
- [docs/autonomia/visual_references/reference_analysis/uploaded_diagrams_analysis.md](docs/autonomia/visual_references/reference_analysis/uploaded_diagrams_analysis.md)
