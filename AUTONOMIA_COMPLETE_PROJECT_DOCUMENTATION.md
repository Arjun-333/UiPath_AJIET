# AUTONOMIA — Complete Project Intelligence & Technical Documentation

> **Document Purpose**: Single source of truth for AI engineering assistants and human engineers onboarding onto **Project AUTONOMIA** (`UiPath Community AJIET` Autonomous AI Media Company).
> **Inspection Date**: 2026-12-22
> **Repository Root**: `/home/arjun/Desktop/UiPathAJIET` (Git branch `main`, HEAD `da11810`)
> **Verification Policy**: Every claim below is grounded in direct inspection of source code, configuration files, database models, tests, and documentation in this repository. Items requested in the audit brief that do **not** exist in this repository (e.g., `.ipynb` notebooks, Kokoro TTS, `espeak-ng` runtime usage, Phases 2.14–2.15.3, `S01`/`S02`/`S03` asset libraries, and the `UniPath` codebase) are explicitly marked as **Not Found / Could Not Be Verified**.

---

## Status Classification Key

Throughout this document, capabilities are tagged with one of the following exact statuses:
- **Implemented and verified**: Code exists, was inspected, and its behavior is corroborated by passing tests (`pytest` / `tsc`) or inspected generated artifacts.
- **Implemented but not verified**: Code exists and was inspected, but was not executed end-to-end during this audit (e.g., live NVIDIA Nemotron API calls, live Gmail SMTP delivery, live Headless Chrome video render).
- **Partially implemented**: Scaffolding, configuration, or partial logic exists, but key pieces are missing, stubbed, or mismatched.
- **Planned but not implemented**: Documented in roadmaps/specs/env examples, with no runtime implementation in source code.
- **Deprecated or abandoned**: Legacy code retained for compatibility or superseded by newer modules.
- **Not Found / Could Not Be Verified**: Referenced in the audit prompt (e.g., notebooks, Kokoro, UniPath) but absent from `/home/arjun/Desktop/UiPathAJIET`.

---

## 1. Executive Project Overview

