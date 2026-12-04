# Project AUTONOMIA — Complete Codebase & Architecture Guide

**AUTONOMIA** is an AI-powered autonomous digital media organization and virtual headquarters built for **UiPath Community AJIET**, directed by **Arjun R (CEO / UiPath SDC)** and **AURI (Executive AI Interface)**.

---

## 1. High-Level Architecture & Data Flow

```text
React 18 + TypeScript + Vite (frontend/)
   ├── REST (/api/*) & WebSocket (/ws)
   ▼
FastAPI + Uvicorn (backend/app/main.py)
   ├── Orchestrator (backend/app/engine/orchestrator.py)
   │     ├── Dispatches 7-step pipelines across 18 AI agents
   │     ├── Calls Media Engine (FFmpeg, Chrome, Edge TTS, Subtitles, Video QA)
   │     └── Pushes real-time events over /ws (mascot_update, task_started, approval_requested, etc.)
   ├── Workforce Intelligence (backend/app/workforce/)
   │     └── Telemetry, composite scoring, 6-state lifecycle, RBAC, recruitment sandbox, advisor
   ├── E-Certificate Studio (backend/app/certificates/)
   │     └── Headless Chrome A4-Landscape PDFs + ZIP + Gmail SMTP delivery
   └── SQLite + SQLAlchemy Async (data/autonomia.db)
```

---

## 2. Root & Configuration Files

| File | Purpose |
| :--- | :--- |
| `run_autonomia.sh` | One-command launcher: checks DB/assets and starts Uvicorn on `0.0.0.0:8080` serving `/app/` and `/api/*`. |
| `.env` / `.env.example` | Environment config (`LLM_PROVIDER`, `GEMINI_API_KEY`, `NVIDIA_API_KEY`, `OLLAMA_ENDPOINT`, `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`, `HOST`, `PORT`). `.env` is gitignored. |
| `requirements.txt` | Python dependencies (FastAPI, SQLAlchemy, aiosqlite, Pillow, Edge TTS, pytest, etc.). |
| `pytest.ini` | Sets `pythonpath = .` for pytest discovery. |
| `conftest.py` | Isolates every `pytest` run to a temporary SQLite DB in `/tmp` so `data/autonomia.db` is never polluted by test rows. |
| `.github/workflows/ci.yml` | GitHub Actions CI: runs `pytest -v`, `npx tsc --noEmit`, and `npm run build` on push/PR. |
| `app.py` | Legacy/standalone entry helper for email/campus quest workflows. |
| `README.md` | Quickstart, roster overview, and manual setup instructions. |

---

## 3. Backend (`backend/app/`)

### Core Server & Config
| File | What It Contains |
| :--- | :--- |
| `backend/app/config.py` | Central paths (`BASE_DIR`, `DATA_DIR`, `PROJECTS_DIR`, `ASSETS_DIR`), `DATABASE_URL`, `LLM_PROVIDER`, `FFMPEG_PATH`, `HOST`, `PORT`. |
| `backend/app/main.py` | FastAPI app, `lifespan` startup (DB init, migrations, backfill, agent registration), REST endpoints (`/api/ceo/command`, `/api/agents`, `/api/projects`, `/api/approvals`, `/api/messages`, `/api/projects/{id}/qa/*`, `/api/health`, `/api/system/health`), `/ws` WebSocket hub, and static mounts (`/app`, `/media`, `/assets`). |

### Agents (`backend/app/agents/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/agents/base.py` | `BaseAgent` abstract class defining agent metadata (`agent_id`, `name`, `department`, `floor`, `role`, `permission_level`, `avatar_file`), status tracking, and `execute()`. |
| `backend/app/agents/departments.py` | Concrete implementations of all **18** agents across Floors 0–5 (Arjun CEO, AURI, Marcus Vance COO, Darshan, Shrinithi, Vaishnavi, Shreyank, Ananya, Rohit, Tarun, Kavya, Iffah, Jiya, Srijana, Pratham, Mallika, Vaibhav, Faazil). |
| `backend/app/agents/registry.py` | `GLOBAL_REGISTRY` storing active agents, floor lookups, and roster summary stats. |

