# AUTONOMIA — 100-Point Creative-Quality Evaluation Rubric & Quality Gates

> [!IMPORTANT]
> **Critical Defect Override Rule**
> **Technical QA** (stream validity, resolution, FPS, loudness, tail continuity, full decode) and **Factual Verification** (source grounding, UiPath technical accuracy, zero fabricated UI/KPIs) are **separate mandatory PASS/FAIL gates**. A video scoring **95/100** on the creative rubric **MUST STILL BE BLOCKED** if it fails any mandatory gate or contains a critical defect.

---

## 1. The Official 100-Point Creative-Quality Rubric

| # | Category | Max Points | Excellent (`90–100%`) | Acceptable (`70–89%`) | Below Standard (`< 70%`) |
|---|---|---:|---|---|---|
| 1 | **Storytelling & Composition** | **20** | Strong friction-first hook, cohesive narrative arc, clean 16:9 hierarchy, zero dead voids, strong CTA conclusion. | Clear logical flow with minor pacing drags or slightly uneven frame balance. | Disjointed flow, agent persona leaks, writer notes visible, or large wasted black areas. |
| 2 | **Visual Relevance & Accuracy** | **20** | Every diagram directly illustrates the spoken concept; accurate activity names/specs; zero fabricated KPIs or misleading UI. | Mostly relevant visuals with minor generic framing. | Generic/unrelated diagrams, inaccurate UiPath claims, or fake benchmark numbers (`99.8%`, `12x`). |
| 3 | **Motion & Animation** | **15** | Smooth, purposeful continuous motion (conduit pulses, scan beams, node spotlights, eased zooms) synced to speech; zero jitter/cropping. | Clean progressive 3-beat highlights & fades without distracting errors. | Static slide feel, jitter, distracting idle motion, or header-cropping pans. |
| 4 | **Scene Variety** | **15** | Deliberate mix of cinematic frames, diagrams, routers, stacks, comparisons, code, demos, and timelines — no repeated layouts back-to-back. | Distinct layouts for most scenes with minor similarity. | Repetitive template slides repeated 3+ times without narrative reason. |
| 5 | **Typography & Readability** | **10** | High contrast (`#f8fafc` on `#080c14`), body `>= 18px`, `<= 4` concise unique bullets per card, zero clipping/overlap, clean punctuated captions. | Readable overall with minor wrapping or spacing flaws. | Clipped headers, overlapping footer/bar, duplicate bullets, `< 16px` core text, or `Jay-son`/`C S V` caption leaks. |
| 6 | **Software Demonstration Quality** | **10** | Genuine recordings or human-verified annotated screenshots with crisp zoom, highlight boxes, callouts, and honest provenance badges. | Honestly labeled conceptual blueprint clearly marked `RECORDING PENDING` (draft review only — not release-ready). | Tiny unreadable UI, fake simulated portal disguised as real Studio, or false *"see it live"* narration over conceptual graphics. |
| 7 | **Sound & Visual Synchronization** | **10** | Natural voice, `-16 LUFS`, ducked underscore, smooth music tail & fade, visual cues aligned within `±0.25s`, synced karaoke captions. | Clean loudness & synced captions with minor transition-cue sparsity. | Silence gaps, clipping, abrupt dead tail, out-of-sync captions, or sine-wave fallback audio. |
| | **TOTAL** | **100** | **`>= 85`: Premium Ready** | **`70–84`: Review / Polish** | **`< 70`: Revise Before Release** |

---

## 2. Visual Quality Rejection Gates (Automatic Flag / Block)

Reject or flag any scene containing:
- [ ] **Repeated compositions** back-to-back without narrative reason.
- [ ] **Static slide-like scenes** lasting `> 20s` with zero progressive highlight, motion, or state transition.
- [ ] **Generic diagrams unrelated to narration** (or internal writer stage directions shown to viewers).
- [ ] **Excessive on-screen text** (`> 4` bullets per card, duplicated bullets, or dense paragraph walls).
- [ ] **Unnecessary / destructive movement** (shaking, spinning, or pans cropping topbar/footer chrome).
- [ ] **Unreadable or leaked captions** (pronunciation tokens like `Jay-son`, overlapping cues, missing safe margins).
- [ ] **Incorrect UI representations** or **unsupported visual claims / fabricated KPIs** (`99.8%`, `0.00% error`, `12x faster`, `ROI +240%`, watermark sparkles).
- [ ] **Placeholder software demos presented as genuine recordings** (missing `CONCEPTUAL ILLUSTRATION` badge or claiming *"live"* without footage).

---

## 3. Separate Mandatory Release Gates (Independent of Score)

| Gate | Requirement | Current Automated Support |
|---|---|---|
| **Technical QA Gate** | `1920×1080`, `30 FPS`, H.264 `yuv420p`, AAC `48 kHz`, `full_decode_ok=True`, `-16 LUFS (±1)`, `0` silence dropouts, audible tail & fade, valid SRT/ASS/thumbnail. | Implemented in `backend/app/media/video_qa.py`. |
| **Factual Verification Gate** | Zero critical unsupported/contradicted technical claims; all citations traceable to retrieved authoritative URLs. | Implemented in `backend/app/engine/fact_verifier.py` *(deterministic + optional LLM)*. |
| **Provenance & Demo Gate** | All `demo_required: true` scenes have genuine recordings or verified annotated screenshots before release. | Recording gate implemented (`publication_ready: false`); screenshot tier planned (Phase 4). |
| **Human Approval Gate** | Human listen-through, creative sign-off, external-rights check, and CEO manual publication approval. | Implemented in `PreProductionStudio` + `WorkflowOrchestrator` + `VideoQAService`. |
