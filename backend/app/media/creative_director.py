"""
AUTONOMIA Pre-Render Scene-Planning & Creative-Direction Layer.

Transforms a raw topic/script into a structured, cohesive directorial blueprint
(`creative_direction_plan.json`) *before* audio synthesis or visual rendering begins.

Every scene is explicitly planned across the five Creative Direction dimensions:
1. Narrative purpose  (What should the viewer understand?)
2. Visual concept     (What visual metaphor/format & lighting environment fits?)
3. Motion design      (How do the 3 beats, camera motion, and transition evolve?)
4. Audio direction    (What pacing, TTS speed, music energy, and pause timing fit?)
5. Emotional direction (What should the viewer feel?)
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


VISUAL_FORMATS: Tuple[str, ...] = (
    "hero_stat",
    "myth_vs_reality",
    "pipeline_flow",
    "timeline_roadmap",
    "kinetic_quote",
    "split_comparison",
)

CAMERA_MOTIONS: Tuple[str, ...] = (
    "push_in",
    "pull_back",
    "pan_right",
    "pan_left",
    "diagonal_drift",
)

TRANSITIONS: Tuple[str, ...] = (
    "fade",
    "wipeleft",
    "smoothleft",
    "dissolve",
)


@dataclass
class DirectedScenePlan:
    scene_id: str
    scene_number: int
    narrative_act: str
    narrative_purpose: str
    visual_concept: str
    visual_format: str
    environment_theme: str  # "dark" | "light" | "neutral"
    emotion: str
    emotional_direction: str
    pacing: str  # "fast" | "moderate" | "slow"
    tts_speed: float
    music_energy: str  # "low" | "medium" | "high"
    pause_after_s: float
    camera_motion: str
    transition_out: str
    headline: str
    key_stat: str
    focal_points: List[str] = field(default_factory=list)
    beat_plan: List[str] = field(default_factory=list)


@dataclass
class CreativeDirectionPlan:
    project_id: str
    project_title: str
    format_type: str  # "short" | "full_video"
    tone_profile: str
    visual_identity: str
    created_at: str
    scenes: List[DirectedScenePlan]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "project_id": self.project_id,
            "project_title": self.project_title,
            "format_type": self.format_type,
            "tone_profile": self.tone_profile,
            "visual_identity": self.visual_identity,
            "created_at": self.created_at,
            "scene_count": len(self.scenes),
            "scenes": [asdict(s) for s in self.scenes],
        }


class CreativeDirector:
    """
    Pre-render scene planner and continuity director.
    Ensures pacing, lighting polarity, visual formats, camera moves,
    and concise on-screen typography are planned holistically across the entire story.
    """

    def _detect_tone_profile(self, title: str, scenes: List[Dict[str, Any]]) -> str:
        corpus = (title + " " + " ".join(str(s.get("narration") or "") for s in scenes[:4])).lower()
        if any(k in corpus for k in ("security", "compliance", "audit", "governance", "risk", "legal")):
            return "serious_documentary"
        if any(k in corpus for k in ("2027", "future", "career", "jobs", "transform", "positive", "inspire")):
            return "inspiring_editorial"
        if any(k in corpus for k in ("studio", "orchestrator", "trigger", "selector", "workflow", "api", "debug")):
            return "technical_masterclass"
        return "cinematic_explainer"

    def _classify_act(self, idx: int, total: int, text_lower: str) -> str:
        if idx == 0:
            return "hook"
        if idx == total - 1:
            return "conclusion"
        if idx == 1 and total >= 5:
            return "context"
        if any(k in text_lower for k in ("myth", "fear", "problem", "bottleneck", "replace", "risk", "challenge")):
            return "problem"
        if any(k in text_lower for k in ("discover", "secret", "breakthrough", "truth", "reality", "shift", "revelation")):
            return "revelation"
        if any(k in text_lower for k in ("step", "workflow", "pipeline", "demo", "build", "trigger", "process", "extract")):
            return "demonstration"
        return "explanation"

    def _choose_visual_format(
        self,
        scene: Dict[str, Any],
        act: str,
        idx: int,
        last_format: Optional[str],
    ) -> str:
        explicit = str(scene.get("visual_format") or "").strip().lower()
        if explicit in VISUAL_FORMATS and explicit != last_format:
            return explicit

        text = f"{scene.get('title', '')} {scene.get('narration', '')}".lower()
        candidates: List[str] = []

        if any(k in text for k in ("myth", "fear", "replace", "reality", "instead of", "versus", "vs")):
            candidates.append("myth_vs_reality")
        if any(k in text for k in ("step", "pipeline", "workflow", "first", "then", "next", "extract", "trigger", "bot")):
            candidates.append("pipeline_flow")
        if any(k in text for k in ("timeline", "roadmap", "2025", "2026", "2027", "decade", "phase", "future")):
            candidates.append("timeline_roadmap")
        if re.search(r"\b(\d+%|\d+x|20\d{2})\b", text) or act == "hook":
            candidates.append("hero_stat")
        if any(k in text for k in ("compare", "manual", "before", "after", "faster", "hours", "minutes")):
            candidates.append("split_comparison")
        if act in ("revelation", "conclusion"):
            candidates.append("kinetic_quote")

        for fmt in candidates:
            if fmt != last_format:
                return fmt

        # Deterministic rotation fallback guaranteeing no consecutive repeats
        start = idx % len(VISUAL_FORMATS)
        for offset in range(len(VISUAL_FORMATS)):
            fmt = VISUAL_FORMATS[(start + offset) % len(VISUAL_FORMATS)]
            if fmt != last_format:
                return fmt
        return "hero_stat"

    def _choose_lighting_theme(self, act: str, tone_profile: str, idx: int, last_theme: Optional[str]) -> str:
        # Vary dark, light, and neutral environments purposefully per act
        if act in ("hook", "revelation"):
            preferred = "dark"
        elif act in ("explanation", "demonstration"):
            preferred = "light" if tone_profile in ("inspiring_editorial", "cinematic_explainer") else "neutral"
        elif act == "problem":
            preferred = "dark"
        elif act == "conclusion":
            preferred = "dark"
        else:
            preferred = "neutral"

        # Prevent long monotonous runs of >2 identical themes
        if idx >= 2 and preferred == last_theme and idx % 3 == 2:
            return "light" if preferred == "dark" else "neutral"
        return preferred

    def _choose_pacing_and_audio(
        self,
        act: str,
        is_short: bool,
        scene: Dict[str, Any],
    ) -> Tuple[str, float, str, float]:
        explicit_pacing = str(scene.get("pacing") or "").strip().lower()
        if act == "hook":
            pacing = "fast"
            music_energy = "high"
            pause_after = 0.20 if is_short else 0.40
        elif act in ("demonstration", "problem"):
            pacing = explicit_pacing if explicit_pacing in ("fast", "moderate", "slow") else ("fast" if is_short else "moderate")
            music_energy = "high" if is_short else "medium"
            pause_after = 0.25 if is_short else 0.55
        elif act == "revelation":
            pacing = "slow" if not is_short else "moderate"
            music_energy = "medium"
            pause_after = 0.40 if is_short else 0.90
        elif act == "conclusion":
            pacing = "moderate"
            music_energy = "medium"
            pause_after = 0.35 if is_short else 0.85
        else:
            pacing = explicit_pacing if explicit_pacing in ("fast", "moderate", "slow") else "moderate"
            music_energy = "medium" if is_short else "low"
            pause_after = 0.25 if is_short else 0.65

        if is_short:
            speed = 1.24 if pacing == "fast" else (1.16 if pacing == "moderate" else 1.10)
        else:
            speed = 1.10 if pacing == "fast" else (1.03 if pacing == "moderate" else 0.95)
        return pacing, round(speed, 2), music_energy, pause_after

    def _choose_camera_and_transition(
        self,
        act: str,
        idx: int,
        last_camera: Optional[str],
    ) -> Tuple[str, str]:
        act_camera = {
            "hook": "push_in",
            "context": "pull_back",
            "problem": "diagonal_drift",
            "explanation": "pan_right",
            "demonstration": "pan_left",
            "revelation": "push_in",
            "conclusion": "pull_back",
        }
        cam = act_camera.get(act, CAMERA_MOTIONS[idx % len(CAMERA_MOTIONS)])
        if cam == last_camera:
            cam = CAMERA_MOTIONS[(CAMERA_MOTIONS.index(cam) + 1) % len(CAMERA_MOTIONS)]

        trans = TRANSITIONS[idx % len(TRANSITIONS)]
        return cam, trans

    def _distill_visual_text(self, scene: Dict[str, Any], project_title: str) -> Tuple[str, str, List[str]]:
        raw_title = str(scene.get("title") or project_title).strip()
        headline_words = raw_title.split()
        headline = " ".join(headline_words[:8])

        narration = str(scene.get("narration") or raw_title).strip()
        explicit_stat = str(scene.get("key_stat") or "").strip()
        if explicit_stat:
            key_stat = explicit_stat[:10]
        else:
            m = re.search(r"\b(20\d{2}|\d+%|\+?\d+x|\$\d+[kmb]?)\b", f"{raw_title} {narration}", re.IGNORECASE)
            key_stat = m.group(1) if m else ""

        raw_steps = scene.get("steps") if isinstance(scene.get("steps"), list) else []
        focal_points: List[str] = []
        for st in raw_steps[:4]:
            words = str(st).strip().split()
            if words:
                focal_points.append(" ".join(words[:10]))

        if not focal_points:
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", narration) if s.strip()]
            for sent in sentences[:3]:
                words = sent.split()
                focal_points.append(" ".join(words[:10]) + ("..." if len(words) > 10 else ""))

        if not focal_points:
            focal_points = [headline]

        return headline, key_stat, focal_points

    def _emotion_for_act(self, act: str, tone_profile: str) -> Tuple[str, str]:
        mapping = {
            "hook": ("hook", "Immediate curiosity and forward momentum"),
            "context": ("serious", "Grounded clarity on why this matters now"),
            "problem": ("dramatic", "Tension around the status quo and manual friction"),
            "explanation": ("serious", "Structured understanding without cognitive overload"),
            "demonstration": ("playful", "Tangible momentum watching automation in action"),
            "revelation": ("inspirational", "Aha-moment clarity and strategic elevation"),
            "conclusion": ("inspirational", "Confident, memorable takeaway"),
        }
        emo, desc = mapping.get(act, ("serious", "Clear, purposeful engagement"))
        if tone_profile == "serious_documentary" and emo == "playful":
            emo = "serious"
            desc = "Measured technical precision"
        return emo, desc

    def plan_production(
        self,
        project_id: str,
        script_data: Dict[str, Any],
        is_short: bool = False,
    ) -> CreativeDirectionPlan:
        """
        Builds a complete, continuity-checked CreativeDirectionPlan from script_data.
        """
        raw_title = script_data.get("title") or "UiPath Studio Masterclass"
        if isinstance(raw_title, dict):
            project_title = str(raw_title.get("main") or raw_title.get("thumbnail") or "UiPath Studio Masterclass")
        else:
            project_title = str(raw_title)

        raw_scenes = script_data.get("scenes", []) or [{"title": project_title, "narration": project_title}]
        tone_profile = self._detect_tone_profile(project_title, raw_scenes)
        total = len(raw_scenes)

        directed_scenes: List[DirectedScenePlan] = []
        last_format: Optional[str] = None
        last_camera: Optional[str] = None
        last_theme: Optional[str] = None

        for idx, sc in enumerate(raw_scenes):
            scene_id = str(sc.get("scene_id") or f"scene_{idx + 1:02d}")
            narration = str(sc.get("narration") or sc.get("title") or project_title).strip()
            text_lower = f"{sc.get('title', '')} {narration}".lower()

            act = self._classify_act(idx, total, text_lower)
            visual_format = self._choose_visual_format(sc, act, idx, last_format)
            theme = self._choose_lighting_theme(act, tone_profile, idx, last_theme)
            pacing, tts_speed, music_energy, pause_after = self._choose_pacing_and_audio(act, is_short, sc)
            camera_motion, transition_out = self._choose_camera_and_transition(act, idx, last_camera)
            headline, key_stat, focal_points = self._distill_visual_text(sc, project_title)
            emotion, emotional_direction = self._emotion_for_act(act, tone_profile)

            narrative_purpose = str(
                sc.get("narrative_purpose")
                or f"[{act.upper()}] Communicate: {headline}"
            )
            visual_concept = (
                f"{visual_format} on {theme} canvas highlighting "
                f"{key_stat or focal_points[0]}"
            )
            beat_plan = [
                f"Beat 0 (Hook): Establish '{headline}' with {camera_motion}",
                f"Beat 1 (Develop): Reveal '{focal_points[min(1, len(focal_points) - 1)]}'",
                f"Beat 2 (Resolve): Synthesize takeaway & transition ({transition_out})",
            ]

            directed_scenes.append(
                DirectedScenePlan(
                    scene_id=scene_id,
                    scene_number=idx + 1,
                    narrative_act=act,
                    narrative_purpose=narrative_purpose,
                    visual_concept=visual_concept,
                    visual_format=visual_format,
                    environment_theme=theme,
                    emotion=emotion,
                    emotional_direction=emotional_direction,
                    pacing=pacing,
                    tts_speed=tts_speed,
                    music_energy=music_energy,
                    pause_after_s=pause_after,
                    camera_motion=camera_motion,
                    transition_out=transition_out,
                    headline=headline,
                    key_stat=key_stat,
                    focal_points=focal_points,
                    beat_plan=beat_plan,
                )
            )
            last_format = visual_format
            last_camera = camera_motion
            last_theme = theme

        return CreativeDirectionPlan(
            project_id=project_id,
            project_title=project_title,
            format_type="short" if is_short else "full_video",
            tone_profile=tone_profile,
            visual_identity="AUTONOMIA Cinematic Tech Editorial (Dynamic Dark/Neutral/Light Polarity)",
            created_at=datetime.utcnow().isoformat(),
            scenes=directed_scenes,
        )

    def direct_project(
        self,
        project_id: str,
        script_data: Dict[str, Any],
        output_dir: Path,
        is_short: bool = False,
    ) -> Tuple[CreativeDirectionPlan, List[Dict[str, Any]]]:
        """
        Plans creative direction, writes `creative_direction_plan.json` to `output_dir`,
        and returns `(plan, enriched_scenes)` ready for audio synthesis and rendering.
        """
        output_dir.mkdir(parents=True, exist_ok=True)
        plan = self.plan_production(project_id, script_data, is_short=is_short)

        plan_path = output_dir / "creative_direction_plan.json"
        plan_path.write_text(json.dumps(plan.to_dict(), indent=2), encoding="utf-8")

        raw_scenes = script_data.get("scenes", []) or [{"title": plan.project_title, "narration": plan.project_title}]
        enriched_scenes: List[Dict[str, Any]] = []
        for raw_sc, dir_sc in zip(raw_scenes, plan.scenes):
            merged = dict(raw_sc)
            merged.update({
                "scene_id": dir_sc.scene_id,
                "scene_number": dir_sc.scene_number,
                "narrative_act": dir_sc.narrative_act,
                "narrative_purpose": dir_sc.narrative_purpose,
                "visual_concept": dir_sc.visual_concept,
                "visual_format": dir_sc.visual_format,
                "environment_theme": dir_sc.environment_theme,
                "emotion": dir_sc.emotion,
                "emotional_direction": dir_sc.emotional_direction,
                "pacing": dir_sc.pacing,
                "tts_speed": dir_sc.tts_speed,
                "music_energy": dir_sc.music_energy,
                "pause_after_s": dir_sc.pause_after_s,
                "camera_motion": dir_sc.camera_motion,
                "transition_out": dir_sc.transition_out,
                "headline": dir_sc.headline,
                "key_stat": dir_sc.key_stat,
                "steps": dir_sc.focal_points,
                "beat_plan": dir_sc.beat_plan,
                "motion_beats": 3,
            })
            enriched_scenes.append(merged)

        return plan, enriched_scenes
