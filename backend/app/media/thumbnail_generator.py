"""
Thumbnail Generator for Project Autonomia.
Renders high-CTR, 1280x720 YouTube thumbnails adhering to UiPath Community AJIET branding
(Black + UiPath Orange #fa4616 + AURI Mascot).
"""

import hashlib
import json
import re
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

from backend.app.config import ASSETS_DIR


def _extract_punchy_hook(raw_title: str, fallback_subtitle: str) -> tuple[str, str]:
    """Converts verbose CEO prompt instructions into a punchy 3-5 word YouTube thumbnail hook + clean topic subtitle."""
    t = raw_title.strip()
    low = t.lower()

    if "2027" in low or "job" in low or "career" in low:
        return "2027 JOBS & RPA BOOM!", "How Automation Empowers Careers"
    if "queue" in low:
        return "SCALE BOTS 10X FASTER!", "UiPath Orchestrator Queues Explained"
    if "orchestrator" in low or "trigger" in low:
        return "AUTO-RUN BOTS 24/7", "UiPath Orchestrator Trigger Scheduling"
    if "debug" in low:
        return "FIX BUGS IN SECONDS!", "UiPath Studio Debugging Secrets"
    if "funny" in low or ("short" in low and "automation" in low):
        return "BOTS DO MY WORK?!", "When UiPath Automates Everything"
    if "document understanding" in low and "5" in low:
        return "ZERO-TOUCH PDF AI!", "Document Understanding in 5 Minutes"
    if "document understanding" in low:
        return "AI READS ANY PDF!", "UiPath Document Understanding Explained"
    if "weekly" in low or "report" in low or "performance" in low:
        return "THIS WEEK'S GROWTH!", "Channel Analytics & Top Moments"

    # Generic distillation for any future prompt
    cleaned = re.sub(
        r"^(please\s+)?(create|make|crewate|generate|build|write)\s+(a\s+)?(youtube\s+video|yt\s+short|youtube\s+short|masterclass\s+video|video|reel)\s+(explaining|about|on|based\s+on|for)?\s*",
        "",
        t,
        flags=re.IGNORECASE,
    ).strip(" ,.-")
    words = cleaned.split()
    hook = " ".join(words[:4]).upper() if words else "UIPATH AUTOMATION"
    if not hook.endswith(("!", "?")):
        hook += "!"
    sub = cleaned[:52] if cleaned else fallback_subtitle
    return hook, sub


def _pick_badge_and_tags(title: str, subtitle: str) -> tuple[str, list[str]]:
    lower = f"{title} {subtitle}".lower()
    if "short" in lower or "reel" in lower:
        return "YT SHORT", ["60s Automation", "Funny / Quick", "UiPath AJIET"]
    if "masterclass" in lower:
        return "MASTERCLASS", ["Full Walkthrough", "UiPath Studio", "1080p HD"]
    if "weekly" in lower or "report" in lower or "performance" in lower:
        return "WEEKLY REPORT", ["Community Metrics", "AJIET Chapter", "AI Summary"]
    if "document understanding" in lower:
        return "AI + RPA", ["Document Understanding", "OCR Pipeline", "UiPath"]
    return "EXPLAINER", ["UiPath Automation", "AJIET SDC", "1080p HD"]


