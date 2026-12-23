# AUTONOMIA — Local OCR Setup & Validation Guide

**Component:** `backend/app/media/screenshot_demo.py`
**First Recommended Local Engine:** **Tesseract OCR (`tesseract-ocr`) + `pytesseract`**

---

## 1. Current Host Environment Status (`2026-12-22`)

- **OS:** Ubuntu 22.04 LTS (`jammy`)
- **`tesseract-ocr` apt candidate:** `4.1.1-2.1build1` *(not yet installed)*
- **`pytesseract` / `easyocr` / `rapidocr_onnxruntime`:** *not installed*
- **Why not auto-installed during this session:** `sudo -n true` returned `sudo: a password is required`. We do not bypass sudo or host privilege controls.
- **Safe Runtime Behavior Today:** `detect_ocr_available()` honestly reports `available: false`, and `analyze_screenshot_ocr()` returns `status: "ocr_unavailable_manual_required"` with `detections: []`. **Zero fabricated bounding boxes or invented OCR labels are ever generated.** Manual bounding-box review & human verification in `PreProductionStudio` work immediately without OCR.

---

## 2. Installation Instructions

Run these commands once on the host machine (with sudo password):

```bash
# 1. Install system Tesseract OCR binary and English traineddata
sudo apt-get update
sudo apt-get install -y tesseract-ocr tesseract-ocr-eng

# 2. Verify binary
tesseract --version

# 3. Install Python binding inside the active virtual environment
/home/arjun/Desktop/PROJECTS/UiPathAJIET/.venv/bin/pip install pytesseract
```

*(If running in a clean standalone repo `.venv`, replace the pip path with `<repo>/.venv/bin/python3 -m pip install pytesseract`.)*

---

## 3. Verification Procedure After Installation

```bash
/home/arjun/Desktop/UiPathAJIET/.venv/bin/python3 -c "
import json
from backend.app.media.screenshot_demo import detect_ocr_available
print(json.dumps(detect_ocr_available(), indent=2))
"
```

Expected output:
```json
{
  "available": true,
  "tesseract_binary": "/usr/bin/tesseract",
  "pytesseract": true,
  "easyocr": false,
  "reason": null
}
```

Then run the screenshot test suite:
```bash
/home/arjun/Desktop/UiPathAJIET/.venv/bin/pytest backend/tests/test_hybrid_visual_engine.py -v
```

---

## 4. Safety & Anti-Hallucination Guarantees

- Any OCR detection with confidence `< 0.75` (`LOW_OCR_CONFIDENCE_THRESHOLD`) is automatically flagged `requires_human_review: true` and `verified_by_human: false`.
- Original uploaded PNG/JPEG screenshots are stored **immutably** with SHA-256 checksums under `data/projects/{project_id}/screenshots/{scene_id}/`.
- Human review in `PreProductionStudio` is **always** required before a scene receives `demo_status: "screenshot_walkthrough_verified"` and `GENUINE SCREENSHOT — ANNOTATED` badge status.
- If a screenshot has zero human-verified annotations, `demonstration_provenance` remains `pending_real_demo` and `publication_ready` remains `false`.
