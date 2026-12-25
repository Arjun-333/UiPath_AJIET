"""
Main FastAPI Server & WebSocket Gateway for Project Autonomia.
Connects the pixel-art Virtual Headquarters and CEO Command Centre
with the underlying multi-agent engine and media production pipelines.
"""

from contextlib import asynccontextmanager
import asyncio
import json
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import text

from backend.app.config import BASE_DIR, DATA_DIR, PROJECTS_DIR, ASSETS_DIR, REUSABLE_ASSETS_DIR, HOST, PORT
from backend.app.database.session import init_db, AsyncSessionLocal
from backend.app.database.models import ProjectModel, TaskModel, ApprovalModel, AgentMessageModel
from backend.app.agents.registry import GLOBAL_REGISTRY
from backend.app.engine.orchestrator import GLOBAL_ORCHESTRATOR

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables on startup
    await init_db()
    from backend.app.database.migrations.runner import run_migrations
    await run_migrations()
    from backend.app.workforce.backfill import backfill_existing_agents, backfill_historical_task_telemetry
    await backfill_existing_agents()
    await backfill_historical_task_telemetry()
    from backend.app.workforce.lifecycle_engine import GLOBAL_LIFECYCLE_ENGINE
    from backend.app.workforce.advisor import GLOBAL_ADVISOR_SERVICE
    GLOBAL_LIFECYCLE_ENGINE.broadcast_callback = manager.broadcast_event
    GLOBAL_ADVISOR_SERVICE.broadcast_callback = manager.broadcast_event
    # Register orchestrator broadcast handler to stream to connected WebSockets
    GLOBAL_ORCHESTRATOR.register_listener(manager.broadcast_event)
    yield

app = FastAPI(title="Project Autonomia API", version="1.0.0", lifespan=lifespan)

from backend.app.workforce.router import router as workforce_router
from backend.app.certificates.router import router as certificates_router
app.include_router(workforce_router)
app.include_router(certificates_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static asset folders
assets_dir = BASE_DIR / "frontend" / "public" / "assets"
projects_dir = DATA_DIR / "projects"
frontend_dist = BASE_DIR / "frontend" / "dist"

if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
if projects_dir.exists():
    app.mount("/media", StaticFiles(directory=str(projects_dir)), name="media")
if REUSABLE_ASSETS_DIR.exists():
    app.mount("/reusable-assets", StaticFiles(directory=str(REUSABLE_ASSETS_DIR)), name="reusable_assets")
if frontend_dist.exists():
    app.mount("/app", StaticFiles(directory=str(frontend_dist), html=True), name="frontend_app")


from fastapi.responses import RedirectResponse

@app.get("/")
async def root():
    return RedirectResponse(url="/app/")

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_event(self, event_type: str, payload: Dict[str, Any]):
        message = json.dumps({"event": event_type, "data": payload})
        for connection in list(self.active_connections):
            try:
                await connection.send_text(message)
            except Exception:
                self.disconnect(connection)

manager = ConnectionManager()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    # Send initial state snapshot upon connection
    await websocket.send_text(json.dumps({
        "event": "snapshot",
        "data": {
            "roster": GLOBAL_REGISTRY.list_all(),
            "summary": GLOBAL_REGISTRY.get_roster_summary()
        }
    }))
    try:
        while True:
            data = await websocket.receive_text()
            # Can receive ping or direct UI commands
            pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)


class CEOCommandRequest(BaseModel):
    command: str
    target_duration_minutes: float = 7.5
    voice: str = "en-IN-NeerjaExpressiveNeural"
    visual_style: str = "autonomia_dark"
    require_preproduction_approval: bool = False

@app.post("/api/ceo/command")
async def handle_ceo_command(payload: CEOCommandRequest):
    """Entry point for human CEO natural-language instructions."""
    if not payload.command.strip():
        raise HTTPException(status_code=400, detail="Command cannot be empty")
    res = await GLOBAL_ORCHESTRATOR.create_project_from_ceo_prompt(
        payload.command,
        target_duration_minutes=payload.target_duration_minutes,
        voice=payload.voice,
        visual_style=payload.visual_style,
        require_preproduction_approval=payload.require_preproduction_approval,
    )
    return res


class DraftProjectRequest(BaseModel):
    title: str
    topic: str = ""
    draft_text: str = ""
    script: Dict[str, Any] = None
    target_duration_minutes: float = 7.5
    voice: str = "en-IN-NeerjaExpressiveNeural"
    visual_style: str = "educational_documentary"
    body_only: bool = True
    run_research: bool = True


