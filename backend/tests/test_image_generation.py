"""Tests for AI image generation, validation, caching, intelligent reuse, and Creative Director strategies."""

from __future__ import annotations

import base64
import io
import json
from pathlib import Path
from unittest.mock import AsyncMock, patch

import numpy as np
import pytest
from PIL import Image

from backend.app.engine.storyboard_director import StoryboardDirector
from backend.app.media.image_generation import (
    STRATEGY_AI_GENERATED_IMAGE,
    STRATEGY_GENUINE_RECORDING,
    STRATEGY_GENUINE_SCREENSHOT,
    STRATEGY_PROGRAMMATIC_DIAGRAM,
    STRATEGY_REUSABLE_ASSET,
    GeminiImagenProvider,
    ImageGenerationService,
    ImageProviderError,
    NvidiaFluxProvider,
    OpenAIImageProvider,
    build_scene_image_prompt,
    compute_dhash,
    dhash_hamming_distance,
    select_diverse_visual_recipe,
    validate_generated_image,
)
from backend.app.media.renderer_adapters import CinematicImageLedAdapter, RendererAdapterRegistry


def _make_varied_jpeg_bytes(width: int = 1280, height: int = 720, seed: int = 7) -> bytes:
    rng = np.random.default_rng(seed)
    grad_x = np.linspace(12, 220, width, dtype=np.float32)[None, :, None]
    grad_y = np.linspace(10, 140, height, dtype=np.float32)[:, None, None]
    noise = rng.integers(-18, 18, size=(height, width, 3), dtype=np.int16)
    arr = np.clip(
        np.concatenate([grad_x * 0.8 + grad_y * 0.2, grad_y * 0.6 + grad_x * 0.1, grad_x * 0.3 + grad_y * 0.7], axis=2)
        + noise,
        0,
        255,
    ).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr, mode="RGB").save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def _make_solid_black_jpeg_bytes(width: int = 1024, height: int = 576) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), (0, 0, 0)).save(buf, format="JPEG", quality=85)
    return buf.getvalue()


def test_validate_generated_image_accepts_valid_and_rejects_black_placeholder():
    good = _make_varied_jpeg_bytes()
    res_ok = validate_generated_image(good)
    assert res_ok["valid"] is True
    assert res_ok["width"] == 1280 and res_ok["height"] == 720

    # Simulate NVIDIA CONTENT_FILTERED solid-black JPEG placeholder
    black = _make_solid_black_jpeg_bytes()
    res_bad = validate_generated_image(black)
    assert res_bad["valid"] is False
    assert any("blank or content-filtered" in i for i in res_bad["issues"])

    # Wrong aspect ratio (square)
    sq = _make_varied_jpeg_bytes(width=1024, height=1024)
    res_sq = validate_generated_image(sq)
    assert res_sq["valid"] is False
    assert any("Aspect ratio" in i for i in res_sq["issues"])

    # Corrupt payload
    res_corrupt = validate_generated_image(b"not-an-image-at-all" * 200)
    assert res_corrupt["valid"] is False


def test_prompt_builder_enforces_no_text_and_topic_context():
    prompt = build_scene_image_prompt(
        scene={"title": "Optical Document Digitization", "chapter": "Ingestion", "narration": "Scanned PDFs enter an OCR pipeline."},
        topic="UiPath Document Understanding",
        image_style="conceptual",
    )
    assert "Document Understanding" in prompt
    assert "Optical Document Digitization" in prompt
    assert "no text" in prompt.lower()
    assert "no watermarks" in prompt.lower()


