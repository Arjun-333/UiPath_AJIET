"""
Scene-Level AI Image Generation & Intelligent Asset Reuse Service.

Honesty & provenance rules:
- Runtime API providers (NVIDIA FLUX, OpenAI Images, Gemini Imagen) only mark an
  asset `generated` when a live API call succeeds AND the decoded image passes
  resolution, aspect-ratio, integrity, and non-blank entropy validation.
- Externally generated assets (e.g., Nano Banana / studio exports imported into
  the pipeline) are explicitly tagged `source_mode = "agent_generated_import"` so
  they are never misrepresented as runtime API calls.
- Missing keys, EOL endpoints, HTTP errors, and NVIDIA `CONTENT_FILTERED` black
  placeholders fail gracefully with clear telemetry and never fabricate imagery.
"""

from __future__ import annotations

import abc
import asyncio
import base64
import hashlib
import io
import json
import logging
import os
import re
import shutil
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np
from PIL import Image, ImageOps

from backend.app.config import (
    ASSETS_DIR,
    IMAGE_MODEL,
    IMAGE_PROVIDER,
    IMAGE_TIMEOUT_SECONDS,
    OPENAI_API_KEY,
    REUSABLE_ASSETS_DIR,
    GEMINI_API_KEY,
    NVIDIA_API_KEY,
)

LOGGER = logging.getLogger("autonomia.image_generation")

# Official scene-level visual strategies
STRATEGY_AI_GENERATED_IMAGE = "AI_GENERATED_IMAGE"
STRATEGY_PROGRAMMATIC_DIAGRAM = "PROGRAMMATIC_DIAGRAM"
STRATEGY_GENUINE_RECORDING = "GENUINE_SOFTWARE_RECORDING"
STRATEGY_GENUINE_SCREENSHOT = "GENUINE_SCREENSHOT"
STRATEGY_REUSABLE_ASSET = "REUSABLE_ASSET"

ALL_VISUAL_STRATEGIES = (
    STRATEGY_AI_GENERATED_IMAGE,
    STRATEGY_PROGRAMMATIC_DIAGRAM,
    STRATEGY_GENUINE_RECORDING,
    STRATEGY_GENUINE_SCREENSHOT,
    STRATEGY_REUSABLE_ASSET,
)

SUPPORTED_IMAGE_STYLES = ("cinematic", "photorealistic", "conceptual", "editorial")

_STYLE_GUIDES: Dict[str, str] = {
    "cinematic": "widescreen cinematic film still, balanced depth of field, refined atmospheric storytelling, rich surface textures",
    "photorealistic": "clean editorial photography aesthetic, authentic materials and natural reflections, razor-sharp optical lens clarity",
    "conceptual": "bespoke 3D editorial visual metaphor, refined tactile geometry, crisp physical lighting, studio-grade polish",
    "editorial": "modern high-craft technology magazine illustration, clean visual hierarchy, generous calm negative space for captions",
}

# Diverse visual recipe axes — rotated per scene so consecutive AI images never look repetitive
VISUAL_COMPOSITIONS: List[str] = [
    "wide architectural establishing shot with generous depth",
    "intimate macro tabletop close-up focusing on fine tactile detail",
    "elevated isometric diorama showcasing interconnected spatial flow",
    "dramatic low-angle hero framing looking slightly upward at a central structure",
    "overhead flat-lay studio composition arranged with geometric balance",
    "split-depth corridor perspective leading the eye cleanly from foreground to background",
    "three-quarter architectural study with calm off-center subject placement",
    "minimal centered sculptural hero floating above a clean textured surface",
]

VISUAL_LIGHTING: List[str] = [
    "cool diffused morning studio daylight with soft realistic shadows",
    "warm focused tungsten desk-lamp pool against a calm muted background",
    "crisp architectural overcast illumination with subtle edge contrast",
    "clean cool rim backlight separating translucent forms softly",
    "refined twilight ambient glow transitioning smoothly from cool to warm tones",
    "bright soft pearl-gray gallery key light revealing fine material grain",
    "gentle volumetric light beam cutting cleanly through subtle atmospheric haze",
    "precision metallic specular highlights balanced by calm matte shadows",
]

VISUAL_MEDIUMS: List[str] = [
    "editorial architectural photography of real-world modern workspaces",
    "precision industrial-design 3D render in frosted glass and brushed aluminum",
    "tactile studio diorama crafted from matte ceramic, dark walnut, and clear acrylic",
    "macro optical-crystal still life refracting clean delicate light paths",
    "minimalist layered matte-paper and translucent-vellum relief sculpture",
    "refined anodized-metal and soft-polymer hardware study",
    "clean physical scale-model aesthetic inspired by contemporary museum exhibits",
    "sleek satin-glass and fine-stone minimalist sculptural composition",
]

VISUAL_PALETTES: List[str] = [
    "cool slate blue, brushed silver, and restrained warm amber accents",
    "deep charcoal, soft copper, and muted cream highlights",
    "navy indigo, champagne gold, and soft pewter neutrals",
    "forest-slate emerald, cool graphite, and crisp silver reflections",
    "soft pearl gray, smoked blue, and delicate warm-bronze detail",
    "twilight indigo, frosted lavender-gray, and soft cyan highlights",
    "deep teal-slate, anodized titanium, and subtle peach-amber warmth",
    "matte graphite, clean ivory, and restrained muted-orange pinpoints",
]

DEFAULT_SIMILARITY_MAX_DISTANCE = 10


