"""
Multi-Style Renderer Adapter Registry for Project Autonomia (Phase 2.7).
Routes each creative style to the most appropriate renderer without forcing
all content through one pipeline:
- `chrome_tutorial`: Headless Chrome HTML5/CSS/SVG + Pillow fallback (technical tutorials & diagrams)
- `cinematic_image_led`: Approved cinematic stills + dark readability scrim + typography overlay (product/corporate styles)
- `social_short_form`: Vertical 9:16 portrait framing adapter
"""

from pathlib import Path
import subprocess
from typing import Any, Dict, List, Optional
import textwrap

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont, ImageOps

from backend.app.config import ASSETS_DIR, FFMPEG_PATH
from backend.app.media.screenshot_demo import render_annotated_screenshot_frame

CINEMATIC_STILLS_DIR = ASSETS_DIR / "cinematic_stills"
EXCLUDED_STILL_NAMES = {"07_operations_review.jpg"}  # Fabricated sample KPIs — never allowed

APPROVED_CINEMATIC_STILLS: List[str] = [
    "01_cinematic_hq_hero.jpg",
    "02_hq_architecture.jpg",
    "03_focus_workspace.jpg",
    "04_collaboration_floor.jpg",
    "05_agent_orchestration.jpg",
    "06_media_production_studio.jpg",
    "08_connected_future_outro.jpg",
]

STYLE_TO_ADAPTER: Dict[str, str] = {
    "corporate_cinematic": "cinematic_image_led",
    "product_showcase": "cinematic_image_led",
    "educational_documentary": "chrome_tutorial",
    "motion_graphics": "chrome_tutorial",
    "social_short_form": "social_short_form",
    # Existing UI themes preserved
    "autonomia_dark": "chrome_tutorial",
    "obsidian_tech": "chrome_tutorial",
    "emerald_enterprise": "chrome_tutorial",
    "midnight_indigo": "chrome_tutorial",
    "warm_editorial": "chrome_tutorial",
    "cyber_teal_lab": "chrome_tutorial",
    "clean_studio": "chrome_tutorial",
    "high_contrast_orange": "chrome_tutorial",
}


def list_approved_stills() -> List[Path]:
    """Returns existing approved cinematic stills on disk (strictly excluding 07_operations_review.jpg)."""
    found: List[Path] = []
    for name in APPROVED_CINEMATIC_STILLS:
        if name in EXCLUDED_STILL_NAMES:
            continue
        p = CINEMATIC_STILLS_DIR / name
        if p.exists() and p.stat().st_size > 1000:
            found.append(p)
    return found