### Orchestration & LLM (`backend/app/engine/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/engine/orchestrator.py` | `GLOBAL_ORCHESTRATOR`: decomposes CEO natural-language commands into 7-step production pipelines, runs agent tasks sequentially/parallel, logs workforce telemetry, enforces the Quality Release Gate, and creates Level 3 approvals (`"Release Gate: Ready for Manual Upload"`). |
| `backend/app/engine/llm_provider.py` | Pluggable `LLMFactory` supporting `heuristic`, `gemini`, `nemotron` (NVIDIA Nemotron 3 Ultra), and `ollama`, plus token/cost usage tracking. |

### Database (`backend/app/database/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/database/session.py` | Async SQLAlchemy engine (`aiosqlite`), `AsyncSessionLocal`, `Base`, and `init_db()`. |
| `backend/app/database/models.py` | Core ORM models: `ProjectModel`, `TaskModel`, `ApprovalModel`, `AgentStateModel`, `AgentMessageModel`, `CompanyMemoryModel`. |
| `backend/app/database/workforce_models.py` | Workforce Intelligence ORM models: `WorkforceEmployeeModel`, `WorkforceAgentConfigModel`, `WorkforceTaskTelemetryModel`, `WorkforceTaskEvaluationModel`, `WorkforceRecruitmentTestModel`, `WorkforceRecommendationModel`, `WorkforceOrganizationalFindingModel`, `WorkforceImpactTrackingModel`, `WorkforceRecruitmentDraftModel`, `WorkforceAuditLogModel`, `ModelPricingModel`. |
| `backend/app/database/migrations/runner.py` | Idempotent, versioned SQLite migration runner tracked via `schema_migrations`. |

### Media Production & QA Pipeline (`backend/app/media/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/media/video_renderer.py` | Native FFmpeg compositor rendering `16:9` 1080p YouTube masters (`master_16x9.mp4`), `9:16` vertical Shorts/Reels (`reel_9x16.mp4`), and `chapters.txt`. |
| `backend/app/media/chrome_scene_renderer.mjs` | Headless Chrome HTML→PNG slide/scene renderer used by the video pipeline for crisp vector visuals. |
| `backend/app/media/thumbnail_generator.py` | `ThumbnailGenerator`: distills verbose prompts into punchy 3–5 word hooks, picks category badges (`YT SHORT`, `MASTERCLASS`, `WEEKLY REPORT`, `AI + RPA`, `EXPLAINER`) and color variants, and renders `1280×720` thumbnails (with Pillow TTF fallback). |
| `backend/app/media/chrome_thumbnail_renderer.mjs` | Headless Chrome `1280×720` thumbnail renderer using UiPath Black/Orange branding and the clean `auri_mascot_clean.jpg` cutout. |
| `backend/app/media/subtitle_generator.py` | Generates `.srt` and `.ass` karaoke/burned captions with `_wrap_cue_chunks()` (safe 2-line cues ≤46 chars/line, non-overlapping timestamps). |
| `backend/app/media/tts_engine.py` | Neural voiceover synthesis (Edge TTS with harmonic fallback). |
| `backend/app/media/audio_bed.py` | Generates ducked ambient synth background audio mixed under voiceovers. |
| `backend/app/media/video_qa.py` | Deterministic video quality inspector & repair loop (checks audio/video sync, resolution, subtitle margins, black frames, and repairs defects). |
| `backend/app/media/chrome_cert_renderer.mjs` | Headless Chrome A4-Landscape certificate PDF renderer (`Kanmani` & `Dr. Antony P J` signatures, AJIET/IEEE/UiPath logos). |