def select_diverse_visual_recipe(
    scene_index: int = 0,
    used_recipes: Optional[List[Dict[str, str]]] = None,
    image_style: str = "conceptual",
    variation_offset: int = 0,
) -> Dict[str, str]:
    """
    Chooses a visually appealing, distinct `(composition, lighting, medium, palette)` recipe.
    Rotates across all 4 axes and avoids recently used entries so consecutive scenes in the
    same project never collapse into near-identical "obsidian desk + orange/cyan glass" visuals.
    """
    used = list(used_recipes or [])
    recent = used[-3:] if len(used) > 3 else used
    all_used_sets = {
        k: {r.get(k) for r in used if r.get(k)}
        for k in ("composition", "lighting", "medium", "palette")
    }
    recent_sets = {
        k: {r.get(k) for r in recent if r.get(k)}
        for k in ("composition", "lighting", "medium", "palette")
    }

    def _pick(pool: List[str], axis: str, stride: int) -> str:
        n = len(pool)
        start = (scene_index * stride + variation_offset) % n
        # 1) Prefer unused anywhere in project
        for off in range(n):
            cand = pool[(start + off) % n]
            if cand not in all_used_sets[axis]:
                return cand
        # 2) Otherwise prefer unused in last 3 scenes
        for off in range(n):
            cand = pool[(start + off) % n]
            if cand not in recent_sets[axis]:
                return cand
        return pool[start]

    return {
        "style": image_style if image_style in SUPPORTED_IMAGE_STYLES else "conceptual",
        "composition": _pick(VISUAL_COMPOSITIONS, "composition", 1),
        "lighting": _pick(VISUAL_LIGHTING, "lighting", 3),
        "medium": _pick(VISUAL_MEDIUMS, "medium", 5),
        "palette": _pick(VISUAL_PALETTES, "palette", 7),
    }


def compute_dhash(image_bytes_or_path: bytes | Path | Image.Image, hash_size: int = 8) -> str:
    """Computes a 64-bit perceptual difference hash (`dHash`) as hex string using Pillow only."""
    if isinstance(image_bytes_or_path, Image.Image):
        img = image_bytes_or_path
    elif isinstance(image_bytes_or_path, Path):
        img = Image.open(image_bytes_or_path)
    else:
        img = Image.open(io.BytesIO(image_bytes_or_path))
    gray = img.convert("L").resize((hash_size + 1, hash_size), Image.Resampling.LANCZOS)
    pixels = np.asarray(gray, dtype=np.int16)
    diff = pixels[:, 1:] > pixels[:, :-1]
    bits = 0
    for b in diff.flatten():
        bits = (bits << 1) | int(bool(b))
    hex_len = (hash_size * hash_size) // 4
    return f"{bits:0{hex_len}x}"


def dhash_hamming_distance(hash_a: str, hash_b: str) -> int:
    """Returns Hamming bit distance between two hex dHash strings (0 = identical, <=10 = very similar)."""
    return (int(hash_a, 16) ^ int(hash_b, 16)).bit_count()

_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "into", "your", "their",
    "have", "will", "about", "when", "where", "what", "how", "why", "over", "each",
    "more", "than", "then", "also", "very", "just", "only", "used", "using", "based",
    "scene", "section", "video", "tutorial", "uipath", "automation", "concept",
    "animated", "visual", "illustrating", "image", "illustration", "clean", "dark",
    "studio", "obsidian", "subtle", "orange", "cyan", "amber", "text", "watermark",
}

# Approximate published per-image pricing (USD) when known; None if unknown/tier-dependent
PROVIDER_ESTIMATED_COST_USD: Dict[str, Optional[float]] = {
    "nvidia_flux": 0.0,       # NVIDIA NIM free developer tier / credit-based (exact billing depends on account)
    "openai_images": 0.04,    # Approximate gpt-image-1 medium / dall-e-3 standard 16:9 class
    "gemini_imagen": 0.03,    # Approximate Imagen 3 standard class
    "agent_generated_import": None,  # Generated externally by studio/agent tool; unit cost not billed to backend API
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def prompt_cache_key(prompt: str, provider: str, model: str, width: int, height: int) -> str:
    raw = json.dumps(
        {"prompt": " ".join(prompt.lower().split()), "provider": provider, "model": model, "w": width, "h": height},
        sort_keys=True,
    ).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:24]


def _tokenize(text: str) -> set[str]:
    tokens = re.findall(r"[a-z0-9]{3,}", (text or "").lower())
    return {t for t in tokens if t not in _STOPWORDS}


def build_scene_image_prompt(
    scene: Dict[str, Any],
    topic: str = "",
    research: Optional[Dict[str, Any]] = None,
    visual_style: str = "educational_documentary",
    image_style: str = "conceptual",
    used_recipes: Optional[List[Dict[str, str]]] = None,
    scene_index: Optional[int] = None,
    variation_offset: int = 0,
) -> str:
    """
    Builds a visually varied, high-craft, text-free 16:9 image prompt from script/research context.
    Rotates composition, lighting, medium, and color palette via `select_diverse_visual_recipe`
    so generated assets across a project look genuinely distinct and appealing.
    """
    style_key = image_style if image_style in SUPPORTED_IMAGE_STYLES else "conceptual"
    style_desc = _STYLE_GUIDES[style_key]
    idx = scene_index if scene_index is not None else max(0, int(scene.get("scene_number", 1) or 1) - 1)
    recipe = select_diverse_visual_recipe(
        scene_index=idx, used_recipes=used_recipes, image_style=style_key, variation_offset=variation_offset
    )
    title = str(scene.get("title") or topic or "Enterprise Automation").strip()
    chapter = str(scene.get("chapter") or "").strip()
    desc = str(scene.get("visual_description") or "").strip()
    narration = str(scene.get("narration") or "").strip()
    first_sentence = re.split(r"(?<=[.!?])\s+", narration)[0][:220] if narration else ""
    keywords = ""
    if research and research.get("subtopics"):
        st = [str(s) for s in (research.get("subtopics") or [])[:3] if str(s).strip()]
        if st:
            keywords = f" Related themes: {', '.join(st)}."

    prompt = (
        f"16:9 widescreen high-craft visual metaphor for '{title}'"
        f"{f' ({chapter})' if chapter else ''}"
        f"{f' in the context of {topic}' if topic and topic.lower() not in title.lower() else ''}. "
        f"{desc if desc and 'animated visual illustrating' not in desc.lower() else first_sentence}"
        f"{keywords} "
        f"Medium: {recipe['medium']}. "
        f"Composition: {recipe['composition']}, balanced focal subject with calm negative space on lower third for captions. "
        f"Lighting: {recipe['lighting']}. "
        f"Color palette: {recipe['palette']}. "
        f"Art direction: {style_desc}. "
        "Strict rules: visually distinct and polished, no text, no letters, no numbers, no logos, no watermarks, no UI screenshots, no charts, no KPI badges, no loud orange banner headers."
    )
    return " ".join(prompt.split())


