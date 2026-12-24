import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 7 — Excel Automation Explained
 * Vibe: Warm Editorial Cream & Forest Sage (Light Theme — 6:4 ratio!)
 * Includes cheerful waving Otto mascot explaining key tips in speech bubbles.
 * Strict rules: .scene stays position:absolute;inset:0; zero boomerang wobble;
 * forward progressive stages (A->B->C); dead-center balanced layouts.
 */
function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="210" height="256" style="overflow:visible;filter:drop-shadow(0 16px 26px rgba(15,23,42,0.16));flex-shrink:0;">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#dce7f5"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8347"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#d93f0b"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="100%" stop-color="#05080f"/></linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    </defs>
    <rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <g transform="translate(96,240)"><ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/><rect x="-34" y="18" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><circle cx="-16" cy="92" r="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g>
    <g class="ottoWave" transform="translate(264,240)"><ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/><g transform="translate(16,18) rotate(-125)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <path d="M104 226 C104 206,256 206,256 226 L248 338 C246 356,114 356,112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
    <path d="M128 214 L232 214 L216 334 C214 344,146 344,144 334 Z" fill="url(#os)"/>
    <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
    <text x="180" y="286" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="30" fill="#fff">Ui</text>
    <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    <g transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#os)"/>
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#vg)" stroke="#334155" stroke-width="2"/>
      <path d="M-42 6 Q-24 -22 -6 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/>
      <path d="M6 6 Q24 -22 42 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/>
      <path d="M-18 52 Q0 70 18 52 Z" fill="#1e293b"/>
    </g>
  </svg>`;
}

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: linear-gradient(135deg, #fbf7ef 0%, #f4ede0 60%, #faf6ee 100%);
    color: #1f2937; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255,253,248,0.96); border-bottom: 1.5px solid #e2d8c5;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #14532d; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #ea580c; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #9a3412; background: #ffedd5; border: 1px solid #fdba74; }
  .prov-badge.diag { color: #14532d; background: #dcfce7; border-color: #86efac; }
  .prov-badge.brand { color: #374151; background: #f3ede2; border-color: #d6cbb5; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #1f2937; background: #e9e0cf; border: 1px solid #d6cbb5; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #dfd4bf; background: #fffdf8;
    box-shadow: 0 18px 42px rgba(68, 49, 25, 0.08);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#15803d,#ea580c); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(20, 42, 30, 0.96); border: 1px solid #14532d; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #142a1e; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #294d38; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#22c55e,#ea580c); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #dcfce7; border: 1.5px solid #15803d; color: #14532d; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #1f2937; margin-bottom: 22px; line-height: 1.12; }
  .card { width: 100%; background: #ffffff; border: 2px solid #d6cbb5; border-radius: 18px; padding: 28px 34px; box-shadow: 0 14px 30px rgba(68,49,25,0.06); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: #142a1e; color: #dcfce7; border: 2px solid #15803d; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .xl { width: 100%; border-collapse: collapse; font-size: 19px; background: #fff; border-radius: 14px; overflow: hidden; border: 2px solid #15803d; }
  .xl th { background: #14532d; color: #fff; padding: 14px 20px; text-align: left; font-size: 16px; }
  .xl td { padding: 14px 20px; border-bottom: 1px solid #e5e7eb; font-weight: 600; color: #1f2937; text-align: left; }
  .pass { padding: 4px 12px; border-radius: 999px; background: #dcfce7; color: #14532d; font-weight: 800; font-size: 14px; }
  .fail { padding: 4px 12px; border-radius: 999px; background: #fee2e2; color: #991b1b; font-weight: 800; font-size: 14px; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #fff; border: 2.5px solid #ea580c; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #1f2937; text-align: center; box-shadow: 0 16px 32px rgba(234,88,12,0.16); }
`;

