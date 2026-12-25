import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 12 — UiPath Orchestrator & Robot Explained (Series Finale!)
 * Vibe: Royal Slate, Electric Violet & Warm Gold (Dark Theme — keeps 6:4 balance!)
 * 5 unique animated Ken Burns AI environment scenes (Scenes 1, 2, 4, 6, 8)
 * + dynamic center-by-default layout + smooth slide-in waving Otto cameos.
 */
function imgDataUrl(filePath) {
  return `data:image/jpeg;base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="210" height="256" style="overflow:visible;filter:drop-shadow(0 16px 32px rgba(139,92,246,0.34));flex-shrink:0;">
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
    background: radial-gradient(circle at 20% 10%, #1e1b4b 0%, #0f172a 55%, #090d16 100%);
    color: #f8fafc; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(15, 23, 42, 0.94); border-bottom: 1.5px solid #4c1d95;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #ddd6fe; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #fbbf24; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #fde68a; background: rgba(245,158,11,0.16); border: 1px solid rgba(251,191,36,0.45); }
  .prov-badge.diag { color: #ddd6fe; background: rgba(139,92,246,0.18); border-color: rgba(167,139,250,0.45); }
  .prov-badge.env { color: #a5f3fc; background: rgba(6,182,212,0.18); border-color: rgba(34,211,238,0.5); }
  .prov-badge.brand { color: #e2e8f0; background: rgba(148,163,184,0.16); border-color: rgba(148,163,184,0.4); }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #f5f3ff; background: #2e1065; border: 1px solid #a78bfa; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #4c1d95; background: rgba(15, 23, 42, 0.92);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.42);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#8b5cf6,#fbbf24); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; overflow: hidden; }
  .env-bg { position: absolute; inset: -3%; width: 106%; height: 106%; object-fit: cover; will-change: transform; }
  .scrim-dark { position: absolute; inset: 0; background: linear-gradient(125deg, rgba(9,13,22,0.88) 0%, rgba(15,23,42,0.72) 55%, rgba(15,23,42,0.50) 100%); }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; z-index: 10; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(9, 13, 22, 0.96); border: 1px solid #5b21b6; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #090d16; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #2e1065; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#a78bfa,#fbbf24); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: rgba(139,92,246,0.20); border: 1.5px solid #a78bfa; color: #ddd6fe; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #f8fafc; margin-bottom: 22px; line-height: 1.12; text-shadow: 0 4px 14px rgba(0,0,0,0.35); }
  .card { width: 100%; background: rgba(24, 24, 48, 0.88); border: 2px solid #6d28d9; border-radius: 18px; padding: 26px 32px; color: #f1f5f9; box-shadow: 0 14px 30px rgba(0,0,0,0.34); backdrop-filter: blur(8px); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: rgba(9, 13, 22, 0.94); color: #ddd6fe; border: 2px solid #8b5cf6; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .ogrid { width: 100%; max-width: 1100px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
  .pill { padding: 5px 14px; border-radius: 999px; background: rgba(251,191,36,0.18); color: #fde68a; border: 1px solid #f59e0b; font-weight: 800; font-size: 14px; }
  .okpill { padding: 5px 14px; border-radius: 999px; background: rgba(16,185,129,0.22); color: #6ee7b7; border: 1px solid #34d399; font-weight: 800; font-size: 14px; }
  .runpill { padding: 5px 14px; border-radius: 999px; background: rgba(56,189,248,0.22); color: #7dd3fc; border: 1px solid #38bdf8; font-weight: 800; font-size: 14px; }
  .errpill { padding: 5px 14px; border-radius: 999px; background: rgba(239,68,68,0.22); color: #fca5a5; border: 1px solid #f87171; font-weight: 800; font-size: 14px; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #1e1b4b; border: 2.5px solid #fbbf24; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #f8fafc; text-align: center; box-shadow: 0 16px 32px rgba(251,191,36,0.22); }
`;

function buildHtml(imgs) {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 12 • ORCHESTRATOR</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1: AI Environment — Enterprise Command Overlook -->
    <div class="scene" id="sc1">
      <img class="env-bg" id="s1_bg" src="${imgs.s1}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 12</span>
          <div style="font-size:60px;font-weight:800;line-height:1.06;color:#f8fafc;margin-bottom:16px;">Orchestrator &amp;<br/><span style="color:#fbbf24;">Robots</span> Explained</div>
          <div style="font-size:24px;color:#ddd6fe;margin-bottom:26px;">Publish, schedule, run &amp; monitor automations at scale.</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span class="pill">Publish</span><span class="okpill">Processes</span><span class="runpill">Schedules</span><span class="pill">Monitoring</span>
          </div>
        </div>
        <div class="card" style="padding:24px;border-color:#a78bfa;">
          <div style="font-weight:800;color:#fde68a;margin-bottom:12px;">🛰 Automation Control Center</div>
          <div class="mono" style="font-size:17px;line-height:1.8;color:#e2e8f0;">
            Studio → Publish Package<br/>
            Orchestrator → Deploy Process<br/>
            Robots → Execute &amp; Log ✓
          </div>
        </div>
      </div>
    </div>

    <!-- S2: AI Environment — Platform HQ + Otto -->
    <div class="scene" id="sc2">
      <img class="env-bg" id="s2_bg" src="${imgs.s2}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • CORE COMPONENTS</span><div class="h2">Control Center for Your Robots</div>
        <div class="ogrid">
          <div class="card"><b>📦 Package</b><div style="margin-top:8px;color:#cbd5e1;">Published Studio project bundle.</div></div>
          <div class="card"><b>⚙ Process</b><div style="margin-top:8px;color:#cbd5e1;">Configured automation ready to run.</div></div>
          <div class="card"><b>▶ Job</b><div style="margin-top:8px;color:#cbd5e1;">Single tracked execution instance.</div></div>
        </div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • PLATFORM OVERVIEW</span><div class="h2">Packages • Processes • Jobs • Robots • Assets</div>
          <div class="code" style="max-width:1000px;">Orchestrator Coordinates  →  Robots Execute<br/>Assets Store Shared Config &amp; Credentials Securely ✓</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">Think of Orchestrator as the <b>air traffic controller</b> for all your bots!</div>${otto}</div>
      </div>
    </div>

    <!-- S3 -->
    <div class="scene" id="sc3">
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • ATTENDED ROBOT</span><div class="h2">Works Side-by-Side With a Human</div>
        <div class="card" style="max-width:980px;font-size:23px;font-weight:700;">Started on-demand from a user's desktop to speed up repetitive everyday tasks.</div>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • UNATTENDED ROBOT</span><div class="h2">Runs Autonomously — Even Overnight</div>
        <div class="card" style="max-width:980px;border-color:#fbbf24;font-size:23px;font-weight:700;">Scheduled by Orchestrator with zero human clicking — ideal for daily reports &amp; batch jobs!</div>
      </div>
    </div>

    <!-- S4: AI Environment — Publishing Bridge -->
    <div class="scene" id="sc4">
      <img class="env-bg" id="s4_bg" src="${imgs.s4}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • PUBLISH</span><div class="h2">Studio → Publish Package</div>
        <div class="code" style="max-width:960px;">Message: <span style="color:#fde047;">"Hello from UiPath Orchestrator!"</span><br/>Save &amp; Test → Click Publish → Orchestrator Feed ✓</div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • KEY DISTINCTION</span><div class="h2">Publishing ≠ Running</div>
        <div class="card" style="max-width:940px;font-size:23px;font-weight:700;"><b>Publishing</b> makes the package available; <b>Orchestrator</b> deploys &amp; runs it!</div>
      </div>
    </div>

    <!-- S5 -->
    <div class="scene" id="sc5">
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • DASHBOARD TOUR</span><div class="h2">6 Core Orchestrator Sections</div>
        <div class="ogrid">
          <div class="card"><b>🏠 Home</b><div style="margin-top:6px;color:#cbd5e1;">Live overview</div></div>
          <div class="card"><b>⚙ Processes</b><div style="margin-top:6px;color:#cbd5e1;">Deployed bots</div></div>
          <div class="card"><b>▶ Jobs</b><div style="margin-top:6px;color:#cbd5e1;">Run history</div></div>
          <div class="card"><b>🤖 Robots</b><div style="margin-top:6px;color:#cbd5e1;">Execution hosts</div></div>
          <div class="card"><b>📥 Queues</b><div style="margin-top:6px;color:#cbd5e1;">Work items</div></div>
          <div class="card"><b>🔑 Assets</b><div style="margin-top:6px;color:#cbd5e1;">Shared values</div></div>
        </div>
      </div>
      <div class="stage" id="s5b"><span class="tag">STAGE 2 • VISIBILITY</span><div class="h2">Every Bot Monitored From One Screen</div>
        <div class="card" style="max-width:920px;font-size:23px;font-weight:700;">Full visibility across schedules, executions, exceptions &amp; audit logs.</div>
      </div>
    </div>

    <!-- S6: AI Environment — Jobs Flow + Otto -->
    <div class="scene" id="sc6">
      <img class="env-bg" id="s6_bg" src="${imgs.s6}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • CREATE PROCESS &amp; JOB</span><div class="h2">Deploy Package → Start Job</div>
        <div class="code" style="max-width:980px;">Processes → Add Process → Select Package<br/>Jobs → Start Job → Assign Robot Target ✓</div>
      </div>
      <div class="stage" id="s6b">
        <div class="stage-inner" id="s6b_in">
          <span class="tag">STAGE 2 • JOB LIFECYCLE</span><div class="h2">Track Live Execution Status</div>
          <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;">
            <span class="pill" style="font-size:20px;padding:12px 24px;">Pending</span>
            <span class="runpill" style="font-size:20px;padding:12px 24px;">Running</span>
            <span class="okpill" style="font-size:20px;padding:12px 24px;">Successful ✓</span>
            <span class="errpill" style="font-size:20px;padding:12px 24px;">Faulted</span>
          </div>
        </div>
        <div class="otto-dock" id="s6b_otto"><div class="bubble">When a job turns green <b>Successful ✓</b>, your robot completed cleanly!</div>${otto}</div>
      </div>
    </div>

    <!-- S7 -->
    <div class="scene" id="sc7">
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • TIME TRIGGERS</span><div class="h2">Schedule Daily Jobs at <span style="color:#fbbf24;">9:00 AM</span></div>
        <div class="code" style="max-width:960px;">Trigger: Daily • Time: <span style="color:#fde047;">09:00 AM</span><br/>Target Process: DailyReportAutomation → Active ✓</div>
      </div>
      <div class="stage" id="s7b"><span class="tag">STAGE 2 • RECURRING AUTOMATION</span><div class="h2">Daily, Weekly, or Custom Intervals</div>
        <div class="card" style="max-width:940px;font-size:23px;font-weight:700;">Automate reports, syncs &amp; invoices automatically — no manual clicks required!</div>
      </div>
    </div>

    <!-- S8: AI Environment — Logs, Queues & Assets Vault + Otto -->
    <div class="scene" id="sc8">
      <img class="env-bg" id="s8_bg" src="${imgs.s8}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • LOGS &amp; DIAGNOSTICS</span><div class="h2">Debug Failures Fast With Logs</div>
        <div class="code" style="max-width:980px;">[INFO]  Job Started — Process: InvoiceBot<br/>[ERROR] Missing file detected — check input folder path</div>
      </div>
      <div class="stage" id="s8b">
        <div class="stage-inner" id="s8b_in">
          <span class="tag">STAGE 2 • QUEUES &amp; ASSETS</span><div class="h2">Scale Cleanly Across Transactions</div>
          <div class="ogrid" style="max-width:980px;grid-template-columns:1fr 1fr;">
            <div class="card"><b>📥 Queues</b><div style="margin-top:8px;color:#cbd5e1;">Process invoice items one by one reliably.</div></div>
            <div class="card" style="border-color:#fbbf24;"><b>🔑 Assets</b><div style="margin-top:8px;color:#cbd5e1;">Centralize URLs, flags &amp; credentials safely.</div></div>
          </div>
        </div>
        <div class="otto-dock" id="s8b_otto"><div class="bubble"><b>Queues + Assets</b> are the secret to enterprise-ready RPA!</div>${otto}</div>
      </div>
    </div>

    <!-- S9 -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">BEGINNER SERIES COMPLETE ✓</span>
          <div class="h2">You Completed UiPath Fundamentals!</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 22px;">✓ Orchestrator, Attended &amp; Unattended Robots</div>
            <div class="card" style="padding:16px 22px;">✓ Publish, Processes, Jobs &amp; Scheduling</div>
            <div class="card" style="padding:16px 22px;">✓ Monitoring Logs, Queues &amp; Assets</div>
          </div>
        </div>
        <div class="card" style="text-align:center;padding:34px;border-color:#fbbf24;">
          <div style="font-size:14px;font-weight:900;color:#fbbf24;letter-spacing:1.4px;margin-bottom:8px;">NEXT FRONTIER</div>
          <div style="font-size:36px;font-weight:800;margin-bottom:10px;color:#f8fafc;">REFramework,<br/>APIs &amp; Exceptions</div>
          <div style="font-size:18px;color:#ddd6fe;">Thank you for learning with UiPath Community AJIET!</div>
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
  if (si === 0) $('s1_bg').style.transform = \`scale(\${(1.0 + u * 0.08).toFixed(4)}) translateX(\${(-u * 18).toFixed(1)}px)\`;
  if (si === 1) $('s2_bg').style.transform = \`scale(\${(1.06 - u * 0.06).toFixed(4)}) translateX(\${(-14 + u * 28).toFixed(1)}px)\`;
  if (si === 3) $('s4_bg').style.transform = \`scale(\${(1.0 + u * 0.07).toFixed(4)}) translateY(\${(-8 + u * 16).toFixed(1)}px)\`;
  if (si === 5) $('s6_bg').style.transform = \`scale(\${(1.05 - u * 0.06).toFixed(4)}) translateX(\${(12 - u * 24).toFixed(1)}px)\`;
  if (si === 7) $('s8_bg').style.transform = \`scale(\${(1.0 + u * 0.07).toFixed(4)}) translateX(\${(-10 + u * 20).toFixed(1)}px)\`;
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['AI-ENHANCED ENVIRONMENT • EPISODE 12', 'env', 'Scene 1 • Introduction'],
    ['AI ENVIRONMENT • ORCHESTRATOR', 'env', 'Scene 2 • What Is Orchestrator?'],
    ['ROBOTS • EXECUTION MODELS', 'diag', 'Scene 3 • Understanding Robots'],
    ['AI ENVIRONMENT • PUBLISH FLOW', 'env', 'Scene 4 • Publishing from Studio'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 5 • Orchestrator Dashboard'],
    ['AI ENVIRONMENT • JOB EXECUTION', 'env', 'Scene 6 • Processes & Jobs'],
    ['SCHEDULING • TIME TRIGGERS', 'diag', 'Scene 7 • Scheduling Jobs'],
    ['AI ENVIRONMENT • MONITORING', 'env', 'Scene 8 • Logs, Queues & Assets'],
    ['SERIES FINALE • UP NEXT', 'brand', 'Scene 9 • Recap & Conclusion'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.50]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.50]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.54]);
  if (si === 4) showStage(['s5a','s5b'], u, [0, 0.56]);
  if (si === 5) { showStage(['s6a','s6b'], u, [0, 0.50]); applyOttoCameo('s6b_otto', 's6b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 6) showStage(['s7a','s7b'], u, [0, 0.52]);
  if (si === 7) { showStage(['s8a','s8b'], u, [0, 0.48]); applyOttoCameo('s8b_otto', 's8b_in', clamp((u - 0.48) / 0.52)); }
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, scenes, totalDur, renderFps = 20, outFps = 30, assetsDir } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));

const imgs = {
  s1: imgDataUrl(path.join(assetsDir, 's1_command_center.jpg')),
  s2: imgDataUrl(path.join(assetsDir, 's2_hq_platform.jpg')),
  s4: imgDataUrl(path.join(assetsDir, 's4_publish_bridge.jpg')),
  s6: imgDataUrl(path.join(assetsDir, 's6_jobs_flow.jpg')),
  s8: imgDataUrl(path.join(assetsDir, 's8_logs_vault.jpg')),
};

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
await page.setContent(buildHtml(imgs), { waitUntil: 'load' });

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
