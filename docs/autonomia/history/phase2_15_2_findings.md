# Phase 2.15.2 — Side-chain Audio Tail Fix & Candidate Refresh

- Source Phase 2.15.1 report: `/data/nithinh/legalai/AUTONOMIA/autonomia-video-engine/outputs/phase2_15_1_audio_tail_refinement/1e8990a447/20261130T163339Z/reports/phase2_15_1_execution_report.json`
- Canonical brief: `1e8990a447`
- Runtime: 60.0s
- User preference: both Kokoro profiles remain approved options; no default voice selected.
- User mix feedback: good; original music/voice/SFX levels retained.
- Root cause: side-chain control stream ended with narration, terminating the music bus early.
- Fix: pad side-chain control to 60 seconds before `sidechaincompress`.
- Narration re-synthesis: no.
- Visual re-render: no.
- Synthetic regression: passed; post-voice test RMS -36.48 dBFS.
- Technical checks: 13/13
- Publication ready: `False`

## Refreshed candidates
- `af_bella`: `passed` — `/data/nithinh/legalai/AUTONOMIA/autonomia-video-engine/outputs/phase2_15_2_sidechain_tail_fix/1e8990a447/20261204T195451Z/candidates/AUTONOMIA_60s_PHASE2_15_2_KOKORO_AF_BELLA_ENGINEERING_REVIEW_NOT_PUBLICATION_APPROVED.mp4`
  - Decoded 56–59s RMS: `{'56-57s': -41.6350942362036, '57-58s': -42.139287657612115, '58-59s': -46.38517795010951}` dBFS
  - Decoded 59–60s fade RMS: `-57.57` dBFS
- `am_michael`: `passed` — `/data/nithinh/legalai/AUTONOMIA/autonomia-video-engine/outputs/phase2_15_2_sidechain_tail_fix/1e8990a447/20261204T195451Z/candidates/AUTONOMIA_60s_PHASE2_15_2_KOKORO_AM_MICHAEL_ENGINEERING_REVIEW_NOT_PUBLICATION_APPROVED.mp4`
  - Decoded 56–59s RMS: `{'56-57s': -41.635103006278754, '57-58s': -42.13931413358345, '58-59s': -46.385346837444374}` dBFS
  - Decoded 59–60s fade RMS: `-57.57` dBFS

## Publication blockers
- Replace S06 placeholder with genuine current AUTONOMIA Virtual HQ screenshot or screen recording and confirm external-use permission.
- Choose one of the two approved Kokoro profiles for a specific final release render; both remain available as options.
- Human-review the corrected final 4–5 seconds to confirm the ambient bed and fade feel natural.
- Rerun release validation after S06 replacement and per-video voice choice.