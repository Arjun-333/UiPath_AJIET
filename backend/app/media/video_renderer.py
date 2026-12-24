"""
Masterclass Video Renderer for Project Autonomia.
Composes 1080p HTML5/CSS/SVG UiPath Studio simulations via Headless Chrome,
live Playwright browser demo captures, progressive step keyframes,
procedural ambient synth pad with sidechain ducking, styled ASS subtitles,
and produces:
1. 1920x1080 (1080p) Landscape Master MP4 (-crf 20, -16 LUFS, faststart)
2. 1080x1920 Vertical Instagram Reel MP4 with styled ASS captions
3. SRT, ASS, and YouTube Chapters packaging
"""

import subprocess
import shutil
import json
import logging
import re
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Optional
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

from backend.app.config import FFMPEG_PATH, ASSETS_DIR
from backend.app.media.tts_engine import TTSEngine
from backend.app.media.subtitle_generator import SubtitleGenerator
from backend.app.media.audio_bed import generate_ambient_bed, mix_sfx_cues_into_bed
from backend.app.media.renderer_adapters import CinematicImageLedAdapter, RendererAdapterRegistry
from backend.app.media.screenshot_demo import render_annotated_screenshot_clip
from backend.app.media.vibe_presets import get_vibe_preset, write_project_progress

CONTINUOUS_DIAGRAM_ARCHETYPES = {
    "architecture_loop",
    "branching_router_flow",
    "document_scan_pipeline",
    "ecosystem_pipeline",
    "agent_hub_spoke",
    "dark_rag_flow",
    "layered_stack_explainer",
    "feedback_pipeline",
    "ui_extraction_conceptual",
    "orchestrator_fanout_tree",
    "three_pillar_mechanics",
}

LOGGER = logging.getLogger(__name__)
UBUNTU_BOLD_FONT = "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf"
AURI_WORKING_GIF = ASSETS_DIR / "sprites" / "auri" / "orbi_working.gif"
CHROME_RENDERER_SCRIPT = Path(__file__).resolve().parent / "chrome_scene_renderer.mjs"