def validate_generated_image(
    image_bytes_or_path: bytes | Path,
    min_width: int = 1024,
    min_height: int = 576,
    target_aspect: float = 16.0 / 9.0,
    aspect_tolerance: float = 0.25,
    min_std_rgb: float = 4.0,
    existing_hashes: Optional[set[str]] = None,
    existing_dhashes: Optional[set[str]] = None,
    max_similar_distance: int = DEFAULT_SIMILARITY_MAX_DISTANCE,
) -> Dict[str, Any]:
    """
    Validates image integrity, format, resolution, aspect ratio, non-blank pixel entropy
    (catches NVIDIA `CONTENT_FILTERED` solid-black placeholders), exact SHA-256 duplicates,
    and perceptual dHash near-duplicates so images across a video stay visually distinct.
    """
    issues: List[str] = []
    warnings: List[str] = []
    if isinstance(image_bytes_or_path, Path):
        if not image_bytes_or_path.exists():
            return {"valid": False, "issues": ["File does not exist"], "warnings": []}
        raw = image_bytes_or_path.read_bytes()
    else:
        raw = image_bytes_or_path

    if len(raw) < 1024:
        return {"valid": False, "issues": [f"Image payload too small ({len(raw)} bytes)"], "warnings": []}

    img_hash = sha256_bytes(raw)
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
        fmt = (img.format or "UNKNOWN").upper()
        rgb = img.convert("RGB")
        w, h = rgb.size
    except Exception as exc:
        return {"valid": False, "issues": [f"Corrupt or unreadable image: {exc}"], "warnings": []}

    if fmt not in ("PNG", "JPEG", "JPG", "WEBP"):
        issues.append(f"Unsupported image format: {fmt}")
    if w < min_width or h < min_height:
        issues.append(f"Resolution {w}x{h} below minimum {min_width}x{min_height}")
    ratio = w / max(1, h)
    if abs(ratio - target_aspect) > aspect_tolerance:
        issues.append(f"Aspect ratio {ratio:.2f} deviates from target {target_aspect:.2f} (tolerance {aspect_tolerance})")

    arr = np.asarray(rgb, dtype=np.float32)
    mean_rgb = [round(float(x), 2) for x in arr.mean(axis=(0, 1))]
    std_rgb = [round(float(x), 2) for x in arr.std(axis=(0, 1))]
    if max(std_rgb) < min_std_rgb:
        issues.append(
            f"Image appears blank or content-filtered placeholder (std_rgb={std_rgb}, mean_rgb={mean_rgb})"
        )

    img_dhash = compute_dhash(rgb)
    is_duplicate = bool(existing_hashes and img_hash in existing_hashes)
    if is_duplicate:
        warnings.append("Exact SHA-256 duplicate of an already-assigned image.")

    min_dhash_distance: Optional[int] = None
    is_near_duplicate = False
    if existing_dhashes:
        distances = [dhash_hamming_distance(img_dhash, eh) for eh in existing_dhashes if eh]
        if distances:
            min_dhash_distance = min(distances)
            if min_dhash_distance <= max_similar_distance:
                is_near_duplicate = True
                warnings.append(
                    f"Visually near-duplicate image detected (dHash Hamming distance={min_dhash_distance} <= {max_similar_distance})."
                )

    return {
        "valid": len(issues) == 0,
        "format": fmt,
        "width": w,
        "height": h,
        "aspect_ratio": round(ratio, 3),
        "bytes": len(raw),
        "sha256": img_hash,
        "dhash": img_dhash,
        "mean_rgb": mean_rgb,
        "std_rgb": std_rgb,
        "is_duplicate": is_duplicate,
        "is_near_duplicate": is_near_duplicate,
        "min_dhash_distance": min_dhash_distance,
        "issues": issues,
        "warnings": warnings,
    }


def normalize_to_1080p(raw_bytes: bytes, dest_path: Path, width: int = 1920, height: int = 1080) -> Path:
    """Fits validated image cleanly to full-bleed 1920x1080 JPEG with Lanczos resampling (no letterbox bands)."""
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    fitted = ImageOps.fit(img, (width, height), method=Image.Resampling.LANCZOS)
    dest_path = Path(dest_path)
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(dest_path, format="JPEG", quality=93)
    return dest_path


class ImageProviderError(RuntimeError):
    """Structured failure raised when an image generation provider cannot return a valid asset."""

    def __init__(self, message: str, provider: str, status_code: Optional[int] = None, retryable: bool = False):
        super().__init__(message)
        self.provider = provider
        self.status_code = status_code
        self.retryable = retryable


class BaseImageProvider(abc.ABC):
    provider_id: str
    default_model: str
    source_mode: str = "runtime_api"

    @abc.abstractmethod
    def is_configured(self) -> Tuple[bool, str]:
        """Returns (available, reason_if_not)."""

    @abc.abstractmethod
    async def generate(
        self,
        prompt: str,
        width: int = 1280,
        height: int = 720,
        model: Optional[str] = None,
        style: str = "conceptual",
    ) -> Tuple[bytes, Dict[str, Any]]:
        """Generates raw image bytes and returns (bytes, provider_metadata)."""


