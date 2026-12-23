# Motion Graphics Standard

Inspired by **Broadcast2World** (fluid SaaS data-flow visuals), **Envato** (modular Vox-style & infographic toolkits), and **uploaded references `R01–R11`**.

## 1. Motion Principles (Purposeful, Not Decorative)
- **Every animation explains something:** Move a packet to show data travel; pulse a node when narration names it; animate a bar or diamond to show branching logic or state transitions.
- **3-Beat Progression Minimum → Smooth Timeline Goal:** Static 3-frame step cuts are acceptable only as an interim fallback; target **true time-synced continuous motion** (CSS keyframes, SVG `stroke-dashoffset`, Canvas/WebGL, or Playwright multi-frame capture at 30 FPS) tied to sentence/word timing cues.
- **Easing Curves:** Prefer damped ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`) for reveals and gentle ease-in-out for camera pans. Avoid harsh linear jumps or bouncy cartoons inside technical tutorials.

## 2. Core Motion Graphics Primitives
1. **Glowing Conduit Flow:** Animated dashes/packet dots moving along curved SVG Bézier paths (`Producer → Queue → Consumer`). Speed indicates steady throughput; paused/dimmed paths indicate waiting or inactive branches.
2. **State-Node Spotlight:** Inactive nodes sit at `55–70%` opacity; the currently narrated node scales subtly (`1.02–1.04×`) with a soft orange/cyan glow ring.
3. **Kinetic Typography:** Crisp staggered reveals for key phrases, chapter titles, and numbered badges (`3–6 words` per kinetic beat). Never animate full paragraphs letter-by-letter.
4. **Data Visualizations:** Only display **real, sourced numbers** (or clearly labeled `CONCEPTUAL SCALE` bars without invented percentages!). Animate bar growth, counter roll-up, or timeline progress cleanly from zero to target.
5. **Optical / Focus Beams:** Smooth translucent cyan scan sweep across conceptual document layers (`R03` pattern) to depict OCR/extraction.

## 3. Anti-Clutter & Anti-Fatigue Limits
- Never run more than **1 primary moving focal element** + **1 subtle ambient layer** simultaneously.
- Keep idle breathing loops gentle (`>= 4s` period, low contrast) so viewers can read code, schemas, and captions effortlessly.
- Pause distracting background motion during dense `code_or_xml_walkthrough` or real UI inspection beats.