def _load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        [
            "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


class BaseRendererAdapter:
    adapter_id: str = "base"

    def describe(self) -> Dict[str, Any]:
        return {"adapter_id": self.adapter_id}


class ChromeTutorialAdapter(BaseRendererAdapter):
    adapter_id = "chrome_tutorial"


class CinematicImageLedAdapter(BaseRendererAdapter):
    """Composes approved cinematic stills with readability scrim, branding & conceptual disclaimer."""

    adapter_id = "cinematic_image_led"

    def render_frame(
        self,
        scene: Dict[str, Any],
        output_path: Path,
        width: int = 1920,
        height: int = 1080,
        active_step: int = 0,
        still_path: Optional[Path] = None,
    ) -> Path:
        stills = list_approved_stills()
        chosen: Optional[Path] = None
        asset_path = (scene.get("visual_asset") or {}).get("file_path") if isinstance(scene.get("visual_asset"), dict) else None
        if still_path and Path(still_path).name not in EXCLUDED_STILL_NAMES and Path(still_path).exists():
            chosen = Path(still_path)
        elif asset_path and Path(asset_path).exists() and Path(asset_path).name not in EXCLUDED_STILL_NAMES:
            chosen = Path(asset_path)
        elif scene.get("cinematic_still"):
            cand = CINEMATIC_STILLS_DIR / Path(scene["cinematic_still"]).name
            if cand.name not in EXCLUDED_STILL_NAMES and cand.exists():
                chosen = cand
        elif stills:
            idx = max(0, int(scene.get("scene_number", 1)) - 1)
            chosen = stills[idx % len(stills)]

        if chosen is None:
            raise FileNotFoundError("No approved cinematic still available for cinematic_image_led adapter.")

        base = Image.open(chosen).convert("RGB")
        canvas = ImageOps.fit(base, (width, height), method=Image.Resampling.LANCZOS).convert("RGBA")

        # Bottom-left dark scrim for crisp readability without destroying image composition
        overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        d_ov = ImageDraw.Draw(overlay)
        d_ov.rectangle([0, 0, width, height], fill=(6, 10, 18, 95))
        d_ov.rectangle([0, int(height * 0.50), width, height], fill=(5, 8, 15, 165))
        d_ov.rectangle([0, 0, width, 3], fill=(250, 70, 22, 190))
        canvas = Image.alpha_composite(canvas, overlay)

        draw = ImageDraw.Draw(canvas)
        f_badge = _load_font(20, bold=True)
        f_title = _load_font(56 if width >= 1600 else 40, bold=True)
        f_body = _load_font(28 if width >= 1600 else 22, bold=False)

        # Top-left conceptual disclaimer badge (Phase 2.13.2 honesty requirement)
        badge_text = scene.get("illustration_label") or "CONCEPTUAL IMAGERY"
        draw.rounded_rectangle([54, 42, 410, 88], radius=22, fill=(10, 14, 24, 220), outline=(250, 70, 22, 255), width=2)
        draw.text((78, 53), badge_text, font=f_badge, fill=(255, 255, 255, 255))

        chapter = str(scene.get("chapter") or "UIPATH COMMUNITY AJIET").upper()[:40]
        draw.text((width - 480, 53), chapter, font=f_badge, fill=(251, 146, 60, 255))

        # Lower-third title & progressive step point
        title = str(scene.get("title") or "")
        y_title = int(height * 0.58)
        for line in textwrap.wrap(title, width=38)[:2]:
            draw.text((64, y_title), line, font=f_title, fill=(255, 255, 255, 255))
            y_title += 68

        points = scene.get("on_screen_text") or scene.get("steps") or []
        if points:
            pt = str(points[min(active_step, len(points) - 1)])
            draw.rounded_rectangle([64, y_title + 16, min(width - 64, 1320), y_title + 82], radius=12, fill=(15, 23, 42, 220), outline=(56, 189, 248, 255), width=2)
            draw.text((88, y_title + 32), pt[:78], font=f_body, fill=(226, 232, 240, 255))

        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        canvas.convert("RGB").save(output_path, "PNG")
        return output_path

    def render_cinematic_clip(
        self,
        scene: Dict[str, Any],
        output_mp4: Path,
        duration_seconds: float,
        width: int = 1920,
        height: int = 1080,
        fps: int = 30,
        tmp_png: Optional[Path] = None,
    ) -> Path:
        """
        Renders a smooth 30 FPS cinematic clip using safe centered push-in (1.00x -> 1.05x)
        or pull-back (1.05x -> 1.00x) strictly on the approved background still while keeping
        lower-third typography & conceptual disclaimer badge unclipped.
        """
        stills = list_approved_stills()
        chosen: Optional[Path] = None
        asset_path = (scene.get("visual_asset") or {}).get("file_path") if isinstance(scene.get("visual_asset"), dict) else None
        if asset_path and Path(asset_path).exists() and Path(asset_path).name not in EXCLUDED_STILL_NAMES:
            chosen = Path(asset_path)
        elif scene.get("cinematic_still"):
            cand = CINEMATIC_STILLS_DIR / Path(scene["cinematic_still"]).name
            if cand.name not in EXCLUDED_STILL_NAMES and cand.exists():
                chosen = cand
        if chosen is None and stills:
            idx = max(0, int(scene.get("scene_number", 1)) - 1)
            chosen = stills[idx % len(stills)]
        if chosen is None:
            raise FileNotFoundError("No approved cinematic still available for render_cinematic_clip.")

        dur = max(1.0, float(duration_seconds))
        total_frames = max(1, int(round(dur * fps)))
        cam = scene.get("camera_plan") or {}
        mode = str(cam.get("mode") or scene.get("camera_motion") or "gentle_push_in")
        if mode == "pull_back":
            z_expr = f"1.05-0.05*(on/{total_frames})"
        else:
            z_expr = f"1.00+0.05*(on/{total_frames})"

        # Smooth vertical linear gradient scrim (zero harsh horizontal seam) + crisp badge/title overlay
        import numpy as np
        arr = np.zeros((height, width, 4), dtype=np.uint8)
        y_norm = np.linspace(0.0, 1.0, height, dtype=np.float32)
        # Subtle dark top vignette -> clear middle window -> deep lower-third scrim for crisp readability
        alpha = np.clip(90.0 * np.exp(-y_norm * 5.0) + 185.0 * np.maximum(0.0, (y_norm - 0.35) / 0.65) ** 1.35 + 32.0, 0.0, 225.0).astype(np.uint8)
        arr[..., 0] = 6
        arr[..., 1] = 10
        arr[..., 2] = 18
        arr[..., 3] = alpha[:, None]
        overlay = Image.fromarray(arr, mode="RGBA")
        d_ov = ImageDraw.Draw(overlay)
        d_ov.rectangle([0, 0, width, 3], fill=(250, 70, 22, 190))
        f_badge = _load_font(18, bold=True)
        f_title = _load_font(56 if width >= 1600 else 40, bold=True)
        f_body = _load_font(26 if width >= 1600 else 20, bold=False)

        badge_text = scene.get("illustration_label") or "CONCEPTUAL IMAGERY"
        badge_w = max(360, min(560, 48 + len(badge_text) * 12))
        d_ov.rounded_rectangle([48, 36, 48 + badge_w, 80], radius=22, fill=(10, 14, 24, 225), outline=(250, 70, 22, 255), width=2)
        d_ov.text((70, 46), badge_text, font=f_badge, fill=(255, 255, 255, 255))
        chapter = str(scene.get("chapter") or "UIPATH COMMUNITY AJIET").upper()[:36]
        d_ov.text((width - 440, 46), chapter, font=f_badge, fill=(251, 146, 60, 255))

        title = str(scene.get("title") or "")
        wrapped_title = textwrap.wrap(title, width=36)[:2]
        y_title = int(height * (0.50 if len(wrapped_title) > 1 else 0.56))
        for line in wrapped_title:
            d_ov.text((64, y_title), line, font=f_title, fill=(255, 255, 255, 255))
            y_title += 68

        points = scene.get("steps") or scene.get("on_screen_text") or []
        if points:
            pt = str(points[0])[:78]
            d_ov.rounded_rectangle([64, y_title + 12, min(width - 64, 1340), y_title + 72], radius=12, fill=(15, 23, 42, 225), outline=(56, 189, 248, 255), width=2)
            d_ov.text((88, y_title + 26), pt, font=f_body, fill=(226, 232, 240, 255))

        ov_png = tmp_png or output_mp4.with_suffix(".overlay.png")
        ov_png.parent.mkdir(parents=True, exist_ok=True)
        overlay.save(ov_png, "PNG")

        ff = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()
        output_mp4 = Path(output_mp4)
        output_mp4.parent.mkdir(parents=True, exist_ok=True)
        fade_out_st = max(0.0, dur - 0.45)
        fc = (
            # Full-bleed native 1920x1080 hero still — zero letterbox crop, safe centered 1.00->1.05 zoom
            f"[0:v]scale=2112:1188:force_original_aspect_ratio=increase,crop=2112:1188,"
            f"zoompan=z='{z_expr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={total_frames}:s={width}x{height}:fps={fps}[bg];"
            f"[bg][1:v]overlay=0:0,fade=t=in:st=0:d=0.40,fade=t=out:st={fade_out_st:.2f}:d=0.45,format=yuv420p[vout]"
        )
        subprocess.run(
            [
                ff, "-y",
                "-i", str(chosen),
                "-loop", "1", "-i", str(ov_png),
                "-filter_complex", fc,
                "-map", "[vout]",
                "-t", f"{dur:.3f}",
                "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-r", str(fps), "-pix_fmt", "yuv420p", "-color_range", "tv",
                str(output_mp4),
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        ov_png.unlink(missing_ok=True)
        return output_mp4


class ScreenshotWalkthroughAdapter(BaseRendererAdapter):
    """Renders untouched genuine user screenshots with animated callout highlights."""

    adapter_id = "screenshot_walkthrough"

    def render_frame(self, screenshot_meta: Dict[str, Any], output_path: Path, active_annotation_idx: Optional[int] = None, scene_title: str = "") -> Path:
        return render_annotated_screenshot_frame(
            screenshot_meta=screenshot_meta,
            output_path=output_path,
            active_annotation_idx=active_annotation_idx,
            scene_title=scene_title,
        )


class SocialShortFormAdapter(BaseRendererAdapter):
    adapter_id = "social_short_form"


class RendererAdapterRegistry:
    """Central Phase 2.7 + Hybrid renderer adapter registry."""

    _ADAPTERS: Dict[str, BaseRendererAdapter] = {
        "chrome_tutorial": ChromeTutorialAdapter(),
        "cinematic_image_led": CinematicImageLedAdapter(),
        "screenshot_walkthrough": ScreenshotWalkthroughAdapter(),
        "social_short_form": SocialShortFormAdapter(),
    }

    @classmethod
    def list_adapters(cls) -> List[str]:
        return sorted(cls._ADAPTERS.keys())

    @classmethod
    def select_adapter(
        cls,
        style: str,
        fallback: str = "chrome_tutorial",
        treatment: Optional[str] = None,
        provenance_tier: Optional[str] = None,
        visual_strategy: Optional[str] = None,
        has_visual_asset: bool = False,
    ) -> BaseRendererAdapter:
        if treatment in ("cinematic_hook", "cinematic_outro"):
            return cls._ADAPTERS["cinematic_image_led"]
        if treatment == "annotated_screenshot_demo" or provenance_tier == "GENUINE_SCREENSHOT_ANNOTATED":
            return cls._ADAPTERS["screenshot_walkthrough"]
        if visual_strategy in ("AI_GENERATED_IMAGE", "REUSABLE_ASSET") and has_visual_asset:
            return cls._ADAPTERS["cinematic_image_led"]
        adapter_id = STYLE_TO_ADAPTER.get((style or "").lower(), fallback)
        return cls._ADAPTERS.get(adapter_id, cls._ADAPTERS[fallback])