class NvidiaFluxProvider(BaseImageProvider):
    """
    NVIDIA NIM GenAI image provider (`black-forest-labs/flux.2-klein-4b` or `flux-3-image-klein`).
    Note: Old `flux.1-schnell` / `flux.1-dev` / `flux.1-kontext-dev` endpoints reached EOL on 2026-12-06.
    """

    provider_id = "nvidia_flux"
    default_model = "black-forest-labs/flux.2-klein-4b"
    BASE_URL = "https://ai.api.nvidia.com/v1/genai"

    def __init__(self, api_key: Optional[str] = None, timeout: Optional[float] = None):
        self.api_key = (api_key if api_key is not None else (os.getenv("NVIDIA_API_KEY") or NVIDIA_API_KEY or "")).strip()
        self.timeout = float(timeout or IMAGE_TIMEOUT_SECONDS)

    def is_configured(self) -> Tuple[bool, str]:
        if not self.api_key:
            return False, "NVIDIA_API_KEY is not configured."
        return True, "Configured (note: server-side CONTENT_FILTERED responses are rejected automatically)."

    async def generate(
        self,
        prompt: str,
        width: int = 1280,
        height: int = 720,
        model: Optional[str] = None,
        style: str = "conceptual",
    ) -> Tuple[bytes, Dict[str, Any]]:
        ok, reason = self.is_configured()
        if not ok:
            raise ImageProviderError(reason, provider=self.provider_id, retryable=False)

        slug = model or self.default_model
        url = f"{self.BASE_URL}/{slug}"
        payload: Dict[str, Any] = {"prompt": prompt, "width": width, "height": height}
        if "flux.2-klein" in slug:
            payload["steps"] = 4

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                resp = await client.post(url, headers=headers, json=payload)
            except httpx.HTTPError as exc:
                raise ImageProviderError(f"Network error calling {slug}: {exc}", provider=self.provider_id, retryable=True)

        if resp.status_code == 410:
            raise ImageProviderError(
                f"NVIDIA model '{slug}' reached end-of-life (HTTP 410).", provider=self.provider_id, status_code=410, retryable=False
            )
        if resp.status_code >= 500 or resp.status_code == 429:
            raise ImageProviderError(
                f"NVIDIA transient error HTTP {resp.status_code}: {resp.text[:200]}",
                provider=self.provider_id,
                status_code=resp.status_code,
                retryable=True,
            )
        if resp.status_code != 200:
            raise ImageProviderError(
                f"NVIDIA error HTTP {resp.status_code}: {resp.text[:240]}",
                provider=self.provider_id,
                status_code=resp.status_code,
                retryable=False,
            )

        data = resp.json()
        artifacts = data.get("artifacts") or []
        if not artifacts:
            raise ImageProviderError("NVIDIA response contained no artifacts.", provider=self.provider_id, retryable=False)

        art = artifacts[0]
        finish_reason = str(art.get("finishReason") or "UNKNOWN")
        if finish_reason != "SUCCESS":
            raise ImageProviderError(
                f"NVIDIA returned finishReason='{finish_reason}' (rejected placeholder image).",
                provider=self.provider_id,
                status_code=200,
                retryable=False,
            )

        b64 = art.get("base64") or ""
        if not b64:
            raise ImageProviderError("NVIDIA artifact missing base64 data.", provider=self.provider_id, retryable=False)
        raw = base64.b64decode(b64)
        return raw, {
            "provider": self.provider_id,
            "model": slug,
            "source_mode": self.source_mode,
            "finish_reason": finish_reason,
            "nvcf_reqid": resp.headers.get("nvcf-reqid"),
            "estimated_cost_usd": PROVIDER_ESTIMATED_COST_USD.get(self.provider_id),
        }


class OpenAIImageProvider(BaseImageProvider):
    """OpenAI Images API provider (`gpt-image-1` / `dall-e-3`)."""

    provider_id = "openai_images"
    default_model = "gpt-image-1"
    API_URL = "https://api.openai.com/v1/images/generations"

    def __init__(self, api_key: Optional[str] = None, timeout: Optional[float] = None):
        self.api_key = (api_key if api_key is not None else (os.getenv("OPENAI_API_KEY") or OPENAI_API_KEY or "")).strip()
        self.timeout = float(timeout or IMAGE_TIMEOUT_SECONDS)

    def is_configured(self) -> Tuple[bool, str]:
        if not self.api_key:
            return False, "OPENAI_API_KEY is not configured."
        return True, "Configured."

    async def generate(
        self,
        prompt: str,
        width: int = 1536,
        height: int = 1024,
        model: Optional[str] = None,
        style: str = "conceptual",
    ) -> Tuple[bytes, Dict[str, Any]]:
        ok, reason = self.is_configured()
        if not ok:
            raise ImageProviderError(reason, provider=self.provider_id, retryable=False)
        slug = model or self.default_model
        size = "1792x1024" if slug.startswith("dall-e") else "1536x1024"
        payload: Dict[str, Any] = {"model": slug, "prompt": prompt, "size": size, "n": 1}
        if slug.startswith("dall-e"):
            payload["response_format"] = "b64_json"
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                resp = await client.post(self.API_URL, headers=headers, json=payload)
            except httpx.HTTPError as exc:
                raise ImageProviderError(f"OpenAI network error: {exc}", provider=self.provider_id, retryable=True)
        if resp.status_code != 200:
            raise ImageProviderError(
                f"OpenAI HTTP {resp.status_code}: {resp.text[:240]}",
                provider=self.provider_id,
                status_code=resp.status_code,
                retryable=resp.status_code in (429, 500, 502, 503),
            )
        item = (resp.json().get("data") or [{}])[0]
        b64 = item.get("b64_json")
        if not b64:
            raise ImageProviderError("OpenAI response missing b64_json image payload.", provider=self.provider_id)
        return base64.b64decode(b64), {
            "provider": self.provider_id,
            "model": slug,
            "source_mode": self.source_mode,
            "size_requested": size,
            "estimated_cost_usd": PROVIDER_ESTIMATED_COST_USD.get(self.provider_id),
        }