### E-Certificate Studio (`backend/app/certificates/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/certificates/router.py` | REST endpoints under `/api/certificates`: CSV/Google Sheet parsing, batch PDF generation, file/ZIP download, and batch email dispatch. |
| `backend/app/certificates/service.py` | `generate_certificates_batch()` and `send_certificates_email_batch()` (builds branded HTML + plain-text emails with LinkedIn/Instagram/YouTube links and attaches each participant's PDF via Gmail SMTP). |

### Workforce Intelligence (`backend/app/workforce/`)
| File | What It Contains |
| :--- | :--- |
| `backend/app/workforce/router.py` | REST APIs under `/api/workforce`: leaderboard, department breakdown, employee dossiers, lifecycle actions, recruitment sandbox, advisor, and audit logs. |
| `backend/app/workforce/metrics_engine.py` | Computes 8 deterministic KPIs, enforces the 10-task minimum sample rule, and calculates Composite Score v1.0. |
| `backend/app/workforce/state_machine.py` | Strict 6-state lifecycle transitions (`candidate`, `in_testing`, `active`, `in_retraining`, `suspended`, `terminated`). |
| `backend/app/workforce/lifecycle_engine.py` | Atomic promote, retrain, reassign, suspend, terminate, reactivate, and config rollback operations. |
| `backend/app/workforce/rbac.py` | Server-side RBAC guard ensuring only human CEO (`arjun_ceo`) can authorize lifecycle changes (HTTP 403 otherwise). |
| `backend/app/workforce/audit.py` | Append-only forensic audit logger (`workforce_audit_log`). |
| `backend/app/workforce/backfill.py` | Idempotent startup backfill registering canonical employees with Config v1. |
| `backend/app/workforce/recruitment.py` | Sandboxed candidate testing and ≥80% score deployment gate routed through CEO Approvals. |
| `backend/app/workforce/advisor.py` | Organizational bottleneck/gap detector, recommendation generator, and non-causal impact tracker. |

---

## 4. Campus Email Campaign Package (`uipath_email_sender/`)

| File | What It Contains |
| :--- | :--- |
| `uipath_email_sender/config.py` | SMTP server/port settings and constants. |
| `uipath_email_sender/smtp_sender.py` | Gmail SMTP credential loader (`GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`) and sender helper. |
| `uipath_email_sender/email_template.py` | HTML/text email builder for Automate Campus Quest outreach. |
| `uipath_email_sender/email_validator.py` | Syntax/domain email validation. |
| `uipath_email_sender/excel_handler.py` | Reads student rosters from `.xlsx` / `.csv`. |
| `uipath_email_sender/report_generator.py` | Exports campaign delivery logs to `.csv` and `.xlsx` in `reports/`. |

---

## 5. Frontend (`frontend/src/`)

### App Shell, Theme & Global UX
| File | What It Contains |
| :--- | :--- |
| `frontend/src/main.tsx` | React entry point mounting `<App />`. |
| `frontend/src/App.tsx` | Root state, WebSocket client (`/ws`), REST polling, `?project=` & `#tab` URL sync, `TabErrorBoundary` (auto-reloads stale chunks), `ToastProvider`, and global shortcuts (`Ctrl+K`, `?`, `0–5`). |
| `frontend/src/types.ts` | Shared TypeScript interfaces (`Agent`, `Project`, `Approval`, `AgentMessage`, `LeaderboardItem`, etc.). |
| `frontend/src/index.css` | Tailwind CSS setup, Black/Orange/White theme styles, and `toast-in` animation. |
| `frontend/src/theme/isoPalette.ts` | 32-color warm isometric pixel-art palette for the 6-floor virtual office. |
| `frontend/src/components/Header.tsx` | Top navigation bar (Virtual HQ, CEO Command, Media Vault, Video QA, Workforce, `Ctrl+K` Search, Comms badge, Approvals button, View Mode toggle). |
| `frontend/src/components/CommandPalette.tsx` | `Ctrl+K` global search across pages, projects (`?project=` switch), Approvals/Comms actions, floors, and AI agents. |
| `frontend/src/components/ShortcutsModal.tsx` | `?` keyboard shortcuts cheat-sheet overlay. |
| `frontend/src/components/Toast.tsx` | `ToastProvider` + bottom-right notification stack wired to live WebSocket events. |

### Main Workspace Views & Modals
| File | What It Contains |
| :--- | :--- |
| `frontend/src/components/VirtualHeadquarters.tsx` | 6-floor HQ container: zoom/pan controls, floor elevator (`F0–F5`), pacing modes (`Calm`, `Active`, `Break`, `Paused`), screen-space agent name pills, hover cards, and 4-second live speech bubbles on incoming messages. |
| `frontend/src/components/CeoCommandCenter.tsx` | CEO Arjun & AURI command center: 4 KPI cards, natural-language instruction dispatch, 3 quick presets, pipeline filter & step cards, empty-state illustration. |
| `frontend/src/components/MediaVault.tsx` | Horizontal scrollable **Production Gallery** strip, 16:9 Master & 9:16 Reel video players, `.SRT`/`.ASS`/MP4 downloads, YouTube chapters copy, thumbnail preview, and E-Certificate Studio launcher. |
| `frontend/src/components/CertificateStudioModal.tsx` | E-Certificate PDF Studio: Google Sheet / CSV / manual student entry, live layout preview, batch PDF/ZIP generation, and one-click Gmail delivery. |
| `frontend/src/components/VideoQualityInspector.tsx` | Video QA Lab: compact 2×3 quality scorecard, top-3 defects with "Show all" toggle, auto-repair trigger, and collapsible manual correction form. |
| `frontend/src/components/ApprovalsModal.tsx` | Level 3 CEO Approval Gate: category filters (`all`, `publish`, `workforce`, `advisor`), search, per-item & bulk Approve/Reject (`"Approve for Upload"`). |
| `frontend/src/components/WorkforceCommsCenter.tsx` | Real-time inter-agent message log (deduplicated), direct dispatch composer, and inter-floor transit trigger. |
| `frontend/src/components/EmployeeInspector.tsx` | Agent dossier drawer showing sprite, role, skills, tools, status, and live activity. |

### Isometric Canvas Engine (`frontend/src/components/isometric/`)
| File | What It Contains |
| :--- | :--- |
| `isoEngine.ts` | Isometric projection (`toScreen`, `screenToGrid`), depth-sorted render queue, walls/floors, furniture, studio cameras/lights, and character rendering. |
| `useIsoAgentDrag.ts` | Drag-and-drop agent repositioning on the isometric grid with `e.stopPropagation()` so dragging an agent doesn't pan the room. |
| `IsometricRoomBase.tsx` | Shared base room engine (agent movement, stair/agent click priority, drag integration). |
| `Floor0IsometricRoom.tsx` – `Floor5IsometricRoom.tsx` | Custom isometric floor layouts for Executive Suite (F0), Media Studio (F1), Marketing & Growth (F2), Video QA Lab (F3), Campus Outreach (F4), and Tech & Cloud (F5). |

### Workforce & Talent UI (`frontend/src/components/workforce/`)
| File | What It Contains |
| :--- | :--- |
| `WorkforceManagementView.tsx` | Top-level Workforce tab shell coordinating sub-views. |
| `TalentDashboard.tsx` | KPI summary cards, department & period filters, live agent/role search, and composite score leaderboard. |
| `AgentProfileModal.tsx` | Employee dossier with Output Quality Trend SVG sparkline, lifecycle action triggers, and immutable config version rollback. |
| `DepartmentAnalytics.tsx` | Cross-department workload, quality, and cost comparisons. |
| `LifecycleActionDialog.tsx` | Confirmation modal (with typed confirmation for termination). |
| `RecruitmentCentre.tsx` | 3-stage AI employee recruitment & sandbox benchmark wizard. |
| `WorkforceAdvisorPanel.tsx` | Organizational findings & recommendations panel. |
| `AuditLogViewer.tsx` | Read-only forensic audit trail table. |

---

## 6. Testing & Verification

| Suite | Command | What It Covers |
| :--- | :--- | :--- |
| **Backend + Email (`pytest`)** | `.venv/bin/pytest -v` | 44 tests across agents, orchestrator, certificates, media/subtitles, video QA, workforce data/lifecycle/recruitment/advisor, and email sender (isolated via `conftest.py`). |
| **TypeScript Check** | `cd frontend && node_modules/.bin/tsc --noEmit` | Strict type-checking across all `.ts` / `.tsx` files (0 errors). |
| **Production Build** | `cd frontend && npm run build` | Bundles React app into `frontend/dist/`. |
| **5-Tab Browser Smoke Test** | `NODE_PATH=./frontend/node_modules node frontend/tests/smoke_tabs.mjs` | Launches headless Chrome against `http://localhost:8080/app/` and verifies all 5 tabs (`#hq`, `#command`, `#vault`, `#qa`, `#workforce`) load with 0 console/page errors. |