- **What AUTONOMIA is**: **Project AUTONOMIA** is an autonomous AI media production and workforce management platform built for **UiPath Community AJIET** (Alva's Institute of Engineering & Technology), directed by **Arjun** (Founder & CEO) alongside **AURI** (Autonomous UiPath Robotic Intelligence, formerly/alternatively aliased as `ORBI`).
- **Primary purpose and intended users**:
  - **Intended users**: The human CEO (Arjun) and UiPath Community AJIET chapter leads.
  - **Purpose**: Turn natural-language executive commands (e.g., *"Create a YouTube video explaining UiPath Document Understanding"*) into multi-agent workflows that research topics, write narration scripts, render 1080p landscape videos + 9:16 vertical Reels + 1280×720 thumbnails + SRT/ASS subtitles, run deterministic QA inspection/self-repair, and stage outputs at a Level 3 CEO Approval Gate for manual upload. It also includes an **E-Certificate PDF Studio** for campus event participants and a **Workforce Intelligence** suite for monitoring and governing the AI agent roster.
- **Problems it solves**:
  1. Automates repetitive educational video creation (scripting, TTS voiceover, studio UI visuals, captions, thumbnails, vertical Shorts/Reels).
  2. Replaces ad-hoc prompting with an accountable corporate hierarchy (17 registered agents across 6 floors) with SQLite persistence, telemetry, and human-in-the-loop approval gates.
  3. Streamlines campus workshop certificate generation (Google Sheets / Excel / CSV import → Headless Chrome A4 landscape PDFs → ZIP + Gmail SMTP delivery).
- **Core capabilities**:
  - **Virtual Headquarters 2.0** (`frontend/src/components/isometric/`): 6-floor 2:1 isometric pixel-art canvas (`Floor0IsometricRoom.tsx`–`Floor5IsometricRoom.tsx`) with drag-and-drop agents, stair navigation, and legacy view fallback (`?view=legacy`).
  - **Multi-Agent Orchestrator** (`backend/app/engine/orchestrator.py`): 7-step canonical DAG pipeline with WebSocket telemetry (`/ws`).
  - **Autonomous Media Factory** (`backend/app/media/`): Headless Chrome + Pillow scene rendering, Edge Neural TTS (`tts_engine.py`), procedural ambient synth bed (`audio_bed.py`), FFmpeg sidechain ducking (`video_renderer.py`), SRT/ASS karaoke captions (`subtitle_generator.py`), and deterministic 6-dimension Video QA & auto-repair (`video_qa.py`).
  - **Workforce Intelligence** (`backend/app/workforce/`): 8-metric leaderboard, 6-state employee lifecycle machine, immutable config versioning, server-side RBAC, recruitment sandbox, deterministic advisor, and append-only audit log.
  - **E-Certificate PDF Studio** (`backend/app/certificates/`): Roster import, column mapping, Headless Chrome PDF batching, and branded Gmail SMTP delivery.
  - **Legacy Email Sender** (`uipath_email_sender/`): Standalone Streamlit bulk email campaign tool for Automate Campus Quest.
- **Current maturity and development status**:
  - `docs/autonomia/PROGRESS.md` reports **~80% Complete** on branch `main` (merged from `feature/header-canvas-redesign`).
  - Core orchestrator, 6 isometric floors, Workforce Intelligence (Phases 1–8), Media Vault, Video QA Lab, and E-Certificate Studio are **Implemented** (with 44/44 offline `pytest` tests and `tsc --noEmit` passing).
  - Several discrepancies and bugs exist (e.g., `VideoQAService.inspect_technical` expects 1280×720 while `VideoRenderer` outputs 1920×1080; `inspect_video` checks `thumbnail.jpg` while `VaishnaviDesignAgent` writes `thumbnail.png`; `requirements.txt` omits FastAPI/SQLAlchemy/media dependencies; Gemini/Ollama LLM providers are documented in `.env.example` but unimplemented in `llm_provider.py`).
- **What the project is ultimately intended to become**: An AI-powered digital enterprise and autonomous video production department with full benchmarking (Phase 6), executive BI/spend Q&A (Phase 8), production security hardening (Phase 9), and long-term integration into UniPath (external project, not present in this workspace).

---

## 2. Project Vision and Objectives

- **Original project objectives** (documented in `docs/autonomia/AUTONOMIA_PRODUCT_VISION.md`, `docs/autonomia/MASTER_SPEC.md`, `README.md`):
  - Transform AI agents from isolated prompt assistants into an interconnected, accountable corporate workforce operating inside a **Virtual Headquarters** digital twin.
  - Produce UiPath Community AJIET tutorials, YouTube masterclasses, Instagram Reels, and campus outreach campaigns while keeping the human CEO in absolute strategic control.
- **Long-term vision**:
  - **Five Pillars** (`docs/autonomia/AUTONOMIA_PRODUCT_VISION.md`):
    1. Virtual Headquarters 2.0 (Visual Digital Twin)
    2. Operations Engine (Hierarchical Execution: CEO → COO → Dept Managers → AI Employees)
    3. CEO Command Centre (Governance & Audited Q&A)
    4. Workforce Intelligence & Talent Management (8-indicator leaderboard, immutable config versioning, sandboxed recruitment)
    5. Continuous Improvement Loop (`Measure → Diagnose → Recommend → CEO Decision → Execute → Verify Impact → Repeat`)
- **Functional objectives**:
  - Natural-language CEO command intake → automated 7-task media pipeline.
  - Zero-cost/low-cost offline-capable media generation (Edge TTS + procedural audio + Headless Chrome/Pillow + FFmpeg).
  - Automated multi-inspector Video QA with up to 3 autonomous repair attempts before CEO escalation.
  - Batch E-Certificate PDF generation and email distribution.
- **Non-functional requirements**:
  - **Strict Human Authority**: Server-side RBAC (`backend/app/workforce/rbac.py`) ensuring only `Role.CEO` (`is_human=True`) can authorize hiring, promotions, retraining, suspension, termination, or Level 3 release gates.
  - **Audit Immutability**: Append-only `workforce_audit_log` with zero update/delete paths (`backend/app/workforce/audit.py`).
  - **Zero Data Fabrication**: Minimum sample size ($N \ge 10$ tasks) enforced before ranking employees (`backend/app/workforce/metrics_engine.py`).
  - **Async Non-Blocking Persistence**: SQLite WAL mode with `aiosqlite` (`backend/app/database/session.py`).
- **Design philosophy**:
  - **Visual Identity**: Black, UiPath Orange (`#fa4616`), and White UI shell (`004cbfc` commit), paired with a 32-color warm retro 2:1 isometric palette (`frontend/src/theme/isoPalette.ts`) for the Virtual HQ canvas.
  - **Offline-First Resilience**: `HeuristicLLMProvider` fallback when `NVIDIA_API_KEY` is missing/failing; Pillow fallback when Headless Chrome fails; mathematical harmonic fallback when Edge TTS fails.
- **Known constraints and limitations**:
  - **No Live External Publishing**: YouTube/Instagram upload APIs are not wired; Level 3 approval marks assets as *"Ready for Manual Upload"* (`f451bea`, `orchestrator.py#L465`).
  - **Hardcoded Paths**: `backend/app/agents/departments.py#L139` and `backend/app/media/video_renderer.py#L28` hardcode `/home/arjun/Desktop/PROJECTS/UiPathAJIET/...` instead of `BASE_DIR`/`ASSETS_DIR`.
  - **System Dependencies**: `ffmpeg` is not installed globally in PATH; the engine relies on `imageio-ffmpeg` (`0.8.1`). Headless Chrome (`/usr/bin/google-chrome`) and Node.js (`v20.20.2`) + `playwright` (`1.65.1`) are required for `.mjs` renderers.

---

## 3. Complete Repository Structure

### 3.1 Meaningful Directory Tree

```text
/home/arjun/Desktop/UiPathAJIET/
├── app.py                              # Legacy Streamlit entry point (imports uipath_email_sender.app)
├── conftest.py                         # Global pytest fixture isolating DB to temp SQLite
├── pytest.ini                          # Sets pythonpath = .
├── requirements.txt                    # Incomplete! Lists only 6 legacy Streamlit/email packages
├── run_autonomia.sh                    # Primary launch script (.venv + init_db + uvicorn :8080)
├── .env / .env.example                 # Environment variables (LLM_PROVIDER, API keys, SMTP, DB, HOST/PORT)
├── PROGRESS.md                         # Pixel-redesign branch checklist (partially superseded)
├── README.md                           # Project overview, roster, quickstart, manual setup
├── .github/workflows/ci.yml            # GitHub Actions CI (Python 3.10 pytest + Node 20 frontend build)
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI app, lifespan, WebSocket /ws, REST endpoints, static mounts
│   │   ├── config.py                   # Paths (BASE_DIR, DATA_DIR, PROJECTS_DIR), env vars, FFMPEG_PATH
│   │   ├── agents/
│   │   │   ├── base.py                 # BaseAgent lifecycle wrapper & state tracking
│   │   │   ├── departments.py          # 17 concrete agent classes across Floors 0–5
│   │   │   └── registry.py             # AgentRegistry + GLOBAL_REGISTRY singleton
│   │   ├── certificates/
│   │   │   ├── router.py               # /api/certificates/* endpoints
│   │   │   └── service.py              # Sheet/CSV/Excel import, Chrome PDF batching, Gmail SMTP delivery
│   │   ├── database/
│   │   │   ├── session.py              # Async SQLAlchemy engine (aiosqlite + WAL pragmas)
│   │   │   ├── models.py               # Core tables: projects, tasks, approvals, agent_states, company_memory, agent_messages
│   │   │   ├── workforce_models.py     # 11 Workforce Intelligence tables
│   │   │   └── migrations/runner.py    # Additive SQLite migration runner (001–004)
│   │   ├── engine/
│   │   │   ├── llm_provider.py         # NemotronLLMProvider, HeuristicLLMProvider, LLMFactory
│   │   │   └── orchestrator.py         # WorkflowOrchestrator + GLOBAL_ORCHESTRATOR singleton
│   │   ├── media/
│   │   │   ├── audio_bed.py            # Procedural Cmaj7-Am7-Fmaj7-G6 ambient synth WAV generator
│   │   │   ├── subtitle_generator.py   # SRT (wrapped) & ASS (karaoke \kf) subtitle generator
│   │   │   ├── thumbnail_generator.py  # 1280x720 YouTube thumbnail (Chrome + Pillow fallback)
│   │   │   ├── tts_engine.py           # Edge Neural TTS + harmonic sine fallback
│   │   │   ├── video_qa.py             # 5-inspector VideoQAService + autonomous_repair loop
│   │   │   ├── video_renderer.py       # 1080p master + 9:16 Reel + sidechain ducking + FFmpeg assembly
│   │   │   ├── chrome_scene_renderer.mjs     # Playwright HTML5/CSS/SVG UiPath Studio frame & demo renderer
│   │   │   ├── chrome_thumbnail_renderer.mjs # Headless Chrome 1280x720 thumbnail renderer
│   │   │   └── chrome_cert_renderer.mjs      # Playwright A4-landscape PDF certificate renderer
│   │   └── workforce/
│   │       ├── router.py               # /api/workforce/* REST endpoints
│   │       ├── rbac.py                 # Role enum, Principal, require_ceo, require_department_head_or_ceo
│   │       ├── state_machine.py        # 6-state employee lifecycle graph validation
│   │       ├── lifecycle_engine.py     # Atomic hire/promote/retrain/suspend/terminate/rollback
│   │       ├── metrics_engine.py       # 8-indicator deterministic analytics + composite score v1.0
│   │       ├── advisor.py              # Organizational findings, recommendations, impact tracking
│   │       ├── recruitment.py          # Department least-privilege policies & sandboxed test runner
│   │       ├── audit.py                # Append-only WorkforceAuditLogger
│   │       └── backfill.py             # Idempotent agent & historical telemetry backfill
│   └── tests/                          # 35 pytest tests (agents, certs/media, orchestrator, QA, workforce)
├── frontend/
│   ├── package.json                    # React 19.3.1, Vite 8.3.8, TypeScript 7.0.2, Tailwind 4.3.5, Playwright 1.65.1
│   ├── vite.config.ts / tsconfig.json
│   ├── public/assets/                  # Branding logos, AURI sprites, employee sprites, reference packs
│   ├── dist/                           # Pre-built production bundle served at /app/
│   ├── tests/smoke_tabs.mjs            # Playwright 5-tab E2E smoke test
│   └── src/
│       ├── App.tsx                     # Root SPA, WebSocket client, polling, TabErrorBoundary, lazy views
│       ├── types.ts                    # TypeScript interfaces for Agents, Projects, Workforce, Comms
│       ├── theme/isoPalette.ts         # 32-color warm retro isometric palette
│       └── components/
│           ├── Header.tsx              # Sticky ~56px header, nav tabs, search, comms, approvals, account menu
│           ├── VirtualHeadquarters.tsx # Isometric/Legacy switcher, floor tabs, zoom/pan, overlays
│           ├── CeoCommandCenter.tsx    # Natural-language command terminal, KPI cards, pipeline status
│           ├── MediaVault.tsx          # Project media browser, players, chapters, Certificate Studio trigger
│           ├── VideoQualityInspector.tsx # 6-dimension QA scorecard, defect timeline, repair & manual override
│           ├── CertificateStudioModal.tsx # 3-step E-Certificate PDF & Gmail delivery modal
│           ├── ApprovalsModal.tsx      # Level 3 CEO approval gate (approve/reject/bulk)
│           ├── WorkforceCommsCenter.tsx # Inter-agent channels & DMs
│           ├── EmployeeInspector.tsx   # Quick agent dossier drawer
│           ├── CommandPalette.tsx / ShortcutsModal.tsx / Toast.tsx
│           ├── isometric/              # Floor0–Floor5IsometricRoom.tsx, IsometricRoomBase.tsx, isoEngine.ts, useIsoAgentDrag.ts
│           └── workforce/              # WorkforceManagementView, TalentDashboard, DepartmentAnalytics, WorkforceAdvisorPanel, RecruitmentCentre, AgentProfileModal, LifecycleActionDialog, AuditLogViewer
├── docs/
│   ├── pixel-style.md                  # Pixel-art visual style guide
│   ├── autonomia/                      # MASTER_SPEC.md, PRODUCT_VISION.md, SYSTEM_ARCHITECTURE.md, MASTER_ROADMAP.md, PHASE_1_FOUNDATION_AUDIT.md, PROGRESS.md, assets/
│   └── workforce-intelligence/         # DESIGN.md, PROGRESS.md
├── uipath_email_sender/                # Legacy Streamlit bulk email campaign module
├── tests/                              # 9 pytest tests for uipath_email_sender
├── scripts/                            # Playwright floor screenshot scripts, pixel art generator, delegation demo
├── data/                               # SQLite DB (autonomia.db + WAL/SHM), projects/, certificates/
├── reports/                            # Timestamped CSV/XLSX unit test & email campaign reports + logs
├── sample_data/                        # automate_campus_quest_sample.xlsx
└── screenshots/                        # Baseline & redesign Playwright screenshots (floor0–floor5, viewports)
```

### 3.2 Entry Points, Configs, and Obsolete/Duplicate Observations
- **Primary Entry Points**:
  - `./run_autonomia.sh` → initializes SQLite + runs `uvicorn backend.app.main:app --host 0.0.0.0 --port 8080`.
  - `backend/app/main.py` → FastAPI ASGI app (`http://localhost:8080/app/`).
  - `app.py` → Legacy Streamlit entry point (`uipath_email_sender/app.py`).
- **Configuration Files**: `.env`, `.env.example`, `backend/app/config.py`, `pytest.ini`, `conftest.py`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `.github/workflows/ci.yml`.
- **Obsolete / Duplicate / Misaligned Files**:
  - `PROGRESS.md` (root) describes an older `pixel-redesign` branch (`frontend/src/game/palette.ts`, `proceduralTiles.ts`, etc.) that was **never implemented** in that structure; instead, the isometric engine was built under `frontend/src/components/isometric/` and `frontend/src/theme/isoPalette.ts` (tracked in `docs/autonomia/PROGRESS.md`).
  - `reports/` contains ~50+ historical `unit_test_campaign_*.xlsx/.csv` artifacts from `uipath_email_sender` test runs.
  - `orbi_ceo_interface` is kept solely as a backward-compatibility alias for `auri_ceo_interface` in `backend/app/agents/registry.py#L64-L65`.

---

## 4. Technology Stack and Dependencies

> **Critical Audit Finding**: Root `requirements.txt` only declares 6 packages (`streamlit>=1.36.0`, `pandas>=2.2.0`, `openpyxl>=3.1.5`, `xlrd>=2.0.1`, `python-dotenv>=1.0.1`, `pytest>=8.2.0`). The actual runtime environment (`.venv`, Python `3.10.12`) contains 100+ packages installed outside `requirements.txt`.

| Category | Technology | Exact Installed Version | Purpose & Where Used |
| :--- | :--- | :--- | :--- |
| **Language (Backend)** | Python | `3.10.12` | Backend API, orchestration, media pipeline, tests |
| **Language (Frontend)** | TypeScript / JavaScript | `7.0.2` (TS), Node `v20.20.2` | React UI, isometric canvas, Playwright `.mjs` renderers |
| **Web Framework** | FastAPI / Starlette / Uvicorn | `0.162.5` / `1.7.0` / `0.54.0` | REST API, WebSocket `/ws`, static `/app`, `/media`, `/assets` (`backend/app/main.py`) |
| **Validation / ORM** | Pydantic / SQLAlchemy / aiosqlite | `2.14.4` / `2.0.58` / `0.22.1` | Async SQLite WAL persistence & request schemas (`backend/app/database/`) |
| **HTTP Client** | httpx | `0.28.1` | Async calls to NVIDIA Nemotron API (`backend/app/engine/llm_provider.py`) |
| **Frontend UI** | React / Vite / Tailwind CSS / Lucide | `19.3.1` / `8.3.8` / `4.3.5` / `1.79.0` | SPA shell, 2D Canvas HQ, Workforce & QA dashboards (`frontend/`) |
| **Video/Audio Processing** | `imageio-ffmpeg` | `0.8.1` | Provides bundled FFmpeg binary (system `ffmpeg` is not in PATH) (`video_renderer.py`, `video_qa.py`, `tts_engine.py`) |
| **Image Processing** | Pillow (`PIL`) | `12.3.0` | Fallback scene frames, 9:16 Reel composition, fallback thumbnails, QA frame luminance stats (`video_renderer.py`, `video_qa.py`, `thumbnail_generator.py`) |
| **TTS Engine (Active)** | `edge-tts` | `7.3.1` | Microsoft Edge Neural TTS (`en-US-ChristopherNeural`) (`backend/app/media/tts_engine.py`) |
| **TTS Packages (Unused in Repo)** | `kokoro`, `misaki`, `espeakng-loader`, `phonemizer`, `torch`, `transformers`, `spacy` | `0.9.4`, `0.9.4`, `0.2.4`, `3.6.0`, `2.14.1+cpu`, `5.20.2`, `3.8.18` | Installed in `.venv` (alongside `autonomia-media-engine==1.0.0`), **not imported anywhere** in `backend/` |
| **Headless Browser** | Google Chrome + `playwright` | Chrome `148.0.7778.96`, Playwright `1.65.1` | Renders 1080p scenes, live browser demos, 1280×720 thumbnails, A4 PDF certificates (`backend/app/media/*.mjs`, `frontend/tests/smoke_tabs.mjs`) |
| **Spreadsheets & Legacy UI** | `openpyxl`, `xlrd`, `pandas`, `streamlit` | `3.1.5`, `2.0.2`, `2.3.3`, `1.65.0` | Excel/CSV roster parsing (`certificates/service.py`) & legacy email sender (`uipath_email_sender/`) |
| **Testing** | `pytest`, `pytest-asyncio` | `9.2.0`, `1.5.0` | 44 automated backend & email tests (`backend/tests/`, `tests/`) |
| **Hardware / GPU** | CPU-only (`torch==2.14.1+cpu`) | N/A | No CUDA/GPU dependency in active code; FFmpeg uses `libx264` CPU encoding |

---

## 5. Complete System Architecture

### 5.1 Actual Implemented Architecture

```mermaid
graph TB
    subgraph Client["Frontend SPA (React 19 + Vite 8 + TypeScript + 2:1 Isometric Canvas)"]
        HDR["Header.tsx (Nav / Search / Comms / Approvals)"]
        VHQ["VirtualHeadquarters.tsx (Floor0–Floor5 Isometric Rooms + Legacy)"]
        CMD["CeoCommandCenter.tsx"]
        VAULT["MediaVault.tsx + CertificateStudioModal.tsx"]
        QA_UI["VideoQualityInspector.tsx"]
        WF_UI["WorkforceManagementView.tsx"]
    end

    subgraph Server["FastAPI Backend (backend/app/main.py, Port 8080)"]
        WS["ConnectionManager (/ws)"]
        ORCH["WorkflowOrchestrator (engine/orchestrator.py)"]
        REG["AgentRegistry (17 Agents, Floors 0–5)"]
        LLM["LLMFactory (NemotronLLMProvider / HeuristicLLMProvider)"]
        MEDIA["Media Factory (video_renderer, tts_engine, audio_bed, subtitle_generator, thumbnail_generator, video_qa)"]
        CHROME["Headless Chrome .mjs (scene, thumbnail, cert PDF)"]
        WF["Workforce Suite (rbac, state_machine, lifecycle_engine, metrics_engine, advisor, recruitment, audit)"]
        CERT["Certificates Service (Google Sheet/CSV/XLSX + Gmail SMTP)"]
    end

    subgraph Storage["Persistence & Local Storage"]
        DB[("SQLite WAL (data/autonomia.db)")]
        FS[("Local Filesystem (data/projects/*, data/certificates/*)")]
    end

    subgraph External["External Services"]
        NV["NVIDIA Nemotron API (integrate.api.nvidia.com/v1)"]
        EDGE["Microsoft Edge TTS (edge-tts)"]
        GSHEET["Google Sheets CSV Export"]
        SMTP["Gmail SMTP (smtp.gmail.com)"]
    end

    CMD -->|"POST /api/ceo/command"| ORCH
    VHQ <-->|"REST + WS /ws"| Server
    QA_UI -->|"POST /api/projects/{id}/qa/*"| MEDIA
    WF_UI -->|"REST /api/workforce/*"| WF
    VAULT -->|"POST /api/certificates/*"| CERT

    ORCH --> REG
    ORCH --> LLM
    REG --> MEDIA
    MEDIA --> CHROME
    MEDIA --> EDGE
    LLM --> NV
    CERT --> CHROME
    CERT --> GSHEET
    CERT --> SMTP

    ORCH --> DB
    WF --> DB
    MEDIA --> FS
    CERT --> FS
    ORCH --> WS
    WF --> WS
```

> **Doc-vs-Code Discrepancy**: `docs/autonomia/AUTONOMIA_SYSTEM_ARCHITECTURE.md` depicts Google Gemini and OpenRouter integrations. Neither is implemented in `backend/app/engine/llm_provider.py`.

### 5.2 Data & Control Flow (CEO Command → Deliverable)
1. **Command Intake**: User submits a prompt in `CeoCommandCenter.tsx` → `POST /api/ceo/command`.
2. **Decomposition**: `WorkflowOrchestrator.create_project_from_ceo_prompt()` invokes `AURI` (`auri_ceo_interface`) and `Marcus Vance` (`coo_01`), persists 1 `ProjectModel` + 7 `TaskModel` rows with dependency links, and spawns `asyncio.create_task(self.run_project_pipeline(project_id))`.
3. **DAG Execution**: `run_project_pipeline()` polls `TaskModel` rows every `0.5s`, executes dependency-ready tasks via `agent.run(input_payload)`, records `WorkforceTaskTelemetryModel` + `WorkforceTaskEvaluationModel`, emits handoff `AgentMessageModel` rows, and broadcasts `task_started`, `task_completed`, `agent_message`, `agent_transit` over `/ws`.
4. **Quality & Release Gate**: Task 6 (`srijana_quality`) runs `VideoQAService.inspect_video()` (and `autonomous_repair()` if needed). Task 7 (`permission_level=3`) transitions to `review` and creates an `ApprovalModel` row (`publish_content`).
5. **CEO Resolution**: CEO approves/rejects in `ApprovalsModal.tsx` → `POST /api/approvals/{id}/resolve` → `resolve_approval()` marks the task `completed`/`failed`, updates `approval_wait_seconds` in telemetry, and posts a `#general` message that assets are ready in Media Vault for manual upload.

---

## 6. Detailed Module-by-Module Breakdown

### 6.1 `backend/app/main.py` & `backend/app/config.py`
- **Purpose**: FastAPI application lifecycle, static file serving (`/assets`, `/media`, `/app`), WebSocket `/ws` gateway, and core REST endpoints (`/api/ceo/command`, `/api/agents`, `/api/projects`, `/api/approvals`, `/api/messages`, `/api/projects/{id}/manifest`, `/api/projects/{id}/qa/*`, `/api/llm/nemotron/status`, `/api/health`).
- **Key Classes/Functions**: `lifespan(app)` (runs `init_db()`, `run_migrations()`, `backfill_existing_agents()`, `backfill_historical_task_telemetry()`, wires WS callbacks), `ConnectionManager`.
- **Status**: **Implemented and verified** (used by `test_orchestrator.py` and `smoke_tabs.mjs`).

### 6.2 `backend/app/engine/llm_provider.py`
- **Purpose**: Configurable LLM abstraction with token/cost tracking and offline fallback.
- **Key Classes**:
  - `NemotronLLMProvider`: Targets `https://integrate.api.nvidia.com/v1/chat/completions` with model `nvidia/nemotron-3-ultra-550b-a55b`, exponential backoff on HTTP `429`/`503` (max 3 retries, 30s timeout), and global `NEMOTRON_USAGE_STATS` tracking. Falls back to `HeuristicLLMProvider` if unconfigured or on error.
  - `HeuristicLLMProvider`: Deterministic regex/role-based JSON generator producing 6-scene ~5-minute UiPath scripts, SEO metadata, Reels hooks, and COO task breakdowns.
  - `LLMFactory`: Reads `LLM_PROVIDER` env var (`nemotron` or `heuristic`).
- **Known Problems**: `gemini` and `ollama` are listed in `config.py`/`.env.example` but not implemented in `LLMFactory.get_provider()`. Live `NemotronLLMProvider.test_connection()` hung/timed out when `NVIDIA_API_KEY` was present during this audit.
- **Status**: `HeuristicLLMProvider` is **Implemented and verified**; `NemotronLLMProvider` live API is **Implemented but not verified**; Gemini/Ollama are **Planned but not implemented**.

### 6.3 `backend/app/engine/orchestrator.py`
- **Purpose**: Multi-agent DAG execution engine (`WorkflowOrchestrator`, `GLOBAL_ORCHESTRATOR`).
- **Canonical 7-Task Pipeline**:
  1. `t1_research` → `jiya_research` (Level 1)
  2. `t2_script` → `shrinithi_script` (Level 2, depends on `t1`)
  3. `t3_render` → `darshan_director` (Level 2, depends on `t2`)
  4. `t4_thumbnail` → `vaishnavi_design` (Level 2, depends on `t2`)
  5. `t5_reel` → `shreyank_editor` (Level 2, depends on `t3`)
  6. `t6_quality_review` → `srijana_quality` (Level 2, depends on `t3`, `t4`)
  7. `t7_ceo_approval` → `darshan_director` (Level 3, depends on `t6`)
- **Known Problems**: Hardcodes `task_tokens = 950`, `cost_usd = 0.001425`, and `model_name = "nvidia/nemotron-3-ultra-550b-a55b"` in `WorkforceTaskTelemetryModel` regardless of actual LLM provider or token usage (`orchestrator.py#L254-L268`).
- **Status**: **Implemented and verified** (`test_ceo_command_orchestration`).

### 6.4 `backend/app/agents/` (`base.py`, `departments.py`, `registry.py`)
- **Purpose**: Defines `BaseAgent` and 17 concrete agent classes across 6 floors, registered in `GLOBAL_REGISTRY` (plus `orbi_ceo_interface` alias = 18 keys, 17 unique agents).
- **Roster by Floor**:
  - **Floor 0 (Executive)**: `auri_ceo_interface` (AURI), `coo_01` (Marcus Vance)
  - **Floor 1 (Media & Creative)**: `darshan_director` (Darshan), `shrinithi_script` (Shrinithi), `vaishnavi_design` (Vaishnavi), `shreyank_editor` (Shreyank)
  - **Floor 2 (Marketing & Growth)**: `ananya_marketing` (Ananya), `rohit_social` (Rohit)
  - **Floor 3 (AI Video QA Lab)**: `tarun_qa` (Tarun), `kavya_compliance` (Kavya)
  - **Floor 4 (Documentation & Campus)**: `iffah_doc` (Iffah, Level 3), `jiya_research` (Jiya, Level 1), `srijana_quality` (Srijana, Level 2)
  - **Floor 5 (Tech & Infrastructure)**: `pratham_cto` (Pratham), `mallika_tech` (Mallika), `vaibhav_devops` (Vaibhav), `faazil_sysadmin` (Faazil)
- **Known Problems**: `VaishnaviDesignAgent.execute()` hardcodes `mascot_path = Path("/home/arjun/Desktop/PROJECTS/UiPathAJIET/frontend/public/assets/branding/auri_mascot_clean.jpg")` (`departments.py#L139`), though `ThumbnailGenerator` falls back to `ASSETS_DIR` if that path does not exist.
- **Status**: **Implemented and verified** (`test_agents.py`).

### 6.5 `backend/app/database/` (`session.py`, `models.py`, `workforce_models.py`, `migrations/runner.py`)
- **Purpose**: Async SQLite WAL persistence (`data/autonomia.db`) and additive schema migrations (`001`–`004`).
- **Tables**:
  - Core (`models.py`): `projects`, `tasks`, `approvals`, `agent_states`, `company_memory`, `agent_messages`.
  - Workforce (`workforce_models.py`): `workforce_employees`, `workforce_agent_configs`, `workforce_task_telemetry`, `workforce_task_evaluations`, `workforce_recruitment_tests`, `workforce_recommendations`, `workforce_audit_log`, `model_pricing`, `workforce_organizational_findings`, `workforce_impact_tracking`, `workforce_recruitment_drafts`.
- **Status**: **Implemented and verified** (`test_workforce_data.py`).

### 6.6 `backend/app/workforce/` (`router.py`, `rbac.py`, `state_machine.py`, `lifecycle_engine.py`, `metrics_engine.py`, `advisor.py`, `recruitment.py`, `audit.py`, `backfill.py`)
- **Purpose**: Full AI HR, performance analytics, governance, and continuous improvement subsystem.
- **Key Components**:
  - `rbac.py`: `Role` (`CEO`, `DEPARTMENT_HEAD`, `VIEWER`, `AI_AGENT`), `require_ceo` rejects non-CEO/non-human principals with HTTP 403. Note: defaults to `arjun_ceo` when no auth header/query param is sent (local desktop assumption).
  - `state_machine.py`: Enforces transitions across `candidate`, `in_testing`, `active`, `in_retraining`, `suspended`, `terminated`.
  - `lifecycle_engine.py`: Atomic `execute_hire`, `execute_promotion`, retraining, reassignment, suspension, termination (typed name confirmation + soft archive), reactivation, and config rollback; handles in-flight tasks via `handle_in_flight_tasks()`.
  - `metrics_engine.py`: Computes 8 indicators with $N \ge 10$ minimum sample threshold and `COMPOSITE_WEIGHTS_V1` (`completion_rate`: 0.25, `quality_score`: 0.30, `accuracy_score`: 0.20, `efficiency_score`: 0.15, `approval_rate`: 0.10).
  - `recruitment.py`: Enforces `DEPARTMENT_POLICIES` least-privilege tool whitelists and permission caps, runs sandboxed tests (`pass_threshold` 80–85%), and stages passing candidates at Level 3 `ApprovalModel` (`workforce_deploy`).
  - `advisor.py`: Deterministic analysis (5-min cooldown unless `force=True`), verifies cited task IDs exist, stages `WorkforceRecommendationModel`, drafts recruitment specs for capability gaps, and tracks 30-day non-causal impact (`WorkforceImpactTrackingModel`).
  - `audit.py`: Strictly append-only `WorkforceAuditLogger`.
- **Status**: **Implemented and verified** (`test_workforce_data.py`, `test_workforce_lifecycle.py`, `test_workforce_recruitment.py`, `test_workforce_advisor.py`).

### 6.7 `backend/app/certificates/` (`router.py`, `service.py`)
- **Purpose**: E-Certificate PDF Studio for campus events.
- **Workflow**: Imports public Google Sheet CSV (`normalize_google_sheet_csv_url`), CSV, or `.xlsx/.xlsm` (`openpyxl`), returns column suggestions (`_detect_roster_columns`), renders A4-landscape PDFs via `chrome_cert_renderer.mjs`, bundles into `.zip`, and sends branded HTML emails with PDF attachments via `smtp.gmail.com:465` (`SMTP_SSL`).
- **Status**: Roster parsing, PDF/ZIP generation, and mocked email attachment **Implemented and verified** (`test_certificates_and_media.py`); live Gmail SMTP delivery **Implemented but not verified**.

### 6.8 `uipath_email_sender/` (Legacy Module)
- **Purpose**: Standalone Streamlit app (`app.py`) for Automate Campus Quest bulk email campaigns with Excel loading, regex email validation, HTML templates, Gmail SMTP sending, and CSV/XLSX reporting into `reports/`.
- **Status**: **Implemented and verified** (9/9 tests in `tests/`), **Deprecated/Parallel** to the main FastAPI AUTONOMIA platform.

### 6.9 `frontend/`
- **Purpose**: React 19 + TypeScript + Tailwind 4 SPA with 5 main tabs (`hq`, `command`, `vault`, `qa`, `workforce`), WebSocket live updates + 4s REST polling, and 6 isometric floor rooms (`Floor0IsometricRoom.tsx`–`Floor5IsometricRoom.tsx` built on `IsometricRoomBase.tsx` and `isoEngine.ts`).
- **Status**: **Implemented and verified** (`npx tsc --noEmit` passes with 0 errors; pre-built bundle in `frontend/dist/`).

---

## 7. AUTONOMIA Video Engine — Deep Technical Documentation

The active video engine lives in `backend/app/media/`.

### 7.1 Execution Sequence (Input to Final MP4)
1. **Initialization**: `DarshanDirectorAgent.execute()` instantiates `VideoRenderer` (`video_renderer.py`), which resolves `ffmpeg_exe` (falls back to `imageio_ffmpeg.get_ffmpeg_exe()` because `.venv/bin/ffmpeg` does not exist) and `TTSEngine(voice="en-US-ChristopherNeural")`.
2. **Script Fallback**: If `script_data.scenes` is empty, `render_project_video()` calls `HeuristicLLMProvider.generate(..., role="scriptwriter")` to produce 6 scenes.
3. **Per-Scene Audio Synthesis**: For each scene (`scene_01`..`scene_06`), `TTSEngine.synthesize_speech()` generates `data/projects/{project_id}/audio/scene_XX.wav` (24kHz mono PCM). Scene duration is set to `max(audio_duration, 4.0) + 0.45` seconds.
4. **Per-Scene Visual Keyframes & Live Demo**:
   - `render_single_scene()` prepares 3 progressive step keyframes (`activeStep` 0, 1, 2) at **1920×1080**.
   - Primary renderer: `chrome_scene_renderer.mjs` (Playwright Chromium) renders rich HTML5/CSS/SVG UiPath Studio simulations (`challenge_comparison`, `studio_ide_walkthrough`, `workflow_sequence_builder`, `variables_data_manager`, `live_execution_console`, `deployment_outro`).
   - Fallback renderer: `VideoRenderer.render_scene_frame()` draws 1280×720 Pillow frames and upscales to 1920×1080.
   - Optional PiP Demo: For `live_execution_console` (or `include_live_demo`), `_record_live_demo_with_chrome()` records a 1280×720 `.webm` Playwright browser automation clip and overlays it at `760×428` (`overlay=W-830:220:shortest=1`).
5. **Per-Scene Video Segment Encoding**:
   - FFmpeg `concat` demuxer stitches the 3 keyframes (`seg_dur = dur / 3.0`), applies `fps=30,scale=1920:1080,fade=t=in:st=0:d=0.35,fade=t=out:st={dur-0.35}:d=0.35`, overlays `showwaves` (`280×54`), overlays `orbi_working.gif` (`128×128` if present), draws an orange bottom progress bar (`drawbox` height `6px`), and pads audio (`apad=pad_dur=0.45`).
   - Encodes `scenes/scene_XX.mp4` using `libx264`, `-preset fast`, `-crf 20`, `-pix_fmt yuv420p`, `-r 30`, `aac` `192k`.
6. **Subtitles & Chapters**:
   - `SubtitleGenerator.generate_srt()` writes wrapped 2-line cues (`max_line_chars=46`).
   - `SubtitleGenerator.generate_ass()` writes 1920×1080 ASS captions (`chunk_words=4`, `font_size=42`, `margin_v=72`) and 1080×1920 Reel ASS captions (`chunk_words=3`, `font_size=54`, `margin_v=580`) with `\kf` karaoke highlighting.
   - `chapters.txt` is generated from cumulative scene durations.
7. **Master 16:9 Assembly + Sidechain Ducking**:
   - Concatenates `scenes/scene_XX.mp4` → `raw_master.mp4`, extracts `full_narration.wav` (24kHz mono).
   - `generate_ambient_bed(total_dur, ambient_wav)` synthesizes a copyright-free procedural synth pad.
   - FFmpeg `filter_complex` burns `subtitles.ass`, splits voice `[0:a]asplit=2[voice][sc]`, ducks ambient music via `[1:a][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[ducked]`, mixes `[voice][ducked]amix=inputs=2:duration=first:weights=1 0.35`, and normalizes with `loudnorm=I=-16:TP=-1.5:LRA=11`.
   - Encodes `master_16x9.mp4` (`1920×1080`, `30fps`, `libx264`, `-crf 20`, `yuv420p`, `aac 192k`, `-movflags +faststart`).
8. **Vertical 9:16 Reel Assembly**:
   - Composites a `1080×1920` Pillow frame per scene (orange header + `1000×562` 16:9 frame + topic card + CTA card + progress bar), encodes segments, concatenates, burns `reel_subtitles.ass`, applies the same sidechain-ducked ambient mix + `-16 LUFS` `loudnorm`, and outputs `reel_9x16.mp4`.
9. **Manifest & QA**: Writes `production_manifest.json`, then `SrijanaQualityAgent` runs `VideoQAService.inspect_video()`.

### 7.2 Rendering Specifications Summary
- **Resolution**: `1920×1080` (16:9 Master), `1080×1920` (9:16 Reel), `1280×720` (YouTube Thumbnail).
- **FPS**: `30 fps`.
- **Video Codec**: `libx264`, `-preset fast`, `-crf 20`, `yuv420p`, `+faststart`.
- **Audio Codec**: `aac`, `192k`, `24000 Hz` mono source narration/ambient mixed to stereo/default AAC, `-16 LUFS` (`TP=-1.5`, `LRA=11`).
- **Kokoro Integration**: **Not Found** in `backend/app/media/`. Even though `kokoro==0.9.4` is installed in `.venv`, the codebase uses `edge-tts` (`TTSEngine`).

---

## 8. Media and Asset Management

- **S01, S02, S03 Scene Assets**: **Not Found / Could Not Be Verified**. There are no `S01`/`S02`/`S03` stock media libraries in this repository.
- **Actual Asset System**:
  - **Generated Project Outputs** (`data/projects/{project_id}/`): `audio/scene_XX.wav`, `scenes/scene_XX.mp4`, `master_16x9.mp4`, `reel_9x16.mp4`, `thumbnail.png`, `subtitles.srt`, `subtitles.ass`, `chapters.txt`, `full_narration.wav`, `production_manifest.json`.
  - **Static Brand & UI Assets** (`frontend/public/assets/`):
    - `branding/`: `auri-reference.png`, `orbi-reference.png`, `auri_mascot_clean.jpg`, `uipath_community_ajiet_logo.jpg`, college/IEEE/Enigma logos, signatures (`antony_pj_signature.png`, `kanmani_signature.png`).
    - `sprites/`: `auri/` (`orbi_idle.gif`, `orbi_working.gif`, `orbi_waving_f0.png`, etc.) and `employees/` (pixel-art avatars).
    - `reference/`: Extracted isometric reference packs (`dev_company/21626.*`, `office_elements/38475.*`).
  - **Fonts**: System Ubuntu TrueType fonts (`/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf`, `Ubuntu-R.ttf`, `UbuntuMono-B.ttf`, `UbuntuMono-R.ttf`), with LiberationSans/DejaVuSans/Pillow default fallbacks.
- **How Media Is Chosen**:
  - **Scenes**: Dynamically generated per-topic via HTML5/CSS/SVG templates in `chrome_scene_renderer.mjs` mapped to 6 `visual_type` modes (`challenge_comparison`, `studio_ide_walkthrough`, `workflow_sequence_builder`, `variables_data_manager`, `live_execution_console`, `deployment_outro`), parameterized by `topic`, `title`, `chapter`, and `points`.
  - **Thumbnails**: `_extract_punchy_hook()` + `_pick_badge_and_tags()` + MD5 hash of title selecting 1 of 4 CSS gradient `VARIANTS` in `chrome_thumbnail_renderer.mjs`, always composited with the AURI mascot and AJIET logo.
  - **Dynamic Image/Video Generation (AI Diffusion/Stock B-Roll)**: **Not Implemented**. No stock media fetcher or AI image/video generator (e.g., Flux, SDXL, Runway, Pexels) is integrated.
- **Changes Needed for Unique Topic-Specific Media**: Add a Media Sourcing / Visual Production service (e.g., stock API + AI image generation + Playwright/code-capture plugins) that writes per-scene media paths into `production_manifest.json` (`visual_asset_path`) and updates `chrome_scene_renderer.mjs` / `VideoRenderer` to embed those assets instead of relying solely on CSS/SVG UI mockups.

---

## 9. AI Models and Intelligence Layer

| Model / Service | Provider | Purpose | Integration Location | Execution | Hardware / Limits | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `nvidia/nemotron-3-ultra-550b-a55b` | NVIDIA NIM (`integrate.api.nvidia.com/v1`) | COO decomposition, 6-scene scriptwriting, SEO/Reels/Email JSON | `backend/app/engine/llm_provider.py` (`NemotronLLMProvider`) | External API (`httpx`) | Requires `NVIDIA_API_KEY`; 30s timeout, 3 retries; `$0.0015/1K` est. | **Implemented but not verified** (timed out in audit) |
| `HeuristicLLMProvider` | Built-in Python | Offline 6-scene UiPath script & plan templates | `backend/app/engine/llm_provider.py` | Local CPU | Zero external deps; template-bound | **Implemented and verified** |
| `en-US-ChristopherNeural` | Microsoft Edge Neural TTS (`edge-tts`) | Scene narration synthesis | `backend/app/media/tts_engine.py` | External API | Requires internet; 30s timeout; sine fallback | **Implemented and verified** (existing WAVs + `test_edge.mp3`) |
| Google Gemini (`gemini-2.5-pro`/`flash`) | Google | Documented in `AUTONOMIA_SYSTEM_ARCHITECTURE.md` & `.env.example` | Not in `llm_provider.py` | N/A | N/A | **Planned but not implemented** |
| Ollama / OpenRouter | Local / OpenRouter | Documented in `config.py` / architecture docs | Not in `llm_provider.py` | N/A | N/A | **Planned but not implemented** |
| Kokoro (`kokoro==0.9.4`) | Local Neural TTS | Installed in `.venv` | Not imported in `backend/` | N/A | CPU PyTorch | **Not Found in codebase** |

---

## 10. Audio and Voice Architecture

- **Voice Configuration**: `TTSEngine(voice="en-US-ChristopherNeural", sample_rate=24000)` in `backend/app/media/tts_engine.py`. Runs `edge_tts.Communicate(text, self.voice)` inside a dedicated `ThreadPoolExecutor(max_workers=1)` with a fresh `asyncio.new_event_loop()` to avoid nested-loop collisions with FastAPI/Uvicorn, then converts `.mp3` → `24kHz` mono `.wav` via FFmpeg.
- **Offline Fallback**: `_fallback_local_synthesis()` generates a 150 Hz modulated harmonic sine wave (`24kHz`, 16-bit PCM) sized to `max(words / 2.3, 2.5)` seconds.
- **Background Music (`backend/app/media/audio_bed.py`)**: `generate_ambient_bed(duration_seconds, output_path, sample_rate=24000)` synthesizes a 4-chord progression (`Cmaj7 → Am7 → Fmaj7 → G6`, 8s per chord) with detuned harmonics, LFO shimmer (`0.25 Hz`), chord crossfades (`0.6s`), and global `1.5s` fade-in/out at `0.14` amplitude.
- **Side-Chain Ducking & Normalization (`backend/app/media/video_renderer.py`)**:
  - Per-scene audio is padded with `apad=pad_dur=0.45` and scene duration is `max(audio_dur, 4.0) + 0.45` to prevent abrupt tail cutoff.
  - During master and Reel assembly, FFmpeg runs:
    ```text
    [0:a]asplit=2[voice][sc];
    [1:a][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[ducked];
    [voice][ducked]amix=inputs=2:duration=first:weights=1 0.35,loudnorm=I=-16:TP=-1.5:LRA=11[aout]
    ```
- **Phase 2.15.2 Side-Chain Audio Tail Fix**: **Not Found / Could Not Be Verified**. No notebook or changelog referencing "Phase 2.15.2" exists in this repository. The tail-padding (`+0.45s` / `apad=pad_dur=0.45`) and `sidechaincompress` implementation in `video_renderer.py` are documented above as found in the active codebase.

---

## 11. Development History and Milestones

### 11.1 Prompt-Referenced Phases (2.14, 2.15, 2.15.1, 2.15.2, 2.15.3)
- **Status**: **Not Found / Could Not Be Verified**. None of these phase numbers appear in `git log`, `docs/`, `PROGRESS.md`, or source files in `/home/arjun/Desktop/UiPathAJIET`.

### 11.2 Reconstructed Repository Milestones (from `docs/autonomia/PROGRESS.md`, `docs/workforce-intelligence/PROGRESS.md`, and `git log`)
- **Legacy Foundation**: `uipath_email_sender` Streamlit campaign tool + 9 unit tests.
- **Phase 1 (Completed)**: Foundation Audit & Architecture Specs (`docs/autonomia/MASTER_SPEC.md`, `PHASE_1_FOUNDATION_AUDIT.md`, reference asset extraction).
- **Phase 2 (Completed)**: Core Organizational Engine (`WorkflowOrchestrator`, FastAPI, SQLite WAL, WebSocket `/ws`).
- **Phase 3 (Completed)**: Virtual HQ 2.0 — 6-floor 2:1 isometric pixel-art rooms (`Floor0IsometricRoom.tsx`–`Floor5IsometricRoom.tsx`), drag-and-drop agents, stair navigation, `?view=legacy` toggle.
- **Phase 4 (Completed)**: Autonomous Departments & Level 3 CEO Approval Gate + Workforce Comms Center.
- **Phase 5 (Completed — Workforce Phases 1–8)**: Relational schema (`001`–`004`), deterministic 8-metric engine, 6-state lifecycle machine, RBAC, recruitment sandbox, advisor + impact tracking, and 20 new backend tests.
- **Phase 7 (Functional ~80%)**: 1080p Headless Chrome scene renderer, Edge TTS + sidechain-ducked ambient audio, ASS karaoke captions, 9:16 Reels, Video QA Lab, high-CTR AURI thumbnails (`da11810`), and E-Certificate PDF Studio + Gmail SMTP delivery.
- **Phases 6, 8, 9**: **Pending / Not Implemented** (Agent Benchmarking, Executive BI/Q&A, Production Security Hardening).

---

## 12. Notebook and Execution History

- **Inspection Result**: **0 `.ipynb` files** exist anywhere in `/home/arjun/Desktop/UiPathAJIET`.
- Specifically, `AUTONOMIA_Video_Engine_Phase2_15_2_Sidechain_Audio_Tail_Fix.ipynb` was **not found** in the repository, so its cells, execution order, saved outputs, and validation checkpoints **could not be verified**.
- **Verified Execution Evidence in Repo**:
  - `data/projects/` contains generated outputs from `proj_02bbb199`, `proj_48b87404`, `proj_82570a93`, `proj_e0b35e0f`, `proj_e8664b97`, `test_proj_01` (with `master_16x9.mp4`, `reel_9x16.mp4`, `subtitles.ass`, `subtitles.srt`, `chapters.txt`, `thumbnail.png`, `production_manifest.json`).
  - `data/certificates/` contains generated PDF/ZIP batches (`cert_1d745019`, `cert_3d5a9921`, etc.).

---

## 13. Testing and Quality Assurance

### 13.1 Automated Test Suites
- **Backend & Email Pytest Suite** (44 tests total across 11 files, isolated via `conftest.py` to a temporary SQLite DB):
  - `backend/tests/test_agents.py` (4 tests)
  - `backend/tests/test_certificates_and_media.py` (9 tests)
  - `backend/tests/test_orchestrator.py` (1 test)
  - `backend/tests/test_video_qa_repair.py` (6 tests)
  - `backend/tests/test_workforce_advisor.py` (3 tests)
  - `backend/tests/test_workforce_data.py` (5 tests)
  - `backend/tests/test_workforce_lifecycle.py` (5 tests)
  - `backend/tests/test_workforce_recruitment.py` (2 tests)
  - `tests/test_email_template.py`, `test_email_validation.py`, `test_report_generation.py`, `test_smtp_sender.py` (9 tests)
- **Observed Run Results (2026-12-22)**:
  - `NVIDIA_API_KEY="" .venv/bin/pytest -v` → **44 passed in 4.91s**.
  - Running `.venv/bin/pytest -v` *without* clearing `NVIDIA_API_KEY` hung on `test_nemotron_provider_initialization_and_usage_tracking` attempting a live HTTPS call to `integrate.api.nvidia.com`.
- **Frontend Verification**:
  - `cd frontend && npx tsc --noEmit` → **Passed (exit code 0)** on 2026-12-22.
  - `frontend/tests/smoke_tabs.mjs`: Playwright 5-tab smoke test (`#hq`, `#command`, `#vault`, `#qa`, `#workforce`) — **Not executed** during this audit (requires running server on `:8080`).
- **13/13 Notebook Validation Results**: **Not Found / Could Not Be Verified** (no notebooks exist in repo).

### 13.2 Runtime Video QA (`backend/app/media/video_qa.py`)
- 5 deterministic inspectors (`inspect_technical`, `inspect_visuals`, `inspect_audio`, `inspect_subtitles`, `inspect_story`) + branding check.
- Weighted score: Visual 25% + Audio 20% + Story 20% + Subtitle 15% + Technical 10% + Branding 10%. Pass threshold: `>= 80.0` AND `critical_defects_count == 0`.
- `autonomous_repair()` re-renders only defective scenes and re-assembles up to 3 attempts before escalating (`failed_escalated_to_ceo`).

---

## 14. Errors, Bugs and Technical Blockers

| Issue / Symptom | Affected Module | Root Cause | Status | Recommended Investigation / Fix |
| :--- | :--- | :--- | :--- | :--- |
| **1080p videos always fail Technical Resolution check (-20 pts)** | `backend/app/media/video_qa.py#L185` | `inspect_technical()` checks for `1280×720` (`720×1280` vertical), while `VideoRenderer` outputs `1920×1080` (`1080×1920`). | **Verified Bug** | Update `expected_w, expected_h` to `(1920, 1080)` / `(1080, 1920)` (or accept both HD & FHD). |
| **Thumbnail check always fails (-25 pts)** | `backend/app/media/video_qa.py#L521` | `inspect_video()` checks `(project_dir / "thumbnail.jpg").exists()`, whereas `VaishnaviDesignAgent` writes `thumbnail.png`. | **Verified Bug** | Check for `thumbnail.png` or `thumbnail.jpg`. |
| **Hardcoded `/home/arjun/Desktop/PROJECTS/UiPathAJIET/` paths** | `backend/app/agents/departments.py#L139`, `backend/app/media/video_renderer.py#L28` | Legacy path from `PROJECTS/` directory; breaks portability. | **Verified Bug** | Replace with `ASSETS_DIR / ...` from `backend/app/config.py`. |
| **Incomplete `requirements.txt` breaks CI** | `requirements.txt`, `.github/workflows/ci.yml` | Only lists 6 packages; missing `fastapi`, `uvicorn`, `sqlalchemy`, `aiosqlite`, `edge-tts`, `pillow`, `imageio-ffmpeg`, `httpx`. | **Verified Blocker** | Export/curate full `requirements.txt` from `.venv` for backend + media + tests. |
| **Hardcoded telemetry tokens & model name** | `backend/app/engine/orchestrator.py#L254-L268` | Logs `task_tokens = 950` and `nemotron-3-ultra` even when `HeuristicLLMProvider` runs. | **Verified Bug** | Propagate actual provider name and token counts from `LLMProvider`. |
| **System `ffmpeg` missing from PATH** | Host environment / `backend/app/config.py#L39` | `FFMPEG_PATH` points to `.venv/bin/ffmpeg` (absent); relies on `imageio_ffmpeg` fallback. | **Mitigated** | Document `imageio_ffmpeg` dependency or install system `ffmpeg`. |
| **Nemotron live test hangs if `NVIDIA_API_KEY` is set** | `backend/tests/test_video_qa_repair.py#L93` | `test_connection()` / `generate()` hits live `integrate.api.nvidia.com` without mocking. | **Verified Issue** | Mock `httpx.AsyncClient` in unit tests so `pytest` is 100% deterministic offline. |
| **Kokoro / `espeak-ng` issues** | N/A | Kokoro and `espeak-ng` are not used in `backend/` (Edge TTS is used instead). | **Not Applicable / Not Found** | Confirm whether Kokoro is still desired or permanently replaced by Edge TTS. |

---

## 15. Environment and Deployment

- **OS**: Linux (tested on Ubuntu/Debian-based Linux with `/usr/bin/google-chrome` `148.0.7778.96`, Node `v20.20.2`).
- **Python**: `3.10.12` in `.venv/` (note: `.venv` site-packages path references `/home/arjun/Desktop/PROJECTS/UiPathAJIET/.venv/lib/python3.10/site-packages`).
- **Environment Variables** (`.env.example`, `backend/app/config.py`):
  - `LLM_PROVIDER` (`heuristic` | `nemotron`; `gemini`/`ollama` unimplemented)
  - `GEMINI_API_KEY`, `NVIDIA_API_KEY`, `OLLAMA_ENDPOINT`
  - `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`
  - `DATABASE_URL`, `SYNC_DATABASE_URL` (default `data/autonomia.db`)
  - `YOUTUBE_CLIENT_SECRETS_FILE`
  - `HOST` (`0.0.0.0`), `PORT` (`8080`)
- **Launch Commands** (`run_autonomia.sh`, `README.md`):
  - Production single-server: `./run_autonomia.sh` (runs `init_db()` then `uvicorn backend.app.main:app --host 0.0.0.0 --port 8080`, serving UI at `http://localhost:8080/app/`).
  - Frontend build: `cd frontend && npm install && npm run build`.
  - Dev hot-reload: `uvicorn backend.app.main:app --host 0.0.0.0 --port 8080 --reload` + `cd frontend && npm run dev`.
  - Tests: `source .venv/bin/activate && pytest -v` (use `NVIDIA_API_KEY=""` for offline run).

---

## 16. Existing Interfaces and User Interaction

- **Web UI (`http://localhost:8080/app/`)**:
  - **Virtual HQ (`#hq`)**: 6-floor 2:1 isometric canvas with floor switcher, zoom/pan, drag-and-drop agents, click-to-inspect (`EmployeeInspector.tsx`), and `?view=legacy` fallback.
  - **CEO Command (`#command`)**: Natural-language directive input, quick presets, KPI cards, collapsible pipeline cards.
  - **Media Vault (`#vault`)**: 16:9 video player, 9:16 Reel player, thumbnail preview, chapters copy, SRT/ASS downloads, and **E-Certificate PDF Studio** modal.
  - **Video QA (`#qa`)**: 6-dimension scorecard, scrubbable video player, defect list, autonomous repair button, and manual scene correction form.
  - **Workforce (`#workforce`)**: Leaderboard, Department Analytics, Workforce Advisor, Recruitment Centre, Audit Log Viewer.
  - **Modals & Shortcuts**: `ApprovalsModal.tsx` (bulk/single approve/reject), `WorkforceCommsCenter.tsx`, `CommandPalette.tsx` (`Ctrl/Cmd+K`), `ShortcutsModal.tsx`, `Toast.tsx`.
- **REST & WebSocket APIs**: Full FastAPI REST surface + `/ws` real-time event stream.
- **CLI / Legacy UI**: `run_autonomia.sh` (server launcher) and `app.py` (Streamlit email sender).
- **Missing UI/Interaction**: Pre-production script/storyboard approval UI, style/voice selector UI, and real-time per-frame render progress bars.

---

## 17. UniPath Integration Readiness

> **Inspection Note**: The **UniPath** codebase is **not present** in `/home/arjun/Desktop/UiPathAJIET` (or `/home/arjun/Desktop/`). Therefore, UniPath's internal architecture, contracts, and implementation **could not be inspected**.

Evaluation of **AUTONOMIA** as an integration target:
- **API & Service Independence**: **Yes** — AUTONOMIA runs as a standalone FastAPI ASGI service (`backend/app/main.py`) with CORS enabled (`allow_origins=["*"]`), REST endpoints (`/api/*`), static media serving (`/media/*`), and WebSocket telemetry (`/ws`).
- **Callable Contracts**:
  - Trigger production: `POST /api/ceo/command` (`{"command": "..."}` → `{"project_id", "title", "status", "tasks_count"}`).
  - Poll status/outputs: `GET /api/projects`, `GET /api/projects/{id}/manifest`, `POST /api/projects/{id}/qa/inspect`, `POST /api/projects/{id}/qa/repair`.
  - Certificates: `POST /api/certificates/import-sheet`, `/import-csv`, `/generate`, `/send-emails`, `GET /api/certificates/file/{batch_id}/{filename}`.
- **Job Execution & Background Processing**: Uses in-process `asyncio.create_task()` (`WorkflowOrchestrator.run_project_pipeline`) without a persistent distributed broker (Redis/Celery). Server restarts interrupt in-flight tasks (mitigated only by `/api/projects/cleanup`).
- **Storage & Auth Conflicts**:
  - Local filesystem (`data/projects/`, `data/certificates/`) and single-file SQLite (`data/autonomia.db`) limit horizontal scaling.
  - `rbac.py` defaults unauthenticated requests to `arjun_ceo` (`Role.CEO`), which **must** be hardened before multi-user/external service integration.

---

## 18. Proposed Future Architecture

> **Status**: **PROPOSED** (Not yet implemented in `/home/arjun/Desktop/UiPathAJIET`).

To evolve AUTONOMIA into a full AI-powered video production department:
1. **Proposed Production Workflow**:
   1. User submits topic → **Video Director Agent** researches & proposes a production brief (topic, audience, structure, duration).
   2. User approves brief and selects **style & voice**.
   3. **Research Agent** gathers verified facts/refs → **Scriptwriter Agent** drafts narration (with user approval gate) → **Storyboard Agent** generates scene-by-scene plan (with user approval gate).
   4. **Visual Production Agent** generates/sources unique topic-specific media per scene → **Voice Agent** synthesizes narration → **Rendering Engine** composes MP4/Reels/captions → **Quality Assurance Agent** validates → User receives final video.
2. **Proposed Infrastructure Additions**:
   - **Pre-Production Approval Gates**: Extend `ApprovalModel.action_type` to support `approve_brief`, `approve_script`, and `approve_storyboard` before `darshan_director` renders.
   - **Persistent Job Manager**: Replace raw `asyncio.create_task` with a resumable DB-backed job queue so interrupted renders can resume cleanly.
   - **Rich Media Manifest (`production_manifest.json` v2)**: Add `style_preset`, `voice_id`, `topic_brief`, and per-scene `visual_asset_source` / `visual_asset_path` / `scene_version`.
   - **Unified Production API**: Versioned `/api/v1/productions/*` endpoints suitable for UniPath integration with explicit API-key/JWT auth.

---

## 19. Gap Analysis

| Capability | Current Status | Missing Work | Priority |
| :--- | :--- | :--- | :--- |
| **Dynamic media generation** | **Planned / Not Implemented** | Integrate image/video generation or stock media APIs; currently uses HTML5/CSS/SVG mockups + Pillow. | **High** |
| **Topic-specific asset selection** | **Partially Implemented** | `chrome_scene_renderer.mjs` injects topic text/steps into 6 fixed UI templates; no external topic-specific imagery/B-roll. | **High** |
| **Video planning** | **Partially Implemented** | `coo_01` runs fixed 7-task DAG without interactive brief/audience/duration planning. | **Medium** |
| **Script approval** | **Planned / Not Implemented** | `shrinithi_script` (Level 2) passes directly to `darshan_director` without a CEO/user gate. | **High** |
| **Storyboard generation** | **Planned / Not Implemented** | Scriptwriter outputs scenes directly; no dedicated Storyboard Agent or user review step. | **Medium** |
| **Style selection** | **Planned / Not Implemented** | Video style is hardcoded in `chrome_scene_renderer.mjs`; thumbnail uses MD5 hash across 4 CSS variants. | **Medium** |
| **Voice selection** | **Partially Implemented** | `TTSEngine` accepts `voice` param, but `VideoRenderer` hardcodes `en-US-ChristopherNeural`. | **Medium** |
| **Scene-level regeneration** | **Implemented and Verified** | `render_single_scene()` + `/api/projects/{id}/qa/manual_correction` + `autonomous_repair()` work; needs UI polish for custom asset upload/regen. | **Low** |
| **Production API** | **Partially Implemented** | `/api/ceo/command` & `/api/projects/*` exist; lacks versioned `/api/v1/productions` contract & strict auth. | **High** |
| **Job management** | **Partially Implemented** | `asyncio.create_task` in `orchestrator.py`; no persistent worker queue or crash recovery. | **High** |
| **UniPath integration** | **Not Found / Unverified** | UniPath repo not present; requires auth hardening, storage abstraction, and webhook/callback support. | **Medium** |
| **Final release validation** | **Partially Implemented (Buggy)** | `VideoQAService` runs 6 checks, but has `1280×720` vs `1920×1080` and `thumbnail.jpg` vs `thumbnail.png` bugs. | **Critical** |

---

## 20. Current Project Status

- **Last verified working state**: Git commit `da11810` on `main`.
- **Last verified execution**:
  - `NVIDIA_API_KEY="" .venv/bin/pytest -v` → **44/44 tests passed** (2026-12-22).
  - `cd frontend && npx tsc --noEmit` → **0 TypeScript errors** (2026-12-22).
- **Completed features**: FastAPI + SQLite WAL backend, 17-agent registry, 7-task orchestrator, 6-floor 2:1 isometric Virtual HQ, Workforce Intelligence (Phases 1–8), 1080p Chrome/FFmpeg video + 9:16 Reel + Edge TTS + sidechain-ducked ambient audio + ASS/SRT captions + thumbnails, E-Certificate PDF Studio + Gmail SMTP, legacy email sender.
- **Incomplete / Broken features**: `VideoQAService` resolution/thumbnail mismatches, `requirements.txt` missing backend/media deps, Gemini/Ollama providers unimplemented, hardcoded `/home/arjun/Desktop/PROJECTS/...` paths, mocked telemetry token counts, unauthenticated RBAC default to CEO.
- **Release readiness**: **Internal / Demo Ready (Local Desktop)**; **Not Production-Ready** for multi-tenant or external service deployment until QA bugs, `requirements.txt`, and RBAC defaults are fixed.
- **Exact next development milestone**: **Fix Critical QA & Packaging Bugs (Hotfix)** followed by **Phase 6 (Agent Benchmarking)** or **Interactive Pre-Production Gates**.

---

## 21. Recommended Development Roadmap

| Phase | Objective | Required Implementation | Dependencies | Acceptance Criteria | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Phase 7.1 (Hotfix)** | Fix Video QA & Portability Bugs | Fix `1920×1080` & `thumbnail.png` in `video_qa.py`; replace `PROJECTS/` hardcoded paths with `ASSETS_DIR`; mock `httpx` in `test_nemotron_provider_*`; sync `requirements.txt`. | None | `pytest -v` passes 44/44 offline & online; `inspect_video()` scores `>= 80` on valid 1080p renders. | **P0 (Critical)** |
| **Phase 7.2** | Pre-Production Gates & Voice/Style Config | Add `voice` & `style` options to `/api/ceo/command` & UI; add Level 3 `approve_script` / `approve_storyboard` gates; wire real LLM token counts to `WorkforceTaskTelemetryModel`. | Phase 7.1 | User can select voice/style and approve script before rendering; telemetry reflects actual tokens. | **P1 (High)** |
| **Phase 7.3** | Dynamic Topic-Specific Media Sourcing | Add Visual Production service (stock/AI image or code-snippet capture) and embed per-scene assets into `chrome_scene_renderer.mjs`. | Phase 7.2 | Each scene in a video uses unique topic-relevant visuals rather than identical CSS layouts. | **P1 (High)** |
| **Phase 6** | Agent Benchmarking & Model Evaluation | Implement Gemini/OpenRouter providers in `llm_provider.py`; add head-to-head cost/speed/quality benchmark runner. | Phase 7.1 | Normalized benchmark comparison across Nemotron, Gemini, and Heuristic modes. | **P2 (Medium)** |
| **Phase 8** | Executive BI & Audited Q&A | Implement read-only parameterized SQLite Q&A engine for CEO spend & ROI analytics. | Phase 6 | CEO Q&A answers cite real DB record IDs with zero hallucinated metrics. | **P2 (Medium)** |
| **Phase 9** | Production Hardening & UniPath Readiness | Remove default `arjun_ceo` RBAC fallback when auth is missing; add persistent job queue + webhook callbacks; run `smoke_tabs.mjs` in CI. | Phases 7.2, 8 | Unauthenticated requests to `/api/workforce/*` return 401/403; jobs survive server restart. | **P1 (High)** |

---

## 22. Instructions for the Next AI Engineering Assistant

1. **What AUTONOMIA is**: A FastAPI + SQLite + React/TypeScript autonomous AI media studio and workforce management platform for UiPath Community AJIET (`backend/`, `frontend/`, `uipath_email_sender/`).
2. **What is already built (Do NOT rewrite)**:
   - `backend/app/workforce/*` (Phases 1–8 complete, 15+ passing tests).
   - `backend/app/database/*` (WAL SQLite + additive migration runner `001`–`004`).
   - `backend/app/certificates/*` (Google Sheet/CSV/Excel import + Chrome A4 PDFs + Gmail SMTP).
   - `frontend/src/components/isometric/*` (all 6 isometric floors + `isoEngine.ts`).
   - `backend/app/media/tts_engine.py`, `audio_bed.py`, `subtitle_generator.py`, `thumbnail_generator.py`.
3. **Inspect before coding**:
   - Read `backend/app/media/video_qa.py` (`#L185`, `#L521`), `backend/app/media/video_renderer.py` (`#L28`), `backend/app/agents/departments.py` (`#L139`), and `backend/app/engine/orchestrator.py` (`#L254`) before touching the media pipeline.
   - Check `conftest.py` so you understand how `pytest` isolates `data/autonomia.db`.
4. **What to implement next**: Start with **Phase 7.1 (Hotfix)**—fix the `1280×720` vs `1920×1080` and `thumbnail.jpg` vs `thumbnail.png` bugs in `video_qa.py`, fix hardcoded `PROJECTS/` paths, update `requirements.txt`, and mock network calls in `test_video_qa_repair.py`.
5. **Architectural constraints & backward compatibility**:
   - **Never** bypass `require_ceo` (`rbac.py`) or add update/delete paths to `WorkforceAuditLogger` (`audit.py`).
   - **Never** remove `?view=legacy` compatibility in `VirtualHeadquarters.tsx`.
   - **Always** preserve `orbi_ceo_interface` alias in `registry.py` unless migrating all historical DB rows.
   - **Testing expectations**: Run `NVIDIA_API_KEY="" .venv/bin/pytest -v` (44 tests) and `cd frontend && npx tsc --noEmit` after every change; keep `data/autonomia.db` untouched during tests.
