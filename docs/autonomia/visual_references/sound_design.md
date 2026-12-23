# Sound Design & Audiovisual Sync Standard

## 1. Loudness & Technical Targets (Mandatory)
- **Integrated Loudness:** `-16.0 LUFS` (`±1.0 LU`) for YouTube stereo output.
- **True Peak Ceiling:** `<= -1.0 dBTP` (zero clipping).
- **Sample Rate & Format:** `48 kHz`, stereo, `AAC-LC 192 kb/s`.
- **Silence Policy:** `0` unintentional dead-air dropouts (`> 2.5s` below `-45 dBFS`).
- **Audio Tail Continuity (Phase 2.15.2 Fix):** Background music bed must be padded via `apad=whole_dur={dur}` **before** `asplit=2` and `sidechaincompress` so music continues cleanly after narration ends and fades smoothly (`>= -75 dBFS` pre-fade tail, `>= -90 dBFS` fade window).

## 2. Voice & Narration Direction
- **Approved Engines:** Edge Neural TTS (`en-US-ChristopherNeural`, `en-US-GuyNeural`, `en-US-AriaNeural`, `en-IN-PrabhatNeural`, `en-IN-NeerjaNeural`) and local Kokoro (`kokoro_af_bella`, `kokoro_am_michael`) — selectable per production, no forced single voice.
- **Silent Fallback Banned:** Never substitute a sine wave when TTS fails (`allow_fallback=False` default).
- **Pacing:** `130–155 WPM` for technical YouTube tutorials; crisp pauses (`0.4–0.6s`) between scenes.
- **Pronunciation vs. Display Separation:** Normalize acronyms (`JSON → Jay-son`, `CSV → C S V`, `API → A P I`, `SLA → S L A`) **only for speech synthesis**; keep original display tokens and punctuation inside SRT/ASS subtitles (`align_word_timings_to_display_text()`).

## 3. Music & SFX Palette
- **Ambient Underscore:** Warm, non-distracting procedural/royalty-free synth pad (`music_weight=0.35`, side-chain ducked smoothly during speech: `threshold=0.035`, `ratio=3.5`, `attack=25ms`, `release=520ms`).
- **Transition Cues *(Future automated placement)*:** Subtle soft whoosh (`-24 dBFS`) on chapter boundaries; crisp chime (`-26 dBFS`) on key takeaway/completion reveals; gentle muted tick on state transitions (`R02`/`R03` style).
- **Never:** Overpower voiceover, trigger loud meme horns inside technical tutorials, or repeat harsh clicks on every subtitle chunk.

## 4. Audio-Visual Synchronization Rules
- Node spotlights, scan beams, and screenshot zooms trigger within `±0.25s` of the spoken phrase introducing them.
- Karaoke captions match real `WordBoundary` timestamps when using Edge TTS (or proportional balanced chunking with honest `word_timestamps: false` metadata when using Kokoro).
