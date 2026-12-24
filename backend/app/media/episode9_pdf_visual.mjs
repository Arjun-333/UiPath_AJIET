import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 9 — PDF Automation Explained
 * Vibe: Warm Coral & Soft Rose Paper (Light Theme — 6:4 ratio!)
 * Features cinematic Ken Burns AI-generated office/scanner environments
 * (Scenes 1 & 5) with waving Otto mascot interacting + dynamic center-by-default layout.
 */
function imgDataUrl(filePath) {
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:image/jpeg;base64,${b64}`;
}

function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="210" height="256" style="overflow:visible;filter:drop-shadow(0 16px 26px rgba(15,23,42,0.18));flex-shrink:0;">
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
    background: linear-gradient(135deg, #fff7f5 0%, #fcefe9 55%, #fff9f7 100%);
    color: #27191a; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255,252,250,0.96); border-bottom: 1.5px solid #f0cfc7;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #9a3412; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #e11d48; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #9a3412; background: #ffedd5; border: 1px solid #fdba74; }
  .prov-badge.diag { color: #9f1239; background: #ffe4e6; border-color: #fda4af; }
  .prov-badge.env { color: #0f766e; background: #ccfbf1; border-color: #5eead4; }
  .prov-badge.brand { color: #3f2b2d; background: #f8e9e4; border-color: #e6c6bc; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #27191a; background: #f6e1d9; border: 1px solid #e6c6bc; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #ecc9bf; background: #fffdfb;
    box-shadow: 0 18px 42px rgba(124, 45, 18, 0.08);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#e11d48,#f97316); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; overflow: hidden; }
  .env-bg { position: absolute; inset: -3%; width: 106%; height: 106%; object-fit: cover; will-change: transform; }
  .env-scrim { position: absolute; inset: 0; background: linear-gradient(120deg, rgba(255,249,246,0.88) 0%, rgba(255,249,246,0.72) 55%, rgba(255,249,246,0.45) 100%); }
  .env-scrim-dark { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(28,17,18,0.52) 0%, rgba(28,17,18,0.68) 100%); }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; z-index: 10; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(45, 22, 24, 0.96); border: 1px solid #9f1239; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #2d1618; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #5a2b30; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#fb7185,#f97316); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #ffe4e6; border: 1.5px solid #e11d48; color: #9f1239; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #27191a; margin-bottom: 22px; line-height: 1.12; }
  .card { width: 100%; background: rgba(255,255,255,0.94); border: 2px solid #ecc9bf; border-radius: 18px; padding: 26px 32px; box-shadow: 0 14px 30px rgba(124,45,18,0.08); backdrop-filter: blur(8px); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: #2d1618; color: #ffe4e6; border: 2px solid #e11d48; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .pgrid { width: 100%; max-width: 1100px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
  .xl { width: 100%; border-collapse: collapse; font-size: 19px; background: #fff; border-radius: 14px; overflow: hidden; border: 2px solid #be123c; }
  .xl th { background: #9f1239; color: #fff; padding: 14px 20px; text-align: left; font-size: 16px; }
  .xl td { padding: 14px 20px; border-bottom: 1px solid #f1dfe0; font-weight: 600; color: #27191a; text-align: left; }
  .pill { padding: 5px 14px; border-radius: 999px; background: #ffe4e6; color: #9f1239; font-weight: 800; font-size: 14px; }
  .okpill { padding: 5px 14px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 800; font-size: 14px; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #fff; border: 2.5px solid #e11d48; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #27191a; text-align: center; box-shadow: 0 16px 32px rgba(225,29,72,0.18); }
`;

function buildHtml(heroSrc, ocrSrc) {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 9 • PDF</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1: AI Real-World Office Environment + Ken Burns -->
    <div class="scene" id="sc1">
      <img class="env-bg" id="s1_bg" src="${heroSrc}" alt="" />
      <div class="env-scrim"></div>
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 9</span>
          <div style="font-size:62px;font-weight:800;line-height:1.06;color:#27191a;margin-bottom:16px;">PDF <span style="color:#e11d48;">Automation</span><br/>Explained</div>
          <div style="font-size:24px;color:#573c3d;margin-bottom:26px;">Extract text, run OCR &amp; process hundreds of documents automatically.</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span class="pill">Read PDF Text</span><span class="pill">OCR</span><span class="pill">Regex</span><span class="pill">Batch Processing</span>
          </div>
        </div>
        <div class="card" style="padding:24px;border-color:#fda4af;">
          <div style="font-weight:800;color:#9f1239;margin-bottom:12px;">📄 StudentReport.pdf</div>
          <div class="mono" style="font-size:17px;line-height:1.7;color:#3f2b2d;">
            Student Name: <b>Alex</b><br/>
            Department: Computer Science<br/>
            Marks: <b>85</b><br/>
            Result: <span class="okpill">Pass ✓</span>
          </div>
        </div>
      </div>
    </div>

    <!-- S2 + OTTO -->
    <div class="scene" id="sc2">
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • REAL-WORLD INVOICES</span><div class="h2">Stop Copying PDF Data by Hand</div>
        <div class="pgrid">
          <div class="card"><b>Invoice Number</b><div class="mono" style="color:#9f1239;margin-top:6px;">INV-2026-0418</div></div>
          <div class="card"><b>Customer Name</b><div class="mono" style="color:#9f1239;margin-top:6px;">Apex Solutions</div></div>
          <div class="card"><b>Invoice Date</b><div class="mono" style="color:#9f1239;margin-top:6px;">24 Dec 2026</div></div>
          <div class="card"><b>Total Amount</b><div class="mono" style="color:#9f1239;margin-top:6px;">₹ 24,500</div></div>
        </div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • TWO PDF TYPES</span><div class="h2">How the PDF Was Created Matters</div>
          <div class="code" style="max-width:980px;">Text-Based PDF → Direct Extraction (Read PDF Text)<br/>Scanned PDF    → Image Recognition (Read PDF With OCR)</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">Check if you can <b>highlight text</b> with your mouse — that tells you which activity to use!</div>${otto}</div>
      </div>
    </div>

    <!-- S3 -->
    <div class="scene" id="sc3">
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • TEXT-BASED PDF</span><div class="h2">Digital Text = Instant Extraction ✓</div>
        <div class="card" style="max-width:1020px;font-size:23px;font-weight:700;">Exported from Word or Google Docs → Text is selectable &amp; extracted cleanly with <b>Read PDF Text</b>.</div>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • SCANNED PDF &amp; OCR</span><div class="h2">Printed &amp; Scanned = Use <span style="color:#e11d48;">OCR</span></div>
        <div class="code" style="max-width:1000px;">OCR = Optical Character Recognition<br/>Image Pixels → Pattern Analysis → Recognized Text String</div>
      </div>
    </div>

    <!-- S4 -->
    <div class="scene" id="sc4">
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • READ PDF TEXT</span><div class="h2">Install <span class="mono" style="color:#e11d48;">UiPath.PDF.Activities</span></div>
        <div class="code" style="max-width:980px;">FileName: <span style="color:#fde047;">"StudentReport.pdf"</span><br/>Output:   <span style="color:#86efac;">extractedText</span> (String)</div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • MESSAGE BOX OUTPUT ✓</span><div class="h2">Extracted Straight Into a Variable</div>
        <div class="card" style="max-width:960px;text-align:left;font-size:21px;line-height:1.7;">
          <b>Message Box (extractedText):</b><br/>
          <span class="mono" style="color:#9f1239;">Student Name: Alex | Department: Computer Science | Marks: 85 | Result: Pass</span>
        </div>
      </div>
    </div>

    <!-- S5: AI Real-World OCR Scanner Environment + Animated Scan Line + Otto -->
    <div class="scene" id="sc5">
      <img class="env-bg" id="s5_bg" src="${ocrSrc}" alt="" />
      <div class="env-scrim-dark"></div>
      <div id="scanBeam" style="position:absolute;left:0;right:0;height:6px;background:linear-gradient(90deg,transparent,#22d3ee,#fbbf24,transparent);box-shadow:0 0 28px #22d3ee;z-index:5;top:20%;"></div>
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • READ PDF WITH OCR</span><div class="h2" style="color:#fff;">Scanning Image-Based Documents</div>
        <div class="code" style="max-width:980px;">Activity: <span style="color:#7dd3fc;">Read PDF With OCR</span><br/>Engine: Available OCR Provider • Output: <span style="color:#fde047;">extractedText</span></div>
      </div>
      <div class="stage" id="s5b">
        <div class="stage-inner" id="s5b_in">
          <span class="tag">STAGE 2 • ACCURACY CHECK</span><div class="h2" style="color:#fff;">Always Validate OCR Results</div>
          <div class="card" style="max-width:920px;font-size:22px;font-weight:700;color:#27191a;">Resolution, tilt, lighting &amp; handwriting affect accuracy — validate critical values before downstream use!</div>
        </div>
        <div class="otto-dock" id="s5b_otto"><div class="bubble">Higher scan resolution gives OCR <b>much cleaner text</b> to recognize!</div>${otto}</div>
      </div>
    </div>

    <!-- S6 -->
    <div class="scene" id="sc6">
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • SPLIT & PARSE</span><div class="h2">Turn Raw Text Into Structured Fields</div>
        <div class="code" style="max-width:1020px;">lines = extractedText.Split(Environment.NewLine)<br/>"Student Name: Alex" → <span style="color:#86efac;">"Alex"</span> | "Marks: 85" → <span style="color:#fde047;">85</span></div>
      </div>
      <div class="stage" id="s6b"><span class="tag">STAGE 2 • REGEX & DISTINCTION</span><div class="h2">Text Extraction ≠ Information Extraction</div>
        <div class="pgrid" style="max-width:1040px;">
          <div class="card"><b>Text Extraction</b><div style="margin-top:8px;color:#573c3d;">Gives you the full raw text inside the document.</div></div>
          <div class="card" style="border-color:#e11d48;"><b>Information Extraction</b><div style="margin-top:8px;color:#573c3d;">Pinpoints exact values using String methods or <b>Regex</b>.</div></div>
        </div>
      </div>
    </div>

    <!-- S7 -->
    <div class="scene" id="sc7">
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • BATCH FOLDER LOOP</span><div class="h2">Process Hundreds of PDFs Automatically</div>
        <div class="code" style="max-width:1020px;">For Each File in Folder ("StudentReports")<br/>&nbsp;&nbsp;↳ Read PDF Text → Write Text File (.txt)</div>
      </div>
      <div class="stage" id="s7b"><span class="tag">STAGE 2 • BATCH COMPLETE ✓</span><div class="h2">Every Report Extracted &amp; Saved</div>
        <table class="xl" style="max-width:980px;"><thead><tr><th>Input PDF</th><th>Action</th><th>Output Text</th></tr></thead><tbody>
          <tr><td>StudentReport1.pdf</td><td>Read PDF Text</td><td class="mono">StudentReport1.txt ✓</td></tr>
          <tr><td>StudentReport2.pdf</td><td>Read PDF Text</td><td class="mono">StudentReport2.txt ✓</td></tr>
          <tr><td>StudentReport3.pdf</td><td>Read PDF Text</td><td class="mono">StudentReport3.txt ✓</td></tr>
        </tbody></table>
      </div>
    </div>

    <!-- S8 + OTTO -->
    <div class="scene" id="sc8">
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • END-TO-END PIPELINE</span><div class="h2">PDFs → DataTable → Excel Summary</div>
        <div class="code" style="max-width:1080px;">For Each File → Read PDF Text → Extract Fields<br/>→ Add Data Row → Use Excel File → Write Range ("StudentSummary.xlsx")</div>
      </div>
      <div class="stage" id="s8b">
        <div class="stage-inner" id="s8b_in">
          <span class="tag">STAGE 2 • STUDENTSUMMARY.XLSX ✓</span><div class="h2">All Reports Summarized Automatically</div>
          <table class="xl" style="max-width:1040px;"><thead><tr><th>FileName</th><th>StudentName</th><th>Dept</th><th>Marks</th><th>Result</th></tr></thead><tbody>
            <tr><td>Report1.pdf</td><td>Alex</td><td>CS</td><td class="mono">85</td><td><span class="okpill">Pass ✓</span></td></tr>
            <tr><td>Report2.pdf</td><td>Rahul</td><td>IS</td><td class="mono">72</td><td><span class="okpill">Pass ✓</span></td></tr>
            <tr><td>Report3.pdf</td><td>Priya</td><td>EC</td><td class="mono">38</td><td><span class="pill">Fail</span></td></tr>
          </tbody></table>
        </div>
        <div class="otto-dock" id="s8b_otto"><div class="bubble">You just combined <b>Loops, Files, PDFs, DataTables &amp; Excel</b> in one workflow!</div>${otto}</div>
      </div>
    </div>

    <!-- S9 -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">EPISODE 9 COMPLETE ✓</span>
          <div class="h2">PDF Automation Mastered!</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 22px;">✓ Text-Based PDFs vs Scanned OCR</div>
            <div class="card" style="padding:16px 22px;">✓ String Parsing &amp; Regex Extraction</div>
            <div class="card" style="padding:16px 22px;">✓ Batch PDFs → StudentSummary.xlsx</div>
          </div>
        </div>
        <div class="card" style="text-align:center;padding:34px;border-color:#e11d48;">
          <div style="font-size:14px;font-weight:900;color:#e11d48;letter-spacing:1.4px;margin-bottom:8px;">UP NEXT • EPISODE 10</div>
          <div style="font-size:38px;font-weight:800;margin-bottom:10px;">Email Automation<br/>in UiPath</div>
          <div style="font-size:18px;color:#573c3d;">Send, receive, filter &amp; save email attachments automatically.</div>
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
  // Ken Burns cinematic motion on AI environment scenes
  if (si === 0) $('s1_bg').style.transform = \`scale(\${(1.0 + u * 0.08).toFixed(4)}) translateX(\${(-u * 18).toFixed(1)}px)\`;
  if (si === 4) {
    $('s5_bg').style.transform = \`scale(\${(1.04 - u * 0.06).toFixed(4)}) translateY(\${(-12 + u * 24).toFixed(1)}px)\`;
    $('scanBeam').style.top = (15 + ((tSec * 22) % 70)).toFixed(1) + '%';
  }
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['AI-ENHANCED ENVIRONMENT • EPISODE 9', 'env', 'Scene 1 • Introduction'],
    ['PDF • OVERVIEW', 'diag', 'Scene 2 • Understanding PDFs'],
    ['PDF • TEXT VS OCR', 'diag', 'Scene 3 • Text-Based vs Scanned'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 4 • Read PDF Text'],
    ['AI-ENHANCED OCR ENVIRONMENT', 'env', 'Scene 5 • Extract Text with OCR'],
    ['PDF • PARSING & REGEX', 'diag', 'Scene 6 • Processing Extracted Text'],
    ['BATCH • MULTIPLE PDFS', 'diag', 'Scene 7 • Multiple PDF Files'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 8 • Practical PDF Workflow'],
    ['RECAP & UP NEXT', 'brand', 'Scene 9 • Recap & Conclusion'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.50]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.48]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.55]);
  if (si === 4) { showStage(['s5a','s5b'], u, [0, 0.52]); applyOttoCameo('s5b_otto', 's5b_in', clamp((u - 0.52) / 0.48)); }
  if (si === 5) showStage(['s6a','s6b'], u, [0, 0.55]);
  if (si === 6) showStage(['s7a','s7b'], u, [0, 0.55]);
  if (si === 7) { showStage(['s8a','s8b'], u, [0, 0.54]); applyOttoCameo('s8b_otto', 's8b_in', clamp((u - 0.54) / 0.46)); }
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, scenes, totalDur, renderFps = 20, outFps = 30, assetsDir } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));

const heroSrc = imgDataUrl(path.join(assetsDir, 'ep9_hero_office.jpg'));
const ocrSrc = imgDataUrl(path.join(assetsDir, 'ep9_ocr_scanner.jpg'));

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
await page.setContent(buildHtml(heroSrc, ocrSrc), { waitUntil: 'load' });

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
