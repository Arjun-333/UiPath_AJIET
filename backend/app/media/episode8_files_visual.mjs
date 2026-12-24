import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 8 — File & Folder Automation Explained
 * Vibe: Soft Sky & Lavender Mist Glass (Light SaaS Theme — 6:4 ratio!)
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
    background: linear-gradient(135deg, #f3f6ff 0%, #ede9fe 52%, #f0f9ff 100%);
    color: #1e1b4b; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255,255,255,0.92); border-bottom: 1.5px solid #c7d2fe;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #312e81; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #4f46e5; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #92400e; background: #fef3c7; border: 1px solid #fcd34d; }
  .prov-badge.diag { color: #3730a3; background: #e0e7ff; border-color: #a5b4fc; }
  .prov-badge.brand { color: #334155; background: #f1f5f9; border-color: #cbd5e1; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #1e1b4b; background: #e0e7ff; border: 1px solid #c7d2fe; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #c7d2fe; background: rgba(255,255,255,0.88);
    box-shadow: 0 18px 42px rgba(49, 46, 129, 0.08);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#4f46e5,#0284c7,#d97706); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(30, 27, 75, 0.96); border: 1px solid #312e81; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #1e1b4b; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #3730a3; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#818cf8,#38bdf8,#fbbf24); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #e0e7ff; border: 1.5px solid #4f46e5; color: #312e81; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #1e1b4b; margin-bottom: 22px; line-height: 1.12; }
  .card { width: 100%; background: #fff; border: 2px solid #c7d2fe; border-radius: 18px; padding: 26px 32px; box-shadow: 0 12px 28px rgba(49,46,129,0.06); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: #1e1b4b; color: #e0e7ff; border: 2px solid #4f46e5; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .fgrid { width: 100%; max-width: 1100px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; }
  .fbox { background: #fff; border: 2px solid #c7d2fe; border-radius: 16px; padding: 24px 20px; text-align: center; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #fff; border: 2.5px solid #fa5a1e; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #1e1b4b; text-align: center; box-shadow: 0 16px 32px rgba(250,90,30,0.16); }
`;

function buildHtml() {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 8 • FILES</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1 -->
    <div class="scene" id="sc1">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.05fr 0.95fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 8</span>
          <div style="font-size:60px;font-weight:800;line-height:1.06;color:#312e81;margin-bottom:16px;">File &amp; <span style="color:#0284c7;">Folder</span><br/>Automation</div>
          <div style="font-size:24px;color:#475569;margin-bottom:26px;">Create, copy, move, rename &amp; organize files automatically.</div>
        </div>
        <div class="fgrid" style="grid-template-columns:1fr 1fr;">
          <div class="fbox"><div style="font-size:40px;">📄</div><div style="font-weight:800;">PDFs/</div><div class="mono" style="font-size:14px;color:#64748b;">Assignment.pdf</div></div>
          <div class="fbox"><div style="font-size:40px;">📊</div><div style="font-weight:800;">Excel/</div><div class="mono" style="font-size:14px;color:#64748b;">Records.xlsx</div></div>
          <div class="fbox"><div style="font-size:40px;">🖼️</div><div style="font-weight:800;">Images/</div><div class="mono" style="font-size:14px;color:#64748b;">Profile.jpg</div></div>
          <div class="fbox"><div style="font-size:40px;">📝</div><div style="font-weight:800;">TextFiles/</div><div class="mono" style="font-size:14px;color:#64748b;">Notes.txt</div></div>
        </div>
      </div>
    </div>

    <!-- S2 + OTTO -->
    <div class="scene" id="sc2">
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • CORE OPERATIONS</span><div class="h2">Automate Everyday File Tasks</div>
        <div class="fgrid"><div class="fbox"><b>Create</b></div><div class="fbox"><b>Copy &amp; Move</b></div><div class="fbox"><b>Rename</b></div><div class="fbox"><b>Delete</b></div></div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • SORT BY EXTENSION</span><div class="h2">IncomingFiles → Organized Folders</div>
          <div class="code" style="max-width:980px;">.pdf → PDFs/  •  .xlsx → Excel/  •  .jpg → Images/  •  .txt → TextFiles/</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">File extensions like <b>.pdf</b> and <b>.xlsx</b> tell UiPath where every file belongs!</div>${otto}</div>
      </div>
    </div>

    <!-- S3 -->
    <div class="scene" id="sc3">
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • CREATE FOLDER</span><div class="h2">Build <span class="mono" style="color:#4f46e5;">OrganizedFiles</span> Directory</div>
        <div class="code" style="max-width:940px;">Activity: Create Folder<br/>Path: <span style="color:#7dd3fc;">"OrganizedFiles"</span></div>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • CREATE & WRITE FILE</span><div class="h2">Create <span class="mono" style="color:#0284c7;">Welcome.txt</span> &amp; Write Text</div>
        <div class="code" style="max-width:980px;">Write Text File → Welcome.txt<br/>Text: <span style="color:#fde047;">"Welcome to UiPath File Automation!"</span></div>
      </div>
    </div>

    <!-- S4 -->
    <div class="scene" id="sc4">
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • COPY FILE</span><div class="h2">Copy Keeps Original File Intact ✓</div>
        <div class="card" style="font-size:23px;font-weight:700;max-width:1020px;">Source: <b>Report.txt</b> → Copy Created in Destination (Original Stays!)</div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • MOVE FILE</span><div class="h2">Move Transfers File to New Location</div>
        <div class="card" style="font-size:23px;font-weight:700;max-width:1020px;border-color:#0284c7;">Source: <b>Report.txt</b> → Transferred to Destination (Removed from Old Folder!)</div>
      </div>
    </div>

    <!-- S5 + OTTO -->
    <div class="scene" id="sc5">
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • RENAME FILE</span><div class="h2">Clean Up Filenames Automatically</div>
        <div class="code" style="max-width:940px;">Document123.txt → <span style="color:#7dd3fc;">StudentReport.txt</span> ✓</div>
      </div>
      <div class="stage" id="s5b">
        <div class="stage-inner" id="s5b_in">
          <span class="tag">STAGE 2 • DELETE FILE</span><div class="h2">Remove Temporary Files Safely</div>
          <div class="card" style="max-width:900px;border-color:#ef4444;background:#fef2f2;color:#7f1d1d;font-size:23px;font-weight:800;">⚠ Always verify the path — Delete File can be permanent!</div>
        </div>
        <div class="otto-dock" id="s5b_otto"><div class="bubble">Test <b>Delete File</b> on sample files first so nothing important is lost!</div>${otto}</div>
      </div>
    </div>

    <!-- S6 -->
    <div class="scene" id="sc6">
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • DIRECTORY EXISTS</span><div class="h2">Check Before Creating <span class="mono" style="color:#4f46e5;">MonthlyReports</span></div>
        <div class="code" style="max-width:980px;">folderExists = Directory Exists ("MonthlyReports") → <span style="color:#fde047;">Boolean</span></div>
      </div>
      <div class="stage" id="s6b"><span class="tag">STAGE 2 • CONDITIONAL CREATE</span><div class="h2">If Not folderExists → Create Folder</div>
        <div class="card" style="max-width:1000px;font-size:23px;font-weight:700;">Prevents duplicate-folder errors and keeps workflows reliable.</div>
      </div>
    </div>

    <!-- S7 -->
    <div class="scene" id="sc7">
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • FOR EACH FILE IN FOLDER</span><div class="h2">Process 50+ Files with One Loop</div>
        <div class="code" style="max-width:980px;">For Each File in Folder ("IncomingFiles")<br/>&nbsp;&nbsp;↳ Inspect Name, Path &amp; Extension</div>
      </div>
      <div class="stage" id="s7b"><span class="tag">STAGE 2 • ROUTE AUTOMATICALLY</span><div class="h2">If PDF → Move to PDFs Folder</div>
        <div class="fgrid"><div class="fbox" style="border-color:#4f46e5;">📄 PDFs</div><div class="fbox" style="border-color:#10b981;">📊 Excel</div><div class="fbox" style="border-color:#d97706;">🖼️ Images</div><div class="fbox" style="border-color:#0284c7;">📝 TextFiles</div></div>
      </div>
    </div>

    <!-- S8 + OTTO -->
    <div class="scene" id="sc8">
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • EXTENSION + SWITCH</span><div class="h2">Get Extension with <span class="mono" style="color:#4f46e5;">Path.GetExtension</span></div>
        <div class="code" style="max-width:1000px;">fileExtension = Path.GetExtension(CurrentFile.FullName)<br/>Switch (fileExtension): .pdf | .xlsx | .jpg | .txt | Default → Others</div>
      </div>
      <div class="stage" id="s8b">
        <div class="stage-inner" id="s8b_in">
          <span class="tag">STAGE 2 • ORGANIZED ✓</span><div class="h2">IncomingFiles Empty • All Sorted Cleanly!</div>
          <div class="fgrid" style="max-width:1020px;">
            <div class="fbox" style="background:#e0e7ff;"><b>PDFs/</b><br/>Assignment.pdf</div>
            <div class="fbox" style="background:#dcfce7;"><b>Excel/</b><br/>Records.xlsx</div>
            <div class="fbox" style="background:#fef3c7;"><b>Images/</b><br/>Profile.jpg</div>
            <div class="fbox" style="background:#e0f2fe;"><b>TextFiles/</b><br/>Notes.txt</div>
          </div>
        </div>
        <div class="otto-dock" id="s8b_otto"><div class="bubble"><b>Switch</b> routes every file extension neatly into its own folder!</div>${otto}</div>
      </div>
    </div>

    <!-- S9 -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">EPISODE 8 COMPLETE ✓</span>
          <div class="h2">File &amp; Folder Automation Mastered!</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 20px;">✓ Create, Copy, Move, Rename &amp; Delete</div>
            <div class="card" style="padding:16px 20px;">✓ Directory Exists + Safe Folder Checks</div>
            <div class="card" style="padding:16px 20px;">✓ For Each File in Folder + Switch Organizer</div>
          </div>
        </div>
        <div class="card" style="text-align:center;padding:34px;border-color:#4f46e5;">
          <div style="font-size:14px;font-weight:900;color:#4f46e5;letter-spacing:1.4px;margin-bottom:8px;">UP NEXT • EPISODE 9</div>
          <div style="font-size:38px;font-weight:800;margin-bottom:10px;">PDF Automation<br/>in UiPath</div>
          <div style="font-size:18px;color:#475569;">Extract text, read documents &amp; process PDFs automatically.</div>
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
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['EPISODE 8 • FILES', 'brand', 'Scene 1 • Introduction'],
    ['FILES • OVERVIEW', 'diag', 'Scene 2 • File & Folder Automation'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 3 • Create Files & Folders'],
    ['FILES • COPY & MOVE', 'diag', 'Scene 4 • Copy & Move Files'],
    ['FILES • RENAME & DELETE', '', 'Scene 5 • Rename & Delete'],
    ['FOLDERS • SAFETY', 'diag', 'Scene 6 • Working with Folders'],
    ['LOOP • FOR EACH FILE', 'diag', 'Scene 7 • For Each File in Folder'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 8 • File Organizer Demo'],
    ['RECAP & UP NEXT', 'brand', 'Scene 9 • Recap & Outro'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.48]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.48) / 0.52)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.50]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.50]);
  if (si === 4) { showStage(['s5a','s5b'], u, [0, 0.50]); applyOttoCameo('s5b_otto', 's5b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 5) showStage(['s6a','s6b'], u, [0, 0.52]);
  if (si === 6) showStage(['s7a','s7b'], u, [0, 0.54]);
  if (si === 7) { showStage(['s8a','s8b'], u, [0, 0.58]); applyOttoCameo('s8b_otto', 's8b_in', clamp((u - 0.58) / 0.42)); }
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