class VideoRenderer:
    def __init__(self, voice: str = "en-US-ChristopherNeural", visual_style: str = "autonomia_dark", allow_tts_fallback: bool = False):
        self.ffmpeg_exe = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()
        self.voice = voice or "en-US-ChristopherNeural"
        self.visual_style = visual_style or "autonomia_dark"
        self.tts = TTSEngine(voice=self.voice, allow_fallback=allow_tts_fallback)
        self._load_fonts()

    def _load_fonts(self):
        bold_path = UBUNTU_BOLD_FONT
        reg_path = "/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf"
        mono_path = "/usr/share/fonts/truetype/ubuntu/UbuntuMono-B.ttf"
        mono_reg = "/usr/share/fonts/truetype/ubuntu/UbuntuMono-R.ttf"

        try:
            self.font_header = ImageFont.truetype(bold_path, 20)
            self.font_title = ImageFont.truetype(bold_path, 24)
            self.font_subtitle = ImageFont.truetype(bold_path, 19)
            self.font_body = ImageFont.truetype(reg_path, 17)
            self.font_caption = ImageFont.truetype(reg_path, 15)
            self.font_code = ImageFont.truetype(mono_path, 16)
            self.font_code_sm = ImageFont.truetype(mono_reg, 14)
            self.font_footer = ImageFont.truetype(reg_path, 14)
        except Exception:
            self.font_header = ImageFont.load_default()
            self.font_title = ImageFont.load_default()
            self.font_subtitle = ImageFont.load_default()
            self.font_body = ImageFont.load_default()
            self.font_caption = ImageFont.load_default()
            self.font_code = ImageFont.load_default()
            self.font_code_sm = ImageFont.load_default()
            self.font_footer = ImageFont.load_default()

    @staticmethod
    def _truncate(text: str, max_len: int) -> str:
        t = (text or "").strip()
        return t if len(t) <= max_len else t[: max_len - 3].rstrip() + "..."

    def _extract_topic_points(self, scene: Dict[str, Any], count: int = 4) -> List[str]:
        """Extracts concise, deduplicated topic-specific points from scene metadata or narration (never repeating items)."""
        explicit = scene.get("steps") or scene.get("key_points")
        if isinstance(explicit, list) and explicit:
            cleaned: List[str] = []
            seen = set()
            for item in explicit:
                val = self._truncate(str(item), 68)
                key = val.lower()
                if val and key not in seen:
                    seen.add(key)
                    cleaned.append(val)
            if cleaned:
                return cleaned[:count]

        narration = (scene.get("narration") or "").strip()
        sentences = [s.strip() for s in re.split(r"[.!?]+", narration) if len(s.strip()) > 12]
        points: List[str] = []
        seen_p = set()
        for s in sentences:
            val = self._truncate(s, 68)
            if val.lower() not in seen_p:
                seen_p.add(val.lower())
                points.append(val)
            if len(points) >= count:
                break
        if points:
            return points
        topic = scene.get("topic") or scene.get("title") or "UiPath Automation"
        return [
            f"Configure {self._truncate(topic, 36)} workflow",
            "Validate selectors, variables, and data schema",
            "Execute automated pipeline with error handling",
        ][:count]

    def _render_frames_with_chrome(self, jobs: List[Dict[str, Any]], config_path: Path) -> bool:
        """Renders crisp 1080p HTML5/CSS/SVG frames via Headless Chrome. Returns True on success."""
        if not CHROME_RENDERER_SCRIPT.exists():
            return False
        try:
            config_path.write_text(json.dumps({"mode": "frames", "jobs": jobs}), encoding="utf-8")
            res = subprocess.run(
                ["node", str(CHROME_RENDERER_SCRIPT), str(config_path)],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=60
            )
            return res.returncode == 0 and all(Path(j["outputPath"]).exists() for j in jobs)
        except Exception:
            return False

    def _render_continuous_with_chrome(
        self,
        job: Dict[str, Any],
        output_dir: Path,
        config_path: Path,
        frame_count: int = 48,
        fps: int = 12,
    ) -> Optional[Path]:
        """Renders a deterministic continuous SVG/CSS animation sequence via Headless Chrome."""
        if not CHROME_RENDERER_SCRIPT.exists():
            return None
        try:
            output_dir.mkdir(parents=True, exist_ok=True)
            cfg = {
                "mode": "continuous",
                "job": job,
                "outputDir": str(output_dir),
                "frameCount": int(frame_count),
                "fps": int(fps),
                "imageFormat": "jpeg",
            }
            config_path.write_text(json.dumps(cfg), encoding="utf-8")
            res = subprocess.run(
                ["node", str(CHROME_RENDERER_SCRIPT), str(config_path)],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=120,
            )
            if res.returncode == 0 and (output_dir / "f_0000.jpg").exists():
                return output_dir
            return None
        except Exception as exc:
            LOGGER.warning("Continuous Chrome animation failed (%s); falling back to keyframe steps.", exc)
            return None

    @staticmethod
    def _compute_cue_phases(scene: Dict[str, Any], dur: float) -> List[float]:
        """Derives normalized [0..1] animation cue phase boundaries from narration word timings."""
        wt = scene.get("word_timings") or []
        n_cues = max(3, min(4, len(scene.get("steps") or scene.get("on_screen_text") or [1, 2, 3, 4])))
        if wt and dur > 1.0:
            # Spread cues cleanly across actual spoken span rather than trailing silence
            speech_end = max(1.0, float(wt[-1].get("offset_sec", 0.0)) + float(wt[-1].get("duration_sec", 0.2)))
            frac = min(0.95, speech_end / dur)
            return [round((i / float(n_cues)) * frac, 3) for i in range(n_cues)]
        return [round(i / float(n_cues), 3) for i in range(n_cues)]

    def _record_live_demo_with_chrome(self, output_dir: Path, topic: str) -> Optional[Path]:
        """Deceptive simulated HTML demo recording is disabled; only genuine user/live recordings are accepted."""
        return None

    def render_scene_frame(
        self,
        scene: Dict[str, Any],
        scene_idx: int = 0,
        total_scenes: int = 6,
        width: int = 1920,
        height: int = 1080,
        active_step: int = 0
    ) -> Image.Image:
        """
        Pillow fallback frame renderer when Headless Chrome is unavailable.
        Renders at 1280x720 and upscales cleanly if needed.
        """
        bw, bh = 1280, 720
        img = Image.new("RGB", (bw, bh), (13, 17, 23))
        draw = ImageDraw.Draw(img)

        topic = scene.get("topic") or scene.get("title") or "UiPath Studio Automation"
        title = scene.get("title", "UiPath Studio Automation")
        points = self._extract_topic_points(scene, count=4)

        draw.rectangle([0, 0, bw, 52], fill=(255, 102, 0))
        draw.text((36, 15), "UiPath Community AJIET", font=self.font_header, fill=(255, 255, 255))
        chapter_str = self._truncate(scene.get("chapter", f"Chapter {scene_idx + 1}"), 36)
        draw.rectangle([bw - 360, 10, bw - 36, 42], fill=(234, 88, 12), outline=(255, 255, 255), width=1)
        draw.text((bw - 345, 16), chapter_str, font=self.font_footer, fill=(255, 255, 255))

        draw.rectangle([36, 64, bw - 36, 108], fill=(22, 27, 34), outline=(48, 54, 61), width=1)
        draw.text((50, 72), f"TOPIC: {self._truncate(title.upper(), 68)}", font=self.font_title, fill=(0, 229, 255))

        draw.rounded_rectangle([40, 124, bw - 40, 520], radius=12, fill=(15, 23, 42), outline=(56, 189, 248), width=2)
        draw.text((64, 144), self._truncate(f"WORKFLOW OVERVIEW: {topic}", 70), font=self.font_subtitle, fill=(56, 189, 248))
        for i, pt in enumerate(points):
            hi = (i == active_step)
            draw.rounded_rectangle([64, 195 + i * 74, bw - 64, 252 + i * 74], radius=8, fill=(30, 41, 59), outline=(16, 185, 129) if hi else (51, 65, 85), width=2 if hi else 1)
            draw.text((84, 212 + i * 74), f"{i + 1}. {pt}", font=self.font_body, fill=(255, 255, 255) if hi else (203, 213, 225))

        draw.rounded_rectangle([36, 535, bw - 36, 675], radius=12, fill=(10, 15, 25), outline=(51, 65, 85), width=2)
        draw.text((54, 548), f"SCENE {scene_idx + 1}/{total_scenes}  •  LIVE NARRATION CAPTIONS", font=self.font_caption, fill=(100, 116, 139))

        draw.rectangle([0, bh - 38, bw, bh], fill=(11, 15, 23))
        draw.rectangle([36, bh - 20, bw - 36, bh - 12], fill=(30, 41, 59))
        progress_ratio = (scene_idx + 1) / max(1, total_scenes)
        draw.rectangle([36, bh - 20, int(36 + (bw - 72) * progress_ratio), bh - 12], fill=(255, 102, 0))

        if width != bw or height != bh:
            img = img.resize((width, height), Image.Resampling.LANCZOS)
        return img

    @staticmethod
    def build_sidechain_mix_filter(
        total_dur: float,
        ass_escaped: Optional[str] = None,
        sidechain_threshold: float = 0.035,
        sidechain_ratio: float = 3.5,
        sidechain_attack_ms: int = 25,
        sidechain_release_ms: int = 520,
        music_weight: float = 0.35,
        fade_in_seconds: float = 0.35,
        fade_out_seconds: float = 1.0,
        apply_loudnorm: bool = True,
    ) -> str:
        """
        Builds an EOF-safe FFmpeg filter_complex graph (adapted from Phase 2.15.2
        `autonomia_media_engine.audio.mixer`) that pads the side-chain control stream
        to the full timeline duration BEFORE `sidechaincompress` so background music
        continues cleanly after narration ends. Works for arbitrary durations.
        """
        dur = max(float(total_dur), 0.5)
        fade_in = min(fade_in_seconds, dur * 0.25)
        fade_out = min(fade_out_seconds, dur * 0.25)
        fade_start = max(0.0, dur - fade_out)

        parts: List[str] = []
        if ass_escaped:
            parts.append(f"[0:v]ass='{ass_escaped}'[vout]")
        parts.extend([
            f"[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:{dur:.3f},asetpts=PTS-STARTPTS[music]",
            # Phase 2.15.2 fix (race-free): pad voice BEFORE asplit=2 so BOTH [voice] and [sc_pad]
            # span the full timeline duration before sidechaincompress/amix (avoids FFmpeg asplit EOF races).
            f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur={dur:.3f},atrim=0:{dur:.3f},asetpts=PTS-STARTPTS[voice_pad]",
            "[voice_pad]asplit=2[voice][sc_pad]",
            f"[music][sc_pad]sidechaincompress=threshold={sidechain_threshold}:ratio={sidechain_ratio}:attack={sidechain_attack_ms}:release={sidechain_release_ms}[ducked]",
            f"[ducked][voice]amix=inputs=2:duration=longest:dropout_transition=0:weights={music_weight} 1[mixed]",
        ])
        tail = (
            f"[mixed]apad=whole_dur={dur:.3f},atrim=0:{dur:.3f},"
            f"afade=t=in:st=0:d={fade_in:.3f},"
            f"afade=t=out:st={fade_start:.3f}:d={fade_out:.3f}"
        )
        if apply_loudnorm:
            # Ensure monotonic 48kHz stereo frame timestamps after loudnorm (prevents FFmpeg 9
            # overlapping +1-sample AAC frame PTS stacking that inflates decoded sample counts).
            tail += ",loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
        else:
            tail += ",aresample=48000:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=N/SR/TB"
        tail += "[aout]"
        parts.append(tail)
        return ";".join(parts)

    def get_audio_duration(self, audio_path: Path) -> float:
        """Returns exact duration in seconds of an audio file using ffmpeg."""
        cmd = [self.ffmpeg_exe, "-i", str(audio_path)]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", res.stderr)
        if m:
            h, m_m, s = float(m.group(1)), float(m.group(2)), float(m.group(3))
            return h * 3600 + m_m * 60 + s
        return 10.0

    async def render_single_scene(self, project_dir: str | Path, scene: Dict[str, Any], total_scenes: int = 6) -> Path:
        """
        Renders an isolated 1080p scene segment (1920x1080, 30fps, -crf 20)
        using Headless Chrome HTML5/CSS/SVG keyframes, optional live browser demo PiP,
        fade transitions, live voice waveform, and AURI mascot overlay.
        """
        p_dir = Path(project_dir)
        scenes_dir = p_dir / "scenes"
        scenes_dir.mkdir(parents=True, exist_ok=True)
        temp_dir = p_dir / "temp_repair"
        temp_dir.mkdir(parents=True, exist_ok=True)

        scene_id = scene.get("scene_id", f"scene_{scene.get('scene_number', 1):02d}")
        idx = scene.get("scene_number", 1) - 1
        topic = scene.get("topic") or scene.get("title") or "UiPath Studio Automation"

        # 1. Synthesize audio if missing (capturing real word timings when available)
        audio_path = p_dir / "audio" / f"{scene_id}.wav"
        audio_path.parent.mkdir(parents=True, exist_ok=True)
        if not audio_path.exists() or audio_path.stat().st_size < 1000:
            narration_text = scene.get("narration", scene.get("title", ""))
            _, word_timings = self.tts.synthesize_speech_with_timings(narration_text, audio_path)
            scene["word_timings"] = word_timings

        duration = self.get_audio_duration(audio_path)
        scene["duration"] = max(duration, 4.0) + 0.45
        dur = float(scene["duration"])

        # 2. Route per-scene through Hybrid RendererAdapterRegistry
        points = self._extract_topic_points(scene, count=4)
        demo_clip: Optional[Path] = None
        if scene.get("demo_video_path"):
            cand_demo = Path(scene["demo_video_path"])
            if cand_demo.exists() and cand_demo.stat().st_size > 1000:
                demo_clip = cand_demo

        effective_style = scene.get("visual_style") or self.visual_style
        visual_type = str(scene.get("visual_type") or "concept_diagram")
        va = scene.get("visual_asset") if isinstance(scene.get("visual_asset"), dict) else {}
        has_va = bool(va.get("file_path") and Path(str(va["file_path"])).exists() and va.get("status") in ("generated", "reused", "imported"))
        adapter = RendererAdapterRegistry.select_adapter(
            effective_style,
            treatment=visual_type,
            provenance_tier=scene.get("provenance_tier"),
            visual_strategy=scene.get("visual_strategy"),
            has_visual_asset=has_va,
        )
        scene["renderer_adapter"] = adapter.adapter_id

        scene_mp4 = scenes_dir / f"{scene_id}.mp4"
        fade_out_st = max(0.0, dur - 0.35)
        fade_filter = f"fade=t=in:st=0:d=0.35,fade=t=out:st={fade_out_st:.2f}:d=0.35"

        # Path 0: Multi-beat narrative scene rendering (nested `visual_beats` inside one scene WAV)
        visual_beats = [b for b in (scene.get("visual_beats") or []) if isinstance(b, dict)]
        if len(visual_beats) >= 2 and not demo_clip:
            try:
                beat_mp4s: List[Path] = []
                total_weight = sum(max(1.0, float(b.get("duration_sec") or 1.0)) for b in visual_beats)
                beat_cursor = 0.0
                used_engines: List[str] = []
                for bi, beat in enumerate(visual_beats):
                    w = max(1.0, float(beat.get("duration_sec") or 1.0))
                    b_dur = dur * (w / total_weight) if bi < len(visual_beats) - 1 else max(1.0, dur - beat_cursor)
                    beat_id = str(beat.get("beat_id") or f"{scene_id}_b{bi + 1:02d}")
                    b_vt = str(beat.get("visual_type") or visual_type)
                    b_va = beat.get("visual_asset") if isinstance(beat.get("visual_asset"), dict) else va
                    b_has_va = bool(b_va and b_va.get("file_path") and Path(str(b_va["file_path"])).exists() and b_va.get("status") in ("generated", "reused", "imported"))
                    b_adapter = RendererAdapterRegistry.select_adapter(
                        effective_style,
                        treatment=b_vt,
                        provenance_tier=beat.get("provenance_tier") or scene.get("provenance_tier"),
                        visual_strategy=beat.get("visual_strategy") or scene.get("visual_strategy"),
                        has_visual_asset=b_has_va,
                    )
                    b_clip = temp_dir / f"{beat_id}_raw.mp4"
                    b_fade_out = max(0.0, b_dur - 0.25)
                    b_fade = f"fade=t=in:st=0:d=0.25,fade=t=out:st={b_fade_out:.2f}:d=0.25"
                    b_scene = {
                        **scene,
                        "title": beat.get("title") or scene.get("title", topic),
                        "visual_type": b_vt,
                        "visual_strategy": beat.get("visual_strategy") or scene.get("visual_strategy"),
                        "visual_asset": b_va if b_has_va else None,
                        "illustration_label": beat.get("illustration_label") or scene.get("illustration_label", "CONCEPTUAL ILLUSTRATION"),
                        "steps": beat.get("steps") or scene.get("steps") or points,
                        "on_screen_text": beat.get("on_screen_text") or ([beat["focus_text"]] if beat.get("focus_text") else scene.get("on_screen_text") or []),
                        "hub_label": beat.get("hub_label") or scene.get("hub_label") or "",
                        "flow_labels": beat.get("flow_labels") or scene.get("flow_labels") or [],
                        "comparison": beat.get("comparison") or scene.get("comparison") or None,
                        "code_title": beat.get("code_title") or scene.get("code_title") or "",
                        "code_snippet": beat.get("code_snippet") or scene.get("code_snippet") or [],
                        "demo_blueprint": beat.get("demo_blueprint") or scene.get("demo_blueprint") or [],
                        "camera_motion": beat.get("camera_mode") or "gentle_push_in",
                        "camera_plan": {"mode": beat.get("camera_mode") or "gentle_push_in", "crop_safe": True},
                    }
                    if isinstance(b_adapter, CinematicImageLedAdapter) and b_has_va:
                        # Prefer the beat's own focus_text for the lower-third pill so it matches the visual beat exactly
                        if beat.get("focus_text"):
                            b_scene["steps"] = [str(beat["focus_text"])]
                        b_adapter.render_cinematic_clip(
                            scene=b_scene, output_mp4=b_clip, duration_seconds=b_dur, width=1920, height=1080, fps=30
                        )
                        beat["motion_engine_used"] = "cinematic_ken_burns_30fps"
                    else:
                        b_points = self._extract_topic_points(b_scene, count=4)
                        b_job = {
                            "width": 1920, "height": 1080,
                            "sceneIndex": idx, "totalScenes": total_scenes,
                            "activeStep": int(beat.get("active_step", bi % 4)),
                            "topic": topic,
                            "chapter": scene.get("chapter", f"Chapter {idx + 1}"),
                            "title": b_scene["title"],
                            "visualType": b_vt,
                            "visualDescription": beat.get("focus_text") or scene.get("visual_description", ""),
                            "visualStyle": effective_style,
                            "hasRealDemo": False,
                            "illustrationLabel": b_scene["illustration_label"],
                            "points": b_points,
                            "hubLabel": b_scene["hub_label"],
                            "flowLabels": b_scene["flow_labels"],
                            "comparison": b_scene["comparison"],
                            "codeTitle": b_scene["code_title"],
                            "codeSnippet": b_scene["code_snippet"],
                            "demoBlueprint": b_scene["demo_blueprint"],
                            "cuePhases": [0.0, 0.35, 0.7],
                        }
                        if b_vt in CONTINUOUS_DIAGRAM_ARCHETYPES:
                            b_cont_dir = temp_dir / f"{beat_id}_cont"
                            shutil.rmtree(b_cont_dir, ignore_errors=True)
                            ok_bc = self._render_continuous_with_chrome(
                                job=b_job, output_dir=b_cont_dir, config_path=temp_dir / f"{beat_id}_cfg.json", frame_count=45, fps=30
                            )
                            if ok_bc:
                                subprocess.run([
                                    self.ffmpeg_exe, "-y",
                                    "-stream_loop", "-1", "-framerate", "30",
                                    "-i", str(b_cont_dir / "f_%04d.jpg"),
                                    "-vf", f"fps=30,scale=1920:1080,{b_fade}",
                                    "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                                    "-t", f"{b_dur:.3f}", "-pix_fmt", "yuv420p", "-color_range", "tv", "-r", "30",
                                    str(b_clip),
                                ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                                shutil.rmtree(b_cont_dir, ignore_errors=True)
                                beat["motion_engine_used"] = "continuous_svg_css_30fps"
                            else:
                                raise RuntimeError(f"Continuous Chrome render failed for beat {beat_id}")
                        else:
                            b_png = temp_dir / f"{beat_id}.png"
                            ok_bp = self._render_frames_with_chrome([{**b_job, "outputPath": str(b_png)}], temp_dir / f"{beat_id}_j.json")
                            if not ok_bp:
                                self.render_scene_frame(b_scene, scene_idx=idx, total_scenes=total_scenes, width=1920, height=1080, active_step=int(beat.get("active_step", 0))).save(b_png)
                                beat["motion_engine_used"] = "pillow_fallback"
                            else:
                                beat["motion_engine_used"] = "chrome_beat_keyframe"
                            subprocess.run([
                                self.ffmpeg_exe, "-y",
                                "-loop", "1", "-framerate", "30", "-i", str(b_png),
                                "-vf", f"fps=30,scale=1920:1080,{b_fade}",
                                "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                                "-t", f"{b_dur:.3f}", "-pix_fmt", "yuv420p", "-color_range", "tv", "-r", "30",
                                str(b_clip),
                            ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                            b_png.unlink(missing_ok=True)
                    beat["actual_start_sec"] = round(float(scene.get("start_timestamp") or 0.0) + beat_cursor, 2)
                    beat["actual_duration_sec"] = round(b_dur, 2)
                    beat["actual_end_sec"] = round(beat["actual_start_sec"] + b_dur, 2)
                    used_engines.append(str(beat.get("motion_engine_used") or ""))
                    beat_mp4s.append(b_clip)
                    beat_cursor += b_dur

                # Concat silent video beats cleanly & lay single seamless scene WAV + waveform + progress bar
                b_list = temp_dir / f"{scene_id}_beats.txt"
                b_list.write_text("".join(f"file '{p.resolve()}'\n" for p in beat_mp4s), encoding="utf-8")
                b_vid = temp_dir / f"{scene_id}_beats_vid.mp4"
                subprocess.run([
                    self.ffmpeg_exe, "-y", "-f", "concat", "-safe", "0", "-i", str(b_list),
                    "-c", "copy", str(b_vid),
                ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

                cmd_mb = [
                    self.ffmpeg_exe, "-y",
                    "-i", str(b_vid),
                    "-i", str(audio_path),
                ]
                fc_mb = [
                    f"[0:v]fps=30,scale=1920:1080[bg]",
                    "[1:a]apad=pad_dur=0.45[aout]",
                    "[1:a]showwaves=s=280x54:mode=line:colors=0x38bdf8@0.9:scale=sqrt[wave]",
                ]
                cur_mv = "[bg]"
                if AURI_WORKING_GIF.exists():
                    cmd_mb.extend(["-ignore_loop", "0", "-i", str(AURI_WORKING_GIF)])
                    fc_mb.append("[2:v]scale=128:128[mascot]")
                    fc_mb.append(f"{cur_mv}[mascot]overlay=W-190:H-220:shortest=1[vmascot]")
                    cur_mv = "[vmascot]"
                fc_mb.append(f"{cur_mv}[wave]overlay=W-500:H-152[vwave]")
                fc_mb.append(f"[vwave]drawbox=x=0:y=1073:w='(t/{dur:.2f})*1920':h=7:color=0xff6600:t=fill[vout]")
                cmd_mb.extend([
                    "-filter_complex", ";".join(fc_mb),
                    "-map", "[vout]", "-map", "[aout]",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                    "-t", f"{dur:.2f}", "-pix_fmt", "yuv420p", "-color_range", "tv", "-r", "30",
                    "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                    str(scene_mp4),
                ])
                subprocess.run(cmd_mb, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                for p in beat_mp4s + [b_list, b_vid]:
                    p.unlink(missing_ok=True)
                scene["motion_engine_used"] = (
                    "continuous_multi_beat_30fps"
                    if any("continuous" in e or "ken_burns" in e for e in used_engines)
                    else "chrome_multi_beat_30fps"
                )
                return scene_mp4
            except Exception as exc:
                LOGGER.warning("Multi-beat render failed for %s (%s); falling back to single-scene path.", scene_id, exc)

        # Path A: Cinematic Image-Led Clip with safe centered 1.00x -> 1.05x push-in / pull-back
        if isinstance(adapter, CinematicImageLedAdapter) and not demo_clip:
            try:
                raw_cin = temp_dir / f"{scene_id}_cinematic_raw.mp4"
                adapter.render_cinematic_clip(scene=scene, output_mp4=raw_cin, duration_seconds=dur, width=1920, height=1080, fps=30)
                cmd_cin = [
                    self.ffmpeg_exe, "-y",
                    "-i", str(raw_cin),
                    "-i", str(audio_path),
                    "-filter_complex", (
                        f"[1:a]apad=pad_dur=0.45[aout];"
                        f"[1:a]showwaves=s=280x54:mode=line:colors=0x38bdf8@0.9:scale=sqrt[wave];"
                        f"[0:v][wave]overlay=W-340:H-100[vwave];"
                        f"[vwave]drawbox=x=0:y=1073:w='(t/{dur:.2f})*1920':h=7:color=0xff6600:t=fill[vout]"
                    ),
                    "-map", "[vout]", "-map", "[aout]",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                    "-t", f"{dur:.2f}", "-pix_fmt", "yuv420p", "-r", "30",
                    "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                    str(scene_mp4),
                ]
                subprocess.run(cmd_cin, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                raw_cin.unlink(missing_ok=True)
                scene["motion_engine_used"] = "cinematic_ken_burns_30fps"
                return scene_mp4
            except Exception as exc:
                LOGGER.warning("cinematic_image_led clip failed for %s (%s); falling back to Chrome/Pillow.", scene_id, exc)
                scene["renderer_adapter"] = "chrome_tutorial"

        # Path B: Genuine Screenshot Annotated Walkthrough Clip
        shots = [s for s in (scene.get("screenshots") or []) if isinstance(s, dict) and s.get("path") and Path(s["path"]).exists()]
        if adapter.adapter_id == "screenshot_walkthrough" and shots and not demo_clip:
            try:
                raw_shot = temp_dir / f"{scene_id}_shot_raw.mp4"
                render_annotated_screenshot_clip(
                    screenshot_meta=shots[0],
                    output_mp4=raw_shot,
                    duration_seconds=dur,
                    scene_title=scene.get("title", topic),
                    tmp_dir=temp_dir / f"{scene_id}_shot_frames",
                )
                cmd_sh = [
                    self.ffmpeg_exe, "-y",
                    "-i", str(raw_shot),
                    "-i", str(audio_path),
                    "-filter_complex", (
                        f"[0:v]{fade_filter}[bg];"
                        f"[1:a]apad=pad_dur=0.45[aout];"
                        f"[1:a]showwaves=s=280x54:mode=line:colors=0x38bdf8@0.9:scale=sqrt[wave];"
                        f"[bg][wave]overlay=W-500:H-152[vwave];"
                        f"[vwave]drawbox=x=0:y=1073:w='(t/{dur:.2f})*1920':h=7:color=0xff6600:t=fill[vout]"
                    ),
                    "-map", "[vout]", "-map", "[aout]",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                    "-t", f"{dur:.2f}", "-pix_fmt", "yuv420p", "-r", "30",
                    "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                    str(scene_mp4),
                ]
                subprocess.run(cmd_sh, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                raw_shot.unlink(missing_ok=True)
                scene["motion_engine_used"] = "screenshot_callout_30fps"
                return scene_mp4
            except Exception as exc:
                LOGGER.warning("screenshot_walkthrough failed for %s (%s); falling back to Chrome.", scene_id, exc)
                scene["renderer_adapter"] = "chrome_tutorial"

        # Path C: Continuous animated SVG/CSS sequence for all 11 R01-R11 diagram archetypes
        base_job = {
            "width": 1920,
            "height": 1080,
            "sceneIndex": idx,
            "totalScenes": total_scenes,
            "activeStep": 0,
            "topic": topic,
            "chapter": scene.get("chapter", f"Chapter {idx + 1}"),
            "title": scene.get("title", topic),
            "visualType": visual_type,
            "visualDescription": scene.get("visual_description", ""),
            "visualStyle": effective_style,
            "hasRealDemo": bool(demo_clip),
            "illustrationLabel": "REAL RECORDING" if demo_clip else scene.get("illustration_label", "CONCEPTUAL ILLUSTRATION"),
            "points": points,
            "hubLabel": scene.get("hub_label") or "",
            "flowLabels": scene.get("flow_labels") or [],
            "comparison": scene.get("comparison") or None,
            "codeTitle": scene.get("code_title") or "",
            "codeSnippet": scene.get("code_snippet") or [],
            "demoBlueprint": scene.get("demo_blueprint") or [],
            "cuePhases": self._compute_cue_phases(scene, dur),
        }

        if visual_type in CONTINUOUS_DIAGRAM_ARCHETYPES and not demo_clip:
            cont_dir = temp_dir / f"{scene_id}_cont"
            shutil.rmtree(cont_dir, ignore_errors=True)
            cont_ok = self._render_continuous_with_chrome(
                job=base_job,
                output_dir=cont_dir,
                config_path=temp_dir / f"{scene_id}_cont_cfg.json",
                frame_count=90,
                fps=30,
            )
            if cont_ok:
                try:
                    # Genuine 30 unique FPS seamless animation loop across scene duration
                    cmd_cont = [
                        self.ffmpeg_exe, "-y",
                        "-stream_loop", "-1",
                        "-framerate", "30",
                        "-i", str(cont_dir / "f_%04d.jpg"),
                        "-i", str(audio_path),
                    ]
                    fc_c = [
                        f"[0:v]fps=30,scale=1920:1080,{fade_filter}[bg]",
                        "[1:a]apad=pad_dur=0.45[aout]",
                        "[1:a]showwaves=s=280x54:mode=line:colors=0x38bdf8@0.9:scale=sqrt[wave]",
                    ]
                    cur_cv = "[bg]"
                    if AURI_WORKING_GIF.exists():
                        cmd_cont.extend(["-ignore_loop", "0", "-i", str(AURI_WORKING_GIF)])
                        fc_c.append("[2:v]scale=128:128[mascot]")
                        fc_c.append(f"{cur_cv}[mascot]overlay=W-190:H-220:shortest=1[vmascot]")
                        cur_cv = "[vmascot]"
                    fc_c.append(f"{cur_cv}[wave]overlay=W-500:H-152[vwave]")
                    fc_c.append(f"[vwave]drawbox=x=0:y=1073:w='(t/{dur:.2f})*1920':h=7:color=0xff6600:t=fill[vout]")
                    cmd_cont.extend([
                        "-filter_complex", ";".join(fc_c),
                        "-map", "[vout]", "-map", "[aout]",
                        "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                        "-t", f"{dur:.2f}", "-pix_fmt", "yuv420p", "-color_range", "tv", "-r", "30",
                        "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                        str(scene_mp4),
                    ])
                    subprocess.run(cmd_cont, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                    shutil.rmtree(cont_dir, ignore_errors=True)
                    scene["motion_engine_used"] = "continuous_svg_css_30fps"
                    return scene_mp4
                except Exception as exc:
                    LOGGER.warning("Continuous FFmpeg encode failed for %s (%s); falling back to step frames.", scene_id, exc)
                    shutil.rmtree(cont_dir, ignore_errors=True)

        # Path D: 3 progressive Chrome step frames (with Pillow fallback)
        frame_paths: List[Path] = []
        jobs: List[Dict[str, Any]] = []
        for step_idx in range(3):
            fp = temp_dir / f"{scene_id}_step_{step_idx}.png"
            frame_paths.append(fp)
            jobs.append({**base_job, "activeStep": step_idx, "outputPath": str(fp)})

        scene["motion_engine_used"] = "chrome_3step_keyframes"
        chrome_ok = self._render_frames_with_chrome(jobs, temp_dir / f"{scene_id}_jobs.json")
        if not chrome_ok:
            scene["motion_engine_used"] = "pillow_fallback"
            for step_idx, fp in enumerate(frame_paths):
                img = self.render_scene_frame(
                    scene, scene_idx=idx, total_scenes=total_scenes, width=1920, height=1080, active_step=step_idx
                )
                img.save(fp)

        seg_dur = dur / 3.0
        frames_concat = temp_dir / f"{scene_id}_frames.txt"
        with open(frames_concat, "w") as f:
            for fp in frame_paths:
                f.write(f"file '{fp.resolve()}'\n")
                f.write(f"duration {seg_dur:.3f}\n")
            f.write(f"file '{frame_paths[-1].resolve()}'\n")

        # 3. Render 1080p Scene Segment keeping topbar/header chrome unclipped with fade transitions
        motion_filter = "scale=1920:1080"

        try:
            inputs = ["-f", "concat", "-safe", "0", "-i", str(frames_concat), "-i", str(audio_path)]
            fc_parts = [f"[0:v]fps=30,{motion_filter},{fade_filter}[bg]"]
            audio_filter = "[1:a]apad=pad_dur=0.45[aout]"
            fc_parts.append(audio_filter)
            cur_v = "[bg]"
            next_idx = 2

            if demo_clip and demo_clip.exists():
                inputs.extend(["-stream_loop", "-1", "-i", str(demo_clip)])
                fc_parts.append(f"[{next_idx}:v]scale=760:428[demo]")
                fc_parts.append(f"{cur_v}[demo]overlay=W-830:220:shortest=1[vdemo]")
                cur_v = "[vdemo]"
                next_idx += 1

            fc_parts.append("[1:a]showwaves=s=280x54:mode=line:colors=0x38bdf8@0.9:scale=sqrt[wave]")
            if AURI_WORKING_GIF.exists():
                inputs.extend(["-ignore_loop", "0", "-i", str(AURI_WORKING_GIF)])
                fc_parts.append(f"[{next_idx}:v]scale=128:128[mascot]")
                fc_parts.append(f"{cur_v}[mascot]overlay=W-190:H-220:shortest=1[vmascot]")
                cur_v = "[vmascot]"

            fc_parts.append(f"{cur_v}[wave]overlay=W-500:H-152[vwave]")
            fc_parts.append(f"[vwave]drawbox=x=0:y=1073:w='(t/{dur:.2f})*1920':h=7:color=0xff6600:t=fill[vout]")

            cmd = [
                self.ffmpeg_exe, "-y",
                *inputs,
                "-filter_complex", ";".join(fc_parts),
                "-map", "[vout]",
                "-map", "[aout]",
                "-c:v", "libx264",
                "-preset", "fast",
                "-crf", "20",
                "-t", f"{dur:.2f}",
                "-pix_fmt", "yuv420p",
                "-r", "30",
                "-c:a", "aac",
                "-ar", "48000",
                "-b:a", "192k",
                str(scene_mp4)
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except Exception:
            cmd_fallback = [
                self.ffmpeg_exe, "-y",
                "-loop", "1", "-i", str(frame_paths[0]),
                "-i", str(audio_path),
                "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                "-t", f"{dur:.2f}", "-pix_fmt", "yuv420p", "-r", "30",
                "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-shortest",
                str(scene_mp4)
            ]
            subprocess.run(cmd_fallback, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        for fp in frame_paths + [frames_concat]:
            try:
                fp.unlink(missing_ok=True)
            except Exception:
                pass

        return scene_mp4

    async def assemble_video_from_scenes(
        self,
        project_dir: str | Path,
        scenes: List[Dict[str, Any]],
        render_reel: bool = True,
    ) -> Path:
        """
        Assembles all 1080p scene segments into:
        - master_16x9.mp4 (1920x1080, ducked ambient music + -16 LUFS narration, styled ASS captions)
        - reel_9x16.mp4 (1080x1920 vertical reel with styled ASS captions & progress bar)
        - subtitles.srt, subtitles.ass, chapters.txt
        """
        p_dir = Path(project_dir)
        scenes_dir = p_dir / "scenes"
        temp_dir = p_dir / "temp_assembly"
        temp_dir.mkdir(parents=True, exist_ok=True)

        # 1. Verify or generate all scene segments
        scene_files: List[Path] = []
        for idx, sc in enumerate(scenes):
            sc_id = sc.get("scene_id", f"scene_{idx+1:02d}")
            sc_file = scenes_dir / f"{sc_id}.mp4"
            if not sc_file.exists():
                await self.render_single_scene(p_dir, sc, total_scenes=len(scenes))
            scene_files.append(sc_file)

        # 2. Generate SRT, Styled ASS Subtitles & YouTube Chapters
        sub_gen = SubtitleGenerator()
        sub_srt = p_dir / "subtitles.srt"
        sub_ass = p_dir / "subtitles.ass"
        reel_ass = temp_dir / "reel_subtitles.ass"
        sub_gen.generate_srt(scenes, sub_srt)
        sub_gen.generate_ass(scenes, sub_ass, width=1920, height=1080, chunk_words=4, margin_v=72, font_size=42)
        sub_gen.generate_ass(scenes, reel_ass, width=1080, height=1920, chunk_words=3, margin_v=580, font_size=54)

        from backend.app.engine.draft_script_parser import truncate_at_word_boundary
        chapters_lines = []
        t_cursor = 0.0
        for idx, sc in enumerate(scenes):
            mins = int(t_cursor // 60)
            secs = int(t_cursor % 60)
            raw_ch = str(sc.get("chapter") or sc.get("title") or f"Section {idx + 1}")
            ch_label = truncate_at_word_boundary(raw_ch, max_chars=56, ellipsis=False)
            chapters_lines.append(f"{mins:02d}:{secs:02d} {ch_label}")
            t_cursor += float(sc.get("duration", 5.0))
        (p_dir / "chapters.txt").write_text("\n".join(chapters_lines) + "\n", encoding="utf-8")

        # 3. Concatenate Raw Scene Video+Audio
        concat_txt = temp_dir / "master_concat.txt"
        with open(concat_txt, "w") as f:
            for sf in scene_files:
                f.write(f"file '{sf.resolve()}'\n")

        raw_master = temp_dir / "raw_master.mp4"
        subprocess.run([
            self.ffmpeg_exe, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt),
            "-c", "copy", str(raw_master)
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        # Extract full narration audio
        full_audio_wav = p_dir / "full_narration.wav"
        subprocess.run([
            self.ffmpeg_exe, "-y", "-i", str(raw_master), "-vn",
            "-ar", "24000", "-ac", "1", str(full_audio_wav)
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        # 4. Mix Procedural Ambient Synth Pad + subtle -24 dBFS transition SFX with Sidechain Ducking
        total_dur = max(self.get_audio_duration(raw_master), 4.0)
        ambient_raw_wav = temp_dir / "ambient_bed_raw.wav"
        ambient_wav = temp_dir / "ambient_bed.wav"
        vibe = get_vibe_preset(self.visual_style)
        generate_ambient_bed(total_dur, ambient_raw_wav, mood=vibe.get("music_mood", "tech_pulse"))
        scene_starts = []
        cursor_s = 0.0
        for sc in scenes:
            scene_starts.append(float(sc.get("start_timestamp", cursor_s)))
            cursor_s += float(sc.get("duration", 5.0))
        try:
            mix_sfx_cues_into_bed(ambient_raw_wav, scene_starts, ambient_wav, sfx_gain_db=-24.0)
        except Exception as exc:
            LOGGER.warning("SFX cue mix skipped (%s); using plain ambient bed.", exc)
            shutil.copy2(ambient_raw_wav, ambient_wav)

        master_mp4 = p_dir / "master_16x9.mp4"
        ass_escaped = str(sub_ass.resolve()).replace("\\", "\\\\").replace(":", "\\:")
        try:
            # Mix audio in an isolated PCM pass FIRST so video color-range/pix_fmt transitions
            # across mixed adapters (cinematic_image_led yuv420p + chrome_tutorial yuvj420p)
            # can NEVER trigger FFmpeg filter-graph reinitialization or +1-sample AAC PTS stacking.
            mixed_audio_wav = temp_dir / "mixed_master.wav"
            filter_audio_only = self.build_sidechain_mix_filter(
                total_dur=total_dur,
                ass_escaped=None,
            )
            subprocess.run([
                self.ffmpeg_exe, "-y",
                "-i", str(raw_master),
                "-stream_loop", "-1", "-i", str(ambient_wav),
                "-filter_complex", filter_audio_only,
                "-map", "[aout]",
                "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
                "-t", f"{total_dur:.3f}",
                str(mixed_audio_wav)
            ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

            subprocess.run([
                self.ffmpeg_exe, "-y",
                "-i", str(raw_master),
                "-i", str(mixed_audio_wav),
                "-filter_complex", f"[0:v]scale=1920:1080:out_range=tv,ass='{ass_escaped}',format=yuv420p[vout]",
                "-map", "[vout]", "-map", "1:a",
                "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                "-pix_fmt", "yuv420p", "-color_range", "tv",
                "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                "-t", f"{total_dur:.3f}",
                "-movflags", "+faststart",
                str(master_mp4)
            ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except Exception as exc:
            LOGGER.warning("Master sidechain mix failed (%s); falling back to raw_master.", exc)
            shutil.copy2(raw_master, master_mp4)

        if not render_reel:
            shutil.rmtree(temp_dir, ignore_errors=True)
            return master_mp4

        # 5. Render 1080x1920 Vertical Instagram Reel with Styled ASS Captions
        total_scenes = len(scenes)
        reel_segments: List[Path] = []
        for idx, scene in enumerate(scenes):
            sc_id = scene.get("scene_id", f"scene_{idx+1:02d}")
            aud_file = p_dir / "audio" / f"{sc_id}.wav"
            sc_dur = max(float(scene.get("duration", 5.0)), 4.0)

            frame_vertical = Image.new("RGB", (1080, 1920), (10, 14, 24))
            d_v = ImageDraw.Draw(frame_vertical)
            d_v.rectangle([0, 0, 1080, 130], fill=(249, 115, 22))
            d_v.text((54, 46), "UiPath Community AJIET | Reels", font=self.font_title, fill=(255, 255, 255))

            # Use 1080p Chrome frame if available
            horiz_tmp = temp_dir / f"reel_horiz_{idx:02d}.png"
            ok_h = self._render_frames_with_chrome([{
                "width": 1920, "height": 1080,
                "sceneIndex": idx, "totalScenes": total_scenes,
                "activeStep": idx % 3,
                "topic": scene.get("topic") or scene.get("title") or "UiPath",
                "chapter": scene.get("chapter", f"Chapter {idx + 1}"),
                "title": scene.get("title", ""),
                "visualType": scene.get("visual_type", "studio_ide_walkthrough"),
                "points": self._extract_topic_points(scene, count=4),
                "outputPath": str(horiz_tmp)
            }], temp_dir / f"reel_job_{idx:02d}.json")

            if ok_h and horiz_tmp.exists():
                horiz = Image.open(horiz_tmp).convert("RGB")
            else:
                horiz = self.render_scene_frame(scene, scene_idx=idx, total_scenes=total_scenes, width=1920, height=1080, active_step=idx % 3)

            horiz_resized = horiz.resize((1000, 562), Image.Resampling.LANCZOS)
            frame_vertical.paste(horiz_resized, (40, 170))

            d_v.rounded_rectangle([44, 770, 1036, 1390], radius=24, fill=(15, 23, 42), outline=(56, 189, 248), width=3)
            d_v.text((76, 804), self._truncate(scene.get("title", "").upper(), 36), font=self.font_title, fill=(56, 189, 248))

            d_v.rounded_rectangle([44, 1430, 1036, 1780], radius=24, fill=(15, 23, 42), outline=(249, 115, 22), width=3)
            d_v.text((76, 1466), "AUTOMATION QUICK TIP", font=self.font_title, fill=(249, 115, 22))
            d_v.text((76, 1524), "Follow @uipath_ajiet for weekly RPA & AI builds", font=self.font_subtitle, fill=(255, 255, 255))

            v_png = temp_dir / f"reel_frame_{idx:02d}.png"
            frame_vertical.save(v_png)

            v_seg_mp4 = temp_dir / f"reel_seg_{idx:02d}.mp4"
            fade_out_st = max(0.0, sc_dur - 0.3)
            vf_parts = [
                f"fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out_st:.2f}:d=0.3",
                f"drawbox=x=44:y=1860:w='(t/{sc_dur:.2f})*992':h=10:color=0xff6600:t=fill"
            ]
            cmd_vseg = [
                self.ffmpeg_exe, "-y",
                "-loop", "1", "-i", str(v_png),
                *(["-i", str(aud_file)] if aud_file.exists() else []),
                "-vf", ",".join(vf_parts),
                *(["-af", "apad=pad_dur=0.45"] if aud_file.exists() else []),
                "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                "-t", f"{sc_dur:.2f}",
                "-pix_fmt", "yuv420p", "-r", "30",
                *(["-c:a", "aac", "-ar", "48000", "-b:a", "192k"] if aud_file.exists() else []),
                str(v_seg_mp4)
            ]
            subprocess.run(cmd_vseg, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            reel_segments.append(v_seg_mp4)

        reel_concat_txt = temp_dir / "reel_concat.txt"
        with open(reel_concat_txt, "w") as f:
            for rseg in reel_segments:
                f.write(f"file '{rseg.resolve()}'\n")

        raw_reel = temp_dir / "raw_reel.mp4"
        subprocess.run([
            self.ffmpeg_exe, "-y", "-f", "concat", "-safe", "0", "-i", str(reel_concat_txt),
            "-c", "copy", str(raw_reel)
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        reel_mp4 = p_dir / "reel_9x16.mp4"
        reel_dur = max(self.get_audio_duration(raw_reel), 4.0)
        reel_ass_escaped = str(reel_ass.resolve()).replace("\\", "\\\\").replace(":", "\\:")
        try:
            filter_reel = self.build_sidechain_mix_filter(
                total_dur=reel_dur,
                ass_escaped=reel_ass_escaped,
            )
            subprocess.run([
                self.ffmpeg_exe, "-y",
                "-i", str(raw_reel),
                "-stream_loop", "-1", "-i", str(ambient_wav),
                "-filter_complex", filter_reel,
                "-map", "[vout]", "-map", "[aout]",
                "-c:v", "libx264", "-preset", "fast", "-crf", "20",
                "-pix_fmt", "yuv420p", "-color_range", "tv",
                "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                "-t", f"{reel_dur:.3f}",
                "-movflags", "+faststart",
                str(reel_mp4)
            ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except Exception as exc:
            LOGGER.warning("Reel sidechain mix failed (%s); falling back to raw_reel.", exc)
            shutil.copy2(raw_reel, reel_mp4)

        shutil.rmtree(temp_dir, ignore_errors=True)
        return master_mp4

    async def render_project_video(
        self,
        project_id: str,
        script_data: Dict[str, Any],
        output_dir: str | Path,
        voice: Optional[str] = None,
        visual_style: Optional[str] = None,
        storyboard: Optional[Dict[str, Any]] = None,
        research: Optional[Dict[str, Any]] = None,
        factual_verification: Optional[Dict[str, Any]] = None,
        render_reel: bool = False,
        body_only: bool = True,
    ) -> Dict[str, str]:
        """
        Master Pipeline Method:
        1. Synthesizes neural audio per scene with word-boundary timestamps.
        2. Renders isolated 1080p scene segments via Headless Chrome + camera motion + optional real demo PiP.
        3. Creates structured Production Manifest (production_manifest.json).
        4. Assembles 1080p Master Video & 1080x1920 Vertical Reel with ducked ambient audio (-16 LUFS, 48kHz) & ASS captions.
        """
        if voice:
            self.voice = voice
            self.tts = TTSEngine(voice=voice, allow_fallback=self.tts.allow_fallback)
        if visual_style:
            self.visual_style = visual_style

        out_dir = Path(output_dir)
        out_dir.mkdir(parents=True, exist_ok=True)
        audio_dir = out_dir / "audio"
        scenes_dir = out_dir / "scenes"
        audio_dir.mkdir(parents=True, exist_ok=True)
        scenes_dir.mkdir(parents=True, exist_ok=True)

        project_title = (storyboard or {}).get("title") or script_data.get("title", "UiPath Studio Masterclass")
        scenes = (storyboard or {}).get("scenes") or script_data.get("scenes", [])
        if not scenes:
            from backend.app.engine.llm_provider import HeuristicLLMProvider
            provider = HeuristicLLMProvider()
            raw = await provider.generate(project_title, role="scriptwriter")
            parsed = json.loads(raw)
            scenes = parsed.get("scenes", [])

        write_project_progress(project_id, 10.0, "tts", f"Starting voice synthesis ({self.voice})...", status="running")

        # 1. Synthesize Audio with real word timings and Setup Timestamps
        total_time = 0.0
        structured_scenes = []
        n_scenes = max(1, len(scenes))
        for idx, scene in enumerate(scenes):
            scene = dict(scene)
            scene_id = scene.get("scene_id") or f"scene_{idx+1:02d}"
            scene["scene_id"] = scene_id
            scene["scene_number"] = idx + 1
            scene.setdefault("topic", project_title)
            scene.setdefault("visual_style", self.visual_style)

            pct_tts = 12.0 + ((idx / n_scenes) * 30.0)
            write_project_progress(
                project_id, pct_tts, "tts",
                f"Synthesizing narration {idx + 1}/{n_scenes}: {scene.get('title') or scene_id}",
                status="running",
            )
            audio_file = audio_dir / f"{scene_id}.wav"
            narration_text = scene.get("narration", scene.get("title", ""))
            _, word_timings = self.tts.synthesize_speech_with_timings(narration_text, audio_file)
            dur = max(self.get_audio_duration(audio_file), 4.0) + 0.45

            scene["start_timestamp"] = round(total_time, 2)
            scene["end_timestamp"] = round(total_time + dur, 2)
            scene["duration"] = round(dur, 2)
            scene["voiceover_asset"] = str(audio_file)
            scene["word_timings"] = word_timings
            scene["visual_description"] = scene.get("visual_description") or scene.get("chapter", scene.get("title", ""))
            scene["expected_narration"] = narration_text
            scene["generation_history"] = [{
                "action": "initial_generation",
                "timestamp": datetime.utcnow().isoformat()
            }]
            total_time += dur
            structured_scenes.append(scene)

        # 2. Render Each Scene Segment
        for r_idx, sc in enumerate(structured_scenes):
            pct_ren = 42.0 + ((r_idx / max(1, len(structured_scenes))) * 40.0)
            write_project_progress(
                project_id, pct_ren, "render",
                f"Rendering scene {r_idx + 1}/{len(structured_scenes)}: {sc.get('title') or sc.get('scene_id')}",
                status="running",
            )
            await self.render_single_scene(out_dir, sc, total_scenes=len(structured_scenes))

        # 3. Assemble Complete Master Video (& optional vertical Reel)
        write_project_progress(project_id, 84.0, "mix", "Mixing music bed, side-chain ducking & burning subtitles...", status="running")
        await self.assemble_video_from_scenes(out_dir, structured_scenes, render_reel=render_reel)
        write_project_progress(project_id, 95.0, "manifest", "Writing production manifest & delivery metadata...", status="running")

        # 4. Generate & Save Video Production Manifest
        manifest = {
            "project_id": project_id,
            "title": project_title,
            "target_platform": "youtube_landscape" if body_only else "youtube_and_instagram",
            "body_only": body_only,
            "visible_autonomia_branding_removed": True,
            "voice": self.voice,
            "visual_style": self.visual_style,
            "renderer_adapter": RendererAdapterRegistry.select_adapter(self.visual_style).adapter_id,
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat(),
            "status": "draft",
            "total_duration": round(total_time, 2),
            "total_word_count": sum(len(str(s.get("narration") or "").split()) for s in structured_scenes),
            "scenes": structured_scenes,
            "research_sources": (research or {}).get("sources", []),
            "factual_verification": factual_verification,
            "assembled_master_path": str(out_dir / "master_16x9.mp4"),
            "assembled_reel_path": str(out_dir / "reel_9x16.mp4") if render_reel else None,
            "repair_attempts": 0,
            "quality_score": 0.0,
            "defects": []
        }

        manifest_file = out_dir / "production_manifest.json"
        manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

        out_map = {
            "master_16x9": f"/media/{project_id}/master_16x9.mp4",
            "subtitles": f"/media/{project_id}/subtitles.srt",
            "subtitles_ass": f"/media/{project_id}/subtitles.ass",
            "chapters": f"/media/{project_id}/chapters.txt",
            "narration_audio": f"/media/{project_id}/full_narration.wav",
            "manifest": f"/media/{project_id}/production_manifest.json"
        }
        if render_reel:
            out_map["reel_9x16"] = f"/media/{project_id}/reel_9x16.mp4"
        write_project_progress(
            project_id, 100.0, "completed",
            "Video generation complete and ready for review!",
            status="completed",
            extra={"master_16x9": out_map["master_16x9"], "total_duration": round(total_time, 2)},
        )
        return out_map