@pytest.mark.asyncio
async def test_nvidia_provider_rejects_content_filtered_and_missing_key():
    prov_missing = NvidiaFluxProvider(api_key="")
    ok, _ = prov_missing.is_configured()
    assert ok is False
    with pytest.raises(ImageProviderError):
        await prov_missing.generate("test prompt")

    prov = NvidiaFluxProvider(api_key="nvapi-mock-key-only")
    fake_resp = AsyncMock()
    fake_resp.status_code = 200
    fake_resp.headers = {"nvcf-reqid": "req-123"}
    fake_resp.json = lambda: {
        "artifacts": [{"base64": base64.b64encode(_make_solid_black_jpeg_bytes()).decode(), "finishReason": "CONTENT_FILTERED"}]
    }
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = False
    mock_client.post.return_value = fake_resp

    with patch("backend.app.media.image_generation.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(ImageProviderError, match="CONTENT_FILTERED"):
            await prov.generate("A red apple on a wooden table")


@pytest.mark.asyncio
async def test_openai_and_gemini_providers_report_missing_keys_honestly():
    for cls in (OpenAIImageProvider, GeminiImagenProvider):
        p = cls(api_key="")
        ok, reason = p.is_configured()
        assert ok is False
        assert "not configured" in reason.lower()


@pytest.mark.asyncio
async def test_image_service_import_reuse_cache_and_approval(tmp_path: Path):
    lib_dir = tmp_path / "reusable"
    proj_a = tmp_path / "proj_a"
    proj_b = tmp_path / "proj_b"
    svc = ImageGenerationService(reusable_dir=lib_dir)

    raw_a = _make_varied_jpeg_bytes(seed=11)
    entry_a = svc.import_generated_image(
        project_dir=proj_a,
        scene_id="scene_01",
        image_path_or_bytes=raw_a,
        prompt="Optical glass scanner sorting invoice slabs on obsidian desk",
        provider="agent_generated_import",
        model="nano-banana (image-generator)",
        topic="UiPath Document Understanding",
        tags=["document", "invoice", "optical", "scanner", "infrastructure"],
        approval_status="pending",
    )
    assert entry_a["status"] == "generated"
    assert entry_a["width"] == 1920 and entry_a["height"] == 1080
    assert Path(entry_a["file_path"]).exists()
    assert len(svc.list_reusable_library()) == 1

    # Approve / Reject workflow
    approved = svc.set_approval(proj_a, "scene_01", "approve")
    assert approved["approval_status"] == "approved"

    # Intelligent semantic reuse into a second project
    reused = await svc.generate_or_reuse_for_scene(
        project_dir=proj_b,
        scene={"scene_id": "scene_03", "title": "Optical Invoice Scanner Overview", "chapter": "Ingestion", "visual_description": "Invoice document scanner pipeline"},
        topic="Enterprise Document Extraction",
        allow_reuse=True,
    )
    assert reused["status"] == "reused"
    assert reused["visual_strategy"] == STRATEGY_REUSABLE_ASSET
    assert reused["reused_from"]["scope"] == "reusable_library"
    assert reused["reuse_score"] >= 0.28

    # Unrelated topic must NOT blindly reuse; when provider fails, returns honest failed record
    with patch("backend.app.media.image_generation.NvidiaFluxProvider.is_configured", return_value=(False, "missing")):
        failed = await svc.generate_or_reuse_for_scene(
            project_dir=proj_b,
            scene={"scene_id": "scene_09", "title": "Quantum Cryptography Lattice", "chapter": "Math", "visual_description": "Totally unrelated lattice diagram"},
            topic="Post-Quantum Security",
            preferred_provider="nvidia_flux",
            allow_reuse=True,
        )
    assert failed["status"] == "failed"
    assert failed["file_path"] is None
    assert failed["error"]


def test_storyboard_director_assigns_5_visual_strategies(tmp_path: Path):
    svc = ImageGenerationService(reusable_dir=tmp_path / "lib")
    proj = tmp_path / "proj_mix"
    va = svc.import_generated_image(
        project_dir=proj,
        scene_id="scene_01",
        image_path_or_bytes=_make_varied_jpeg_bytes(seed=99),
        prompt="dark obsidian glass optical gate concept",
        topic="Document Understanding",
    )
    sb = StoryboardDirector().build_storyboard(
        {
            "title": "Document Understanding Guide",
            "scenes": [
                {"scene_id": "scene_01", "title": "Intro Concept", "visual_type": "concept_diagram", "ai_visual_preferred": True, "visual_asset": va, "narration": "Documents enter automation pipelines."},
                {"scene_id": "scene_02", "title": "Scan Pipeline", "visual_type": "document_scan_pipeline", "narration": "Optical extraction pulls structured fields."},
                {"scene_id": "scene_03", "title": "Studio Demo", "visual_type": "annotated_screenshot_demo", "screenshots": [{"path": str(va["file_path"]), "verified_by_human": True}], "narration": "Here is the real Studio screen."},
                {"scene_id": "scene_04", "title": "Live Recording", "visual_type": "demo_recording_pip", "demo_video_path": str(va["file_path"]), "narration": "Watch this genuine recording."},
            ],
        },
        visual_style="educational_documentary",
    )
    by_id = {s["scene_id"]: s for s in sb["scenes"]}
    assert by_id["scene_01"]["visual_strategy"] == STRATEGY_AI_GENERATED_IMAGE
    assert by_id["scene_01"]["renderer_adapter"] == "cinematic_image_led"
    assert by_id["scene_02"]["visual_strategy"] == STRATEGY_PROGRAMMATIC_DIAGRAM
    assert by_id["scene_03"]["visual_strategy"] == STRATEGY_GENUINE_SCREENSHOT
    assert by_id["scene_04"]["visual_strategy"] == STRATEGY_GENUINE_RECORDING

    # Adapter routing + rendering uses scene's visual_asset
    adapter = RendererAdapterRegistry.select_adapter(
        "educational_documentary",
        treatment="concept_diagram",
        visual_strategy=STRATEGY_AI_GENERATED_IMAGE,
        has_visual_asset=True,
    )
    assert isinstance(adapter, CinematicImageLedAdapter)
    out_png = tmp_path / "rendered_frame.png"
    adapter.render_frame(by_id["scene_01"], out_png)
    assert out_png.exists() and out_png.stat().st_size > 10_000


def test_visual_diversity_recipes_never_repeat_across_8_scenes():
    used = []
    prompts = []
    for idx in range(8):
        recipe = select_diverse_visual_recipe(scene_index=idx, used_recipes=used, image_style="conceptual")
        if used:
            prev = used[-1]
            diff_axes = sum(1 for k in ("composition", "lighting", "medium", "palette") if recipe[k] != prev[k])
            assert diff_axes == 4, f"Adjacent scene {idx} repeated an axis: {recipe} vs {prev}"
        used.append(recipe)
        prompts.append(
            build_scene_image_prompt(
                scene={"scene_number": idx + 1, "title": f"Topic Part {idx + 1}"},
                topic="UiPath Automation",
                used_recipes=used[:-1],
                scene_index=idx,
            )
        )
    for axis in ("composition", "lighting", "medium", "palette"):
        assert len({r[axis] for r in used}) == 8, f"Axis '{axis}' repeated across 8 scenes"
    assert len(set(prompts)) == 8
    assert all("no loud orange banner headers" in p.lower() for p in prompts)


def test_perceptual_dhash_flags_near_duplicate_and_allows_distinct():
    img_a = _make_varied_jpeg_bytes(width=1280, height=720, seed=42)
    # Re-encode & resize to different dimensions/quality — SHA-256 differs, dHash should match closely
    pil_a = Image.open(io.BytesIO(img_a)).resize((1024, 576), Image.Resampling.BILINEAR)
    buf_b = io.BytesIO()
    pil_a.save(buf_b, format="JPEG", quality=60)
    img_a_reencoded = buf_b.getvalue()

    # Build a genuinely different visual layout (horizontal stripes / opposite diagonal gradient)
    yy, xx = np.mgrid[0:720, 0:1280]
    arr_c = np.stack([
        ((np.sin(yy / 28.0) * 0.5 + 0.5) * 255).astype(np.uint8),
        ((np.cos(xx / 45.0) * 0.5 + 0.5) * 255).astype(np.uint8),
        ((np.sin((xx - yy) / 60.0) * 0.5 + 0.5) * 255).astype(np.uint8),
    ], axis=2)
    buf_c = io.BytesIO()
    Image.fromarray(arr_c, mode="RGB").save(buf_c, format="JPEG", quality=92)
    img_distinct = buf_c.getvalue()

    h_a = compute_dhash(img_a)
    h_b = compute_dhash(img_a_reencoded)
    h_c = compute_dhash(img_distinct)
    assert dhash_hamming_distance(h_a, h_b) <= 6
    assert dhash_hamming_distance(h_a, h_c) > 10

    res_dup = validate_generated_image(img_a_reencoded, existing_dhashes={h_a})
    assert res_dup["is_near_duplicate"] is True
    assert any("near-duplicate" in w.lower() for w in res_dup["warnings"])

    res_ok = validate_generated_image(img_distinct, existing_dhashes={h_a})
    assert res_ok["is_near_duplicate"] is False


@pytest.mark.asyncio
async def test_generate_retries_with_distinct_recipe_on_near_duplicate(tmp_path: Path):
    svc = ImageGenerationService(reusable_dir=tmp_path / "lib")
    proj = tmp_path / "proj_div"
    img_1 = _make_varied_jpeg_bytes(seed=5)
    # Slightly re-encoded near-duplicate of img_1
    pil_1 = Image.open(io.BytesIO(img_1)).resize((1024, 576), Image.Resampling.BILINEAR)
    buf_dup = io.BytesIO()
    pil_1.save(buf_dup, format="JPEG", quality=70)
    img_dup = buf_dup.getvalue()
    # Distinct pattern
    yy, xx = np.mgrid[0:720, 0:1280]
    arr_d = np.stack([
        ((np.sin(yy / 22.0) * 0.5 + 0.5) * 255).astype(np.uint8),
        ((np.cos(xx / 36.0) * 0.5 + 0.5) * 255).astype(np.uint8),
        ((np.sin((xx + yy) / 50.0) * 0.5 + 0.5) * 255).astype(np.uint8),
    ], axis=2)
    buf_d = io.BytesIO()
    Image.fromarray(arr_d, mode="RGB").save(buf_d, format="JPEG", quality=92)
    img_2 = buf_d.getvalue()

    svc.import_generated_image(
        project_dir=proj, scene_id="scene_01", image_path_or_bytes=img_1,
        prompt="first image", provider="mock_prov", model="m1",
    )

    seen_prompts = []
    class FakeProv:
        provider_id = "mock_prov"
        default_model = "m1"
        source_mode = "runtime_api"
        def is_configured(self): return True, "ok"
        async def generate(self, prompt, width=1280, height=720, model=None, style="conceptual"):
            seen_prompts.append(prompt)
            return (img_dup if len(seen_prompts) == 1 else img_2), {
                "provider": "mock_prov", "model": "m1", "source_mode": "runtime_api"
            }

    with patch("backend.app.media.image_generation.ImageProviderRegistry.select", return_value=FakeProv()):
        out = await svc.generate_or_reuse_for_scene(
            project_dir=proj,
            scene={"scene_id": "scene_02", "scene_number": 2, "title": "Second Visual", "visual_description": "Unique concept"},
            topic="Fresh Topic",
            allow_reuse=False,
            max_retries=2,
        )
    assert out["status"] == "generated"
    assert out["retry_count"] == 1
    assert len(seen_prompts) == 2
    assert seen_prompts[0] != seen_prompts[1]
    assert out["visual_recipe"] is not None
    assert out["dhash"] is not None
