"""
Hybrid Creative Director & Dynamic Storyboard Generator for Project Autonomia.
Transforms a verified script and research brief into a per-scene hybrid production
specification combining:
1. Cinematic storytelling (atmospheric openers/closers via approved stills)
2. Continuous animated technical diagrams (all 11 official archetypes R01-R11)
3. Authentic software demonstrations (real recordings & annotated genuine screenshots)
Preserves full backward compatibility with existing callers and visual styles.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from backend.app.engine.draft_script_parser import synthesize_concise_step, truncate_at_word_boundary
from backend.app.media.image_generation import (
    STRATEGY_AI_GENERATED_IMAGE,
    STRATEGY_GENUINE_RECORDING,
    STRATEGY_GENUINE_SCREENSHOT,
    STRATEGY_PROGRAMMATIC_DIAGRAM,
    STRATEGY_REUSABLE_ASSET,
    ImageGenerationService,
    build_scene_image_prompt,
)
from backend.app.media.renderer_adapters import APPROVED_CINEMATIC_STILLS, STYLE_TO_ADAPTER

VISUAL_STYLES = {
    # Phase 2.6 Creative Director 5 core styles
    "corporate_cinematic": {
        "id": "corporate_cinematic",
        "label": "Corporate Cinematic",
        "aspect_ratio": "16:9",
        "adapter": "cinematic_image_led",
        "description": "High-impact cinematic imagery with lower-third typography and smooth camera motion.",
    },
    "educational_documentary": {
        "id": "educational_documentary",
        "label": "Educational Documentary (Hybrid)",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Hybrid YouTube explainer mixing cinematic bookends, animated R01-R11 diagrams, and genuine software demos.",
    },
    "motion_graphics": {
        "id": "motion_graphics",
        "label": "Motion Graphics Explainer",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Continuous animated diagrams, flowcharts, timelines, and kinetic step highlights.",
    },
    "product_showcase": {
        "id": "product_showcase",
        "label": "Product Showcase",
        "aspect_ratio": "16:9",
        "adapter": "cinematic_image_led",
        "description": "Image-led showcase combining approved cinematic stills with conceptual disclaimers.",
    },
    "social_short_form": {
        "id": "social_short_form",
        "label": "Social Short-Form (9:16)",
        "aspect_ratio": "9:16",
        "adapter": "social_short_form",
        "description": "Vertical 1080x1920 mobile-first pacing with punchy visual beats.",
    },
    # Existing UI themes preserved for backward compatibility
    "autonomia_dark": {
        "id": "autonomia_dark",
        "label": "Autonomia Dark Studio",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Deep obsidian canvas, crisp glass cards, UiPath Orange (#fa4616) & Cyan accents.",
    },
    "clean_studio": {
        "id": "clean_studio",
        "label": "Clean Light Studio",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Bright editorial light slate background for high daytime readability.",
    },
    "high_contrast_orange": {
        "id": "high_contrast_orange",
        "label": "High-Contrast Community Brand",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Pure black backdrop with bold white typography and vivid UiPath Orange highlights.",
    },
    # 6 distinct curated visual + audio vibe presets
    "obsidian_tech": {
        "id": "obsidian_tech",
        "label": "Obsidian Tech",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Sleek dark slate canvas, restrained amber dot, crisp cyan accents & subtle tech pulse.",
    },
    "emerald_enterprise": {
        "id": "emerald_enterprise",
        "label": "Emerald Enterprise",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Deep forest-slate executive look with emerald & champagne gold accents.",
    },
    "midnight_indigo": {
        "id": "midnight_indigo",
        "label": "Midnight Indigo AI",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Deep indigo backdrop with electric violet, ice cyan & neural ambient bed.",
    },
    "warm_editorial": {
        "id": "warm_editorial",
        "label": "Warm Editorial Sand",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Soft parchment linen theme with espresso ink, terracotta & teal accents.",
    },
    "cyber_teal_lab": {
        "id": "cyber_teal_lab",
        "label": "Cyber Teal Lab",
        "aspect_ratio": "16:9",
        "adapter": "chrome_tutorial",
        "description": "Deep ocean teal canvas with aqua & coral accents and upbeat synth bed.",
    },
}

# Official 11 diagram archetypes distilled from visual reference library (R01-R11)
DIAGRAM_ARCHETYPES: Dict[str, Dict[str, str]] = {
    "architecture_loop": {"ref": "R01", "role": "big_picture", "label": "Continuous Enterprise Loop", "animation": "orbit_ring_pulse"},
    "branching_router_flow": {"ref": "R02", "role": "conditional_logic", "label": "Branching Logic Router", "animation": "packet_split_branch"},
    "document_scan_pipeline": {"ref": "R03", "role": "extraction_mechanics", "label": "Optical Scan Pipeline", "animation": "optical_beam_extract"},
    "ecosystem_pipeline": {"ref": "R04", "role": "big_picture", "label": "Studio -> Orchestrator -> Robots", "animation": "energy_conduit_flow"},
    "agent_hub_spoke": {"ref": "R05", "role": "concept_explanation", "label": "Agent Hub & Tool Spokes", "animation": "radial_spoke_spotlight"},
    "dark_rag_flow": {"ref": "R06", "role": "concept_explanation", "label": "Dual-Stream RAG Convergence", "animation": "dual_stream_merge"},
    "layered_stack_explainer": {"ref": "R07", "role": "concept_explanation", "label": "Layered Isometric Stack", "animation": "stack_layer_separate"},
    "feedback_pipeline": {"ref": "R08", "role": "applied_walkthrough", "label": "Pipeline With Feedback Arc", "animation": "forward_and_retry_arc"},
    "ui_extraction_conceptual": {"ref": "R09", "role": "extraction_mechanics", "label": "Conceptual UI Extraction Flow", "animation": "ocr_box_sequence"},
    "orchestrator_fanout_tree": {"ref": "R10", "role": "concept_explanation", "label": "Orchestrator Fan-Out Tree", "animation": "vertical_beam_dispatch"},
    "three_pillar_mechanics": {"ref": "R11", "role": "concept_explanation", "label": "Three-Pillar Mechanics", "animation": "pillar_bus_progression"},
}

LEGACY_VISUAL_MAP = {
    "challenge_comparison": "comparison_matrix",
    "studio_ide_walkthrough": "ecosystem_pipeline",
    "workflow_sequence_builder": "step_timeline",
    "variables_data_manager": "concept_diagram",
    "live_execution_console": "demo_recording_pip",
    "deployment_outro": "key_takeaways_outro",
}

ALL_VISUAL_TYPES = {
    "title_hook",
    "cinematic_hook",
    "concept_diagram",
    "architecture_flow",
    "comparison_matrix",
    "code_or_xml_walkthrough",
    "step_timeline",
    "data_metrics_chart",
    "demo_recording_pip",
    "annotated_screenshot_demo",
    "key_takeaways_outro",
    "cinematic_outro",
    *DIAGRAM_ARCHETYPES.keys(),
}

# Canonical treatment labels matching AUTONOMIA_VISUAL_PRODUCTION_STANDARD.md Section 3
TREATMENT_LABELS = {
    "cinematic_hook": "Cinematic Opening",
    "title_hook": "Animated Title Hook",
    "architecture_loop": "Full-Screen Animated Concept",
    "ecosystem_pipeline": "Architecture Visualization",
    "orchestrator_fanout_tree": "Architecture Visualization",
    "dark_rag_flow": "Architecture Visualization",
    "layered_stack_explainer": "Architecture Visualization",
    "agent_hub_spoke": "Full-Screen Animated Concept",
    "branching_router_flow": "Branching & Feedback Flow",
    "feedback_pipeline": "Branching & Feedback Flow",
    "document_scan_pipeline": "Optical Scan Pipeline",
    "ui_extraction_conceptual": "Optical Scan Pipeline",
    "three_pillar_mechanics": "Three-Pillar Explainer",
    "architecture_flow": "Architecture Visualization",
    "concept_diagram": "Full-Screen Animated Concept",
    "comparison_matrix": "Comparison Animation",
    "data_metrics_chart": "Data-Driven Infographic",
    "code_or_xml_walkthrough": "Code/XML Walkthrough",
    "step_timeline": "Applied Workflow Timeline",
    "demo_recording_pip": "Detailed Software UI Walkthrough",
    "annotated_screenshot_demo": "Screenshot-Led Demonstration",
    "key_takeaways_outro": "Cinematic Conclusion",
    "cinematic_outro": "Cinematic Conclusion",
}

HYBRID_STYLES = {"educational_documentary", "corporate_cinematic", "product_showcase", "autonomia_dark", "motion_graphics"}
CAMERA_ROTATION = ("gentle_push_in", "static_focus", "pan_flow_follow", "static_focus", "gentle_push_in")
TRANSITION_ROTATION = ("cross_dissolve", "fade_through_dark", "directional_wipe_slide")


def select_creative_style(prompt: str, platform: str = "youtube") -> str:
    """Phase 2.6 Creative Director: selects a style from brief intent and target platform."""
    low = f"{prompt} {platform}".lower()
    if any(k in low for k in ("reel", "short", "tiktok", "vertical", "instagram")):
        return "social_short_form"
    if any(k in low for k in ("showcase", "launch", "promo", "product demo", "introducing")):
        return "product_showcase"
    if any(k in low for k in ("corporate", "executive", "enterprise overview", "investor")):
        return "corporate_cinematic"
    if any(k in low for k in ("motion graphic", "animated explainer", "infographic")):
        return "motion_graphics"
    return "educational_documentary"


def _build_rationale(visual_type: str, title: str, ref_grammar: str, demo_status: str) -> str:
    if visual_type == "cinematic_hook":
        return f"Cinematic opening establishes atmosphere and stakes for '{title}' before technical diagrams begin."
    if visual_type == "cinematic_outro":
        return f"Cinematic conclusion reinforces key takeaways for '{title}' with a calm visual sign-off."
    if visual_type == "annotated_screenshot_demo":
        return f"Uses untouched genuine user-provided screenshots with verified callouts to prove '{title}' authentically."
    if visual_type == "demo_recording_pip":
        if demo_status == "user_supplied":
            return f"Composites a genuine user-supplied screen recording to demonstrate '{title}' authentically."
        return f"Honest conceptual blueprint for '{title}' because a genuine UiPath capture is pending upload."
    if visual_type in DIAGRAM_ARCHETYPES:
        info = DIAGRAM_ARCHETYPES[visual_type]
        return f"Selected {info['label']} ({info['ref']}) so viewers see relationships in '{title}' as continuous animated flows instead of static text bullets."
    if visual_type == "comparison_matrix":
        return f"Side-by-side comparison isolates trade-offs and misconceptions in '{title}' for quick visual scanning."
    if visual_type == "code_or_xml_walkthrough":
        return f"Structured specification pane highlights exact properties and payload structure discussed in '{title}'."
    if visual_type == "data_metrics_chart":
        return f"Visual breakdown clarifies relative stages and indicators for '{title}' without inventing unsupported KPIs."
    if visual_type == "step_timeline":
        return f"Sequential timeline traces the end-to-end execution order of '{title}' cleanly from trigger to outcome."
    return f"Progressive visual layout supports spoken pacing for '{title}' ({ref_grammar})."


class StoryboardDirector:
    """Hybrid Creative Director & Storyboard Builder driven by script content, topic, and real assets."""

    @staticmethod
    def _select_diagram_from_text(text: str, prev_type: Optional[str]) -> str:
        import re as _re
        low = (text or "").lower()
        ordered_rules = [
            (("ocr", "document understanding", "digitizer", "scan", "extract pdf", "document parsing", "parsing, cleaning"), "document_scan_pipeline"),
            (("rerank", "score floor", "threshold", "abstention", "citation grounding", "hallucination"), "dark_rag_flow"),
            (("two separate rhythms", "indexing versus", "decoupled loops", "lifecycle", "continuous", "hyperautomation"), "architecture_loop"),
            (("chunking", "overlap", "embedding", "layered", "metadata", "token budget", "context assembly", "transformer", "attention", "reframework layer"), "layered_stack_explainer"),
            (("rag", "vector", "retrieval", "hybrid retrieval", "bm25", "grounding", "private facts"), "dark_rag_flow"),
            (("agent", "mcp", "tool call", "reasoning engine", "autonomous"), "agent_hub_spoke"),
            (("scale", "fleet", "multiple robot", "fan-out", "fan out", "dispatch", "bot a", "worker"), "orchestrator_fanout_tree"),
            (("trigger", "if-else", "if else", "branch", "route", "exception", "condition", "switch"), "branching_router_flow"),
            (("retry", "backprop", "feedback", "repair", "training loop", "self-heal", "evaluation harness"), "feedback_pipeline"),
            (("studio", "orchestrator", "robot", "ecosystem", "publish to cloud"), "ecosystem_pipeline"),
            (("screen scrap", "ui extraction", "cross-application", "click and type"), "ui_extraction_conceptual"),
            (("three step", "three core", "three pillar", "reads the screen", "clicks", "transfers"), "three_pillar_mechanics"),
        ]
        for keywords, archetype in ordered_rules:
            if archetype != prev_type and any(k in low for k in keywords):
                return archetype
        fallback_cycle = (
            "ecosystem_pipeline",
            "branching_router_flow",
            "orchestrator_fanout_tree",
            "three_pillar_mechanics",
            "feedback_pipeline",
            "architecture_loop",
        )
        for cand in fallback_cycle:
            if cand != prev_type:
                return cand
        return "concept_diagram"

    @staticmethod
    def _detect_demo_requirement(scene: Dict[str, Any]) -> bool:
        """Detects explicit live-demo / recording cues inside user-supplied narration drafts."""
        if scene.get("demo_required"):
            return True
        raw_txt = f"{scene.get('title', '')} {scene.get('narration', '')} {scene.get('demo_instructions', '')}".lower()
        cues = (
            "screen recording",
            "live demo",
            "genuine recording",
            "trace console",
            "capture a genuine",
            "walkthrough capture",
            "upload a genuine",
            "studio walkthrough",
        )
        return any(c in raw_txt for c in cues)

    @classmethod
    def _choose_visual_type(
        cls,
        scene: Dict[str, Any],
        idx: int,
        total: int,
        prev_type: Optional[str],
        style_key: str,
        has_screenshots: bool = False,
        has_demo_video: bool = False,
    ) -> str:
        import re as _re
        raw_vt = str(scene.get("visual_type") or "").strip().lower()
        mapped = LEGACY_VISUAL_MAP.get(raw_vt, raw_vt)

        if has_screenshots:
            return "annotated_screenshot_demo"
        if has_demo_video:
            return "demo_recording_pip"

        # Explicit requested diagram archetype or supported visual type wins (if not immediately repeated)
        if mapped in ALL_VISUAL_TYPES and mapped != prev_type:
            return mapped

        text = f"{scene.get('title', '')} {scene.get('visual_description', '')} {scene.get('narration', '')}".lower()
        demo_needed = cls._detect_demo_requirement(scene)

        if idx == 0:
            return "cinematic_hook" if style_key in ("corporate_cinematic", "product_showcase") else "title_hook"
        if demo_needed and prev_type != "demo_recording_pip":
            return "demo_recording_pip"
        if idx == total - 1:
            return "cinematic_outro" if style_key in ("corporate_cinematic", "product_showcase") else "key_takeaways_outro"
        # Prefer explicit structured comparison/code only on strong cues (avoid false hits on "error codes" / "trade-off")
        if _re.search(r"\b(xml|xaml|json schema|specificcontent|queuename|set transaction status)\b", text):
            if prev_type != "code_or_xml_walkthrough":
                return "code_or_xml_walkthrough"
        if _re.search(r"\b(versus|compare|comparison)\b", text) and not any(k in text for k in ("indexing versus", "chunking", "reranking")):
            if prev_type != "comparison_matrix":
                return "comparison_matrix"
        if _re.search(r"\b(benchmark|latency chart|metrics breakdown)\b", text):
            if prev_type != "data_metrics_chart":
                return "data_metrics_chart"
        return cls._select_diagram_from_text(text, prev_type)

    @staticmethod
    def _select_complementary_beat_type(
        focus_text: str,
        parent_narration: str,
        parent_vt: str,
        used_in_scene: set[str],
        topic: str = "",
    ) -> str:
        """Selects a semantically relevant complementary Rxx diagram for a subsequent beat.
        Never forces R10 (Orchestrator worker fan-out) onto non-fleet topics."""
        txt = f"{focus_text} {parent_narration}".lower()
        topic_low = (topic or "").lower()
        is_fleet_topic = any(k in f"{txt} {topic_low}" for k in ("robot fleet", "multiple robot", "worker", "fan-out", "fan out", "orchestrator queue", "scale bots", "bot a"))
        candidates: List[tuple[tuple[str, ...], str]] = [
            (("ocr", "digitiz", "pdf", "scanned", "document parsing", "extract"), "document_scan_pipeline"),
            (("rerank", "threshold", "score floor", "citation", "grounding", "hybrid", "bm25", "vector", "retrieval", "abstain"), "dark_rag_flow"),
            (("chunk", "overlap", "metadata", "token budget", "layer", "stack", "embedding", "context assembly"), "layered_stack_explainer"),
            (("branch", "route", "if-else", "exception", "filter", "permission", "rbac", "condition", "score"), "branching_router_flow"),
            (("feedback", "retrain", "evaluation", "retry", "repair", "loop", "sync", "drift", "monitor"), "feedback_pipeline"),
            (("two separate", "rhythm", "lifecycle", "continuous", "end-to-end", "decouple"), "architecture_loop"),
            (("agent", "tool call", "reasoning", "autonomous", "connector"), "agent_hub_spoke"),
            (("three ", "pillar", "checklist", "habit", "principle", "latency", "cost"), "three_pillar_mechanics"),
            (("studio", "orchestrator", "ecosystem", "publish", "bucket", "ingestion"), "ecosystem_pipeline"),
        ]
        if is_fleet_topic:
            candidates.insert(0, (("fleet", "worker", "fan-out", "dispatch", "scale", "parallel"), "orchestrator_fanout_tree"))
        for kws, arch in candidates:
            if arch not in used_in_scene and arch != parent_vt and any(k in txt for k in kws):
                return arch
        # Safe topic-agnostic fallbacks (excludes R10 unless fleet topic)
        safe_pool = (
            "layered_stack_explainer",
            "branching_router_flow",
            "three_pillar_mechanics",
            "feedback_pipeline",
            "architecture_loop",
            "step_timeline",
            "concept_diagram",
        )
        for cand in safe_pool:
            if cand not in used_in_scene and cand != parent_vt:
                return cand
        return "step_timeline" if "step_timeline" not in used_in_scene else "concept_diagram"

    @staticmethod
    def _build_recording_spec(scene: Dict[str, Any], topic: str = "") -> Dict[str, Any]:
        """Builds a concrete, honest recording specification for beats requiring real footage."""
        raw = f"{topic} {scene.get('title', '')} {scene.get('narration', '')}".lower()
        if any(k in raw for k in ("taxonomy", "digitize", "action center", "validation station")):
            app = "UiPath Studio Desktop + Automation Cloud Action Center (Windows)"
            start = "Licensed UiPath Studio project with Document Understanding package installed and sample non-sensitive PDF."
            actions = [
                "Open Taxonomy Manager and show Finance -> AccountsPayable -> VendorInvoice fields.",
                "Run Digitize Document and verify Document Text + DOM bounding boxes.",
                "Open Data Extraction Scope and inspect extractor confidence thresholds.",
                "Submit one validation task in Action Center and confirm workflow resumes.",
            ]
            expected = "Verified extracted fields and resumed job log with zero redacted secrets."
        elif any(k in raw for k in ("queue", "add queue item", "get transaction", "set transaction status")):
            app = "UiPath Studio Desktop + Automation Cloud Orchestrator (Windows)"
            start = "Clean Orchestrator folder with test queue 'InvoiceProcessing'."
            actions = [
                "Show Add Queue Item, Get Transaction Item, and Set Transaction Status Properties.",
                "Show Create Queue modal with Unique Reference and JSON Schema controls.",
                "Upload a non-sensitive sample CSV and configure a Queue Trigger.",
            ]
            expected = "Queue items transitioning cleanly from New -> In Progress -> Successful/Failed."
        elif any(k in raw for k in ("trace", "evaluation", "rag", "context grounding")):
            app = "Target RAG Evaluation Console / UiPath Automation Cloud Trace View"
            start = "Indexed non-sensitive test corpus with golden evaluation questions prepared."
            actions = [
                "Open index ingestion status confirming zero blank OCR pages.",
                "Run 2-3 golden queries showing retrieved chunks and similarity scores.",
                "Inspect Trace view confirming inline source citations and one honest abstention case.",
            ]
            expected = "Trace log displaying chunk IDs, relevance scores, and verified citations."
        else:
            app = "Target desktop or web application referenced in narration"
            start = "Authenticated test environment with non-sensitive sample data."
            actions = ["Walk through the exact configuration screen and execute one representative run."]
            expected = "Observable execution result matching the script explanation."
        return {
            "application": app,
            "starting_state": start,
            "required_actions": actions,
            "expected_output": expected,
            "capture_format": "MP4 H.264 1920x1080 30fps (or crisp PNG/JPEG screenshots)",
        }

    @staticmethod
    def plan_visual_beats(
        scene: Dict[str, Any],
        target_beat_sec: float = 21.0,
        global_start_idx: int = 1,
        topic: str = "",
        reusable_service: Optional[ImageGenerationService] = None,
        used_asset_hashes: Optional[set[str]] = None,
        allow_auto_reusable: bool = False,
    ) -> List[Dict[str, Any]]:
        """
        Plans nested visual beats inside one narrative scene so 6-9 larger sections
        naturally deliver ~20-22 distinct visual beats in a 7-8 minute video
        (~15-25s per beat, adapted to duration and content complexity).
        Preserves explicit author-supplied `visual_beats` when present.
        """
        scene_id = str(scene.get("scene_id") or "scene_01")
        dur = max(4.0, float(scene.get("duration") or scene.get("estimated_duration") or 20.0))
        scene_start = float(scene.get("start_timestamp") or 0.0)
        steps = [str(s).strip() for s in (scene.get("steps") or scene.get("on_screen_text") or []) if str(s).strip()]
        vt = str(scene.get("visual_type") or "concept_diagram")
        adapter = str(scene.get("renderer_adapter") or "chrome_tutorial")
        ref = str(scene.get("reference_grammar") or vt)
        prov = str(scene.get("provenance_tier") or "CONCEPTUAL_ILLUSTRATION")
        label = str(scene.get("illustration_label") or "CONCEPTUAL ILLUSTRATION")
        va = scene.get("visual_asset") if isinstance(scene.get("visual_asset"), dict) else None
        asset_strategy = str(scene.get("visual_strategy") or "PROGRAMMATIC_DIAGRAM")

        explicit = scene.get("visual_beats")
        if isinstance(explicit, list) and explicit:
            total_w = sum(max(1.0, float(b.get("weight") or b.get("duration_sec") or 1.0)) for b in explicit)
            cursor = scene_start
            out: List[Dict[str, Any]] = []
            for bi, b in enumerate(explicit):
                w = max(1.0, float(b.get("weight") or b.get("duration_sec") or 1.0))
                b_dur = dur * (w / total_w) if bi < len(explicit) - 1 else max(1.0, (scene_start + dur) - cursor)
                b_vt = str(b.get("visual_type") or vt)
                b_ref = str(b.get("reference_grammar") or (DIAGRAM_ARCHETYPES[b_vt]["ref"] if b_vt in DIAGRAM_ARCHETYPES else ref))
                b_va = b.get("visual_asset") if isinstance(b.get("visual_asset"), dict) else va
                b_has_va = bool(b_va and b_va.get("file_path") and b_va.get("status") in ("generated", "reused", "imported"))
                b_adapter = str(b.get("renderer_adapter") or (
                    "cinematic_image_led" if (b.get("visual_strategy") in (STRATEGY_AI_GENERATED_IMAGE, STRATEGY_REUSABLE_ASSET) and b_has_va)
                    else ("chrome_tutorial" if b_vt != "cinematic_hook" and b_vt != "cinematic_outro" else adapter)
                ))
                b_strat = str(b.get("visual_strategy") or (asset_strategy if b_adapter == "cinematic_image_led" else STRATEGY_PROGRAMMATIC_DIAGRAM))
                b_cam = str(b.get("camera_mode") or (
                    "gentle_push_in" if bi % 2 == 0 else "pull_back"
                ) if b_adapter == "cinematic_image_led" else "static_focus")
                out.append({
                    **{k: v for k, v in b.items() if k in (
                        "hub_label", "flow_labels", "comparison", "code_title", "code_snippet",
                        "demo_blueprint", "steps", "on_screen_text", "cinematic_still",
                    )},
                    "beat_id": b.get("beat_id") or f"{scene_id}_b{bi + 1:02d}",
                    "beat_number": global_start_idx + bi,
                    "local_index": bi,
                    "scene_id": scene_id,
                    "title": str(b.get("title") or scene.get("title") or f"Beat {bi + 1}"),
                    "focus_text": str(b.get("focus_text") or (steps[bi % len(steps)] if steps else scene.get("title") or "")),
                    "beat_type": str(b.get("beat_type") or (
                        "ai_hero_framing" if b_adapter == "cinematic_image_led"
                        else ("comparison_split" if b_vt == "comparison_matrix"
                              else ("code_spotlight" if b_vt == "code_or_xml_walkthrough"
                                    else ("demo_blueprint" if b_vt == "demo_recording_pip"
                                          else "progressive_diagram")))
                    )),
                    "visual_type": b_vt,
                    "visual_strategy": b_strat,
                    "renderer_adapter": b_adapter,
                    "reference_grammar": b_ref,
                    "active_step": int(b.get("active_step", bi % 4)),
                    "camera_mode": b_cam,
                    "transition": str(b.get("transition") or TRANSITION_ROTATION[(global_start_idx + bi) % len(TRANSITION_ROTATION)]),
                    "duration_sec": round(b_dur, 2),
                    "start_sec": round(cursor, 2),
                    "end_sec": round(cursor + b_dur, 2),
                    "provenance_tier": str(b.get("provenance_tier") or prov),
                    "illustration_label": str(b.get("illustration_label") or (
                        "REUSABLE CONCEPTUAL ASSET" if b_strat == STRATEGY_REUSABLE_ASSET
                        else ("AI-GENERATED CONCEPTUAL VISUAL" if b_strat == STRATEGY_AI_GENERATED_IMAGE and b_adapter == "cinematic_image_led" else label)
                    )),
                    "visual_asset": b_va if b_adapter == "cinematic_image_led" else None,
                })
                cursor += b_dur
            return out

        # Auto-plan 1-4 beats targeting ~18-24s per beat (~20-22 total beats in a 7-8 min draft)
        if dur < 28.0:
            n_beats = 1
        elif dur < 52.0:
            n_beats = 2
        elif dur < 74.0:
            n_beats = 3
        else:
            n_beats = min(4, max(2, int(round(dur / max(18.0, target_beat_sec)))))

        b_dur = dur / float(n_beats)
        auto_beats: List[Dict[str, Any]] = []
        used_in_scene: set[str] = {vt}
        cursor = scene_start
        for bi in range(n_beats):
            raw_focus = steps[bi % len(steps)] if steps else str(scene.get("title") or "")
            focus = synthesize_concise_step(raw_focus, max_words=9, max_chars=56) if len(raw_focus) > 60 else raw_focus
            b_vt = vt
            b_ref = ref
            b_adapter = adapter
            b_strat = asset_strategy
            b_label = label
            b_va = va if adapter == "cinematic_image_led" else None

            # Auto-assign a genuinely relevant reusable library image on Beat 0 of plain drafts when allowed
            if (
                bi == 0
                and allow_auto_reusable
                and reusable_service is not None
                and b_va is None
                and vt not in ("demo_recording_pip", "annotated_screenshot_demo")
                and (scene.get("scene_number", 1) in (1, 4, 6) or vt in ("title_hook", "concept_diagram"))
            ):
                match = reusable_service.find_reusable_asset(
                    scene={"scene_id": scene_id, "title": scene.get("title", ""), "visual_description": f"{scene.get('title', '')} {focus}"},
                    topic=topic,
                    exclude_hashes=used_asset_hashes or set(),
                    min_score=0.40,
                )
                if match:
                    cand, score, scope = match
                    if used_asset_hashes is not None:
                        used_asset_hashes.add(str(cand.get("sha256") or ""))
                    b_va = {
                        "asset_id": cand.get("asset_id"),
                        "sha256": cand.get("sha256"),
                        "file_path": cand.get("file_path"),
                        "status": "reused",
                        "visual_strategy": STRATEGY_REUSABLE_ASSET,
                        "provider": cand.get("provider"),
                        "model": cand.get("model"),
                        "source_mode": cand.get("source_mode"),
                        "reuse_score": score,
                        "reused_from": {"scope": scope, "asset_id": cand.get("asset_id")},
                    }
                    b_adapter = "cinematic_image_led"
                    b_strat = STRATEGY_REUSABLE_ASSET
                    b_ref = "REUSABLE_AI_ASSET"
                    b_label = "REUSABLE CONCEPTUAL ASSET"

            # Subsequent beats inside one scene pick a SEMANTICALLY complementary archetype (never blind R10!)
            if bi > 0 and adapter != "cinematic_image_led":
                if vt in ("demo_recording_pip", "annotated_screenshot_demo"):
                    # Keep honest blueprint on beat 0, show complementary evaluation/checklist graphic on beat 1
                    b_vt = "three_pillar_mechanics" if "three_pillar_mechanics" not in used_in_scene else "feedback_pipeline"
                    b_ref = DIAGRAM_ARCHETYPES[b_vt]["ref"]
                else:
                    b_vt = StoryboardDirector._select_complementary_beat_type(
                        focus_text=focus,
                        parent_narration=str(scene.get("narration") or ""),
                        parent_vt=vt,
                        used_in_scene=used_in_scene,
                        topic=topic,
                    )
                    b_ref = DIAGRAM_ARCHETYPES[b_vt]["ref"] if b_vt in DIAGRAM_ARCHETYPES else "EDITORIAL_MATRIX"
                used_in_scene.add(b_vt)
                b_adapter = "chrome_tutorial"
                b_strat = STRATEGY_PROGRAMMATIC_DIAGRAM
                b_va = None
                b_label = "CONCEPTUAL ILLUSTRATION"

            if b_adapter == "cinematic_image_led":
                b_cam = ("gentle_push_in", "pull_back", "gentle_push_in", "pull_back")[bi % 4]
                b_type = "ai_hero_framing" if bi == 0 else "component_focus"
            elif b_vt == "comparison_matrix":
                b_cam = "static_focus"
                b_type = "comparison_split"
            elif b_vt == "code_or_xml_walkthrough":
                b_cam = "static_focus"
                b_type = "code_spotlight"
            elif b_vt == "demo_recording_pip":
                b_cam = "static_focus"
                b_type = "real_demo" if scene.get("demo_status") == "user_supplied" else "demo_blueprint"
            else:
                b_cam = "static_focus"
                b_type = "progressive_diagram" if bi == 0 else "component_focus"

            b_title = str(scene.get("title") or f"Scene {scene_id}") if bi == 0 else truncate_at_word_boundary(focus, max_chars=48, ellipsis=False)
            auto_beats.append({
                "beat_id": f"{scene_id}_b{bi + 1:02d}",
                "beat_number": global_start_idx + bi,
                "local_index": bi,
                "scene_id": scene_id,
                "title": b_title,
                "focus_text": focus,
                "beat_type": b_type,
                "visual_type": b_vt,
                "visual_strategy": b_strat,
                "renderer_adapter": b_adapter,
                "reference_grammar": b_ref,
                "active_step": min(3, bi),
                "camera_mode": b_cam,
                "transition": TRANSITION_ROTATION[(global_start_idx + bi) % len(TRANSITION_ROTATION)],
                "duration_sec": round(b_dur, 2),
                "start_sec": round(cursor, 2),
                "end_sec": round(cursor + b_dur, 2),
                "provenance_tier": prov,
                "illustration_label": b_label,
                "visual_asset": b_va,
            })
            cursor += b_dur
        return auto_beats

    def build_storyboard(
        self,
        script: Dict[str, Any],
        research: Optional[Dict[str, Any]] = None,
        visual_style: str = "educational_documentary",
        demo_recordings: Optional[Dict[str, str]] = None,
        screenshot_demos: Optional[Dict[str, List[Dict[str, Any]]]] = None,
    ) -> Dict[str, Any]:
        scenes = script.get("scenes") or []
        demo_map = demo_recordings or {}
        shot_map = screenshot_demos or {}
        style_key = visual_style if visual_style in VISUAL_STYLES else "autonomia_dark"
        total = len(scenes)
        storyboard_scenes: List[Dict[str, Any]] = []
        prev_type: Optional[str] = None
        cursor = 0.0

        for idx, sc in enumerate(scenes):
            sc_id = sc.get("scene_id") or f"scene_{idx + 1:02d}"
            narration = str(sc.get("narration") or "").strip()
            word_count = len(narration.split())
            duration = float(sc.get("estimated_duration") or max(4.0, (word_count / 148.0) * 60.0))

            attached_demo = demo_map.get(sc_id) or sc.get("demo_video_path")
            verified_shots = [
                s for s in (shot_map.get(sc_id) or sc.get("screenshots") or [])
                if isinstance(s, dict) and s.get("path")
            ]
            has_verified_shots = bool(verified_shots) and all(bool(s.get("verified_by_human")) for s in verified_shots)

            visual_type = self._choose_visual_type(
                sc, idx, total, prev_type, style_key,
                has_screenshots=bool(verified_shots),
                has_demo_video=bool(attached_demo),
            )
            prev_type = visual_type

            # Determine honest 3-tier provenance
            demo_required = self._detect_demo_requirement(sc) or visual_type in ("demo_recording_pip", "annotated_screenshot_demo")
            if attached_demo:
                demo_status = "user_supplied"
                provenance_tier = "REAL_RECORDING"
                illustration_label = "REAL RECORDING"
                is_conceptual = False
            elif verified_shots and has_verified_shots:
                demo_status = "screenshot_walkthrough_verified"
                provenance_tier = "GENUINE_SCREENSHOT_ANNOTATED"
                illustration_label = "GENUINE SCREENSHOT — ANNOTATED"
                is_conceptual = False
            elif verified_shots:
                demo_status = "screenshot_pending_review"
                provenance_tier = "GENUINE_SCREENSHOT_ANNOTATED"
                illustration_label = "SCREENSHOT — PENDING VERIFICATION"
                is_conceptual = False
            elif demo_required:
                demo_status = "requires_user_recording"
                provenance_tier = "CONCEPTUAL_ILLUSTRATION"
                illustration_label = "CONCEPTUAL ILLUSTRATION"
                is_conceptual = True
            else:
                demo_status = "not_required"
                provenance_tier = "CONCEPTUAL_ILLUSTRATION"
                illustration_label = "CONCEPTUAL ILLUSTRATION"
                is_conceptual = True

            # Hybrid per-scene adapter routing + official 5-way visual_strategy decision
            visual_asset_meta = sc.get("visual_asset") if isinstance(sc.get("visual_asset"), dict) else None
            explicit_strategy = str(sc.get("visual_strategy") or "").strip().upper()
            has_ai_image = bool(
                visual_asset_meta
                and visual_asset_meta.get("file_path")
                and visual_asset_meta.get("status") in ("generated", "reused", "imported")
            )
            wants_ai_image = (
                explicit_strategy in (STRATEGY_AI_GENERATED_IMAGE, STRATEGY_REUSABLE_ASSET)
                or visual_type in ("cinematic_hook", "cinematic_outro")
                or bool(sc.get("ai_visual_preferred"))
            )

            if attached_demo:
                visual_strategy = STRATEGY_GENUINE_RECORDING
            elif verified_shots:
                visual_strategy = STRATEGY_GENUINE_SCREENSHOT
            elif has_ai_image and visual_asset_meta.get("status") == "reused":
                visual_strategy = STRATEGY_REUSABLE_ASSET
            elif has_ai_image:
                visual_strategy = STRATEGY_AI_GENERATED_IMAGE
            elif visual_type in DIAGRAM_ARCHETYPES or visual_type in (
                "comparison_matrix", "code_or_xml_walkthrough", "data_metrics_chart", "step_timeline", "architecture_flow"
            ):
                visual_strategy = STRATEGY_PROGRAMMATIC_DIAGRAM
            elif wants_ai_image:
                visual_strategy = explicit_strategy if explicit_strategy in (STRATEGY_AI_GENERATED_IMAGE, STRATEGY_REUSABLE_ASSET) else STRATEGY_AI_GENERATED_IMAGE
            else:
                visual_strategy = STRATEGY_PROGRAMMATIC_DIAGRAM

            if visual_strategy == STRATEGY_GENUINE_SCREENSHOT and verified_shots:
                adapter_id = "screenshot_walkthrough"
                ref_grammar = "R09_GENUINE_UI"
                cinematic_still = None
            elif visual_strategy in (STRATEGY_AI_GENERATED_IMAGE, STRATEGY_REUSABLE_ASSET) and (
                has_ai_image or visual_type in ("cinematic_hook", "cinematic_outro")
            ):
                adapter_id = "cinematic_image_led"
                ref_grammar = "REUSABLE_AI_ASSET" if visual_strategy == STRATEGY_REUSABLE_ASSET else "AI_GENERATED_CONCEPT"
                cinematic_still = None if has_ai_image else (
                    sc.get("cinematic_still") or APPROVED_CINEMATIC_STILLS[
                        0 if visual_type == "cinematic_hook" else (len(APPROVED_CINEMATIC_STILLS) - 1)
                    ]
                )
                if visual_strategy == STRATEGY_REUSABLE_ASSET:
                    illustration_label = "REUSABLE CONCEPTUAL ASSET"
                elif has_ai_image:
                    illustration_label = "AI-GENERATED CONCEPTUAL VISUAL"
            elif style_key in ("corporate_cinematic", "product_showcase") and visual_type not in DIAGRAM_ARCHETYPES and visual_type not in ("comparison_matrix", "code_or_xml_walkthrough", "demo_recording_pip"):
                adapter_id = "cinematic_image_led"
                ref_grammar = "CINEMATIC_STILL"
                cinematic_still = sc.get("cinematic_still") or APPROVED_CINEMATIC_STILLS[idx % len(APPROVED_CINEMATIC_STILLS)]
            else:
                adapter_id = "chrome_tutorial" if style_key != "social_short_form" else "social_short_form"
                ref_grammar = DIAGRAM_ARCHETYPES[visual_type]["ref"] if visual_type in DIAGRAM_ARCHETYPES else (
                    "REAL_UI" if demo_status == "user_supplied" else "EDITORIAL_MATRIX"
                )
                cinematic_still = None

            image_style = str(sc.get("image_style") or ("cinematic" if visual_type in ("cinematic_hook", "cinematic_outro") else "conceptual"))
            image_prompt = sc.get("image_prompt") or (
                build_scene_image_prompt(
                    sc,
                    topic=str(script.get("title") or (research or {}).get("topic") or ""),
                    research=research,
                    visual_style=style_key,
                    image_style=image_style,
                )
                if visual_strategy in (STRATEGY_AI_GENERATED_IMAGE, STRATEGY_REUSABLE_ASSET)
                else ""
            )

            # Camera & transitions (strictly safe: NO outer-chrome cropping pan on chrome_tutorial!)
            if adapter_id == "cinematic_image_led":
                camera_motion = "gentle_push_in" if idx == 0 else "pull_back"
                camera_plan = {"mode": camera_motion, "start_scale": 1.0 if idx == 0 else 1.05, "end_scale": 1.05 if idx == 0 else 1.0, "crop_safe": True}
            elif adapter_id == "screenshot_walkthrough":
                camera_motion = "guided_ui_zoom"
                camera_plan = {"mode": "guided_ui_zoom", "start_scale": 1.0, "end_scale": 1.45, "crop_safe": True}
            else:
                camera_motion = "static_focus"
                camera_plan = {"mode": "static_focus", "start_scale": 1.0, "end_scale": 1.0, "crop_safe": True}

            transition_in = "fade_through_dark" if idx == 0 else TRANSITION_ROTATION[idx % len(TRANSITION_ROTATION)]
            transition_out = "fade_through_dark" if idx == total - 1 else TRANSITION_ROTATION[(idx + 1) % len(TRANSITION_ROTATION)]

            # Narrative role & motion plan
            if visual_type in DIAGRAM_ARCHETYPES:
                narrative_role = DIAGRAM_ARCHETYPES[visual_type]["role"]
                primary_anim = DIAGRAM_ARCHETYPES[visual_type]["animation"]
            elif idx == 0:
                narrative_role = "hook"
                primary_anim = "title_reveal_with_ambient_glow"
            elif idx == total - 1:
                narrative_role = "conclusion"
                primary_anim = "takeaway_stagger_and_cta_glow"
            elif visual_type == "comparison_matrix":
                narrative_role = "comparison"
                primary_anim = "split_column_contrast_reveal"
            elif visual_type == "code_or_xml_walkthrough":
                narrative_role = "specification"
                primary_anim = "line_spotlight_progression"
            elif visual_type in ("demo_recording_pip", "annotated_screenshot_demo"):
                narrative_role = "demonstration"
                primary_anim = "callout_focus_sequence"
            else:
                narrative_role = "concept_explanation"
                primary_anim = "progressive_node_reveal"

            motion_plan = {
                "engine": "continuous_svg_css_30fps" if adapter_id == "chrome_tutorial" else (
                    "cinematic_ken_burns_30fps" if adapter_id == "cinematic_image_led" else "screenshot_callout_30fps"
                ),
                "primary_animation": primary_anim,
                "cue_sync_mode": "word_boundary_offsets",
                "easing": "cubic-bezier(0.22, 1, 0.36, 1)",
            }

            on_screen = sc.get("on_screen_text") or sc.get("steps") or []
            if isinstance(on_screen, str):
                on_screen = [on_screen]
            steps_clean = []
            seen_steps = set()
            for raw_s in (sc.get("steps") or on_screen):
                st = str(raw_s).strip()
                if st and st.lower() not in seen_steps:
                    seen_steps.add(st.lower())
                    steps_clean.append(st)

            storyboard_scenes.append({
                **{k: v for k, v in sc.items() if k in (
                    "hub_label", "flow_labels", "comparison", "code_title", "code_snippet",
                    "demo_blueprint", "diagram_data", "part_of_sequence", "visual_beats",
                )},
                "scene_id": sc_id,
                "scene_number": idx + 1,
                "chapter": sc.get("chapter") or f"Section {idx + 1}",
                "title": sc.get("title") or f"Scene {idx + 1}",
                "narration": narration,
                "word_count": word_count,
                "estimated_duration": round(duration, 2),
                "start_timestamp": round(cursor, 2),
                "end_timestamp": round(cursor + duration, 2),
                "narrative_role": sc.get("narrative_role") or narrative_role,
                "visual_type": visual_type,
                "visual_strategy": visual_strategy,
                "image_style": image_style,
                "image_prompt": image_prompt,
                "visual_asset": visual_asset_meta,
                "visual_treatment": TREATMENT_LABELS.get(visual_type, visual_type),
                "renderer_adapter": adapter_id,
                "reference_grammar": sc.get("reference_grammar") or ref_grammar,
                "creative_rationale": sc.get("creative_rationale") or _build_rationale(visual_type, sc.get("title") or sc_id, ref_grammar, demo_status),
                "composition": sc.get("composition") or "16:9 dark-studio obsidian canvas with 48px safe margins and reserved caption dock",
                "visual_hierarchy": sc.get("visual_hierarchy") or "Header -> Focal animated graphic -> Active spoken cue -> Karaoke subtitle dock",
                "cinematic_still": cinematic_still,
                "visual_description": sc.get("visual_description") or f"Animated visual illustrating {sc.get('title', 'concept')}",
                "on_screen_text": [str(x).strip() for x in on_screen if str(x).strip()][:5],
                "steps": steps_clean[:4],
                "animation_instructions": sc.get("animation_instructions") or f"{primary_anim} synced to narration cues.",
                "motion_plan": sc.get("motion_plan") or motion_plan,
                "camera_motion": camera_motion,
                "camera_plan": sc.get("camera_plan") or camera_plan,
                "transition": transition_in,
                "transition_in": transition_in,
                "transition_out": transition_out,
                "provenance_tier": provenance_tier,
                "is_conceptual_illustration": is_conceptual,
                "illustration_label": illustration_label,
                "asset_requirements": sc.get("asset_requirements") or (
                    ["genuine_screen_recording_or_annotated_screenshot"] if demo_required and is_conceptual else []
                ),
                "demo_required": demo_required,
                "demo_instructions": sc.get("demo_instructions") or (
                    "Upload a genuine UiPath Studio/Orchestrator recording or verified screenshots in PreProductionStudio."
                    if demo_required else ""
                ),
                "demo_status": demo_status,
                "recording_spec": self._build_recording_spec(sc, topic=str(script.get("title") or "")) if demo_required else None,
                "demo_video_path": attached_demo or None,
                "screenshots": verified_shots,
                "narration_sync": {
                    "uses_word_timings": True,
                    "cue_count": max(3, len(steps_clean)),
                },
                "audio_cue": sc.get("audio_cue") or ("soft_intro_chime" if idx == 0 else "subtle_transition_whoosh"),
                "source_ids": sc.get("source_ids") or [],
                "source_urls": sc.get("source_urls") or [],
            })
            cursor += duration

        # Plan nested visual beats inside each narrative section (targeting ~20-22 beats per 7-8 min video)
        beat_cursor = 1
        all_beats: List[Dict[str, Any]] = []
        used_asset_hashes: set[str] = {
            str((s.get("visual_asset") or {}).get("sha256") or "")
            for s in storyboard_scenes
            if isinstance(s.get("visual_asset"), dict) and s["visual_asset"].get("sha256")
        }
        try:
            reusable_svc: Optional[ImageGenerationService] = ImageGenerationService()
        except Exception:
            reusable_svc = None
        topic_str = str(script.get("title") or (research or {}).get("topic") or "")
        for s_obj in storyboard_scenes:
            planned_beats = self.plan_visual_beats(
                s_obj,
                global_start_idx=beat_cursor,
                topic=topic_str,
                reusable_service=reusable_svc,
                used_asset_hashes=used_asset_hashes,
                allow_auto_reusable=True,
            )
            s_obj["visual_beats"] = planned_beats
            s_obj["beat_count"] = len(planned_beats)
            beat_cursor += len(planned_beats)
            all_beats.extend(planned_beats)

        beat_durs = [float(b["duration_sec"]) for b in all_beats] or [0.0]
        beats_in_target = sum(1 for d in beat_durs if 15.0 <= d <= 25.0)
        pacing_summary = {
            "narrative_sections": len(storyboard_scenes),
            "total_visual_beats": len(all_beats),
            "avg_beat_duration_sec": round(sum(beat_durs) / max(1, len(beat_durs)), 2),
            "min_beat_duration_sec": round(min(beat_durs), 2),
            "max_beat_duration_sec": round(max(beat_durs), 2),
            "beats_in_15_25s_window": beats_in_target,
            "target_beat_range": [20, 22] if cursor >= 360.0 else None,
            "within_target_range": (18 <= len(all_beats) <= 24) if cursor >= 360.0 else True,
        }

        # Compute Hybrid Rhythm compliance summary (match official R01-R11 diagram codes only)
        import re as _re
        diagram_grammars = sorted({
            g for s in storyboard_scenes
            for g in ([s.get("reference_grammar")] + [b.get("reference_grammar") for b in (s.get("visual_beats") or [])])
            if _re.fullmatch(r"R\d{2}", str(g or ""))
        })
        consecutive_dups = [
            f"{storyboard_scenes[i-1]['scene_id']}->{storyboard_scenes[i]['scene_id']}:{storyboard_scenes[i]['visual_type']}"
            for i in range(1, len(storyboard_scenes))
            if storyboard_scenes[i]["visual_type"] == storyboard_scenes[i-1]["visual_type"]
            and not storyboard_scenes[i].get("part_of_sequence")
        ]
        hybrid_rhythm = {
            "has_cinematic_bookend": any(
                s["renderer_adapter"] == "cinematic_image_led"
                or any(b.get("renderer_adapter") == "cinematic_image_led" for b in (s.get("visual_beats") or []))
                for s in storyboard_scenes
            ),
            "distinct_diagram_grammars": diagram_grammars,
            "diagram_grammar_count": len(diagram_grammars),
            "has_comparison_or_code": any(
                s["visual_type"] in ("comparison_matrix", "code_or_xml_walkthrough")
                or any(b.get("visual_type") in ("comparison_matrix", "code_or_xml_walkthrough") for b in (s.get("visual_beats") or []))
                for s in storyboard_scenes
            ),
            "has_demo_or_blueprint": any(s["demo_required"] for s in storyboard_scenes),
            "consecutive_duplicate_treatments": consecutive_dups,
            "all_scenes_have_rationale": all(bool(s.get("creative_rationale")) for s in storyboard_scenes),
        }

        return {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "title": script.get("title") or (research or {}).get("topic") or "UiPath Technical Masterclass",
            "visual_style": style_key,
            "visual_style_label": VISUAL_STYLES[style_key]["label"],
            "aspect_ratio": VISUAL_STYLES[style_key].get("aspect_ratio", "16:9"),
            "renderer_adapter": STYLE_TO_ADAPTER.get(style_key, "chrome_tutorial"),
            "hybrid_rhythm": hybrid_rhythm,
            "pacing_summary": pacing_summary,
            "total_scenes": len(storyboard_scenes),
            "total_visual_beats": len(all_beats),
            "estimated_total_duration_seconds": round(cursor, 2),
            "demo_scenes_pending_recording": [
                s["scene_id"] for s in storyboard_scenes if s["demo_status"] in ("requires_user_recording", "screenshot_pending_review")
            ],
            "scenes": storyboard_scenes,
        }