class GeminiImagenProvider(BaseImageProvider):
    """Google Gemini / Imagen REST provider (`imagen-3.0-generate-002`)."""

    provider_id = "gemini_imagen"
    default_model = "imagen-3.0-generate-002"

    def __init__(self, api_key: Optional[str] = None, timeout: Optional[float] = None):
        self.api_key = (api_key if api_key is not None else (os.getenv("GEMINI_API_KEY") or GEMINI_API_KEY or "")).strip()
        self.timeout = float(timeout or IMAGE_TIMEOUT_SECONDS)

    def is_configured(self) -> Tuple[bool, str]:
        if not self.api_key:
            return False, "GEMINI_API_KEY is not configured."
        return True, "Configured."

    async def generate(
        self,
        prompt: str,
        width: int = 1280,
        height: int = 720,
        model: Optional[str] = None,
        style: str = "conceptual",
    ) -> Tuple[bytes, Dict[str, Any]]:
        ok, reason = self.is_configured()
        if not ok:
            raise ImageProviderError(reason, provider=self.provider_id, retryable=False)
        slug = model or self.default_model
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{slug}:predict"
        payload = {
            "instances": [{"prompt": prompt}],
            "parameters": {"sampleCount": 1, "aspectRatio": "16:9"},
        }
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                resp = await client.post(url, params={"key": self.api_key}, json=payload)
            except httpx.HTTPError as exc:
                raise ImageProviderError(f"Gemini Imagen network error: {exc}", provider=self.provider_id, retryable=True)
        if resp.status_code != 200:
            raise ImageProviderError(
                f"Gemini Imagen HTTP {resp.status_code}: {resp.text[:240]}",
                provider=self.provider_id,
                status_code=resp.status_code,
                retryable=resp.status_code in (429, 500, 503),
            )
        preds = resp.json().get("predictions") or []
        b64 = (preds[0] or {}).get("bytesBase64Encoded") if preds else None
        if not b64:
            raise ImageProviderError("Gemini Imagen response missing bytesBase64Encoded.", provider=self.provider_id)
        return base64.b64decode(b64), {
            "provider": self.provider_id,
            "model": slug,
            "source_mode": self.source_mode,
            "estimated_cost_usd": PROVIDER_ESTIMATED_COST_USD.get(self.provider_id),
        }


class ImageProviderRegistry:
    """Central registry of configurable image generation providers."""

    @staticmethod
    def build_providers() -> Dict[str, BaseImageProvider]:
        return {
            "nvidia_flux": NvidiaFluxProvider(),
            "openai_images": OpenAIImageProvider(),
            "gemini_imagen": GeminiImagenProvider(),
        }

    @classmethod
    def describe_all(cls) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        for pid, prov in cls.build_providers().items():
            ok, reason = prov.is_configured()
            out.append({
                "provider_id": pid,
                "default_model": prov.default_model,
                "configured": ok,
                "status_note": reason,
                "source_mode": prov.source_mode,
                "estimated_cost_usd": PROVIDER_ESTIMATED_COST_USD.get(pid),
            })
        out.append({
            "provider_id": "agent_generated_import",
            "default_model": "nano-banana (image-generator)",
            "configured": True,
            "status_note": "Supports importing externally/agent-generated AI images with full SHA-256 provenance.",
            "source_mode": "agent_generated_import",
            "estimated_cost_usd": None,
        })
        return out

    @classmethod
    def select(cls, preferred: Optional[str] = None) -> BaseImageProvider:
        providers = cls.build_providers()
        key = (preferred or os.getenv("IMAGE_PROVIDER") or IMAGE_PROVIDER or "auto").strip().lower()
        if key in providers:
            return providers[key]
        # Auto mode: pick first configured provider
        for pid in ("openai_images", "gemini_imagen", "nvidia_flux"):
            ok, _ = providers[pid].is_configured()
            if ok:
                return providers[pid]
        return providers["nvidia_flux"]


