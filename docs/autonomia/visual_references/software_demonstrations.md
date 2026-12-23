# Software Demonstrations Standard

Inspired by **Digital Brew** (real UI layered with crisp callouts) and **Envato** (device/UI showcase choreography).

## 1. Strict Provenance Hierarchy (Zero Deception Rule)
Every software scene MUST display an exact, truthful provenance badge:

| Tier | Badge Text | Permitted Content | Release Gate Status |
|---|---|---|---|
| **Tier 1** | `REAL RECORDING` | Genuine user-supplied or live-captured screen recording (`.mp4`/`.webm`/`.mov`). | Cleared for release review. |
| **Tier 2** | `GENUINE SCREENSHOT — ANNOTATED` | Untouched genuine user-supplied screenshots with SVG highlights, zooms, pointers & callouts *(planned Phase 4 architecture — not yet built)*. | Cleared for release review once callouts are human-verified. |
| **Tier 3** | `CONCEPTUAL ILLUSTRATION` | Programmatic diagrams, activity-property mockups, or 4-card guided blueprints when genuine captures are unavailable. | **Flags `publication_ready: false`** if scene has `demo_required: true`. |

> [!CAUTION]
> **Hard Prohibition:** Never render a simulated HTML clone of UiPath Studio or Orchestrator disguised as live software execution, never fabricate execution logs or KPI metrics (`"99.8% accuracy"`, `"12x faster"`), and never say *"Now let's see it live"* over a Tier 3 conceptual visual.

## 2. Genuine Recording & Screenshot Presentation
- **Frame cleanliness:** Full 16:9 presentation or crisp soft-shadow window frame on dark obsidian backdrop (`#080c14`) — never shrink a dense IDE into a tiny unreadable corner thumbnail.
- **Directed attention:** Smooth zoom-in (`1.2×–1.8×`, clamped strictly inside image bounds) to the exact panel, button, or property (`QueueName`, `SpecificContent`, `Status`) being narrated.
- **Visual signifiers:** Rounded orange/cyan focus border (`2–3px`), dim surrounding area lightly (`25–35%` dark vignette mask), crisp numbered callout pill + leader line, and gentle animated pointer click ripple.
- **Pacing:** Hold zoomed focus for **at least 2.0–3.5s** per narrated setting so viewers can read real UI labels comfortably.

## 3. Narration Synchronization
- Align every zoom, highlight box, and step transition to `TTSEngine.synthesize_speech_with_timings()` sentence/word offsets.
- When no real recording or screenshot is uploaded yet, narrate honestly as a **guided architectural blueprint** (e.g., `proj_e2e_queues_7m` v2 Scene 6).