function buildHtml() {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 7 • EXCEL</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1 -->
    <div class="scene" id="sc1">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.05fr 0.95fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 7</span>
          <div style="font-size:62px;font-weight:800;line-height:1.06;color:#14532d;margin-bottom:16px;">Excel <span style="color:#ea580c;">Automation</span><br/>Explained</div>
          <div style="font-size:24px;color:#4b5563;margin-bottom:26px;">Read, write, append &amp; update spreadsheets automatically.</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span class="pass">Read Range</span><span class="pass">Write Range</span><span class="pass">Append Range</span><span class="pass">Write Cell</span>
          </div>
        </div>
        <div class="card" style="padding:20px;">
          <div style="font-weight:800;color:#14532d;margin-bottom:10px;">📊 StudentRecords.xlsx</div>
          <table class="xl"><thead><tr><th>StudentName</th><th>Marks</th><th>Result</th></tr></thead><tbody>
            <tr><td>Alex</td><td class="mono">85</td><td><span class="pass">Pass ✓</span></td></tr>
            <tr><td>Rahul</td><td class="mono">72</td><td><span class="pass">Pass ✓</span></td></tr>
            <tr><td>Priya</td><td class="mono">38</td><td><span class="fail">Fail ✗</span></td></tr>
          </tbody></table>
        </div>
      </div>
    </div>

    <!-- S2 + OTTO -->
    <div class="scene" id="sc2">
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • PACKAGE SETUP</span><div class="h2">Install <span class="mono" style="color:#15803d;">UiPath.Excel.Activities</span></div>
        <div class="card" style="max-width:1040px;font-size:23px;font-weight:700;">Manage Packages → Official → Search <b>UiPath.Excel.Activities</b> → Install ✓</div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • WORKBOOK SCOPE</span><div class="h2">Use Excel File = Opening the Workbook</div>
          <div class="code" style="max-width:980px;">Use Excel File ("StudentRecords.xlsx")<br/>&nbsp;&nbsp;↳ Read Range • Write Range • Append Range • Write Cell</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">Think of <b>Use Excel File</b> like opening your Excel book on your desk!</div>${otto}</div>
      </div>
    </div>

    <!-- S3 -->
    <div class="scene" id="sc3">
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • WORKBOOK</span><div class="h2">Create <span class="mono" style="color:#15803d;">StudentRecords.xlsx</span></div>
        <table class="xl" style="max-width:1060px;"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
        </tbody></table>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • CONFIGURE SCOPE</span><div class="h2">Point <span class="mono" style="color:#ea580c;">Use Excel File</span> to Your Workbook</div>
        <div class="code" style="max-width:980px;">Workbook Path: <span style="color:#fde047;">"StudentRecords.xlsx"</span><br/>Reference Name: <span style="color:#86efac;">Excel</span> (shared inside scope)</div>
      </div>
    </div>

    <!-- S4 -->
    <div class="scene" id="sc4">
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • READ RANGE</span><div class="h2">Load Worksheet into <span class="mono" style="color:#15803d;">studentTable</span></div>
        <div class="code" style="max-width:1020px;">Range: <span style="color:#86efac;">Excel.Sheet("Sheet1")</span> • Has Headers: <span style="color:#fde047;">TRUE ✓</span><br/>Save To: <span style="color:#fde047;">studentTable</span> (System.Data.DataTable)</div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • IN MEMORY</span><div class="h2">Ready for Loops, Assign &amp; If Conditions ✓</div>
        <table class="xl" style="max-width:1060px;"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
          <tr style="background:#f0fdf4;"><td>Alex</td><td class="mono">85</td><td>Computer Science</td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>Information Science</td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td>Electronics &amp; Comm.</td></tr>
        </tbody></table>
      </div>
    </div>

    <!-- S5 -->
    <div class="scene" id="sc5">
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • PREPARE DATA</span><div class="h2">Build Result DataTable for Export</div>
        <table class="xl" style="max-width:1020px;"><thead><tr><th>StudentName</th><th>Marks</th><th>Result</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td><span class="pass">Pass</span></td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td><span class="pass">Pass</span></td></tr>
          <tr><td>Priya</td><td class="mono">38</td><td><span class="fail">Fail</span></td></tr>
        </tbody></table>
      </div>
      <div class="stage" id="s5b"><span class="tag">STAGE 2 • WRITE RANGE</span><div class="h2">Export DataTable Starting at Cell <span class="mono" style="color:#ea580c;">A1</span></div>
        <div class="code" style="max-width:980px;">Write Range • Destination: <span style="color:#fde047;">Sheet1!A1</span><br/>Source: <span style="color:#86efac;">studentTable</span> • Include Headers: <span style="color:#86efac;">TRUE ✓</span></div>
      </div>
    </div>

    <!-- S6 + OTTO -->
    <div class="scene" id="sc6">
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • NEW RECORDS</span><div class="h2">Add Sneha &amp; Kiran Without Deleting Old Rows</div>
        <div class="code" style="max-width:920px;">New Rows:<br/>• Sneha, 91, Computer Science<br/>• Kiran, 78, Information Science</div>
      </div>
      <div class="stage" id="s6b">
        <div class="stage-inner" id="s6b_in">
          <span class="tag">STAGE 2 • APPEND RANGE</span><div class="h2">Existing Rows Preserved • New Rows Appended ✓</div>
          <table class="xl" style="max-width:1020px;"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th></tr></thead><tbody>
            <tr><td>Alex</td><td class="mono">85</td><td>CS</td></tr>
            <tr><td>Rahul</td><td class="mono">72</td><td>IS</td></tr>
            <tr><td>Priya</td><td class="mono">38</td><td>EC</td></tr>
            <tr style="background:#fef3c7;"><td><b>Sneha (APPENDED)</b></td><td class="mono">91</td><td>CS</td></tr>
            <tr style="background:#fef3c7;"><td><b>Kiran (APPENDED)</b></td><td class="mono">78</td><td>IS</td></tr>
          </tbody></table>
        </div>
        <div class="otto-dock" id="s6b_otto"><div class="bubble">Use <b>Append Range</b> so you never overwrite existing data!</div>${otto}</div>
      </div>
    </div>

    <!-- S7 -->
    <div class="scene" id="sc7">
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • WRITE CELL</span><div class="h2">Fix Single Cell <span class="mono" style="color:#ea580c;">B2</span>: 85 → 90</div>
        <table class="xl" style="max-width:960px;"><thead><tr><th>A</th><th style="background:#ea580c;">B (Marks)</th><th>C</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono" style="background:#ffedd5;font-size:26px;font-weight:900;color:#9a3412;">85 → 90 ✓</td><td>CS</td></tr>
        </tbody></table>
      </div>
      <div class="stage" id="s7b"><span class="tag">STAGE 2 • READ CELL</span><div class="h2">Retrieve One Value Without Loading Whole Sheet</div>
        <div class="code" style="max-width:960px;">Read Cell: <span style="color:#fde047;">Sheet1!B2</span> → Variable: <span style="color:#86efac;">updatedMarks (90)</span></div>
      </div>
    </div>

    <!-- S8 -->
    <div class="scene" id="sc8">
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • WORKFLOW PIPELINE</span><div class="h2">Student Records Automation</div>
        <div class="code" style="max-width:1080px;">Use Excel File → Read Range → Add Column "Result"<br/>→ For Each Row → If Marks &gt;= 40 ("Pass" / "Fail") → Write Range</div>
      </div>
      <div class="stage" id="s8b"><span class="tag">STAGE 2 • FINAL OUTPUT ✓</span><div class="h2">Updated Workbook Ready Automatically</div>
        <table class="xl" style="max-width:1060px;"><thead><tr><th>StudentName</th><th>Marks</th><th>Department</th><th>Result</th></tr></thead><tbody>
          <tr><td>Alex</td><td class="mono">85</td><td>CS</td><td><span class="pass">Pass ✓</span></td></tr>
          <tr><td>Rahul</td><td class="mono">72</td><td>IS</td><td><span class="pass">Pass ✓</span></td></tr>
          <tr style="background:#fef2f2;"><td>Priya</td><td class="mono">38</td><td>EC</td><td><span class="fail">Fail ✗</span></td></tr>
        </tbody></table>
      </div>
    </div>

    <!-- S9 + OTTO -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">BEST PRACTICES &amp; RECAP</span>
          <div class="h2">Excel Automation Mastered ✓</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 20px;">✓ Use Excel File, Read Range &amp; Write Range</div>
            <div class="card" style="padding:16px 20px;">✓ Append Range preserves existing records</div>
            <div class="card" style="padding:16px 20px;">✓ Read Cell &amp; Write Cell for single edits</div>
          </div>
          <div style="margin-top:20px;font-size:19px;font-weight:800;color:#ea580c;">Up Next • Episode 8: File &amp; Folder Automation →</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div class="bubble" style="margin-bottom:14px;">Always test on a <b>copy of your Excel file</b> first!</div>
          ${otto}
        </div>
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
  ids.forEach((id, i) => { $(id).style.opacity = i === active ? '1' : '0'; });
}
function smoothstep(x) { x = clamp(x); return x * x * (3 - 2 * x); }
function applyOttoCameo(dockId, innerId, uStage, shiftPx = 195, scaleTo = 0.86) {
  const dock = $(dockId), inner = $(innerId);
  if (!dock || !inner) return;
  const inW = smoothstep((uStage - 0.14) / 0.10);
  const outW = 1 - smoothstep((uStage - 0.78) / 0.10);
  const p = clamp(Math.min(inW, outW));
  inner.style.transform = \`translateX(\${(-shiftPx * p).toFixed(1)}px) scale(\${(1 - (1 - scaleTo) * p).toFixed(4)})\`;
  dock.style.opacity = p.toFixed(3);
  dock.style.transform = \`translateX(\${(120 * (1 - p)).toFixed(1)}px)\`;
}
window.setFrame = (si, tSec, dur, gp) => {
  for (let i=1;i<=9;i++) $('sc'+i).style.opacity='0';
  const u = clamp(tSec / Math.max(0.001, dur));
  $('pfill').style.width = (gp*100).toFixed(2)+'%';
  $('beatBar').style.width = (u*100).toFixed(2)+'%';
  $('sc'+(si+1)).style.opacity = '1';
  // Cheerful gentle Otto wave on cameo scenes
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['EPISODE 7 • EXCEL', 'brand', 'Scene 1 • Introduction'],
    ['EXCEL • SCOPE', 'diag', 'Scene 2 • Excel Automation'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 3 • Use Excel File'],
    ['EXCEL • READ RANGE', 'diag', 'Scene 4 • Read Range'],
    ['EXCEL • WRITE RANGE', 'diag', 'Scene 5 • Write Range'],
    ['EXCEL • APPEND RANGE', 'diag', 'Scene 6 • Append Range'],
    ['EXCEL • CELL OPS', 'diag', 'Scene 7 • Read & Write Cell'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 8 • Student Records Demo'],
    ['RECAP & UP NEXT', 'brand', 'Scene 9 • Tips & Recap'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.50]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.55]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.55]);
  if (si === 4) showStage(['s5a','s5b'], u, [0, 0.50]);
  if (si === 5) { showStage(['s6a','s6b'], u, [0, 0.45]); applyOttoCameo('s6b_otto', 's6b_in', clamp((u - 0.45) / 0.55)); }
  if (si === 6) showStage(['s7a','s7b'], u, [0, 0.58]);
  if (si === 7) showStage(['s8a','s8b'], u, [0, 0.58]);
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