class ImageGenerationService:
    """
    Manages scene-level AI image generation, hash-based caching, intelligent semantic
    asset reuse, validation, provenance manifests, and approval state.
    """

    def __init__(self, reusable_dir: Optional[Path] = None):
        self.reusable_dir = Path(reusable_dir or REUSABLE_ASSETS_DIR)
        self.reusable_dir.mkdir(parents=True, exist_ok=True)
        self.index_path = self.reusable_dir / "index.json"

    def _load_reusable_index(self) -> List[Dict[str, Any]]:
        if not self.index_path.exists():
            return []
        try:
            data = json.loads(self.index_path.read_text(encoding="utf-8"))
            return data if isinstance(data, list) else []
        except Exception:
            return []

    def _save_reusable_index(self, entries: List[Dict[str, Any]]) -> None:
        self.reusable_dir.mkdir(parents=True, exist_ok=True)
        self.index_path.write_text(json.dumps(entries, indent=2), encoding="utf-8")

    @staticmethod
    def project_assets_dir(project_dir: Path) -> Path:
        d = Path(project_dir) / "assets" / "generated"
        d.mkdir(parents=True, exist_ok=True)
        return d

    def load_project_manifest(self, project_dir: Path) -> Dict[str, Dict[str, Any]]:
        mf = Path(project_dir) / "assets" / "generated" / "manifest.json"
        if not mf.exists():
            return {}
        try:
            data = json.loads(mf.read_text(encoding="utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def save_project_manifest(self, project_dir: Path, manifest: Dict[str, Dict[str, Any]]) -> Path:
        d = self.project_assets_dir(project_dir)
        mf = d / "manifest.json"
        mf.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        return mf

    def _register_in_reusable_library(self, entry: Dict[str, Any], tags: Optional[List[str]] = None) -> None:
        src = Path(entry["file_path"])
        if not src.exists():
            return
        img_hash = entry["sha256"]
        dest = self.reusable_dir / f"{img_hash[:16]}.jpg"
        if not dest.exists():
            shutil.copy2(src, dest)
        entries = self._load_reusable_index()
        if any(e.get("sha256") == img_hash for e in entries):
            return
        entries.append({
            "asset_id": f"lib_{img_hash[:12]}",
            "sha256": img_hash,
            "dhash": entry.get("dhash"),
            "cache_key": entry.get("cache_key"),
            "file_path": str(dest),
            "filename": dest.name,
            "width": entry.get("width"),
            "height": entry.get("height"),
            "style": entry.get("style"),
            "visual_recipe": entry.get("visual_recipe"),
            "topic": entry.get("topic") or "",
            "prompt": entry.get("prompt") or "",
            "tags": tags or [],
            "provider": entry.get("provider"),
            "model": entry.get("model"),
            "source_mode": entry.get("source_mode"),
            "created_at": entry.get("generated_at"),
            "reusable": True,
        })
        self._save_reusable_index(entries)

    def list_reusable_library(self) -> List[Dict[str, Any]]:
        out = []
        for e in self._load_reusable_index():
            p = Path(e.get("file_path") or "")
            if p.exists():
                out.append(e)
        return out

    def find_reusable_asset(
        self,
        scene: Dict[str, Any],
        topic: str = "",
        project_dir: Optional[Path] = None,
        exclude_hashes: Optional[set[str]] = None,
        min_score: float = 0.28,
    ) -> Optional[Tuple[Dict[str, Any], float, str]]:
        """
        Inspects (1) current project assets, then (2) global reusable AI asset library
        for a genuinely relevant semantic match. Never reuses blindly to save cost.
        """
        query_tokens = _tokenize(
            f"{topic} {scene.get('chapter', '')} {scene.get('title', '')} {scene.get('visual_description', '')} "
            f"{' '.join(str(x) for x in (scene.get('asset_tags') or []))}"
        )
        if not query_tokens:
            return None

        excluded = set(exclude_hashes or set())
        candidates: List[Tuple[str, Dict[str, Any]]] = []
        if project_dir:
            for sid, meta in self.load_project_manifest(project_dir).items():
                if sid != scene.get("scene_id") and meta.get("status") in ("generated", "reused", "imported") and Path(meta.get("file_path") or "").exists():
                    candidates.append(("project_assets", meta))
        for meta in self.list_reusable_library():
            candidates.append(("reusable_library", meta))

        best: Optional[Tuple[Dict[str, Any], float, str]] = None
        for scope, cand in candidates:
            if cand.get("sha256") in excluded:
                continue
            if cand.get("approval_status") == "rejected":
                continue
            cand_tokens = _tokenize(
                f"{cand.get('topic', '')} {cand.get('prompt', '')} {' '.join(str(t) for t in (cand.get('tags') or []))}"
            )
            if not cand_tokens:
                continue
            overlap = query_tokens & cand_tokens
            if not overlap:
                continue
            score = len(overlap) / max(1.0, len(query_tokens) * 0.55)
            # Slight bonus for global reusable curated tag matches
            score = min(1.0, round(score + (0.08 if cand.get("tags") and (query_tokens & _tokenize(" ".join(cand["tags"]))) else 0.0), 3))
            if score >= min_score and (best is None or score > best[1]):
                best = (cand, score, scope)
        return best

    def import_generated_image(
        self,
        project_dir: Path,
        scene_id: str,
        image_path_or_bytes: Path | bytes,
        prompt: str,
        provider: str = "agent_generated_import",
        model: str = "nano-banana (image-generator)",
        source_mode: str = "agent_generated_import",
        style: str = "conceptual",
        topic: str = "",
        tags: Optional[List[str]] = None,
        add_to_reusable_library: bool = True,
        approval_status: str = "approved",
        existing_hashes: Optional[set[str]] = None,
        existing_dhashes: Optional[set[str]] = None,
        visual_recipe: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """
        Validates, normalizes to full-bleed 1920x1080 JPEG, stores under project `assets/generated/`,
        records honest provenance metadata (including `dhash` & `visual_recipe`), and optionally
        indexes in `data/reusable_ai_assets/`.
        """
        raw = Path(image_path_or_bytes).read_bytes() if isinstance(image_path_or_bytes, (Path, str)) else image_path_or_bytes
        val = validate_generated_image(raw, existing_hashes=existing_hashes, existing_dhashes=existing_dhashes)
        if not val["valid"]:
            raise ValueError(f"Generated image failed validation: {'; '.join(val['issues'])}")

        gen_dir = self.project_assets_dir(project_dir)
        dest = gen_dir / f"{scene_id}_{val['sha256'][:10]}.jpg"
        normalize_to_1080p(raw, dest, width=1920, height=1080)
        final_hash = sha256_file(dest)
        final_val = validate_generated_image(
            dest,
            min_width=1920,
            min_height=1080,
            aspect_tolerance=0.05,
            existing_hashes=existing_hashes,
            existing_dhashes=existing_dhashes,
        )

        project_id = Path(project_dir).name
        entry: Dict[str, Any] = {
            "asset_id": f"img_{scene_id}_{final_hash[:10]}",
            "project_id": project_id,
            "scene_id": scene_id,
            "visual_strategy": STRATEGY_AI_GENERATED_IMAGE,
            "status": "generated",
            "provider": provider,
            "model": model,
            "source_mode": source_mode,
            "prompt": prompt,
            "style": style,
            "visual_recipe": visual_recipe,
            "topic": topic,
            "tags": tags or [],
            "config": {"target_width": 1920, "target_height": 1080, "format": "JPEG"},
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "cache_key": prompt_cache_key(prompt, provider, model, 1920, 1080),
            "sha256": final_hash,
            "dhash": final_val.get("dhash"),
            "source_sha256": val["sha256"],
            "width": 1920,
            "height": 1080,
            "file_path": str(dest),
            "media_url": f"/media/{project_id}/assets/generated/{dest.name}",
            "reused_from": None,
            "reuse_score": None,
            "validation": final_val,
            "estimated_cost_usd": PROVIDER_ESTIMATED_COST_USD.get(provider),
            "approval_status": approval_status,
            "retry_count": 0,
            "error": None,
        }
        manifest = self.load_project_manifest(project_dir)
        manifest[scene_id] = entry
        self.save_project_manifest(project_dir, manifest)

        if add_to_reusable_library:
            self._register_in_reusable_library(entry, tags=tags)
        return entry

    def assign_reused_asset(
        self,
        project_dir: Path,
        scene_id: str,
        reused_meta: Dict[str, Any],
        reuse_score: float,
        reuse_scope: str = "reusable_library",
        topic: str = "",
        prompt: str = "",
        approval_status: str = "approved",
    ) -> Dict[str, Any]:
        """Copies a semantically matched reusable asset into the project with honest reuse provenance."""
        src = Path(reused_meta["file_path"])
        if not src.exists():
            raise FileNotFoundError(f"Reusable asset missing: {src}")
        gen_dir = self.project_assets_dir(project_dir)
        img_hash = reused_meta.get("sha256") or sha256_file(src)
        dest = gen_dir / f"{scene_id}_reused_{img_hash[:10]}.jpg"
        if not dest.exists():
            shutil.copy2(src, dest)
        val = validate_generated_image(dest, min_width=1024, min_height=576)
        project_id = Path(project_dir).name
        entry: Dict[str, Any] = {
            "asset_id": f"reuse_{scene_id}_{img_hash[:10]}",
            "project_id": project_id,
            "scene_id": scene_id,
            "visual_strategy": STRATEGY_REUSABLE_ASSET,
            "status": "reused",
            "provider": reused_meta.get("provider") or "reusable_library",
            "model": reused_meta.get("model") or "reused",
            "source_mode": reused_meta.get("source_mode") or "reusable_library",
            "prompt": prompt or reused_meta.get("prompt") or "",
            "style": reused_meta.get("style") or "conceptual",
            "topic": topic or reused_meta.get("topic") or "",
            "tags": reused_meta.get("tags") or [],
            "config": {"target_width": val.get("width", 1920), "target_height": val.get("height", 1080), "format": "JPEG"},
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "cache_key": reused_meta.get("cache_key"),
            "sha256": img_hash,
            "dhash": val.get("dhash"),
            "visual_recipe": reused_meta.get("visual_recipe"),
            "width": val.get("width", 1920),
            "height": val.get("height", 1080),
            "file_path": str(dest),
            "media_url": f"/media/{project_id}/assets/generated/{dest.name}",
            "reused_from": {
                "scope": reuse_scope,
                "asset_id": reused_meta.get("asset_id"),
                "original_file": str(src),
                "original_topic": reused_meta.get("topic"),
            },
            "reuse_score": reuse_score,
            "validation": val,
            "estimated_cost_usd": 0.0,
            "approval_status": approval_status,
            "retry_count": 0,
            "error": None,
        }
        manifest = self.load_project_manifest(project_dir)
        manifest[scene_id] = entry
        self.save_project_manifest(project_dir, manifest)
        return entry

    async def generate_or_reuse_for_scene(
        self,
        project_dir: Path,
        scene: Dict[str, Any],
        topic: str = "",
        research: Optional[Dict[str, Any]] = None,
        visual_style: str = "educational_documentary",
        image_style: str = "conceptual",
        preferred_provider: Optional[str] = None,
        model: Optional[str] = None,
        prompt_override: Optional[str] = None,
        force_regenerate: bool = False,
        allow_reuse: bool = True,
        max_retries: int = 2,
    ) -> Dict[str, Any]:
        """
        End-to-end scene visual resolution:
        1. Check reusable project/global asset library (unless `force_regenerate`).
        2. Check exact prompt+provider+model hash cache.
        3. Call configured runtime AI image provider with retries & strict validation.
        4. Record honest success OR structured failure (never fabricates fake images).
        """
        scene_id = str(scene.get("scene_id") or "scene_01")
        manifest = self.load_project_manifest(project_dir)
        other_entries = [m for sid, m in manifest.items() if sid != scene_id and isinstance(m, dict)]
        existing_hashes = {m.get("sha256") for m in other_entries if m.get("sha256")}
        existing_dhashes = set()
        for m in other_entries:
            if m.get("dhash"):
                existing_dhashes.add(str(m["dhash"]))
            elif m.get("file_path") and Path(str(m["file_path"])).exists():
                try:
                    existing_dhashes.add(compute_dhash(Path(str(m["file_path"]))))
                except Exception:
                    pass
        used_recipes = [m["visual_recipe"] for m in other_entries if isinstance(m.get("visual_recipe"), dict)]
        scene_idx = max(0, int(scene.get("scene_number", 1) or 1) - 1)
        if not scene.get("scene_number"):
            m_num = re.search(r"(\d+)", scene_id)
            if m_num:
                scene_idx = max(0, int(m_num.group(1)) - 1)

        recipe = select_diverse_visual_recipe(scene_index=scene_idx, used_recipes=used_recipes, image_style=image_style)
        prompt = (prompt_override or "").strip() or scene.get("image_prompt") or build_scene_image_prompt(
            scene,
            topic=topic,
            research=research,
            visual_style=visual_style,
            image_style=image_style,
            used_recipes=used_recipes,
            scene_index=scene_idx,
        )

        # 1. Intelligent semantic asset reuse
        if allow_reuse and not force_regenerate:
            match = self.find_reusable_asset(scene, topic=topic, project_dir=project_dir, exclude_hashes=existing_hashes)
            if match:
                cand, score, scope = match
                return self.assign_reused_asset(
                    project_dir, scene_id, cand, reuse_score=score, reuse_scope=scope, topic=topic, prompt=prompt, approval_status="pending"
                )

        # 2. Provider selection & hash cache lookup
        provider = ImageProviderRegistry.select(preferred_provider)
        chosen_model = model or (os.getenv("IMAGE_MODEL") or IMAGE_MODEL or "").strip() or provider.default_model
        ckey = prompt_cache_key(prompt, provider.provider_id, chosen_model, 1920, 1080)

        if not force_regenerate:
            for cached in self.list_reusable_library():
                if cached.get("cache_key") == ckey and Path(cached.get("file_path") or "").exists():
                    return self.assign_reused_asset(
                        project_dir, scene_id, cached, reuse_score=1.0, reuse_scope="hash_cache", topic=topic, prompt=prompt, approval_status="pending"
                    )

        # 3. Runtime API generation with retries, diversity rotation on near-duplicate, & validation
        last_err: Optional[str] = None
        retries = 0
        for attempt in range(max_retries + 1):
            attempt_recipe = recipe if attempt == 0 else select_diverse_visual_recipe(
                scene_index=scene_idx, used_recipes=used_recipes + [recipe], image_style=image_style, variation_offset=attempt
            )
            attempt_prompt = prompt if (attempt == 0 or (prompt_override or "").strip()) else build_scene_image_prompt(
                scene,
                topic=topic,
                research=research,
                visual_style=visual_style,
                image_style=image_style,
                used_recipes=used_recipes + [recipe],
                scene_index=scene_idx,
                variation_offset=attempt,
            )
            try:
                raw_bytes, pmeta = await provider.generate(
                    prompt=attempt_prompt, width=1280, height=720, model=chosen_model, style=image_style
                )
                val = validate_generated_image(
                    raw_bytes, existing_hashes=existing_hashes, existing_dhashes=existing_dhashes
                )
                if not val["valid"]:
                    raise ImageProviderError(
                        f"Validation failed: {'; '.join(val['issues'])}", provider=provider.provider_id, retryable=False
                    )
                if val.get("is_near_duplicate") and attempt < max_retries and not (prompt_override or "").strip():
                    last_err = f"Near-duplicate image rejected (dHash distance={val.get('min_dhash_distance')}); retrying with distinct visual recipe."
                    retries += 1
                    continue
                entry = self.import_generated_image(
                    project_dir=project_dir,
                    scene_id=scene_id,
                    image_path_or_bytes=raw_bytes,
                    prompt=attempt_prompt,
                    provider=pmeta["provider"],
                    model=pmeta["model"],
                    source_mode=pmeta["source_mode"],
                    style=image_style,
                    topic=topic,
                    tags=list(_tokenize(f"{topic} {scene.get('chapter', '')} {scene.get('title', '')}"))[:10],
                    add_to_reusable_library=True,
                    approval_status="pending",
                    existing_hashes=existing_hashes,
                    existing_dhashes=existing_dhashes,
                    visual_recipe=attempt_recipe,
                )
                entry["retry_count"] = retries
                entry["provider_meta"] = pmeta
                manifest = self.load_project_manifest(project_dir)
                manifest[scene_id] = entry
                self.save_project_manifest(project_dir, manifest)
                return entry
            except ImageProviderError as exc:
                last_err = str(exc)
                if not exc.retryable or attempt >= max_retries:
                    break
                retries += 1
                await asyncio.sleep(0.5 * (2 ** attempt))
            except Exception as exc:
                last_err = f"{type(exc).__name__}: {exc}"
                break

        # 4. Graceful structured failure record (zero fabricated placeholder images)
        failed_entry: Dict[str, Any] = {
            "asset_id": None,
            "project_id": Path(project_dir).name,
            "scene_id": scene_id,
            "visual_strategy": STRATEGY_AI_GENERATED_IMAGE,
            "status": "failed",
            "provider": provider.provider_id,
            "model": chosen_model,
            "source_mode": provider.source_mode,
            "prompt": prompt,
            "style": image_style,
            "topic": topic,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "cache_key": ckey,
            "sha256": None,
            "file_path": None,
            "media_url": None,
            "reused_from": None,
            "reuse_score": None,
            "validation": {"valid": False, "issues": [last_err or "Unknown generation error"]},
            "estimated_cost_usd": 0.0,
            "approval_status": "pending",
            "retry_count": retries,
            "error": last_err,
        }
        manifest[scene_id] = failed_entry
        self.save_project_manifest(project_dir, manifest)
        return failed_entry

    def set_approval(self, project_dir: Path, scene_id: str, action: str) -> Dict[str, Any]:
        if action not in ("approve", "reject"):
            raise ValueError("action must be 'approve' or 'reject'")
        manifest = self.load_project_manifest(project_dir)
        if scene_id not in manifest:
            raise KeyError(f"No visual asset recorded for scene '{scene_id}'")
        manifest[scene_id]["approval_status"] = "approved" if action == "approve" else "rejected"
        manifest[scene_id]["reviewed_at"] = datetime.now(timezone.utc).isoformat()
        self.save_project_manifest(project_dir, manifest)
        return manifest[scene_id]
