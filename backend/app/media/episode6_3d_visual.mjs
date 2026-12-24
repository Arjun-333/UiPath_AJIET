import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 6 v2 Progressive 3D Motion Engine — Deep Emerald & Slate Teal Theme
 * ZERO boomerang sin/cos rocking! Every scene advances forward through distinct
 * narration-synced visual stages (A -> B -> C -> D) with snappy 0.22s transitions.
 */
const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: radial-gradient(circle at 18% 0%, #064e3b 0%, #052221 48%, #040f12 100%);
    color: #ecfdf5; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(4, 24, 24, 0.94); border-bottom: 1px solid rgba(45, 212, 191, 0.28);
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #f0fdfa; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #2dd4bf; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #fde68a; background: rgba(245,158,11,0.16); border: 1px solid rgba(251,191,36,0.45); }
  .prov-badge.diag { color: #5eead4; background: rgba(20,184,166,0.18); border-color: rgba(45,212,191,0.45); }
  .prov-badge.brand { color: #ccfbf1; background: rgba(45,212,191,0.14); border-color: rgba(45,212,191,0.32); }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #ecfdf5; background: #0f3636; border: 1px solid rgba(45,212,191,0.30); }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid rgba(45,212,191,0.32); background: #06181a;
    box-shadow: 0 24px 60px rgba(0,0,0,0.5); perspective: 1300px;
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#10b981,#2dd4bf,#facc15); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
  .stage { position: absolute; inset: 0; padding: 44px 66px; display: flex; flex-direction: column; justify-content: center; opacity: 0; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(4,16,18,0.95); border: 1px solid #134e4a; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #041012; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #134e4a; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#10b981,#2dd4bf,#facc15); border-radius: 999px; width: 0%; }

  .panel3d {
    border-radius: 20px; border: 2px solid rgba(45,212,191,0.50);
    background: rgba(6, 38, 36, 0.96);
    box-shadow: 0 26px 52px rgba(0,0,0,0.45), 0 0 30px rgba(16,185,129,0.14);
    overflow: hidden;
  }
  .dt { width: 100%; border-collapse: collapse; font-size: 18px; }
  .dt th { background: linear-gradient(90deg,#065f46,#0f766e); color: #f0fdfa; padding: 14px 20px; text-align: left; font-size: 15px; }
  .dt td { padding: 14px 20px; border-bottom: 1px solid rgba(45,212,191,0.18); color: #ecfdf5; font-weight: 600; }
  .badge-pass { padding: 5px 14px; border-radius: 999px; background: #10b981; color: #052e16; font-weight: 900; font-size: 14px; }
  .badge-fail { padding: 5px 14px; border-radius: 999px; background: #ef4444; color: #fff; font-weight: 900; font-size: 14px; }
  .step-tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: rgba(45,212,191,0.18); border: 1.5px solid #2dd4bf; color: #5eead4; font-size: 13px; font-weight: 900; letter-spacing: 1.3px; margin-bottom: 10px; align-self: flex-start; }
  .h2 { font-size: 46px; font-weight: 800; color: #f0fdfa; margin-bottom: 18px; line-height: 1.1; }
  .code-box { padding: 18px 24px; border-radius: 14px; background: #031315; border: 2px solid #2dd4bf; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 800; color: #99f6e4; }
`;

function buildHtml() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 6 • DATA TABLES</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- SCENE 1: HERO -->
    <div class="scene" id="sc1" style="background:radial-gradient(circle at 75% 30%,rgba(16,185,129,0.28),transparent 48%),#041517; padding:52px 66px; display:grid; grid-template-columns:1.05fr 0.95fr; gap:44px; align-items:center;">
      <div>
        <div class="step-tag">UIPATH COMMUNITY AJIET • EPISODE 6</div>
        <div style="font-size:66px; font-weight:800; line-height:1.05; margin-bottom:16px; color:#f0fdfa;">UiPath <span style="color:#34d399;">Data Tables</span><br/>Explained</div>
        <div style="font-size:24px; color:#a7f3d0; font-weight:600; margin-bottom:28px;">Read, process &amp; write structured Excel records automatically.</div>
      </div>
      <div class="panel3d" style="transform:rotateY(-8deg) rotateX(5deg);">
        <div style="padding:12px 20px; background:#064e3b; font-weight:800; display:flex; justify-content:space-between;"><span>StudentRecords.xlsx</span><span style="color:#2dd4bf;">DataTable</span></div>
        <table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Dept</th><th>Result</th></tr></thead>
        <tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>CS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>IS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>EC</td><td><span class="badge-fail">Fail ✗</span></td></tr>
          <tr><td>Sneha</td><td class="mono">91</td><td>CS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
        </tbody></table>
      </div>
    </div>

    <!-- SCENE 2: PROGRESSIVE 3-STAGE ANATOMY -->
    <div class="scene" id="sc2" style="background:#05191c;">
      <div class="stage" id="s2a"><span class="step-tag">STEP 1 OF 3 • COLUMNS</span><div class="h2">Columns Define Your Schema</div>
        <div class="panel3d"><table class="dt"><thead><tr><th style="background:#0284c7;">StudentName (String)</th><th style="background:#10b981;">Marks (Int32)</th><th style="background:#7c3aed;">Department (String)</th></tr></thead><tbody><tr><td style="opacity:0.45;">Text values</td><td style="opacity:0.45;">Whole numbers</td><td style="opacity:0.45;">Text values</td></tr></tbody></table></div>
      </div>
      <div class="stage" id="s2b"><span class="step-tag">STEP 2 OF 3 • ROWS</span><div class="h2">Each Row = One Complete Student Record</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr style="background:rgba(16,185,129,0.22);"><td><b>Row 1 → Alex</b></td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr><td>Row 2 → Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr><td>Row 3 → Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
        </tbody></table></div>
      </div>
      <div class="stage" id="s2c"><span class="step-tag">STEP 3 OF 3 • CELLS & VARIABLE</span><div class="h2">Cell Intersection + DataTable Variable</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:30px; align-items:center;">
          <div class="panel3d"><table class="dt"><thead><tr><th>Name</th><th>Marks</th></tr></thead><tbody><tr><td>Alex</td><td class="mono" style="background:rgba(250,204,21,0.30);color:#fef08a;font-size:32px;font-weight:900;">85 ← Cell</td></tr></tbody></table></div>
          <div class="code-box">Var: <span style="color:#facc15;">studentTable</span><br/>Type: <span style="color:#34d399;">System.Data.DataTable</span><br/><span style="font-size:16px;color:#cbd5e1;">Stores all rows &amp; columns together.</span></div>
        </div>
      </div>
    </div>

    <!-- SCENE 3: BUILD DATA TABLE (4 FORWARD STAGES, ZERO BOOMERANG!) -->
    <div class="scene" id="sc3" style="background:#041718;">
      <div class="stage" id="s3a"><span class="step-tag">STAGE 1 • ACTIVITY</span><div class="h2">Drag <span class="mono" style="color:#2dd4bf;">Build Data Table</span> into Main.xaml</div>
        <div class="panel3d" style="padding:34px; text-align:center; font-size:26px; font-weight:800;">Activities Panel → Search <span class="mono" style="color:#facc15;">"Build Data Table"</span> → Drop in Sequence</div>
      </div>
      <div class="stage" id="s3b"><span class="step-tag">STAGE 2 • DEFINE COLUMNS</span><div class="h2">Add 3 Typed Columns</div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:24px;">
          <div class="panel3d" style="padding:26px;text-align:center;"><div style="color:#5eead4;font-weight:800;">COLUMN 1</div><div class="mono" style="font-size:28px;margin-top:8px;">StudentName</div><div style="color:#a7f3d0;">String</div></div>
          <div class="panel3d" style="padding:26px;text-align:center;"><div style="color:#5eead4;font-weight:800;">COLUMN 2</div><div class="mono" style="font-size:28px;margin-top:8px;">Marks</div><div style="color:#a7f3d0;">Int32</div></div>
          <div class="panel3d" style="padding:26px;text-align:center;"><div style="color:#5eead4;font-weight:800;">COLUMN 3</div><div class="mono" style="font-size:28px;margin-top:8px;">Department</div><div style="color:#a7f3d0;">String</div></div>
        </div>
      </div>
      <div class="stage" id="s3c"><span class="step-tag">STAGE 3 • ADD SAMPLE ROWS</span><div class="h2">Populate 3 Student Records</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr id="s3r0"><td>Alex</td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr id="s3r1"><td>Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr id="s3r2"><td>Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
        </tbody></table></div>
      </div>
      <div class="stage" id="s3d"><span class="step-tag">STAGE 4 • OUTPUT VARIABLE</span><div class="h2">Save Result to <span class="mono" style="color:#facc15;">studentTable</span></div>
        <div class="code-box" style="text-align:center;">Output DataTable → <span style="color:#facc15;">studentTable</span><br/><span style="color:#34d399;font-size:18px;">System.Data.DataTable • 3 Columns • 3 Rows Ready ✓</span></div>
      </div>
    </div>

    <!-- SCENE 4: ADD DATA ROW (3 FORWARD STAGES) -->
    <div class="scene" id="sc4" style="background:#041517;">
      <div class="stage" id="s4a"><span class="step-tag">STAGE 1 • BEFORE</span><div class="h2">Current Table: 3 Student Records</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
        </tbody></table></div>
      </div>
      <div class="stage" id="s4b"><span class="step-tag">STAGE 2 • CONFIGURE ARRAYROW</span><div class="h2">Add Sneha Using <span class="mono" style="color:#2dd4bf;">Add Data Row</span></div>
        <div class="code-box">DataTable: <span style="color:#facc15;">studentTable</span><br/>ArrayRow: <span style="color:#34d399;">{"Sneha", 91, "Computer Science"}</span></div>
      </div>
      <div class="stage" id="s4c"><span class="step-tag">STAGE 3 • AFTER</span><div class="h2">Updated Table: 4 Student Records ✓</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
          <tr style="background:rgba(16,185,129,0.34);"><td><b>Sneha (NEW)</b></td><td class="mono"><b>91</b></td><td><b>Computer Science</b></td></tr>
        </tbody></table></div>
      </div>
    </div>

    <!-- SCENE 5: READ RANGE FROM EXCEL (3 FORWARD STAGES) -->
    <div class="scene" id="sc5" style="background:#041517;">
      <div class="stage" id="s5a"><span class="step-tag">STAGE 1 • EXCEL SOURCE</span><div class="h2">Create <span class="mono" style="color:#34d399;">StudentRecords.xlsx</span></div>
        <div class="panel3d" style="padding:32px; text-align:center; font-size:26px; font-weight:800;">📊 Columns: StudentName | Marks | Department</div>
      </div>
      <div class="stage" id="s5b"><span class="step-tag">STAGE 2 • USE EXCEL FILE + READ RANGE</span><div class="h2">Configure Modern Excel Scope</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:26px;">
          <div class="code-box">1. Use Excel File<br/><span style="color:#a7f3d0;font-size:18px;">StudentRecords.xlsx</span></div>
          <div class="code-box">2. Read Range<br/><span style="color:#facc15;font-size:18px;">Has Headers: TRUE ✓</span></div>
        </div>
      </div>
      <div class="stage" id="s5c"><span class="step-tag">STAGE 3 • LOADED IN MEMORY</span><div class="h2">Spreadsheet Stored in <span class="mono" style="color:#facc15;">studentTable</span> ✓</div>
        <div class="panel3d" style="padding:30px; text-align:center; font-size:26px; font-weight:800; color:#6ee7b7;">Excel Rows → Loaded Automatically • Zero Manual Cell Reading</div>
      </div>
    </div>

    <!-- SCENE 6: FOR EACH ROW (3 FORWARD STAGES) -->
    <div class="scene" id="sc6" style="background:#05181a;">
      <div class="stage" id="s6a"><span class="step-tag">STAGE 1 • LOOP ACTIVITY</span><div class="h2">Drag <span class="mono" style="color:#2dd4bf;">For Each Row in Data Table</span></div>
        <div class="code-box">Input DataTable: <span style="color:#facc15;">studentTable</span> → Current row variable: <span style="color:#34d399;">row</span></div>
      </div>
      <div class="stage" id="s6b"><span class="step-tag">STAGE 2 • ACCESS BY COLUMN NAME</span><div class="h2">Read Any Field Cleanly</div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="code-box">row("StudentName").ToString → <span style="color:#facc15;">"Alex"</span></div>
          <div class="code-box">row("Marks") → <span style="color:#facc15;">85</span></div>
          <div class="code-box">row("Department").ToString → <span style="color:#facc15;">"Computer Science"</span></div>
        </div>
      </div>
      <div class="stage" id="s6c"><span class="step-tag">STAGE 3 • READY FOR LOGIC</span><div class="h2">Combine with Assign, If &amp; Message Box</div>
        <div class="panel3d" style="padding:34px; text-align:center; font-size:26px; font-weight:800; color:#5eead4;">Evaluate Every Single Row Automatically → Next: Pass/Fail Demo!</div>
      </div>
    </div>

    <!-- SCENE 7: STUDENT RESULT PROCESSING (4 FORWARD STAGES) -->
    <div class="scene" id="sc7" style="background:#041517;">
      <div class="stage" id="s7a"><span class="step-tag">STAGE 1 • ADD DATA COLUMN</span><div class="h2">Append <span class="mono" style="color:#facc15;">Result</span> Column (String)</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th><th style="background:#b45309;">Result (NEW)</th></tr></thead><tbody><tr><td>Alex</td><td class="mono">85</td><td>CS</td><td style="opacity:0.5;">Pending...</td></tr></tbody></table></div>
      </div>
      <div class="stage" id="s7b"><span class="step-tag">STAGE 2 • IF CONDITION</span><div class="h2">Check Pass Threshold Inside Loop</div>
        <div class="code-box">If <span style="color:#facc15;">Convert.ToInt32(row("Marks")) &gt;= 40</span><br/>&nbsp;&nbsp;Then → <span style="color:#34d399;">row("Result") = "Pass"</span><br/>&nbsp;&nbsp;Else → <span style="color:#f87171;">row("Result") = "Fail"</span></div>
      </div>
      <div class="stage" id="s7c"><span class="step-tag">STAGE 3 • EVALUATING ROWS</span><div class="h2">Running Automation Across All 4 Students</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>StudentName</th><th>Marks</th><th>Condition</th><th>Result</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td class="mono">85 &gt;= 40 True</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td class="mono">72 &gt;= 40 True</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr style="background:rgba(239,68,68,0.22);"><td>Priya</td><td class="mono">38</td><td class="mono">38 &gt;= 40 False</td><td><span class="badge-fail">Fail ✗</span></td></tr>
          <tr><td>Sneha</td><td class="mono">91</td><td class="mono">91 &gt;= 40 True</td><td><span class="badge-pass">Pass ✓</span></td></tr>
        </tbody></table></div>
      </div>
      <div class="stage" id="s7d"><span class="step-tag">STAGE 4 • COMPLETE ✓</span><div class="h2">3 Passed • 1 Failed — Evaluated Automatically</div>
        <div style="display:flex; gap:24px; justify-content:center; font-size:28px; font-weight:800;">
          <span class="badge-pass" style="padding:18px 34px;font-size:26px;">Alex 85 • Pass</span>
          <span class="badge-pass" style="padding:18px 34px;font-size:26px;">Rahul 72 • Pass</span>
          <span class="badge-fail" style="padding:18px 34px;font-size:26px;">Priya 38 • Fail</span>
          <span class="badge-pass" style="padding:18px 34px;font-size:26px;">Sneha 91 • Pass</span>
        </div>
      </div>
    </div>

    <!-- SCENE 8: WRITE RANGE BACK TO EXCEL (2 FORWARD STAGES) -->
    <div class="scene" id="sc8" style="background:#041517;">
      <div class="stage" id="s8a"><span class="step-tag">STAGE 1 • CONFIGURE WRITE RANGE</span><div class="h2">Write <span class="mono" style="color:#facc15;">studentTable</span> Starting at Cell <span class="mono" style="color:#2dd4bf;">A1</span></div>
        <div class="code-box">Activity: Write Range (inside Use Excel File)<br/>Input: <span style="color:#facc15;">studentTable</span>  •  Destination: <span style="color:#34d399;">Sheet1!A1</span></div>
      </div>
      <div class="stage" id="s8b"><span class="step-tag">STAGE 2 • SAVED TO EXCEL ✓</span><div class="h2">StudentRecords.xlsx Updated with Result Column</div>
        <div class="panel3d"><table class="dt"><thead><tr><th>A: StudentName</th><th>B: Marks</th><th>C: Department</th><th>D: Result</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>CS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>IS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>EC</td><td><span class="badge-fail">Fail ✗</span></td></tr>
          <tr><td>Sneha</td><td class="mono">91</td><td>CS</td><td><span class="badge-pass">Pass ✓</span></td></tr>
        </tbody></table></div>
      </div>
    </div>

    <!-- SCENE 9: RECAP + EPISODE 7 TEASER -->
    <div class="scene" id="sc9" style="background:radial-gradient(circle at 80% 25%,rgba(16,185,129,0.28),transparent 46%),#041517; padding:48px 66px; display:grid; grid-template-columns:1fr 1fr; gap:44px; align-items:center;">
      <div>
        <div class="step-tag">EPISODE 6 COMPLETE ✓</div>
        <div style="font-size:48px; font-weight:800; margin-bottom:20px;">Data Tables Mastered!</div>
        <div style="display:flex; flex-direction:column; gap:12px; font-size:19px; font-weight:700;">
          <div style="padding:14px 18px; border-radius:12px; background:rgba(16,185,129,0.16); border:1.5px solid #10b981;">✓ Build Data Table &amp; Add Data Row</div>
          <div style="padding:14px 18px; border-radius:12px; background:rgba(45,212,191,0.16); border:1.5px solid #2dd4bf;">✓ Read Range &amp; For Each Row</div>
          <div style="padding:14px 18px; border-radius:12px; background:rgba(250,204,21,0.14); border:1.5px solid #facc15; color:#fef08a;">✓ Add Column, Evaluate &amp; Write Range</div>
        </div>
      </div>
      <div class="panel3d" style="padding:36px; text-align:center;">
        <div style="font-size:14px; font-weight:900; letter-spacing:1.6px; color:#facc15; margin-bottom:10px;">UP NEXT • EPISODE 7</div>
        <div style="font-size:40px; font-weight:800; margin-bottom:12px;">Excel Automation<br/>in UiPath</div>
        <div style="font-size:18px; color:#a7f3d0;">Format sheets, update cells, search records &amp; automate full Excel workflows.</div>
      </div>
    </div>

  </div>
  <div class="caption-dock"></div>
  <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>

<script>
const $ = id => document.getElementById(id);
const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
function showStage(ids, u, cuts) {
  let active = 0;
  for (let i=0;i<cuts.length;i++) if (u >= cuts[i]) active = i;
  ids.forEach((id, i) => {
    const el = $(id);
    el.style.opacity = i === active ? '1' : '0';
    el.style.transform = i === active ? 'translateY(0px)' : 'translateY(14px)';
  });
}

window.setFrame = (si, tSec, dur, gp) => {
  for (let i=1;i<=9;i++) $('sc'+i).style.opacity='0';
  const u = clamp(tSec / Math.max(0.001, dur));
  $('pfill').style.width = (gp*100).toFixed(2)+'%';
  $('beatBar').style.width = (u*100).toFixed(2)+'%';
  $('sc'+(si+1)).style.opacity = '1';
  const badge = $('topBadge'), chap = $('topChapter');

  if (si === 0) { badge.textContent='EPISODE 6 • DATA TABLES'; badge.className='prov-badge brand'; chap.textContent='Scene 1 • Introduction'; return; }
  if (si === 1) { badge.textContent='ANATOMY • DATA TABLE'; badge.className='prov-badge diag'; chap.textContent='Scene 2 • Understanding Data Tables'; showStage(['s2a','s2b','s2c'], u, [0, 0.34, 0.68]); return; }
  if (si === 2) { badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 3 • Build Data Table'; showStage(['s3a','s3b','s3c','s3d'], u, [0, 0.22, 0.48, 0.76]); return; }
  if (si === 3) { badge.textContent='DATA ROW • PROGRESSIVE'; badge.className='prov-badge diag'; chap.textContent='Scene 4 • Add Data Row'; showStage(['s4a','s4b','s4c'], u, [0, 0.28, 0.62]); return; }
  if (si === 4) { badge.textContent='EXCEL • READ RANGE'; badge.className='prov-badge diag'; chap.textContent='Scene 5 • Read from Excel'; showStage(['s5a','s5b','s5c'], u, [0, 0.32, 0.68]); return; }
  if (si === 5) { badge.textContent='FOR EACH ROW'; badge.className='prov-badge diag'; chap.textContent='Scene 6 • For Each Row'; showStage(['s6a','s6b','s6c'], u, [0, 0.30, 0.72]); return; }
  if (si === 6) { badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 7 • Result Processing'; showStage(['s7a','s7b','s7c','s7d'], u, [0, 0.26, 0.56, 0.80]); return; }
  if (si === 7) { badge.textContent='EXCEL • WRITE RANGE'; badge.className='prov-badge diag'; chap.textContent='Scene 8 • Write Back to Excel'; showStage(['s8a','s8b'], u, [0, 0.45]); return; }
  badge.textContent='RECAP & UP NEXT'; badge.className='prov-badge brand'; chap.textContent='Scene 9 • Recap & Outro';
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, scenes, totalDur, renderFps = 20, outFps = 30 } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));

fs.mkdirSync(path.dirname(outputVideoPath), { recursive: true });
const ff = spawn(ffmpegBin, [
  '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(renderFps), '-i', '-',
  '-vf', `fps=${outFps},format=yuv420p`,
  '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-r', String(outFps),
  '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-an', outputVideoPath,
], { stdio: ['pipe', 'ignore', 'pipe'] });
let ffErr = '';
ff.stderr.on('data', d => { ffErr += d.toString(); if (ffErr.length > 3000) ffErr = ffErr.slice(-3000); });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.setContent(buildHtml(), { waitUntil: 'load' });

for (let i = 0; i < totalFrames; i++) {
  const t = i / renderFps;
  let si = scenes.length - 1;
  for (let k = 0; k < scenes.length; k++) {
    if (t <= scenes[k].end_timestamp) { si = k; break; }
  }
  const sc = scenes[si];
  const tSec = Math.max(0, Math.min(sc.duration, t - sc.start_timestamp));
  await page.evaluate(({ si, tSec, dur, gp }) => window.setFrame(si, tSec, dur, gp),
    { si, tSec, dur: sc.duration, gp: t / Math.max(0.001, totalDur) });
  const buf = await page.screenshot({ type: 'jpeg', quality: 88, fullPage: false });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await browser.close();
const code = await new Promise(r => ff.on('close', r));
if (code !== 0) { console.error(ffErr); process.exit(code || 1); }
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, outputVideoPath }));