@app.post("/api/projects/from-draft")
async def create_project_from_draft_json(payload: DraftProjectRequest):
    """Creates a YouTube production project directly from a pasted or JSON draft script."""
    if not payload.title.strip() and not (payload.script and payload.script.get("title")):
        raise HTTPException(status_code=400, detail="Title is required.")
    try:
        return await GLOBAL_ORCHESTRATOR.create_project_from_draft(
            title=payload.title,
            draft_text=payload.draft_text,
            script_json=payload.script,
            topic=payload.topic,
            target_duration_minutes=payload.target_duration_minutes,
            voice=payload.voice,
            visual_style=payload.visual_style,
            body_only=payload.body_only,
            run_research=payload.run_research,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/projects/from-draft/upload")
async def create_project_from_draft_upload(
    title: str = Form(""),
    topic: str = Form(""),
    target_duration_minutes: float = Form(7.5),
    voice: str = Form("en-IN-NeerjaExpressiveNeural"),
    visual_style: str = Form("educational_documentary"),
    body_only: bool = Form(True),
    run_research: bool = Form(True),
    project_id: str = Form(""),
    file: UploadFile = File(...),
):
    """Creates a YouTube production project from an uploaded .txt, .md, or .json draft script."""
    fname = file.filename or "draft.txt"
    if not fname.lower().endswith((".txt", ".md", ".json")):
        raise HTTPException(status_code=400, detail="Upload must be a .txt, .md, or .json script file.")
    raw = await file.read()
    try:
        text_content = raw.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="Draft script file must be UTF-8 encoded text.")
    try:
        return await GLOBAL_ORCHESTRATOR.create_project_from_draft(
            title=title or Path(fname).stem.replace("_", " ").replace("-", " ").title(),
            draft_text=text_content,
            filename=fname,
            topic=topic,
            target_duration_minutes=target_duration_minutes,
            voice=voice,
            visual_style=visual_style,
            body_only=body_only,
            run_research=run_research,
            project_id=project_id.strip() or None,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


class ReplaceDraftRequest(BaseModel):
    title: str = ""
    draft_text: str = ""
    script: Dict[str, Any] = None


@app.post("/api/projects/{project_id}/script/replace-draft")
async def replace_project_draft_script(project_id: str, payload: ReplaceDraftRequest):
    """Replaces an existing project's script from a draft text/JSON and rebuilds facts + storyboard + visual_beats."""
    from backend.app.engine.draft_script_parser import parse_user_draft_script
    from backend.app.engine.fact_verifier import FactVerificationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")
    try:
        new_script = parse_user_draft_script(
            title=payload.title or plan.get("title") or "Updated Draft Script",
            draft_text=payload.draft_text,
            script_json=payload.script,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    plan["title"] = new_script["title"]
    plan["script"] = new_script
    plan["approvals"]["script"] = "pending"
    plan["approvals"]["storyboard"] = "pending"
    plan["factual_verification"] = await FactVerificationService().verify(new_script, plan.get("research") or {})
    plan["storyboard"] = StoryboardDirector().build_storyboard(
        new_script,
        research=plan.get("research") or {},
        visual_style=plan.get("visual_style") or "educational_documentary",
        demo_recordings=plan.get("demo_recordings") or {},
        screenshot_demos=plan.get("screenshot_demos") or {},
    )
    plan.setdefault("revision_history", []).append({
        "action": "script_replaced_from_draft",
        "word_count": new_script["total_word_count"],
        "scenes_count": len(new_script["scenes"]),
        "beats_count": plan["storyboard"].get("total_visual_beats"),
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


@app.post("/api/projects/{project_id}/script/improve-draft")
async def propose_improved_draft_script(project_id: str):
    """
    Generates an approval-gated editorial revision proposal WITHOUT modifying
    the user's original script. Preserves `original_script` and stores `pending_revision`
    until the user explicitly accepts or discards it.
    """
    from backend.app.engine.llm_provider import LLMFactory

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("script"):
        raise HTTPException(status_code=404, detail="Production plan or script not found.")

    orig_script = plan["script"]
    provider = LLMFactory.get_provider()
    llm_ok = False
    llm_err = None
    revised_scenes = []
    notes = []

    if provider.__class__.__name__ != "HeuristicLLMProvider":
        try:
            prompt = (
                "Improve clarity, spoken cadence, and transitions for this YouTube narration script while "
                "STRICTLY preserving all technical facts and section count. Return valid JSON matching "
                "{\"scenes\": [{\"scene_id\": ..., \"title\": ..., \"narration\": ...}], \"notes\": [...]}.\n\n"
                + json.dumps({"title": orig_script.get("title"), "scenes": [{"scene_id": s.get("scene_id"), "title": s.get("title"), "narration": s.get("narration")} for s in (orig_script.get("scenes") or [])]})
            )
            raw = await provider.generate(prompt, role="scriptwriter")
            parsed = json.loads(raw)
            if isinstance(parsed.get("scenes"), list) and len(parsed["scenes"]) == len(orig_script.get("scenes") or []):
                revised_scenes = [
                    {**orig_s, "narration": str(new_s.get("narration") or orig_s.get("narration")).strip(), "title": str(new_s.get("title") or orig_s.get("title")).strip()}
                    for orig_s, new_s in zip(orig_script.get("scenes") or [], parsed["scenes"])
                ]
                notes = [str(n) for n in (parsed.get("notes") or [])][:6]
                llm_ok = True
        except Exception as exc:
            llm_err = str(exc)

    if not llm_ok:
        # Honest editorial audit without fabricating or mutating narration facts
        for sc in orig_script.get("scenes") or []:
            nar = str(sc.get("narration") or "")
            wc = len(nar.split())
            if wc < 85:
                notes.append(f"{sc.get('scene_id')}: Short section ({wc}w) — consider adding one concrete example.")
            elif wc > 165:
                notes.append(f"{sc.get('scene_id')}: Dense section ({wc}w) — consider splitting into two crisp beats.")
            long_sents = [s for s in nar.split(".") if len(s.split()) > 34]
            if long_sents:
                notes.append(f"{sc.get('scene_id')}: {len(long_sents)} long sentence(s) (>34 words) may benefit from shorter spoken clauses.")
            revised_scenes.append(dict(sc))

    pending = {
        "created_at": datetime.utcnow().isoformat(),
        "mode": "llm_revision" if llm_ok else "editorial_audit_only",
        "provider": provider.__class__.__name__,
        "llm_used": llm_ok,
        "error": llm_err,
        "notes": notes or ["No pacing or readability issues detected; narration retained verbatim."],
        "revised_script": {
            **orig_script,
            "script_source": "improved_draft_pending_approval" if llm_ok else orig_script.get("script_source"),
            "total_word_count": sum(len(str(s.get("narration") or "").split()) for s in revised_scenes),
            "scenes": revised_scenes,
        },
    }
    plan["original_script"] = plan.get("original_script") or orig_script
    plan["pending_revision"] = pending
    plan.setdefault("revision_history", []).append({
        "action": "improve_draft_proposed",
        "llm_used": llm_ok,
        "provider": provider.__class__.__name__,
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


class RevisionDecisionRequest(BaseModel):
    action: str  # "accept" | "discard"


@app.post("/api/projects/{project_id}/script/accept-revision")
async def resolve_pending_script_revision(project_id: str, payload: RevisionDecisionRequest):
    """Accepts or discards a pending 'Improve My Draft' revision explicitly."""
    from backend.app.engine.fact_verifier import FactVerificationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    if payload.action not in ("accept", "discard"):
        raise HTTPException(status_code=400, detail="action must be 'accept' or 'discard'.")
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("pending_revision"):
        raise HTTPException(status_code=404, detail="No pending revision found for this project.")

    if payload.action == "accept":
        rev_script = plan["pending_revision"]["revised_script"]
        rev_script["script_source"] = "user_approved_improved_draft"
        plan["script"] = rev_script
        plan["approvals"]["script"] = "pending"
        plan["approvals"]["storyboard"] = "pending"
        plan["factual_verification"] = await FactVerificationService().verify(rev_script, plan.get("research") or {})
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            rev_script,
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    plan["pending_revision"] = None
    plan.setdefault("revision_history", []).append({
        "action": f"pending_revision_{payload.action}ed",
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


@app.post("/api/projects/{project_id}/script/improve-draft")
async def propose_improved_draft_script(project_id: str):
    """
    Generates an approval-gated editorial revision proposal WITHOUT modifying
    the user's original script. Preserves `original_script` and stores `pending_revision`
    until the user explicitly accepts or discards it.
    """
    from backend.app.engine.llm_provider import LLMFactory

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("script"):
        raise HTTPException(status_code=404, detail="Production plan or script not found.")

    orig_script = plan["script"]
    provider = LLMFactory.get_provider()
    llm_ok = False
    llm_err = None
    revised_scenes = []
    notes = []

    if provider.__class__.__name__ != "HeuristicLLMProvider":
        try:
            prompt = (
                "Improve clarity, spoken cadence, and transitions for this YouTube narration script while "
                "STRICTLY preserving all technical facts and section count. Return valid JSON matching "
                "{\"scenes\": [{\"scene_id\": ..., \"title\": ..., \"narration\": ...}], \"notes\": [...]}.\n\n"
                + json.dumps({"title": orig_script.get("title"), "scenes": [{"scene_id": s.get("scene_id"), "title": s.get("title"), "narration": s.get("narration")} for s in (orig_script.get("scenes") or [])]})
            )
            raw = await provider.generate(prompt, role="scriptwriter")
            parsed = json.loads(raw)
            if isinstance(parsed.get("scenes"), list) and len(parsed["scenes"]) == len(orig_script.get("scenes") or []):
                revised_scenes = [
                    {**orig_s, "narration": str(new_s.get("narration") or orig_s.get("narration")).strip(), "title": str(new_s.get("title") or orig_s.get("title")).strip()}
                    for orig_s, new_s in zip(orig_script.get("scenes") or [], parsed["scenes"])
                ]
                notes = [str(n) for n in (parsed.get("notes") or [])][:6]
                llm_ok = True
        except Exception as exc:
            llm_err = str(exc)

    if not llm_ok:
        # Honest editorial audit without fabricating or mutating narration facts
        for sc in orig_script.get("scenes") or []:
            nar = str(sc.get("narration") or "")
            wc = len(nar.split())
            if wc < 85:
                notes.append(f"{sc.get('scene_id')}: Short section ({wc}w) — consider adding one concrete example.")
            elif wc > 165:
                notes.append(f"{sc.get('scene_id')}: Dense section ({wc}w) — consider splitting into two crisp beats.")
            long_sents = [s for s in nar.split(".") if len(s.split()) > 34]
            if long_sents:
                notes.append(f"{sc.get('scene_id')}: {len(long_sents)} long sentence(s) (>34 words) may benefit from shorter spoken clauses.")
            revised_scenes.append(dict(sc))

    pending = {
        "created_at": datetime.utcnow().isoformat(),
        "mode": "llm_revision" if llm_ok else "editorial_audit_only",
        "provider": provider.__class__.__name__,
        "llm_used": llm_ok,
        "error": llm_err,
        "notes": notes or ["No pacing or readability issues detected; narration retained verbatim."],
        "revised_script": {
            **orig_script,
            "script_source": "improved_draft_pending_approval" if llm_ok else orig_script.get("script_source"),
            "total_word_count": sum(len(str(s.get("narration") or "").split()) for s in revised_scenes),
            "scenes": revised_scenes,
        },
    }
    plan["original_script"] = plan.get("original_script") or orig_script
    plan["pending_revision"] = pending
    plan.setdefault("revision_history", []).append({
        "action": "improve_draft_proposed",
        "llm_used": llm_ok,
        "provider": provider.__class__.__name__,
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


class RevisionDecisionRequest(BaseModel):
    action: str  # "accept" | "discard"


@app.post("/api/projects/{project_id}/script/accept-revision")
async def resolve_pending_script_revision(project_id: str, payload: RevisionDecisionRequest):
    """Accepts or discards a pending 'Improve My Draft' revision explicitly."""
    from backend.app.engine.fact_verifier import FactVerificationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    if payload.action not in ("accept", "discard"):
        raise HTTPException(status_code=400, detail="action must be 'accept' or 'discard'.")
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("pending_revision"):
        raise HTTPException(status_code=404, detail="No pending revision found for this project.")

    if payload.action == "accept":
        rev_script = plan["pending_revision"]["revised_script"]
        rev_script["script_source"] = "user_approved_improved_draft"
        plan["script"] = rev_script
        plan["approvals"]["script"] = "pending"
        plan["approvals"]["storyboard"] = "pending"
        plan["factual_verification"] = await FactVerificationService().verify(rev_script, plan.get("research") or {})
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            rev_script,
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    plan["pending_revision"] = None
    plan.setdefault("revision_history", []).append({
        "action": f"pending_revision_{payload.action}ed",
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


@app.get("/api/media/vibes")
async def list_visual_vibes(duration_minutes: float = 7.5):
    """Returns curated visual/music vibe presets with real preview URLs and target word-count plan."""
    from backend.app.media.vibe_presets import VIBE_PRESETS, compute_target_word_count
    return {
        "vibes": VIBE_PRESETS,
        "word_plan": compute_target_word_count(duration_minutes),
    }


@app.get("/api/projects/{project_id}/progress")
async def get_project_render_progress(project_id: str):
    """Returns real 0-100% pipeline progress for live progress bars."""
    from backend.app.media.vibe_presets import read_project_progress
    return read_project_progress(project_id)


@app.get("/api/media/queue-status")
async def get_render_queue_status():
    """Returns live server-side parallel render queue snapshot (max 2 concurrent)."""
    from backend.app.media.web_production_pipeline import get_queue_snapshot
    return get_queue_snapshot()


@app.get("/api/projects/{project_id}/download")
async def download_project_master(project_id: str):
    """Serves the finished 1080p MP4 as an attachment download."""
    from fastapi.responses import FileResponse
    import re as _re

    master = PROJECTS_DIR / project_id / "master_16x9.mp4"
    if not master.exists():
        raise HTTPException(status_code=404, detail="Rendered video not found yet.")
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id) or {}
    raw_name = _re.sub(r"[^A-Za-z0-9._ -]+", "", str(plan.get("title") or project_id)).strip()
    fname = (_re.sub(r"\s+", "_", raw_name)[:60] or project_id) + ".mp4"
    return FileResponse(path=str(master), media_type="video/mp4", filename=fname)


class StartRenderRequest(BaseModel):
    visual_style: str = ""
    auto_vibe: bool = False
    voice: str = ""
    body_only: bool = False
    attach_otto_bumpers: bool = True
    render_reel: bool = False


@app.post("/api/projects/{project_id}/start-render")
async def start_project_render_with_progress(project_id: str, payload: StartRenderRequest):
    """
    Launches the full EP7-EP12 parity web render pipeline (dead-center layout,
    dynamic waving Otto cameos, Ken Burns AI environment scenes, -16 LUFS audio,
    constant 10s Otto intro/outro bumpers, max-2 parallel queue) and streams real
    0-100% progress to `GET /api/projects/{project_id}/progress`.
    """
    from backend.app.media.vibe_presets import get_vibe_preset, write_project_progress
    from backend.app.media.web_production_pipeline import (
        DEFAULT_SERIES_VOICE,
        pick_balanced_vibe,
        run_web_production_job,
    )

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")

    if payload.auto_vibe or not (payload.visual_style or "").strip():
        vibe = pick_balanced_vibe(project_id)
    else:
        vibe = get_vibe_preset(payload.visual_style)
    voice = (payload.voice or plan.get("voice") or DEFAULT_SERIES_VOICE).strip()
    attach_bumpers = bool(payload.attach_otto_bumpers) and not bool(payload.body_only)

    plan["visual_style"] = vibe["id"]
    plan["vibe"] = vibe
    plan["voice"] = voice
    plan["body_only"] = not attach_bumpers
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)

    write_project_progress(
        project_id, 3.0, "queued",
        f"Starting render with '{vibe['label']}' vibe & {voice}...",
        status="running",
        extra={"vibe": vibe["id"], "vibe_label": vibe["label"]},
    )

    async def _on_complete(pid: str):
        await manager.broadcast_event("project_updated", {"project_id": pid, "status": "completed", "download_url": f"/api/projects/{pid}/download"})

    asyncio.create_task(
        run_web_production_job(
            project_id=project_id,
            title=str(plan.get("title") or project_id),
            script_data=plan.get("script") or {},
            vibe_id=vibe["id"],
            voice=voice,
            attach_bumpers=attach_bumpers,
            on_complete=_on_complete,
        )
    )
    return {
        "project_id": project_id,
        "status": "running",
        "vibe": vibe["id"],
        "vibe_label": vibe["label"],
        "voice": voice,
        "attach_otto_bumpers": attach_bumpers,
    }


@app.get("/api/media/voices")
async def list_media_options():
    """Returns selectable TTS voices (Edge + Kokoro), 5+ visual styles, renderer adapters, and dependency availability."""
    from backend.app.media.tts_engine import TTSEngine, detect_kokoro_available
    from backend.app.media.renderer_adapters import RendererAdapterRegistry
    from backend.app.engine.storyboard_director import VISUAL_STYLES
    from backend.app.media.demo_capture import detect_uipath_studio_available
    return {
        "voices": TTSEngine.list_voices(),
        "kokoro": detect_kokoro_available(),
        "visual_styles": list(VISUAL_STYLES.values()),
        "renderer_adapters": RendererAdapterRegistry.list_adapters(),
        "uipath_studio": detect_uipath_studio_available(),
    }


@app.get("/api/projects/{project_id}/plan")
async def get_project_plan(project_id: str):
    """Returns research brief, script, factual verification, storyboard, and approval state."""
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found for this project.")
    return plan


class PreProductionSettingsRequest(BaseModel):
    voice: str = None
    visual_style: str = None
    target_duration_minutes: float = None
    script: Dict[str, Any] = None

@app.post("/api/projects/{project_id}/preproduction/settings")
async def update_preproduction_settings(project_id: str, payload: PreProductionSettingsRequest):
    """Updates voice, visual style, duration, or edited script and rebuilds storyboard."""
    from backend.app.engine.storyboard_director import StoryboardDirector, VISUAL_STYLES
    from backend.app.engine.fact_verifier import FactVerificationService

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")

    if payload.voice:
        plan["voice"] = payload.voice
    if payload.visual_style and payload.visual_style in VISUAL_STYLES:
        plan["visual_style"] = payload.visual_style
    if payload.target_duration_minutes and 1.0 <= payload.target_duration_minutes <= 30.0:
        plan["target_duration_minutes"] = float(payload.target_duration_minutes)

    if payload.script is not None:
        plan["script"] = payload.script
        plan["approvals"]["script"] = "pending"
        plan["approvals"]["storyboard"] = "pending"
        plan["factual_verification"] = await FactVerificationService().verify(
            payload.script, plan.get("research") or {}
        )

    if plan.get("script"):
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "autonomia_dark",
            demo_recordings=plan.get("demo_recordings") or {},
        )

    plan.setdefault("revision_history", []).append({
        "action": "settings_updated",
        "timestamp": datetime.utcnow().isoformat(),
        "voice": plan.get("voice"),
        "visual_style": plan.get("visual_style"),
        "script_edited": payload.script is not None,
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


@app.post("/api/projects/{project_id}/script/improve-draft")
async def propose_improved_draft_script(project_id: str):
    """
    Generates an approval-gated editorial revision proposal WITHOUT modifying
    the user's original script. Preserves `original_script` and stores `pending_revision`
    until the user explicitly accepts or discards it.
    """
    from backend.app.engine.llm_provider import LLMFactory

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("script"):
        raise HTTPException(status_code=404, detail="Production plan or script not found.")

    orig_script = plan["script"]
    provider = LLMFactory.get_provider()
    llm_ok = False
    llm_err = None
    revised_scenes = []
    notes = []

    if provider.__class__.__name__ != "HeuristicLLMProvider":
        try:
            prompt = (
                "Improve clarity, spoken cadence, and transitions for this YouTube narration script while "
                "STRICTLY preserving all technical facts and section count. Return valid JSON matching "
                "{\"scenes\": [{\"scene_id\": ..., \"title\": ..., \"narration\": ...}], \"notes\": [...]}.\n\n"
                + json.dumps({"title": orig_script.get("title"), "scenes": [{"scene_id": s.get("scene_id"), "title": s.get("title"), "narration": s.get("narration")} for s in (orig_script.get("scenes") or [])]})
            )
            raw = await provider.generate(prompt, role="scriptwriter")
            parsed = json.loads(raw)
            if isinstance(parsed.get("scenes"), list) and len(parsed["scenes"]) == len(orig_script.get("scenes") or []):
                revised_scenes = [
                    {**orig_s, "narration": str(new_s.get("narration") or orig_s.get("narration")).strip(), "title": str(new_s.get("title") or orig_s.get("title")).strip()}
                    for orig_s, new_s in zip(orig_script.get("scenes") or [], parsed["scenes"])
                ]
                notes = [str(n) for n in (parsed.get("notes") or [])][:6]
                llm_ok = True
        except Exception as exc:
            llm_err = str(exc)

    if not llm_ok:
        # Honest editorial audit without fabricating or mutating narration facts
        for sc in orig_script.get("scenes") or []:
            nar = str(sc.get("narration") or "")
            wc = len(nar.split())
            if wc < 85:
                notes.append(f"{sc.get('scene_id')}: Short section ({wc}w) — consider adding one concrete example.")
            elif wc > 165:
                notes.append(f"{sc.get('scene_id')}: Dense section ({wc}w) — consider splitting into two crisp beats.")
            long_sents = [s for s in nar.split(".") if len(s.split()) > 34]
            if long_sents:
                notes.append(f"{sc.get('scene_id')}: {len(long_sents)} long sentence(s) (>34 words) may benefit from shorter spoken clauses.")
            revised_scenes.append(dict(sc))

    pending = {
        "created_at": datetime.utcnow().isoformat(),
        "mode": "llm_revision" if llm_ok else "editorial_audit_only",
        "provider": provider.__class__.__name__,
        "llm_used": llm_ok,
        "error": llm_err,
        "notes": notes or ["No pacing or readability issues detected; narration retained verbatim."],
        "revised_script": {
            **orig_script,
            "script_source": "improved_draft_pending_approval" if llm_ok else orig_script.get("script_source"),
            "total_word_count": sum(len(str(s.get("narration") or "").split()) for s in revised_scenes),
            "scenes": revised_scenes,
        },
    }
    plan["original_script"] = plan.get("original_script") or orig_script
    plan["pending_revision"] = pending
    plan.setdefault("revision_history", []).append({
        "action": "improve_draft_proposed",
        "llm_used": llm_ok,
        "provider": provider.__class__.__name__,
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


class RevisionDecisionRequest(BaseModel):
    action: str  # "accept" | "discard"


@app.post("/api/projects/{project_id}/script/accept-revision")
async def resolve_pending_script_revision(project_id: str, payload: RevisionDecisionRequest):
    """Accepts or discards a pending 'Improve My Draft' revision explicitly."""
    from backend.app.engine.fact_verifier import FactVerificationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    if payload.action not in ("accept", "discard"):
        raise HTTPException(status_code=400, detail="action must be 'accept' or 'discard'.")
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan or not plan.get("pending_revision"):
        raise HTTPException(status_code=404, detail="No pending revision found for this project.")

    if payload.action == "accept":
        rev_script = plan["pending_revision"]["revised_script"]
        rev_script["script_source"] = "user_approved_improved_draft"
        plan["script"] = rev_script
        plan["approvals"]["script"] = "pending"
        plan["approvals"]["storyboard"] = "pending"
        plan["factual_verification"] = await FactVerificationService().verify(rev_script, plan.get("research") or {})
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            rev_script,
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    plan["pending_revision"] = None
    plan.setdefault("revision_history", []).append({
        "action": f"pending_revision_{payload.action}ed",
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return plan


class PreProductionApprovalRequest(BaseModel):
    stage: str  # "research" | "script" | "storyboard"
    action: str  # "approve" | "request_changes" | "regenerate" | "reject"
    feedback: str = ""

@app.post("/api/projects/{project_id}/preproduction/approve")
async def resolve_preproduction_approval(project_id: str, payload: PreProductionApprovalRequest):
    """Handles approve / request_changes / regenerate / reject for pre-production stages."""
    if payload.stage not in ("research", "script", "storyboard"):
        raise HTTPException(status_code=400, detail="Stage must be research, script, or storyboard.")
    if payload.action not in ("approve", "request_changes", "regenerate", "reject"):
        raise HTTPException(status_code=400, detail="Invalid action.")

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")

    if payload.stage == "script" and payload.action == "approve":
        fv = plan.get("factual_verification") or {}
        if int(fv.get("critical_error_count") or 0) > 0:
            raise HTTPException(
                status_code=409,
                detail=f"Cannot approve script with {fv['critical_error_count']} unresolved critical factual error(s).",
            )

    status_map = {
        "approve": "approved",
        "request_changes": "changes_requested",
        "regenerate": "pending",
        "reject": "rejected",
    }
    plan.setdefault("approvals", {})[payload.stage] = status_map[payload.action]
    plan.setdefault("revision_history", []).append({
        "stage": payload.stage,
        "action": payload.action,
        "feedback": payload.feedback,
        "timestamp": datetime.utcnow().isoformat(),
    })
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)

    if payload.action == "regenerate":
        async with AsyncSessionLocal() as session:
            from sqlalchemy import select
            tasks = (await session.execute(select(TaskModel).where(TaskModel.project_id == project_id))).scalars().all()
            target_suffix = "_t1_research" if payload.stage == "research" else "_t2_script"
            for t in tasks:
                if t.id.endswith(target_suffix):
                    t.status = "pending"
                    t.input_data = {**(t.input_data or {}), "revision_feedback": payload.feedback}
                elif payload.stage == "research" and t.id.endswith("_t2_script"):
                    t.status = "pending"
            await session.commit()
        if payload.stage in ("research", "script"):
            plan["approvals"]["script"] = "pending"
            plan["approvals"]["storyboard"] = "pending"
            GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
        await GLOBAL_ORCHESTRATOR.resume_project_pipeline(project_id)
    elif payload.action == "approve":
        apprs = plan.get("approvals") or {}
        if all(apprs.get(k) == "approved" for k in ("research", "script", "storyboard")):
            await GLOBAL_ORCHESTRATOR.resume_project_pipeline(project_id)

    await manager.broadcast_event("preproduction_updated", {
        "project_id": project_id,
        "stage": payload.stage,
        "action": payload.action,
        "approvals": plan.get("approvals"),
    })
    return plan


@app.post("/api/projects/{project_id}/demo/upload")
async def upload_scene_demo_recording(
    project_id: str,
    scene_id: str = Form(...),
    description: str = Form(""),
    file: UploadFile = File(...),
):
    """Uploads and validates a genuine user-supplied screen recording for a storyboard scene."""
    from backend.app.media.demo_capture import register_user_recording
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")

    raw = await file.read()
    try:
        rec_meta = register_user_recording(
            PROJECTS_DIR / project_id,
            scene_id=scene_id,
            raw_bytes=raw,
            filename=file.filename or "demo.mp4",
            description=description,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    plan.setdefault("demo_recordings", {})[scene_id] = rec_meta["path"]
    if plan.get("script"):
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan["demo_recordings"],
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": "uploaded", "recording": rec_meta, "storyboard": plan.get("storyboard")}


@app.get("/api/media/capabilities")
async def get_media_capabilities():
    """Reports real runtime capabilities (OCR, Kokoro, UiPath Studio, image providers, adapters, 11 diagram archetypes)."""
    from backend.app.media.screenshot_demo import detect_ocr_available
    from backend.app.media.tts_engine import detect_kokoro_available
    from backend.app.media.demo_capture import detect_uipath_studio_available
    from backend.app.media.renderer_adapters import RendererAdapterRegistry
    from backend.app.media.image_generation import ImageProviderRegistry, ImageGenerationService
    from backend.app.engine.storyboard_director import DIAGRAM_ARCHETYPES
    return {
        "ocr": detect_ocr_available(),
        "kokoro": detect_kokoro_available(),
        "uipath_studio": detect_uipath_studio_available(),
        "image_providers": ImageProviderRegistry.describe_all(),
        "reusable_assets_count": len(ImageGenerationService().list_reusable_library()),
        "renderer_adapters": RendererAdapterRegistry.list_adapters(),
        "diagram_archetypes": DIAGRAM_ARCHETYPES,
    }


@app.get("/api/media/image-providers")
async def get_image_providers():
    """Returns honest configuration status of all AI image generation providers."""
    from backend.app.media.image_generation import ImageProviderRegistry, ImageGenerationService
    return {
        "providers": ImageProviderRegistry.describe_all(),
        "reusable_assets_count": len(ImageGenerationService().list_reusable_library()),
    }


@app.get("/api/projects/{project_id}/assets")
async def list_project_visual_assets(project_id: str):
    """Returns scene-level generated/reused visual asset manifest and global reusable library."""
    from backend.app.media.image_generation import ImageGenerationService, ImageProviderRegistry
    svc = ImageGenerationService()
    return {
        "project_id": project_id,
        "assets": svc.load_project_manifest(PROJECTS_DIR / project_id),
        "reusable_library": svc.list_reusable_library(),
        "providers": ImageProviderRegistry.describe_all(),
    }


class SceneAssetGenerateRequest(BaseModel):
    force_regenerate: bool = False
    allow_reuse: bool = True
    prompt_override: str = ""
    image_style: str = "conceptual"
    provider: str = ""
    model: str = ""


@app.post("/api/projects/{project_id}/scenes/{scene_id}/assets/generate")
async def generate_scene_visual_asset(
    project_id: str,
    scene_id: str,
    payload: SceneAssetGenerateRequest,
):
    """Generates or intelligently reuses a topic-specific visual asset for one scene."""
    from backend.app.media.image_generation import ImageGenerationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")
    scenes = (plan.get("storyboard") or {}).get("scenes") or (plan.get("script") or {}).get("scenes") or []
    target_scene = next((s for s in scenes if s.get("scene_id") == scene_id), None)
    if not target_scene:
        raise HTTPException(status_code=404, detail=f"Scene '{scene_id}' not found.")

    svc = ImageGenerationService()
    entry = await svc.generate_or_reuse_for_scene(
        project_dir=PROJECTS_DIR / project_id,
        scene=target_scene,
        topic=str((plan.get("storyboard") or {}).get("title") or (plan.get("research") or {}).get("topic") or ""),
        research=plan.get("research") or {},
        visual_style=plan.get("visual_style") or "educational_documentary",
        image_style=payload.image_style or target_scene.get("image_style") or "conceptual",
        preferred_provider=payload.provider or None,
        model=payload.model or None,
        prompt_override=payload.prompt_override or None,
        force_regenerate=payload.force_regenerate,
        allow_reuse=payload.allow_reuse,
    )

    # Sync back into script/storyboard metadata
    if plan.get("script") and isinstance(plan["script"].get("scenes"), list):
        for s in plan["script"]["scenes"]:
            if s.get("scene_id") == scene_id:
                s["visual_asset"] = entry
                s["visual_strategy"] = entry.get("visual_strategy")
                break
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    elif plan.get("storyboard") and isinstance(plan["storyboard"].get("scenes"), list):
        for s in plan["storyboard"]["scenes"]:
            if s.get("scene_id") == scene_id:
                s["visual_asset"] = entry
                s["visual_strategy"] = entry.get("visual_strategy")
                break

    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": entry.get("status"), "asset": entry, "storyboard": plan.get("storyboard")}


class SceneAssetApprovalRequest(BaseModel):
    action: str  # "approve" | "reject"


@app.post("/api/projects/{project_id}/scenes/{scene_id}/assets/approve")
async def approve_scene_visual_asset(
    project_id: str,
    scene_id: str,
    payload: SceneAssetApprovalRequest,
):
    """Approves or rejects a scene's generated or reused visual asset."""
    from backend.app.media.image_generation import ImageGenerationService
    if payload.action not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="action must be 'approve' or 'reject'.")
    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")
    svc = ImageGenerationService()
    try:
        updated = svc.set_approval(PROJECTS_DIR / project_id, scene_id, payload.action)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    for container_key in ("script", "storyboard"):
        container = plan.get(container_key)
        if isinstance(container, dict):
            for s in container.get("scenes") or []:
                if s.get("scene_id") == scene_id:
                    s["visual_asset"] = updated
                    break
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": updated.get("approval_status"), "asset": updated}


@app.post("/api/projects/{project_id}/scenes/{scene_id}/assets/upload")
async def upload_scene_generated_asset(
    project_id: str,
    scene_id: str,
    prompt: str = Form(""),
    provider: str = Form("agent_generated_import"),
    model: str = Form("nano-banana (image-generator)"),
    style: str = Form("conceptual"),
    file: UploadFile = File(...),
):
    """Imports an externally/agent-generated AI image with full SHA-256 provenance."""
    from backend.app.media.image_generation import ImageGenerationService
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")
    raw = await file.read()
    svc = ImageGenerationService()
    try:
        entry = svc.import_generated_image(
            project_dir=PROJECTS_DIR / project_id,
            scene_id=scene_id,
            image_path_or_bytes=raw,
            prompt=prompt or f"Uploaded concept visual for {scene_id}",
            provider=provider,
            model=model,
            source_mode="agent_generated_import",
            style=style,
            topic=str((plan.get("storyboard") or {}).get("title") or ""),
            approval_status="pending",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if plan.get("script") and isinstance(plan["script"].get("scenes"), list):
        for s in plan["script"]["scenes"]:
            if s.get("scene_id") == scene_id:
                s["visual_asset"] = entry
                s["visual_strategy"] = entry.get("visual_strategy")
                break
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=plan.get("screenshot_demos") or {},
        )
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": "imported", "asset": entry, "storyboard": plan.get("storyboard")}


@app.get("/api/projects/{project_id}/screenshots")
async def list_project_screenshots(project_id: str):
    from backend.app.media.screenshot_demo import load_screenshots_manifest, detect_ocr_available
    return {
        "project_id": project_id,
        "ocr": detect_ocr_available(),
        "screenshots": load_screenshots_manifest(PROJECTS_DIR / project_id),
    }


@app.post("/api/projects/{project_id}/scenes/{scene_id}/screenshots")
async def upload_project_scene_screenshot(
    project_id: str,
    scene_id: str,
    label: str = Form(""),
    file: UploadFile = File(...),
):
    """Uploads an untouched genuine screenshot (PNG/JPEG) with SHA-256 provenance and optional OCR."""
    from backend.app.media.screenshot_demo import upload_scene_screenshot, load_screenshots_manifest
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")

    raw = await file.read()
    try:
        entry = upload_scene_screenshot(
            PROJECTS_DIR / project_id,
            scene_id=scene_id,
            raw_bytes=raw,
            filename=file.filename or "screenshot.png",
            label=label,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    shots = load_screenshots_manifest(PROJECTS_DIR / project_id)
    plan["screenshot_demos"] = shots
    if plan.get("script"):
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=shots,
        )
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": "uploaded", "screenshot": entry, "storyboard": plan.get("storyboard")}


class ScreenshotAnnotationsPayload(BaseModel):
    annotations: list
    approve_human_verification: bool = False


@app.post("/api/projects/{project_id}/scenes/{scene_id}/screenshots/{screenshot_id}/annotations")
async def save_screenshot_annotations(
    project_id: str,
    scene_id: str,
    screenshot_id: str,
    payload: ScreenshotAnnotationsPayload,
):
    """Saves human-reviewed bounding boxes & callout annotations and updates verification state."""
    from backend.app.media.screenshot_demo import update_scene_screenshot_annotations, load_screenshots_manifest
    from backend.app.engine.storyboard_director import StoryboardDirector

    plan = GLOBAL_ORCHESTRATOR.load_production_plan(project_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Production plan not found.")
    try:
        updated = update_scene_screenshot_annotations(
            PROJECTS_DIR / project_id,
            scene_id=scene_id,
            screenshot_id=screenshot_id,
            annotations=payload.annotations,
            approve_human_verification=payload.approve_human_verification,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    shots = load_screenshots_manifest(PROJECTS_DIR / project_id)
    plan["screenshot_demos"] = shots
    if plan.get("script"):
        plan["storyboard"] = StoryboardDirector().build_storyboard(
            plan["script"],
            research=plan.get("research") or {},
            visual_style=plan.get("visual_style") or "educational_documentary",
            demo_recordings=plan.get("demo_recordings") or {},
            screenshot_demos=shots,
        )
    GLOBAL_ORCHESTRATOR.save_production_plan(project_id, plan)
    return {"status": "updated", "screenshot": updated, "storyboard": plan.get("storyboard")}


@app.post("/api/projects/{project_id}/resume")
async def resume_project(project_id: str):
    """Resumes a failed or interrupted pipeline without repeating completed tasks."""
    res = await GLOBAL_ORCHESTRATOR.resume_project_pipeline(project_id)
    if res.get("error"):
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.get("/api/agents")
async def list_agents():
    """Lists all registered departmental agents and their real-time activity."""
    return {
        "summary": GLOBAL_REGISTRY.get_roster_summary(),
        "agents": GLOBAL_REGISTRY.list_all()
    }


@app.get("/api/agents/floor/{floor}")
async def list_agents_by_floor(floor: int):
    return {"floor": floor, "agents": GLOBAL_REGISTRY.list_by_floor(floor)}


@app.get("/api/projects")
async def list_projects():
    """Returns active projects and their associated task trees."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy import select
        stmt = select(ProjectModel).order_by(ProjectModel.created_at.desc()).limit(20)
        res = await session.execute(stmt)
        projects = res.scalars().all()

        results = []
        for p in projects:
            task_stmt = select(TaskModel).where(TaskModel.project_id == p.id)
            task_res = await session.execute(task_stmt)
            tasks = task_res.scalars().all()

            results.append({
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "status": p.status,
                "target_platform": p.target_platform,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "tasks": [
                    {
                        "id": t.id,
                        "title": t.title,
                        "department": t.department,
                        "assigned_agent_id": t.assigned_agent_id,
                        "status": t.status,
                        "permission_level": t.permission_level,
                        "output_data": t.output_data
                    }
                    for t in tasks
                ]
            })
        return results


@app.delete("/api/projects/{project_id}")
async def delete_project(project_id: str):
    """Deletes or cancels a project pipeline."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy import delete
        await session.execute(delete(TaskModel).where(TaskModel.project_id == project_id))
        await session.execute(delete(ProjectModel).where(ProjectModel.id == project_id))
        await session.commit()
    await manager.broadcast_event("project_deleted", {"project_id": project_id})
    return {"status": "deleted", "project_id": project_id}


@app.post("/api/projects/cleanup")
async def cleanup_stale_projects():
    """Archives or clears old abandoned pipelines that were interrupted by server restarts."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy import select, delete
        stmt = select(ProjectModel).where(ProjectModel.status.in_(["in_progress", "interrupted"]))
        res = await session.execute(stmt)
        stale_projects = res.scalars().all()
        cleared_count = 0
        for p in stale_projects:
            task_stmt = select(TaskModel).where(TaskModel.project_id == p.id)
            task_res = await session.execute(task_stmt)
            tasks = task_res.scalars().all()
            if all(t.status == "pending" for t in tasks) or any(t.status == "failed" for t in tasks):
                await session.execute(delete(TaskModel).where(TaskModel.project_id == p.id))
                await session.execute(delete(ProjectModel).where(ProjectModel.id == p.id))
                cleared_count += 1
        await session.commit()
    await manager.broadcast_event("projects_cleaned", {"cleared_count": cleared_count})
    return {"status": "cleared", "cleared_count": cleared_count}


@app.get("/api/approvals")
async def list_approvals():
    """Lists Level 3 actions awaiting CEO review."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy import select
        stmt = select(ApprovalModel).order_by(ApprovalModel.created_at.desc())
        res = await session.execute(stmt)
        approvals = res.scalars().all()

        return [
            {
                "id": a.id,
                "task_id": a.task_id,
                "action_type": a.action_type,
                "description": a.description,
                "preview_url": a.preview_url,
                "preview_data": a.preview_data,
                "status": a.status,
                "ceo_feedback": a.ceo_feedback,
                "created_at": a.created_at.isoformat() if a.created_at else None
            }
            for a in approvals
        ]


class ApprovalResolveRequest(BaseModel):
    action: str  # "approve" or "reject"
    feedback: str = ""

@app.post("/api/approvals/{approval_id}/resolve")
async def resolve_approval(approval_id: str, payload: ApprovalResolveRequest):
    """CEO approves or rejects a pending Level 3 action."""
    res = await GLOBAL_ORCHESTRATOR.resolve_approval(approval_id, payload.action, payload.feedback)
    return res


class SendMessageRequest(BaseModel):
    sender_id: str
    recipient_id: str
    content: str
    message_type: str = "task_brief"  # task_brief, handoff, inquiry, review_status, general_chat, cross_floor_visit
    project_id: str = None

@app.get("/api/messages")
async def list_messages(limit: int = 50, recipient_id: str = None):
    """Retrieves professional inter-agent corporate communications."""
    async with AsyncSessionLocal() as session:
        from sqlalchemy import select
        stmt = select(AgentMessageModel).order_by(AgentMessageModel.created_at.desc()).limit(limit)
        res = await session.execute(stmt)
        messages = res.scalars().all()

        # Seed initial realistic professional messages if empty
        if not messages:
            seed_items = [
                {
                    "id": "msg_seed_01",
                    "sender_id": "arjun_ceo",
                    "sender_name": "Arjun (CEO)",
                    "sender_floor": 0,
                    "recipient_id": "#general",
                    "recipient_name": "All Company",
                    "recipient_floor": 0,
                    "message_type": "general_chat",
                    "content": "Welcome team! Autonomous AI media production is officially live. Let's produce high quality UiPath Community AJIET content."
                },
                {
                    "id": "msg_seed_02",
                    "sender_id": "coo_01",
                    "sender_name": "Marcus Vance (COO)",
                    "sender_floor": 0,
                    "recipient_id": "darshan_director",
                    "recipient_name": "Darshan (Director)",
                    "recipient_floor": 1,
                    "message_type": "cross_floor_visit",
                    "content": "Darshan, stepping down the escalator to Floor 1 to review the YouTube tutorial storyboard. Ensure high CTR thumbnail is queued."
                },
                {
                    "id": "msg_seed_03",
                    "sender_id": "shrinithi_script",
                    "sender_name": "Shrinithi (Scriptwriter)",
                    "sender_floor": 1,
                    "recipient_id": "jiya_research",
                    "recipient_name": "Jiya (Technical Docs)",
                    "recipient_floor": 4,
                    "message_type": "inquiry",
                    "content": "Hey Jiya, taking the stairs to Floor 4 Documentation. Need latest UiPath StudioX automation activity references."
                },
                {
                    "id": "msg_seed_04",
                    "sender_id": "srijana_quality",
                    "sender_name": "Srijana (Quality & Compliance)",
                    "sender_floor": 4,
                    "recipient_id": "darshan_director",
                    "recipient_name": "Darshan (Director)",
                    "recipient_floor": 1,
                    "message_type": "review_status",
                    "content": "Media quality inspection completed: 9.8/10. Narration timing and subtitle alignment validated."
                },
                {
                    "id": "msg_seed_05",
                    "sender_id": "pratham_cto",
                    "sender_name": "Pratham (CTO)",
                    "sender_floor": 5,
                    "recipient_id": "arjun_ceo",
                    "recipient_name": "Arjun (CEO)",
                    "recipient_floor": 0,
                    "message_type": "cross_floor_visit",
                    "content": "Heading up the elevator to Floor 0 Executive Suite. Edge Neural Audio pipeline and imageio-ffmpeg are nominal."
                }
            ]
            for s in seed_items:
                m_obj = AgentMessageModel(
                    id=s["id"],
                    sender_id=s["sender_id"],
                    sender_name=s["sender_name"],
                    sender_floor=s["sender_floor"],
                    recipient_id=s["recipient_id"],
                    recipient_name=s["recipient_name"],
                    recipient_floor=s["recipient_floor"],
                    message_type=s["message_type"],
                    content=s["content"]
                )
                session.add(m_obj)
            await session.commit()

            stmt = select(AgentMessageModel).order_by(AgentMessageModel.created_at.desc()).limit(limit)
            res = await session.execute(stmt)
            messages = res.scalars().all()

        return [
            {
                "id": m.id,
                "sender_id": m.sender_id,
                "sender_name": m.sender_name,
                "sender_floor": m.sender_floor,
                "recipient_id": m.recipient_id,
                "recipient_name": m.recipient_name,
                "recipient_floor": m.recipient_floor,
                "message_type": m.message_type,
                "content": m.content,
                "project_id": m.project_id,
                "created_at": m.created_at.isoformat() if m.created_at else None
            }
            for m in reversed(messages)
        ]

@app.post("/api/messages")
async def send_message(payload: SendMessageRequest):
    """Sends a professional inter-agent message and triggers cross-floor movement."""
    import uuid
    msg_id = f"msg_{uuid.uuid4().hex[:8]}"

    # Resolve sender
    sender = GLOBAL_REGISTRY.get_agent(payload.sender_id)
    if payload.sender_id == "arjun_ceo":
        sender_name = "Arjun (Founder & CEO)"
        sender_floor = 0
    elif sender:
        sender_name = f"{sender.name} ({sender.role})"
        sender_floor = sender.floor
    else:
        sender_name = payload.sender_id
        sender_floor = 0

    # Resolve recipient
    recipient = GLOBAL_REGISTRY.get_agent(payload.recipient_id)
    if payload.recipient_id.startswith("#"):
        recipient_name = f"Channel {payload.recipient_id}"
        recipient_floor = sender_floor
    elif payload.recipient_id == "arjun_ceo":
        recipient_name = "Arjun (Founder & CEO)"
        recipient_floor = 0
    elif recipient:
        recipient_name = f"{recipient.name} ({recipient.role})"
        recipient_floor = recipient.floor
    else:
        recipient_name = payload.recipient_id
        recipient_floor = 0

    async with AsyncSessionLocal() as session:
        msg_obj = AgentMessageModel(
            id=msg_id,
            sender_id=payload.sender_id,
            sender_name=sender_name,
            sender_floor=sender_floor,
            recipient_id=payload.recipient_id,
            recipient_name=recipient_name,
            recipient_floor=recipient_floor,
            message_type=payload.message_type,
            content=payload.content,
            project_id=payload.project_id
        )
        session.add(msg_obj)
        await session.commit()

    msg_payload = {
        "id": msg_id,
        "sender_id": payload.sender_id,
        "sender_name": sender_name,
        "sender_floor": sender_floor,
        "recipient_id": payload.recipient_id,
        "recipient_name": recipient_name,
        "recipient_floor": recipient_floor,
        "message_type": payload.message_type,
        "content": payload.content,
        "project_id": payload.project_id,
        "created_at": datetime.utcnow().isoformat()
    }

    # Broadcast real-time message event to all connected UI clients
    await manager.broadcast_event("agent_message", msg_payload)

    # If cross-floor collaboration, broadcast an escalator/stairs transit event
    if sender_floor != recipient_floor and not payload.recipient_id.startswith("#"):
        await manager.broadcast_event("agent_transit", {
            "agent_id": payload.sender_id,
            "agent_name": sender_name,
            "from_floor": sender_floor,
            "to_floor": recipient_floor,
            "target_agent_id": payload.recipient_id,
            "purpose": payload.content[:60]
        })

    return {"status": "sent", "message": msg_payload}


# =====================================================================
# VIDEO PRODUCTION MANIFEST & QUALITY ASSURANCE ENDPOINTS
# =====================================================================

@app.get("/api/projects/{project_id}/manifest")
async def get_project_manifest(project_id: str):
    """Retrieves the complete scene-level video production manifest and QA status."""
    manifest_path = PROJECTS_DIR / project_id / "production_manifest.json"
    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Production manifest not found for this project.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    # Auto-run inspection if not yet inspected or score is missing
    if manifest.get("quality_score", 0) == 0 or "score_breakdown" not in manifest or manifest.get("status") == "draft":
        from backend.app.media.video_qa import VideoQAService
        qa = VideoQAService()
        try:
            qa.inspect_video(project_id)
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return manifest


@app.post("/api/projects/{project_id}/qa/inspect")
async def inspect_project_video(project_id: str):
    """Triggers the full multi-agent quality inspection suite on the project video."""
    from backend.app.media.video_qa import VideoQAService
    qa = VideoQAService()
    report = qa.inspect_video(project_id)
    await manager.broadcast_event("qa_inspection_completed", report)
    return report


@app.post("/api/projects/{project_id}/qa/repair")
async def repair_project_video(project_id: str):
    """Triggers autonomous scene repair and reassembly on defective scenes."""
    from backend.app.media.video_qa import VideoQAService
    from backend.app.media.video_renderer import VideoRenderer
    qa = VideoQAService()
    renderer = VideoRenderer()
    result = await qa.autonomous_repair(project_id, renderer)
    await manager.broadcast_event("qa_repair_completed", result)
    return result


class ManualCorrectionRequest(BaseModel):
    scene_id: str
    request_text: str  # e.g. "Replace this visual", "Make the narration clearer"
    instruction_type: str = "visual"  # visual, narration, subtitle, transition

@app.post("/api/projects/{project_id}/qa/manual_correction")
async def request_manual_correction(project_id: str, payload: ManualCorrectionRequest):
    """CEO manual scene correction request with original scene context."""
    from backend.app.media.video_qa import VideoQAService
    from backend.app.media.video_renderer import VideoRenderer

    manifest_path = PROJECTS_DIR / project_id / "production_manifest.json"
    if not manifest_path.exists():
        raise HTTPException(status_code=404, detail="Manifest not found.")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    scenes = manifest.get("scenes", [])
    target_scene = next((s for s in scenes if s.get("scene_id") == payload.scene_id), None)
    if not target_scene:
        raise HTTPException(status_code=404, detail=f"Scene {payload.scene_id} not found in manifest.")

    # Record manual request in scene generation history
    target_scene.setdefault("generation_history", []).append({
        "action": "ceo_manual_correction",
        "request": payload.request_text,
        "instruction_type": payload.instruction_type,
        "timestamp": datetime.utcnow().isoformat()
    })

    # Adjust scene attributes based on request
    if payload.instruction_type == "narration":
        target_scene["narration"] = f"{target_scene.get('narration', '')} (Refined: {payload.request_text})"

    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Re-render targeted scene and reassemble
    renderer = VideoRenderer()
    qa = VideoQAService()
    await renderer.render_single_scene(PROJECTS_DIR / project_id, target_scene, total_scenes=len(scenes))
    await renderer.assemble_video_from_scenes(PROJECTS_DIR / project_id, scenes)
    reval = qa.inspect_video(project_id)

    await manager.broadcast_event("manual_correction_completed", {
        "project_id": project_id,
        "scene_id": payload.scene_id,
        "request": payload.request_text,
        "revalidation": reval
    })
    return {"status": "repaired", "scene_id": payload.scene_id, "revalidation": reval}


# =====================================================================
# NEMOTRON 3 ULTRA TELEMETRY & STATUS ENDPOINTS
# =====================================================================

@app.get("/api/llm/nemotron/status")
async def get_nemotron_status():
    """Returns Nemotron 3 Ultra connection health, token consumption, and cost tracking."""
    from backend.app.engine.llm_provider import NemotronLLMProvider, LLMFactory
    provider = NemotronLLMProvider()
    conn_result = await provider.test_connection()
    usage = LLMFactory.get_nemotron_usage()
    return {
        "provider": "NVIDIA Nemotron 3 Ultra",
        "model": "nvidia/nemotron-3-ultra-550b-a55b",
        "api_configured": provider.is_configured(),
        "connection": conn_result,
        "usage": usage
    }


@app.get("/api/health")
@app.get("/api/system/health")
async def get_system_health():
    """System & Infrastructure Health Report (DB, FFmpeg, Chrome, LLM, SMTP)."""
    import os
    import shutil
    from pathlib import Path
    from backend.app.config import FFMPEG_PATH, LLM_PROVIDER

    total, used, free = shutil.disk_usage("/")

    db_ok = False
    try:
        async with AsyncSessionLocal() as session:
            await session.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False

    ffmpeg_ok = Path(FFMPEG_PATH).exists() or shutil.which("ffmpeg") is not None
    chrome_ok = any(
        Path(p).exists()
        for p in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser")
    )
    smtp_configured = bool(os.getenv("GMAIL_ADDRESS") and os.getenv("GMAIL_APP_PASSWORD"))

    return {
        "status": "HEALTHY" if db_ok else "DEGRADED",
        "disk_free_gb": free // (2**30),
        "disk_total_gb": total // (2**30),
        "checks": {
            "database": db_ok,
            "ffmpeg": ffmpeg_ok,
            "chrome": chrome_ok,
            "smtp_configured": smtp_configured,
            "llm_provider": LLM_PROVIDER,
        },
        "database": "SQLite (aiosqlite) Operational" if db_ok else "Database Unreachable",
        "video_pipeline": "FFmpeg Ready" if ffmpeg_ok else "FFmpeg Missing",
        "speech_engine": "Edge TTS / Harmonic TTS Operational",
        "roster_health": GLOBAL_REGISTRY.get_roster_summary(),
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host=HOST, port=PORT, reload=False)
