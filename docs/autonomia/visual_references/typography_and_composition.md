# Typography, Color & Composition Standard (`1920×1080`)

## 1. Official AUTONOMIA Brand Palette (Dark Studio)
| Role | Hex | Usage Discipline |
|---|---|---|
| Canvas Base | `#080c14` | Primary obsidian background with subtle radial orange/cyan ambient glow (`<= 14%` opacity). |
| Surface Card | `rgba(15, 23, 42, 0.88)` | Diagram nodes, comparison cards, property panels. |
| Card Border | `#243044` | Default crisp structural edge (`1.5–2px`). |
| Primary Brand Accent | `#fa4616` | AUTONOMIA / UiPath Orange — **active focal node, topbar, key badges, progress fill**. |
| Secondary Accent | `#38bdf8` | Cyan — **data streams, secondary architecture highlights, optical beams, chapter title**. |
| Success / Valid Accent | `#10b981` | Emerald — **verified states, positive outcomes, completed stages**. |
| Warning / Disclaimer | `#fbbf24` | Amber — **conceptual/pending capture notices, code strings**. |
| Exception / Alert | `#f43f5e` | Rose — **sparingly for error/exception paths or "free-form risk" contrast**. |
| Primary Text | `#f8fafc` | High-contrast titles & body copy. |
| Muted Text | `#94a3b8` | Supporting labels, captions chrome, metadata. |

**Restraint Rule:** Avoid rainbow 4-hue layouts inside a single frame. Keep **orange + cyan + neutral obsidian** dominant (`>= 85%` of visual weight).

## 2. Typography Scale (`1920×1080` YouTube Safe)
- **Font Stack:** `Ubuntu` / `Inter` / `Liberation Sans` for UI & titles; `Ubuntu Mono` / `JetBrains Mono` for JSON/code/properties.
- **Hero / Scene Opening Title:** `52–60px` Bold (`line-height: 1.12`)
- **Top Chapter Header:** `28–34px` Bold (`#38bdf8`)
- **Card Header / Section Kicker:** `16–19px` Bold uppercase (`letter-spacing: 0.8–1.2px`)
- **Primary Body / Node Text:** `20–24px` Regular/Semibold *(never below `18px` for core instructional content!)*
- **Code / JSON Properties:** `18–21px` Monospace (`line-height: 1.55–1.65`)
- **Burned-In Karaoke Subtitles:** `40–44px` Bold, bottom-centered inside the caption dock with dark outline (`3px`) and orange active-word highlight.
- **Provenance Badges & Micro Labels:** `13–15px` Bold uppercase.

## 3. Composition Grid & Safe Zones (`1920×1080`)
- **Outer Margin:** `48px` left/right minimum.
- **Topbar Chrome:** `y = 0..66px` — **never clipped or cropped by camera motion**.
- **Chapter Title Bar:** `y = 66..118px`.
- **Primary Visual Stage:** `y = 126..830px` (`704px` usable height — keep content vertically balanced with `>= 65%` purposeful fill; avoid narrow horizontal bands floating in empty black space).
- **Caption Dock (Subtitle Safe Zone):** `y = 842..1030px` — reserved for **live karaoke captions, subtle waveform, and corner AURI mascot**. Never place critical diagram arrows or code lines inside this band.
- **Footer + Per-Scene Progress Bar:** `y = 1030..1072px` text/branding; `y = 1073..1080px` edge progress bar (**zero overlap** with footer text).

## 4. On-Screen Text Density Limits
- **Bullet / Node length:** `<= 8–10 words` per item.
- **Items per card:** `<= 4` distinct, deduplicated points (never pad missing items by duplicating the last bullet).
- **Forbidden text:** Internal agent names (`"Shrinithi"`), writer stage directions (`"Describe..."`, `"Explain..."`, `"Debunk..."`), raw URLs in huge text, or pronunciation-hacked tokens (`"Jay-son"`, `"C S V"`, `"A P I"`).
