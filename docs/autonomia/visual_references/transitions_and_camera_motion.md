# Transitions & Camera Motion Standard

## 1. Fundamental Rule: Zero Chrome Clipping
In the original `proj_e2e_queues_7m` render, FFmpeg `scale=1980:1114,crop=1920:1080` drifted toward `(in_w-out_w, in_h-out_h)` and **sliced the orange UiPath header and chapter title right off the frame**.

**Mandatory Rule:**
- **Never apply pan/zoom crops to frames containing fixed topbar/footer chrome.**
- Apply camera movement **strictly inside the content stage layer** (or on full-bleed cinematic stills and genuine screenshots without fixed outer chrome), keeping outer bounds cleanly locked at `1920×1080`.

## 2. Approved Camera Motions (Content Stage / Stills / Screenshots)
| Motion | When to Use | Parameters |
|---|---|---|
| `gentle_push_in` | Cinematic openers, conclusions, hero concept reveals | `1.00× → 1.05×` centered over `8–12s`, ease-in-out. |
| `guided_ui_zoom` | Genuine screenshots & recordings (Phase 4) | `1.00× → 1.35–1.80×` centered on verified UI bounding box, `0.8s` ease-in-out move + `>= 2.5s` hold. |
| `pan_flow_follow` | Wide horizontal pipelines or timelines without outer chrome | Smooth left→right drift tracking active spoken node. |
| `layer_separate_tilt` | Stacked isometric architecture diagrams (`R07` style) | Subtle CSS 3D depth separation during reveal; settle flat for reading. |
| `static_focus` | Dense code, JSON schemas, comparison matrices | Rock-steady frame while spotlighting active line/row. |

## 3. Approved Scene Transitions
| Transition | Duration | Narrative Purpose |
|---|---|---|
| `fade_through_dark` | `0.35–0.45s` | Chapter boundary changes & opening/closing bookends. |
| `cross_dissolve` | `0.35–0.50s` | Progressive refinement within the same chapter or concept. |
| `directional_wipe_slide` | `0.30–0.40s` | Moving forward along a sequential process (e.g., Producer → Consumer). |
| `match_cut_zoom` | `0.40–0.60s` | *(Future)* Zooming from an architecture overview node directly into a genuine screenshot of that tool. |

**Forbidden:** Spinning 3D cubes, flashbang white transitions, erratic jitter/shake, or hard cuts mid-word.
