"""
Visual & Audio Vibe Presets, Length-to-Word-Count Planner, and 0-100% Progress Tracker
for Project Autonomia.

Single source of truth shared by:
- Chrome renderer (`chrome_scene_renderer.mjs`)
- Procedural music bed (`audio_bed.py`)
- StoryboardDirector & RendererAdapterRegistry
- FastAPI routes (`/api/media/vibes`, `/api/projects/{id}/progress`, `/api/projects/{id}/start-render`)
- Frontend 3-step `DraftScriptModal` wizard
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.app.config import PROJECTS_DIR

DEFAULT_SPEAKING_WPM = 145

VIBE_PRESETS: List[Dict[str, Any]] = [
    {
        "id": "obsidian_tech",
        "label": "Obsidian Tech",
        "tagline": "Sleek dark slate · crisp cyan · restrained amber accent",
        "description": "Balanced developer-tutorial aesthetic with dark non-orange header, subtle glass depth, and upbeat subtle synth bed.",
        "is_light": False,
        "music_mood": "tech_pulse",
        "music_label": "Subtle Tech Pulse",
        "adapter": "chrome_tutorial",
        "image_style": "conceptual",
        "swatches": ["#070b13", "#111827", "#38bdf8", "#fa4616"],
        "preview_url": "/assets/vibes/obsidian_tech.jpg",
    },
    {
        "id": "clean_studio",
        "label": "Clean Light Studio",
        "tagline": "Bright editorial white · slate ink · cobalt highlights",
        "description": "Airy daytime documentation feel inspired by modern engineering blogs, paired with a calm acoustic chord bed.",
        "is_light": True,
        "music_mood": "calm_acoustic",
        "music_label": "Calm Acoustic",
        "adapter": "chrome_tutorial",
        "image_style": "editorial",
        "swatches": ["#f8fafc", "#e2e8f0", "#0284c7", "#0f172a"],
        "preview_url": "/assets/vibes/clean_studio.jpg",
    },
    {
        "id": "emerald_enterprise",
        "label": "Emerald Enterprise",
        "tagline": "Deep forest-slate · crisp emerald · champagne gold",
        "description": "Executive, high-trust enterprise look ideal for ROI, Process Mining, banking, and architecture briefings.",
        "is_light": False,
        "music_mood": "corporate_warm",
        "music_label": "Corporate Warm",
        "adapter": "chrome_tutorial",
        "image_style": "photorealistic",
        "swatches": ["#061310", "#0f2922", "#10b981", "#eab308"],
        "preview_url": "/assets/vibes/emerald_enterprise.jpg",
    },
    {
        "id": "midnight_indigo",
        "label": "Midnight Indigo AI",
        "tagline": "Deep indigo · electric violet · frosted ice cyan",
        "description": "Modern AI & RAG explainer mood with soft violet illumination and atmospheric neural synth harmonies.",
        "is_light": False,
        "music_mood": "neural_ambient",
        "music_label": "Neural Ambient",
        "adapter": "chrome_tutorial",
        "image_style": "cinematic",
        "swatches": ["#0b0e1e", "#171c3a", "#818cf8", "#67e8f9"],
        "preview_url": "/assets/vibes/midnight_indigo.jpg",
    },
    {
        "id": "warm_editorial",
        "label": "Warm Editorial Sand",
        "tagline": "Soft parchment linen · espresso ink · terracotta & teal",
        "description": "Friendly, human storytelling aesthetic — stands out dramatically from typical dark-mode tech tutorials.",
        "is_light": True,
        "music_mood": "editorial_soft",
        "music_label": "Soft Editorial",
        "adapter": "chrome_tutorial",
        "image_style": "editorial",
        "swatches": ["#faf5ee", "#efe6d8", "#c2410c", "#0f766e"],
        "preview_url": "/assets/vibes/warm_editorial.jpg",
    },
    {
        "id": "cyber_teal_lab",
        "label": "Cyber Teal Lab",
        "tagline": "Deep ocean teal · luminous aqua · crisp coral pops",
        "description": "Energetic hands-on lab vibe for automation builds, APIs, webhooks, and rapid beginner tutorials.",
        "is_light": False,
        "music_mood": "upbeat_synth",
        "music_label": "Upbeat Synth",
        "adapter": "chrome_tutorial",
        "image_style": "conceptual",
        "swatches": ["#041418", "#0b2a31", "#14b8a6", "#fb7185"],
        "preview_url": "/assets/vibes/cyber_teal_lab.jpg",
    },
]

VIBE_BY_ID: Dict[str, Dict[str, Any]] = {v["id"]: v for v in VIBE_PRESETS}


def get_vibe_preset(vibe_id: Optional[str]) -> Dict[str, Any]:
    """Resolves a vibe preset by ID, falling back to `obsidian_tech`."""
    key = (vibe_id or "").strip().lower()
    if key in VIBE_BY_ID:
        return VIBE_BY_ID[key]
    if key in ("autonomia_dark", "educational_documentary", "motion_graphics"):
        return VIBE_BY_ID["obsidian_tech"]
    return VIBE_BY_ID["obsidian_tech"]


def compute_target_word_count(duration_minutes: float, wpm: int = DEFAULT_SPEAKING_WPM) -> Dict[str, Any]:
    """
    Calculates target narration word count, min/max range, and recommended sections/beats
    strictly from the requested video duration.
    """
    mins = max(0.5, min(60.0, float(duration_minutes or 7.5)))
    target = int(round(mins * wpm))
    min_words = max(40, int(round(target * 0.90)))
    max_words = int(round(target * 1.10))
    if mins <= 1.2:
        sections, beats = 3, 4
    elif mins <= 3.0:
        sections, beats = 5, 8
    elif mins <= 5.5:
        sections, beats = 6, 14
    elif mins <= 9.0:
        sections, beats = 7, 20
    else:
        sections = min(14, max(8, int(round(mins * 0.95))))
        beats = min(40, max(22, int(round(mins * 2.6))))
    return {
        "duration_minutes": round(mins, 2),
        "wpm": wpm,
        "target_words": target,
        "min_words": min_words,
        "max_words": max_words,
        "recommended_sections": sections,
        "recommended_visual_beats": beats,
    }


def _progress_path(project_id: str) -> Path:
    d = Path(PROJECTS_DIR) / project_id
    d.mkdir(parents=True, exist_ok=True)
    return d / "progress.json"


def write_project_progress(
    project_id: str,
    percent: float,
    stage: str,
    message: str,
    status: str = "running",
    extra: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Persists real 0–100% pipeline progress atomically for live frontend polling."""
    pct = max(0.0, min(100.0, round(float(percent), 1)))
    payload: Dict[str, Any] = {
        "project_id": project_id,
        "percent": pct,
        "stage": stage,
        "message": message,
        "status": status,  # idle | running | completed | failed | awaiting_approval
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    if extra:
        payload.update(extra)
    p = _progress_path(project_id)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    tmp.replace(p)
    return payload


def read_project_progress(project_id: str) -> Dict[str, Any]:
    """Reads persisted progress or returns honest initial idle state."""
    p = Path(PROJECTS_DIR) / project_id / "progress.json"
    if not p.exists():
        # If master already exists, report 100% complete cleanly
        master = Path(PROJECTS_DIR) / project_id / "master_16x9.mp4"
        if master.exists():
            return {
                "project_id": project_id,
                "percent": 100.0,
                "stage": "completed",
                "message": "Video render completed and ready for review.",
                "status": "completed",
                "updated_at": datetime.fromtimestamp(master.stat().st_mtime, timezone.utc).isoformat(),
            }
        return {
            "project_id": project_id,
            "percent": 0.0,
            "stage": "idle",
            "message": "Waiting to start.",
            "status": "idle",
            "updated_at": None,
        }
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return {
            "project_id": project_id,
            "percent": 0.0,
            "stage": "unknown",
            "message": "Could not parse progress file.",
            "status": "idle",
            "updated_at": None,
        }
