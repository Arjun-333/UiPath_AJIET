<div align="center">

<img src="./docs/assets/ajiet_logo_badge.png" alt="UiPath Community AJIET Logo" width="144" />

# AUTONOMIA

### Automated Video Engine for the [UiPath Community AJIET](https://www.youtube.com/@UiPathCommunityAJIET) YouTube Channel
*Learn. Automate. Innovate.*

[![Backend](https://img.shields.io/badge/Backend-FastAPI_%2B_SQLite-0f172a?style=flat-square&logo=fastapi&logoColor=38bdf8)](backend/app/main.py)
[![Frontend](https://img.shields.io/badge/Frontend-React_%2B_TypeScript_%2B_Vite-0f172a?style=flat-square&logo=react&logoColor=38bdf8)](frontend/)
[![Renderer](https://img.shields.io/badge/Video_Engine-v4__turbo_1080p-0f172a?style=flat-square&logo=ffmpeg&logoColor=fa4616)](backend/app/media/web_episode_renderer.mjs)
[![Audio](https://img.shields.io/badge/Audio_Master--16.0_LUFS_48kHz-0f172a?style=flat-square&colorA=0f172a&colorB=fa4616)](backend/app/media/audio_bed.py)
[![Tests](https://img.shields.io/badge/Pytest-109_Passing-0f172a?style=flat-square&colorA=0f172a&colorB=10b981)](backend/tests/)
[![Output](https://img.shields.io/badge/Output-1920x1080_%7C_30fps_%7C_H.264-0f172a?style=flat-square&colorA=0f172a&colorB=38bdf8)](backend/app/media/web_production_pipeline.py)

[Why It Was Built](#why-it-was-built) &middot; [YouTube Channel](#youtube-channel) &middot; [What It Can Do](#what-it-can-do) &middot; [How It Works](#how-it-works) &middot; [Web Dashboard](#web-dashboard-preview) &middot; [Inside the Project](#inside-the-project) &middot; [Quickstart](#quickstart) &middot; [API Reference](#api-reference)

</div>

---

## What Is AUTONOMIA?

**AUTONOMIA** is an automated **1080p video engine** built specifically for the **[UiPath Community AJIET](https://www.youtube.com/@UiPathCommunityAJIET) YouTube channel** (`@UiPathCommunityAJIET`). It turns a plain Markdown, text, or JSON tutorial script into a finished, ready-to-upload YouTube episode &mdash; complete with neural narration, word-synced animated motion beats, environment backdrops, mascot intro/outro bumpers, karaoke captions, ducked background music, and automated quality checks.

The repo also includes a lightweight web dashboard (Command Center, Virtual HQ, Media Vault, QA Studio, and Telemetry) for uploading scripts, running parallel server-side renders, tracking progress, and downloading finished MP4s from desktop or mobile.

---

## Why It Was Built

Producing a consistent, beginner-friendly technical tutorial series for a student community requires hours of repetitive work per episode:

- Recording clean voiceovers and fixing pronunciation inconsistencies.
- Designing readable, non-repetitive visuals and animations for every concept.
- Syncing captions, sound effects, intro/outro bumpers, and background music.
- Checking loudness, decode integrity, resolution, and pacing across long exports.

**AUTONOMIA solves that bottleneck.** Creators focus exclusively on writing accurate technical scripts; the video engine handles planning, narration, visual choreography, parallel rendering, audio mastering, and technical QA &mdash; while keeping final publishing under human review (`publication_ready: false` until approved).

---

## YouTube Channel

![UiPath Community AJIET YouTube Channel](./docs/assets/youtube_channel.jpg)

**[@UiPathCommunityAJIET](https://www.youtube.com/@UiPathCommunityAJIET)** &mdash; *UiPath Tutorials for Beginners*, rendered by this video engine.

### Tutorial Series (`EP1`&ndash;`EP17`)

`EP1` was created before AUTONOMIA; `EP2`&ndash;`EP17` were rendered with this video engine at `1920x1080`, `30 fps`, H.264 `yuv420p`, AAC `48 kHz` stereo, normalized to `-16.0 LUFS` with `10 s` constant mascot intro & outro bumpers.

| Episode | Topic | Theme / Engine Treatment |
| :--- | :--- | :--- |
| EP1 | UiPath Studio Explained (Install & Explore Workspace) | Produced externally prior to AUTONOMIA (series opener on YouTube) |
| EP2 | UiPath Activities Explained | Zero-footage conceptual Studio simulation + bumpers |
| EP3 | Variables & Data Types | Word-synced motion v2, light editorial style |
| EP4 | Conditional Logic (If, Else & Switch) | Word-synced motion v2, branching diagrams |
| EP5 | Loops (For Each & While) | Midnight Indigo / Cyan / Amber dark theme |
| EP6 | Data Tables & Structured Data | Emerald & Slate Teal progressive stages |
| EP7 | Excel Automation | Warm Editorial Cream & Forest Sage |
| EP8 | File & Folder Automation | Soft Sky & Lavender Mist Glass |
| EP9 | PDF Automation & OCR | Warm Coral & Soft Rose + animated OCR scanner |
| EP10 | Email Automation | Deep Teal & Amber dark + glassmorphic email hub |
| EP11 | Web Automation | Porcelain & Azure Blue + animated environments |
| EP12 | Orchestrator & Robots | Royal Slate, Violet & Gold + animated environments |
| EP13 | REFramework Explained | `v2_dynamic_beats` (`117` beats), Emerald Enterprise, SVG icons |
| EP14 | API Integration & JSON | `v2_dynamic_beats` (`123` beats), Warm Editorial Sand, SVG icons |
| EP15 | Exception Handling (Try Catch, Throw & Rethrow) | `v3_word_synced` (`121` beats), Midnight Indigo, exact TTS sync |
| EP16 | UiPath Selectors Explained | `v4_turbo` (`80` beats, 3 workers), Cyber Teal Lab, clean header |
| EP17 | UiPath Database Automation Explained | `v4_turbo` (`89` beats, 3 workers), Clean Studio, clean header |

---

## What It Can Do

| Capability | Description |
| :--- | :--- |
| **One-Click Script to Video** | Upload or paste `.md`, `.txt`, or `.json` scripts and trigger full automated production from the web UI. |
| **Verbatim Script Fidelity** | Narration stays faithful to the uploaded draft; optional edits are always proposal-gated rather than silent rewrites. |
| **Neural Voice & Audio Mastering** | Synthesizes speech with `en-IN-NeerjaExpressiveNeural` (`+18%`, `+5Hz`), applies warmth EQ and `AJIET` phonetic handling, mixes a sidechain-ducked music bed, and runs two-pass `-16.0 LUFS` loudness normalization. |
| **Dynamic Word-Synced Beats** | Splits narration into brisk animated beats aligned directly to real TTS `word_timings` across 6 visual templates (`hero_env`, `kinetic_callout`, `typing_terminal`, `flow_pipeline`, `split_compare`, `checklist_tick`) with no adjacent repeats. |
| **Clean, Emoji-Free Visuals** | Inline vector SVG icons matched to each theme palette, clean topbar branding without debug or corner clutter, and crisp word-by-word highlighted captions. |
| **Parallel `v4_turbo` Rendering** | Splits each episode into 3 concurrent Chromium shard workers inside a single browser instance (`~2-2.6x` faster per episode), then concatenates shards losslessly with FFmpeg. |
| **Balanced Vibe Rotation** | Rotates 6 curated visual & audio presets (`6:4` Light-to-Dark balance) so back-to-back episodes never look monotonous. |
| **Unique Environment Rotation** | Tracks least-recently-used AI environment backdrops (`data/env_usage_history.json`) across episodes and assigns distinct scenes per section. |
| **Server-Side Queue & Delivery** | Runs up to `2` simultaneous episode renders server-side (`asyncio.Semaphore(2)`), keeps mobile RAM usage minimal, tracks `0-100%` atomic progress, sends browser notifications, and offers instant/automatic MP4 download. |
| **Automated QA & Review Gates** | Verifies full FFmpeg decode, audio loudness, silence gaps, motion density, factual/provenance labeling, and enforces human approval before release. |
| **Web Dashboard for the Engine** | Upload scripts, monitor live render queues, browse exported videos, inspect QA checks, and view real SQLite-backed task telemetry (zero fabricated backfill data). |

### Visual & Audio Vibe Presets

| Preset ID | Polarity | Music Bed | Aesthetic |
| :--- | :--- | :--- | :--- |
| `obsidian_tech` | Dark | `tech_pulse` | Deep slate, cyan accent, subtle amber |
| `clean_studio` | Light | `calm_acoustic` | Porcelain white, cobalt blue, crisp contrast |
| `emerald_enterprise` | Dark | `corporate_warm` | Deep forest slate, emerald, champagne gold |
| `midnight_indigo` | Dark | `neural_ambient` | Deep indigo, violet, ice cyan |
| `warm_editorial` | Light | `editorial_soft` | Parchment linen, espresso ink, forest & terracotta |
| `cyber_teal_lab` | Dark | `upbeat_synth` | Ocean teal, luminous aqua, amber highlights |

---

## How It Works

### End-to-End Video Generation Flow

```mermaid
flowchart TD
    A["Upload or Paste Draft Script (.md / .txt / .json)"] --> B["Parse Scenes & Validate Verbatim Narration"]
    B --> C["Select Vibe Preset (Auto 6:4 Light/Dark) & Music Bed"]
    C --> D["Edge TTS Synthesis + Warmth EQ + Exact word_timings"]
    D --> E["Generate SRT & Karaoke ASS Subtitles"]
    D --> F["Dynamic Beat Planner (6 Rotating Templates, SVG Icons)"]
    G["LRU Environment Pool (env_usage_history.json)"] --> F
    F --> H["v4_turbo Headless Chromium (3 Parallel Shard Workers)"]
    H --> I["Lossless FFmpeg Shard Concatenation"]
    I --> J["Mux Audio + Sidechain-Ducked Bed + -16.0 LUFS Master"]
    E --> J
    K["Constant 10s Mascot Intro & Outro Bumpers"] --> J
    J --> L["Automated QA: Decode, Loudness, Silence & Motion Density"]
    L --> M["Human Review Gate (publication_ready: false)"]
    M --> N["Browser Notification + MP4 Download"]
```

### System Architecture

```mermaid
flowchart LR
    U["Creator (Desktop or Mobile Browser)"] -->|"Script Upload / Control"| UI["React + TypeScript + Vite (:3000)"]
    UI -->|"REST API + WebSockets"| API["FastAPI Backend (:8080)"]
    API --> ORCH["Orchestrator & Storyboard Engine"]
    ORCH --> DB[("SQLite (autonomia.db)")]
    API --> QUEUE["Parallel Render Queue (max 2 jobs)"]
    QUEUE --> PIPE["web_production_pipeline.py"]
    PIPE --> TTS["tts_engine.py + audio_bed.py"]
    PIPE --> RENDER["web_episode_renderer.mjs (3 shards)"]
    PIPE --> QA["video_qa.py + subtitle_generator.py"]
    QA --> STORE["data/projects/ & YT_VIDS/"]
    STORE -->|"HTTP Attachment Stream"| U
```

### Quality Assurance Gates

Every production run tracks five independent gates. A strong visual score cannot override a failed technical, factual, provenance, or human-approval gate.

| Gate | Checks Performed |
| :--- | :--- |
| **Technical QA** | Full FFmpeg decode, `1920x1080`, `30 fps`, H.264 `yuv420p`, AAC `48 kHz` stereo, clean PTS timeline |
| **Audio QA** | Two-pass `-16.0 LUFS` target, peak ceiling, and silence-event scanning |
| **Motion QA** | Frame-delta anti-slideshow check via `VideoQAService.measure_motion_density` |
| **Provenance QA** | Honest classification of `AI_GENERATED_IMAGE`, `CONCEPTUAL_UI_SIMULATION`, `REUSABLE_ASSET`, and `REAL_RECORDING` |
| **Human Approval Gate** | Manual review required before publishing (`publication_ready: false` by default) |

---

## Web Dashboard Preview

### Virtual Studio Overview
Live isometric view synced over WebSockets showing real-time workflow states across the video pipeline stages.

![AUTONOMIA Virtual Studio Overview](./docs/assets/hq_live.png)

### Script Upload & Render Dispatch
Control panel for uploading draft scripts, picking or auto-rotating vibes, monitoring live `0-100%` render progress, and downloading completed MP4s.

![AUTONOMIA Script Upload & Render Dispatch](./docs/assets/ceo_command.png)

### Real Telemetry & QA Metrics
SQLite-backed metrics view displaying live task counts, category filters, minimum-sample confidence rules (`10` tasks required before ranking), and honest zero-backfill telemetry.

![AUTONOMIA Telemetry Dashboard](./docs/assets/workforce_dashboard.png)

---

## Inside the Project

```text
UiPathAJIET/
|-- backend/
|   |-- app/
|   |   |-- main.py                          # FastAPI app, REST endpoints & WebSockets
|   |   |-- config.py                        # Paths, runtime configuration & directories
|   |   |-- engine/                          # Orchestrator, draft parser, storyboard & LLM provider
|   |   |-- media/
|   |   |   |-- web_production_pipeline.py   # End-to-end pipeline + max-2 parallel queue
|   |   |   |-- web_episode_renderer.mjs     # v4_turbo 3-shard Chromium renderer (SVG icons)
|   |   |   |-- episode3..12_*.mjs           # Historical episode-specific visual engines
|   |   |   |-- otto_bumpers.mjs             # Constant 10s intro & outro bumper generator
|   |   |   |-- build_otto_bumpers.py        # Bumper build driver
|   |   |   |-- bumper_utils.py              # Bumper concatenation helpers
|   |   |   |-- tts_engine.py                # Edge TTS synthesis, warmth EQ & phonetic fixes
|   |   |   |-- audio_bed.py                 # Procedural ambient synth beds & SFX mixing
|   |   |   |-- subtitle_generator.py        # SRT & karaoke ASS subtitle builder
|   |   |   |-- vibe_presets.py              # 6 visual/audio presets & atomic progress.json
|   |   |   |-- video_qa.py                  # Decode, loudness, silence & motion checks
|   |   |   |-- renderer_adapters.py         # Multi-style renderer registry
|   |   |   `-- thumbnail_generator.py       # YouTube thumbnail rendering helpers
|   |   |-- database/                        # Async SQLite models & session management
|   |   `-- agents/                          # Pipeline worker & task execution modules
|   `-- tests/                               # 109 automated pytest tests
|-- frontend/
|   |-- src/components/
|   |   |-- DraftScriptModal.tsx             # Draft upload wizard, Auto-Generate & auto-download
|   |   |-- CeoCommandCenter.tsx             # Directive dispatch & live pipeline tracker
|   |   |-- PreProductionStudio.tsx          # Script, storyboard, asset & QA gate studio
|   |   |-- MediaVault.tsx                   # Rendered media gallery & deliverables
|   |   `-- workforce/TalentDashboard.tsx    # Telemetry & task metrics view
|   `-- public/assets/vibes/                 # Preview imagery for visual vibe presets
|-- data/
|   |-- acceptance_inputs/                   # Episode scripts (EP2-EP17) & sample drafts
|   |-- bumpers/                             # Constant 10s intro & outro MP4s
|   |-- env_usage_history.json               # Cross-episode LRU backdrop rotation log
|   `-- autonomia.db                         # Local SQLite database
|-- docs/
|   `-- assets/                              # Logo, YouTube channel pic & web app screenshots
`-- YT_VIDS/                                 # Local rendered MP4 exports (gitignored)
```

---

## Quickstart

### Prerequisites
- Linux with Python `3.10+`, Node.js `18+`, and Google Chrome / Chromium
- FFmpeg (system install or bundled via `imageio-ffmpeg`)
- Network access for Edge TTS neural narration

### 1. Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd frontend
npm install
npm run build
cd ..

python3 -c "import asyncio; from backend.app.database.session import init_db; asyncio.run(init_db())"
```

### 2. Run in Development Mode
```bash
# Terminal 1 - Backend API (:8080)
.venv/bin/uvicorn backend.app.main:app --host 0.0.0.0 --port 8080

# Terminal 2 - Frontend Dev Server (:3000)
cd frontend && npm run dev -- --host 0.0.0.0 --port 3000
```

- **Desktop:** `http://localhost:3000/app/`
- **Mobile / LAN:** `http://<your-lan-ip>:3000/app/`
- **API Health:** `http://localhost:8080/api/health`

### 3. Single-Server Run
```bash
./run_autonomia.sh
```
Open `http://localhost:8080/app/`.

### 4. Generate a Video From a Draft Script
1. Open **Command Center** and click **From Draft Script**.
2. Enter the episode title, set target length, and paste or upload a `.md`, `.txt`, or `.json` script.
3. Click **One-Click Auto-Generate** to auto-rotate a balanced vibe, attach the `10 s` bumpers, render on the backend queue, track `0-100%`, receive a notification, and download the finished MP4.

---

## API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/ceo/command` | Create a production plan from a natural-language prompt |
| `POST` | `/api/projects/from-draft` | Create a project from pasted text or structured JSON |
| `POST` | `/api/projects/from-draft/upload` | Create a project from an uploaded `.md`, `.txt`, or `.json` file |
| `POST` | `/api/projects/{project_id}/script/replace-draft` | Replace script and rebuild storyboard and beats |
| `POST` | `/api/projects/{project_id}/script/improve-draft` | Generate an approval-gated script revision proposal |
| `GET` | `/api/media/vibes` | List visual/audio vibe presets and word-count target plan |
| `GET` | `/api/media/queue-status` | Live server-side render queue snapshot (`max_parallel: 2`) |
| `POST` | `/api/projects/{project_id}/start-render` | Launch `v4_turbo` render with `auto_vibe` and bumper options |
| `GET` | `/api/projects/{project_id}/progress` | Poll atomic `0-100%` stage progress and download URL |
| `GET` | `/api/projects/{project_id}/download` | Download completed 1080p MP4 as an attachment |

---

## Verification & Testing

```bash
# Backend test suite
NVIDIA_API_KEY="" .venv/bin/pytest -q

# Frontend type-check and production build
cd frontend && npx tsc --noEmit && npm run build

# Syntax check renderer
node --check backend/app/media/web_episode_renderer.mjs
```

---

## Notes & Limitations

- **Simulated UI walkthroughs:** Linux render hosts do not run native Windows UiPath Studio Desktop; interface demonstrations are tracked and labeled honestly as conceptual simulations.
- **Image pool rotation:** Fresh AI backdrop generation depends on upstream API availability; when unavailable, the renderer rotates through the verified local image library using least-recently-used ordering.
- **Mobile downloads:** Some mobile browsers block unprompted automatic downloads; the interface displays a browser notification and a persistent one-tap **Download MP4** button as a fallback.
- **Large video exports:** Final `.mp4` files inside `YT_VIDS/` are excluded from Git via `.gitignore`.

---

<div align="center">

**AUTONOMIA** &middot; **UiPath Community AJIET** &middot; *Learn. Automate. Innovate.*

</div>
