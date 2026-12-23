# AUTONOMIA — Windows Genuine Software Demonstration Capture & Upload Guide

**Target Projects:** `proj_hybrid_e2e_7m` / `proj_hybrid_e2e_v2_7m` (and `proj_e2e_queues_7m`)
**Why Required:** This Linux host does not have **UiPath Studio Desktop** installed. Native Windows captures (or genuine user-provided screenshots) are mandatory before `demonstration_provenance` passes and `publication_ready` becomes `true`.

> [!IMPORTANT]
> Never upload simulated mockups or edited screenshots with invented numbers. AUTONOMIA preserves the untouched original file with its SHA-256 hash and displays `REAL RECORDING` or `GENUINE SCREENSHOT — ANNOTATED`.

---

## 1. Exact Evidence Required for `scene_06` (Core Studio Queue Activities)

Record **one** of the following on a licensed Windows machine with UiPath Studio:

### Option A — Genuine Video Recording *(Preferred)*
- **Format:** `.mp4` (H.264, `1920×1080`, `30 FPS`, no background music, mute mic or speak cleanly)
- **Duration:** `35–55 seconds`
- **Must Clearly Show:**
  1. UiPath Studio workflow canvas containing:
     - `Add Queue Item` (Properties panel visible: `QueueType`, `ItemInformation`/`SpecificContent`, `Reference`, `Priority`, `Postpone`)
     - `Get Transaction Item` (Properties panel visible: `QueueType`/`QueueName`, `TransactionItem` output variable)
     - `Set Transaction Status` (Properties panel visible: `Status` dropdown showing **`Successful` / `Failed`**, and `ErrorType` showing **`Business` / `Application`** — confirming no separate `Retry` dropdown)
  2. Clean zoom or pause (`2–3s`) on each Properties panel so text is crisp at 1080p.

### Option B — Genuine Annotated Screenshots *(Alternative)*
Upload 1–3 crisp `1920×1080` PNG/JPEG captures:
1. `s06_add_queue_item.png` — `Add Queue Item` selected with Properties panel visible.
2. `s06_get_transaction_item.png` — `Get Transaction Item` selected with `QueueName` visible.
3. `s06_set_transaction_status.png` — `Set Transaction Status` showing `Successful | Failed` & `Business | Application`.

---

## 2. Exact Evidence Required for `scene_08` (Automation Cloud Orchestrator Setup)

Capture inside your genuine UiPath Automation Cloud tenant (blur/redact any private org IDs, tokens, or real customer emails first!).

### Option A — Genuine Video Recording *(Preferred)*
- **Format:** `.mp4` (`1920×1080`, `30 FPS`)
- **Duration:** `40–60 seconds`
- **Must Clearly Show:**
  1. **Queues Page → Add Queue:** create empty queue named `InvoiceProcessing` (highlighting optional **Enforce Unique References** and **Upload JSON Schema** controls).
  2. **Upload Items:** open Upload modal and import a non-sensitive sample CSV (`InvoiceId,Amount,DueDate,VendorEmail`).
  3. **Triggers → Queue Trigger:** configure trigger binding `InvoiceProcessing` → sample RPA/Maestro process (`PayInvoice`).
  4. **Queues Page Analytics:** show status overview grid/charts (`New` / `In Progress` / `Successful` / `Failed`).

### Option B — Genuine Annotated Screenshots *(Alternative)*
1. `s08_create_queue.png` — Add Queue dialog showing `InvoiceProcessing` + schema/unique-ref toggles.
2. `s08_upload_csv.png` — Upload Items dialog with sample non-sensitive CSV.
3. `s08_queue_trigger.png` — Queue Trigger configuration screen.
4. `s08_queues_analytics.png` — Queues page charts/grid overview.

---

## 3. Upload & Verification Workflow

### Via `PreProductionStudio` UI (Recommended)
1. Start backend & frontend and open the project's **Plan** modal (`PreProductionStudio`).
2. Switch to the **Hybrid Storyboard & Demos** tab.
3. Locate `scene_06` and `scene_08`:
   - Click **Recording** to upload `.mp4`/`.webm`/`.mov`/`.mkv`, **or**
   - Click **Screenshot** to upload `.png`/`.jpg`/`.jpeg`.
4. For screenshots, add/review bounding boxes (`visible_label`, normalized `x, y, w, h` in `0.0–1.0`) and click **Verify** once accurate.
5. Re-render the affected scene(s) and re-run **5-Gate QA** to confirm:
   - `demonstration_provenance: "passed"`
   - `publication_ready` waits **only** for `human_approval: "approved"`.

### Via REST API (`curl`)
```bash
# Upload genuine video recording for scene_06
curl -X POST "http://localhost:8000/api/projects/proj_hybrid_e2e_v2_7m/demo/upload" \
  -F "scene_id=scene_06" \
  -F "description=Genuine UiPath Studio queue activities capture" \
  -F "file=@s06_studio_queues.mp4"

# Upload genuine screenshot for scene_08
curl -X POST "http://localhost:8000/api/projects/proj_hybrid_e2e_v2_7m/scenes/scene_08/screenshots" \
  -F "label=Orchestrator Queues Page" \
  -F "file=@s08_create_queue.png"
```

---

## 4. Mapping for Body-Only Queue Master (`proj_yt_queues_body`)

Because `proj_yt_queues_body` removed the intro (`scene_01`) and outro (`scene_10`) from the 10-scene v2 master, the two pending genuine capture scenes are renumbered:

| 10-Scene `proj_hybrid_e2e_v2_7m` | 8-Scene `proj_yt_queues_body` | Required Genuine Capture |
|---|---|---|
| `scene_06` | **`scene_05`** | UiPath Studio Queue Activities (`Add Queue Item`, `Get Transaction Item`, `Set Transaction Status`) |
| `scene_08` | **`scene_07`** | Automation Cloud Orchestrator (`InvoiceProcessing` queue creation, CSV upload, Queue Trigger, Queues analytics) |

---

## 5. Mapping for Document Understanding Validation Master (`proj_val_doc_understanding`)

| Scene ID | Required Genuine Capture (Windows UiPath Studio / Automation Cloud) |
|---|---|
| **`scene_06`** | UiPath Studio **Taxonomy Manager** showing `Finance → AccountsPayable → VendorInvoice` fields (`InvoiceNumber`, `InvoiceDate`, `TotalAmount`, `LineItems`) |
| **`scene_09`** | End-to-end **Digitize Document**, **Data Extraction Scope** confidence rules, and **Action Center Validation Station** task submission |