def _load_ttf(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


class ThumbnailGenerator:
    def __init__(self, brand_color=(250, 70, 22), bg_color=(7, 7, 10)):
        self.brand_color = brand_color
        self.bg_color = bg_color

    def create_thumbnail(
        self,
        title: str,
        subtitle: str,
        output_path: str | Path,
        mascot_path: str | Path = None,
    ) -> Path:
        out_p = Path(output_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)

        default_mascot = ASSETS_DIR / "branding" / "auri_mascot_clean.jpg"
        if not default_mascot.exists():
            default_mascot = ASSETS_DIR / "branding" / "auri-reference.png"
        if not default_mascot.exists():
            default_mascot = ASSETS_DIR / "branding" / "orbi-reference.png"
        if not default_mascot.exists():
            default_mascot = ASSETS_DIR / "sprites" / "auri" / "orbi_waving_f0.png"

        resolved_mascot = Path(mascot_path) if mascot_path and Path(mascot_path).exists() else default_mascot
        logo_path = ASSETS_DIR / "branding" / "uipath_community_ajiet_logo.jpg"

        badge, tags = _pick_badge_and_tags(title, subtitle)
        hook_title, hook_subtitle = _extract_punchy_hook(title, subtitle)
        variant_index = int(hashlib.md5(title.encode("utf-8")).hexdigest(), 16) % 4

        renderer = Path(__file__).resolve().parent / "chrome_thumbnail_renderer.mjs"
        job_path = out_p.parent / f".thumb_job_{out_p.stem}.json"
        try:
            job_path.write_text(
                json.dumps(
                    {
                        "title": hook_title,
                        "subtitle": hook_subtitle,
                        "badge": badge,
                        "tag1": tags[0],
                        "tag2": tags[1],
                        "tag3": tags[2],
                        "variantIndex": variant_index,
                        "mascotPath": str(resolved_mascot) if resolved_mascot.exists() else "",
                        "logoPath": str(logo_path) if logo_path.exists() else "",
                        "outputPath": str(out_p),
                    }
                ),
                encoding="utf-8",
            )
            proc = subprocess.run(
                ["node", str(renderer), str(job_path)],
                capture_output=True,
                text=True,
                timeout=20,
            )
            if proc.returncode == 0 and out_p.exists() and out_p.stat().st_size > 0:
                return out_p
        except Exception:
            pass
        finally:
            if job_path.exists():
                job_path.unlink(missing_ok=True)

        # Pillow fallback with real bold TrueType font
        return self._create_pillow_fallback(hook_title, hook_subtitle, badge, out_p, resolved_mascot)

    def _create_pillow_fallback(
        self,
        title: str,
        subtitle: str,
        badge: str,
        out_p: Path,
        mascot_path: Path,
    ) -> Path:
        width, height = 1280, 720
        img = Image.new("RGBA", (width, height), (*self.bg_color, 255))
        draw = ImageDraw.Draw(img)

        for y in range(0, height, 48):
            draw.line([(0, y), (width, y)], fill=(24, 28, 36, 255), width=1)
        for x in range(0, width, 48):
            draw.line([(x, 0), (x, height)], fill=(24, 28, 36, 255), width=1)

        font_badge = _load_ttf(20)
        font_title = _load_ttf(54)
        font_sub = _load_ttf(24)

        draw.rounded_rectangle([60, 52, 410, 100], radius=10, fill=(20, 20, 24, 255), outline=(*self.brand_color, 255), width=2)
        draw.text((80, 64), "UiPath Community AJIET", font=font_badge, fill=(255, 255, 255, 255))

        draw.rounded_rectangle([430, 52, 650, 100], radius=10, fill=(*self.brand_color, 255))
        draw.text((454, 64), badge, font=font_badge, fill=(255, 255, 255, 255))

        words = title.split()
        lines = [" ".join(words[i:i + 4]) for i in range(0, min(len(words), 12), 4)]
        y_pos = 180
        for idx, line in enumerate(lines[:3]):
            color = (255, 255, 255, 255) if idx < len(lines) - 1 else (*self.brand_color, 255)
            draw.text((60, y_pos), line, font=font_title, fill=color)
            y_pos += 72

        draw.rounded_rectangle([60, 440, 740, 496], radius=10, fill=(18, 24, 34, 255), outline=(*self.brand_color, 255), width=2)
        draw.text((80, 455), subtitle[:48], font=font_sub, fill=(226, 232, 240, 255))

        if mascot_path and mascot_path.exists():
            orbi_img = Image.open(mascot_path).convert("RGBA")
            mascot_scaled = orbi_img.resize((400, 400), Image.Resampling.LANCZOS)
            img.paste(mascot_scaled, (820, 160), mascot_scaled)

        img.save(out_p, "PNG")
        return out_p
