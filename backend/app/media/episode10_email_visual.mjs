import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 10 — Email Automation Explained
 * Vibe: Deep Teal & Warm Amber Glass (Dark Theme — keeps 6:4 Light:Dark balance!)
 * Features cinematic Ken Burns AI-generated office/vault environments
 * (Scenes 1 & 8) with waving Otto mascot interacting + dynamic center-by-default layout.
 */
function imgDataUrl(filePath) {
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:image/jpeg;base64,${b64}`;
}

function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="210" height="256" style="overflow:visible;filter:drop-shadow(0 16px 32px rgba(20,184,166,0.28));flex-shrink:0;">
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
    background: radial-gradient(circle at 20% 10%, #0d3b46 0%, #071e26 52%, #05131a 100%);
    color: #ecfeff; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(7, 30, 38, 0.94); border-bottom: 1.5px solid #164e63;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #ccfbf1; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #f59e0b; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #fde68a; background: rgba(245,158,11,0.16); border: 1px solid rgba(251,191,36,0.45); }
  .prov-badge.diag { color: #99f6e4; background: rgba(20,184,166,0.16); border-color: rgba(45,212,191,0.45); }
  .prov-badge.env { color: #a5f3fc; background: rgba(6,182,212,0.18); border-color: rgba(34,211,238,0.5); }
  .prov-badge.brand { color: #e2e8f0; background: rgba(148,163,184,0.16); border-color: rgba(148,163,184,0.4); }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #f0fdfa; background: #134e4a; border: 1px solid #2dd4bf; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #155e75; background: rgba(8, 34, 43, 0.92);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#14b8a6,#f59e0b); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; overflow: hidden; }
  .env-bg { position: absolute; inset: -3%; width: 106%; height: 106%; object-fit: cover; will-change: transform; }
  .env-scrim { position: absolute; inset: 0; background: linear-gradient(120deg, rgba(5,19,26,0.88) 0%, rgba(7,30,38,0.72) 55%, rgba(7,30,38,0.46) 100%); }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; z-index: 10; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(5, 19, 26, 0.96); border: 1px solid #115e59; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #05131a; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #134e4a; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#2dd4bf,#f59e0b); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: rgba(20,184,166,0.18); border: 1.5px solid #2dd4bf; color: #99f6e4; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #f0fdfa; margin-bottom: 22px; line-height: 1.12; }
  .card { width: 100%; background: rgba(12, 46, 56, 0.88); border: 2px solid #0f766e; border-radius: 18px; padding: 26px 32px; color: #e6fffb; box-shadow: 0 14px 30px rgba(0,0,0,0.28); backdrop-filter: blur(8px); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: rgba(4, 15, 21, 0.94); color: #99f6e4; border: 2px solid #14b8a6; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .egrid { width: 100%; max-width: 1080px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
  .pill { padding: 5px 14px; border-radius: 999px; background: rgba(245,158,11,0.2); color: #fde68a; border: 1px solid #f59e0b; font-weight: 800; font-size: 14px; }
  .okpill { padding: 5px 14px; border-radius: 999px; background: rgba(16,185,129,0.22); color: #6ee7b7; border: 1px solid #34d399; font-weight: 800; font-size: 14px; }
  .skip { padding: 5px 14px; border-radius: 999px; background: rgba(148,163,184,0.18); color: #cbd5e1; border: 1px solid #64748b; font-weight: 800; font-size: 14px; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #0c2e38; border: 2.5px solid #f59e0b; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #f0fdfa; text-align: center; box-shadow: 0 16px 32px rgba(245,158,11,0.22); }
`;

function buildHtml(heroSrc, vaultSrc) {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 10 • EMAIL</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1: AI Real-World Email Hub Environment + Ken Burns -->
    <div class="scene" id="sc1">
      <img class="env-bg" id="s1_bg" src="${heroSrc}" alt="" />
      <div class="env-scrim"></div>
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 10</span>
          <div style="font-size:62px;font-weight:800;line-height:1.06;color:#f0fdfa;margin-bottom:16px;">Email <span style="color:#f59e0b;">Automation</span><br/>Explained</div>
          <div style="font-size:24px;color:#ccfbf1;margin-bottom:26px;">Send, receive, filter &amp; download email attachments automatically.</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span class="okpill">Send Email</span><span class="okpill">Get Messages</span><span class="pill">If Filter</span><span class="okpill">Attachments</span>
          </div>
        </div>
        <div class="card" style="padding:24px;border-color:#2dd4bf;">
          <div style="font-weight:800;color:#fde68a;margin-bottom:12px;">✉ Automated Inbox Flow</div>
          <div class="mono" style="font-size:17px;line-height:1.8;color:#ccfbf1;">
            Unread Emails → Check Subject<br/>
            "Invoice" Match → Save PDF<br/>
            Auto-Notify Accounts Team ✓
          </div>
        </div>
      </div>
    </div>

    <!-- S2 + OTTO -->
    <div class="scene" id="sc2">
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • CORE CAPABILITIES</span><div class="h2">Automate Daily Mailbox Tasks</div>
        <div class="egrid">
          <div class="card"><b>📤 Send Emails</b><div style="margin-top:8px;color:#99f6e4;">Reports &amp; alerts sent automatically.</div></div>
          <div class="card"><b>📥 Read &amp; Filter</b><div style="margin-top:8px;color:#99f6e4;">Spot subjects &amp; urgent requests.</div></div>
          <div class="card"><b>📎 Attachments</b><div style="margin-top:8px;color:#99f6e4;">Download invoices straight to folders.</div></div>
        </div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • SUPPORTED SERVICES</span><div class="h2">Connect Outlook, Microsoft 365 or Gmail</div>
          <div class="code" style="max-width:980px;">Authorized Connection → Integration Service / OAuth<br/>Supported Packages: Outlook • Microsoft 365 • Gmail • Mail Protocols</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">Never hardcode passwords — always use <b>OAuth or secure credentials</b>!</div>${otto}</div>
      </div>
    </div>

    <!-- S3 -->
    <div class="scene" id="sc3">
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • AUTHENTICATION</span><div class="h2">Connect Your Authorized Mailbox</div>
        <div class="code" style="max-width:980px;">Manage Packages → Install Email Package<br/>Sign In via <span style="color:#fde047;">OAuth / Integration Service</span> ✓</div>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • SECURITY FIRST</span><div class="h2">Keep Credentials Out of Workflows</div>
        <div class="card" style="max-width:960px;border-color:#f59e0b;font-size:23px;font-weight:700;">⚠ Never store plain-text passwords inside activities — use authorized connections &amp; secure credential vaults.</div>
      </div>
    </div>

    <!-- S4 -->
    <div class="scene" id="sc4">
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • SEND EMAIL</span><div class="h2">Configure Recipient, Subject &amp; Body</div>
        <div class="code" style="max-width:1020px;">To:      <span style="color:#7dd3fc;">"team@example.org"</span><br/>Subject: <span style="color:#fde047;">"Daily Automation Report"</span><br/>Body:    "The daily automation report has been generated successfully."</div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • SENT AUTOMATICALLY ✓</span><div class="h2">Delivered Straight to the Inbox</div>
        <div class="card" style="max-width:940px;font-size:22px;font-weight:700;">✉ <b>Daily Automation Report</b> — Sent by Automation Team (with optional attachment!)</div>
      </div>
    </div>

    <!-- S5 -->
    <div class="scene" id="sc5">
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • GET EMAIL MESSAGES</span><div class="h2">Retrieve Messages From the Inbox</div>
        <div class="code" style="max-width:980px;">Folder: <span style="color:#fde047;">"Inbox"</span> • Filter: Unread / Top N<br/>Output: <span style="color:#6ee7b7;">emailMessages</span> (Collection)</div>
      </div>
      <div class="stage" id="s5b"><span class="tag">STAGE 2 • FOR EACH EMAIL</span><div class="h2">Inspect Sender, Subject, Date &amp; Body</div>
        <div class="code" style="max-width:960px;">For Each currentMail in emailMessages<br/>&nbsp;&nbsp;↳ Message Box: currentMail.Subject</div>
      </div>
    </div>

    <!-- S6 + OTTO -->
    <div class="scene" id="sc6">
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • IF CONDITION</span><div class="h2">Filter Only Relevant Messages</div>
        <div class="code" style="max-width:980px;">If currentMail.Subject.Contains(<span style="color:#fde047;">"Invoice"</span>)<br/>&nbsp;&nbsp;Then → Process Email  |  Else → Skip ✓</div>
      </div>
      <div class="stage" id="s6b">
        <div class="stage-inner" id="s6b_in">
          <span class="tag">STAGE 2 • MATCH EXAMPLE</span><div class="h2">Processing 3 Sample Emails</div>
          <div class="egrid" style="max-width:1040px;">
            <div class="card"><b>Monthly Report</b><div style="margin-top:10px;"><span class="skip">Skipped</span></div></div>
            <div class="card" style="border-color:#f59e0b;"><b>Invoice - January</b><div style="margin-top:10px;"><span class="okpill">Matched ✓</span></div></div>
            <div class="card"><b>Meeting Schedule</b><div style="margin-top:10px;"><span class="skip">Skipped</span></div></div>
          </div>
        </div>
        <div class="otto-dock" id="s6b_otto"><div class="bubble">Filtering with <b>If + Contains</b> keeps your bot laser-focused!</div>${otto}</div>
      </div>
    </div>

    <!-- S7 -->
    <div class="scene" id="sc7">
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • SAVE ATTACHMENTS</span><div class="h2">Download Files Straight to Folders</div>
        <div class="code" style="max-width:980px;">Save Email Attachments → <span style="color:#fde047;">"DownloadedAttachments"</span></div>
      </div>
      <div class="stage" id="s7b"><span class="tag">STAGE 2 • SMART ROUTING</span><div class="h2">Sort Attachments by File Extension</div>
        <div class="egrid" style="max-width:980px;">
          <div class="card"><b>.pdf</b><div style="margin-top:8px;color:#99f6e4;">→ PDFs/</div></div>
          <div class="card"><b>.xlsx</b><div style="margin-top:8px;color:#99f6e4;">→ Excel/</div></div>
          <div class="card"><b>Notify</b><div style="margin-top:8px;color:#fde68a;">→ Accounts Team ✓</div></div>
        </div>
      </div>
    </div>

    <!-- S8: AI Real-World Invoice Vault Environment + Otto -->
    <div class="scene" id="sc8">
      <img class="env-bg" id="s8_bg" src="${vaultSrc}" alt="" />
      <div class="env-scrim"></div>
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • INVOICE AUTOMATION</span><div class="h2">End-to-End Email Processing</div>
        <div class="code" style="max-width:1080px;">Get Emails → For Each → If Subject Contains "Invoice"<br/>→ Save PDF to "InvoiceDocuments" → Send Notification Email ✓</div>
      </div>
      <div class="stage" id="s8b">
        <div class="stage-inner" id="s8b_in">
          <span class="tag">STAGE 2 • COMPLETE WORKFLOW ✓</span><div class="h2">Invoice Saved &amp; Team Notified</div>
          <div class="card" style="max-width:940px;font-size:21px;line-height:1.7;">
            ✓ PDF saved to <b class="mono" style="color:#fde68a;">InvoiceDocuments/</b><br/>
            ✓ Notification sent to Accounts Team automatically!
          </div>
        </div>
        <div class="otto-dock" id="s8b_otto"><div class="bubble">You just combined <b>Email, Loops, If &amp; Files</b> into a real business bot!</div>${otto}</div>
      </div>
    </div>

    <!-- S9 -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">EPISODE 10 COMPLETE ✓</span>
          <div class="h2">Email Automation Mastered!</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 22px;">✓ Authorized OAuth Email Connections</div>
            <div class="card" style="padding:16px 22px;">✓ Send, Read &amp; Filter Inbox Messages</div>
            <div class="card" style="padding:16px 22px;">✓ Auto-Save Invoice Attachments</div>
          </div>
        </div>
        <div class="card" style="text-align:center;padding:34px;border-color:#f59e0b;">
          <div style="font-size:14px;font-weight:900;color:#fbbf24;letter-spacing:1.4px;margin-bottom:8px;">UP NEXT • EPISODE 11</div>
          <div style="font-size:38px;font-weight:800;margin-bottom:10px;color:#f0fdfa;">Web Automation<br/>in UiPath</div>
          <div style="font-size:18px;color:#ccfbf1;">Click, type, fill forms &amp; extract data from websites automatically.</div>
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
  if (si === 7) $('s8_bg').style.transform = \`scale(\${(1.05 - u * 0.07).toFixed(4)}) translateX(\${(12 - u * 24).toFixed(1)}px)\`;
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['AI-ENHANCED ENVIRONMENT • EPISODE 10', 'env', 'Scene 1 • Introduction'],
    ['EMAIL • OVERVIEW', 'diag', 'Scene 2 • Understanding Email Automation'],
    ['EMAIL • SECURITY', '', 'Scene 3 • Connecting an Account'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 4 • Sending Emails'],
    ['EMAIL • RETRIEVAL', 'diag', 'Scene 5 • Retrieving & Reading Emails'],
    ['EMAIL • FILTERING', 'diag', 'Scene 6 • Filtering with If'],
    ['EMAIL • ATTACHMENTS', 'diag', 'Scene 7 • Downloading Attachments'],
    ['AI-ENHANCED INVOICE VAULT DEMO', 'env', 'Scene 8 • Email Processing Workflow'],
    ['RECAP & UP NEXT', 'brand', 'Scene 9 • Recap & Conclusion'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.50]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.52]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.56]);
  if (si === 4) showStage(['s5a','s5b'], u, [0, 0.52]);
  if (si === 5) { showStage(['s6a','s6b'], u, [0, 0.48]); applyOttoCameo('s6b_otto', 's6b_in', clamp((u - 0.48) / 0.52)); }
  if (si === 6) showStage(['s7a','s7b'], u, [0, 0.54]);
  if (si === 7) { showStage(['s8a','s8b'], u, [0, 0.56]); applyOttoCameo('s8b_otto', 's8b_in', clamp((u - 0.56) / 0.44)); }
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, scenes, totalDur, renderFps = 20, outFps = 30, assetsDir } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));

const heroSrc = imgDataUrl(path.join(assetsDir, 'ep10_hero_email.jpg'));
const vaultSrc = imgDataUrl(path.join(assetsDir, 'ep10_invoice_vault.jpg'));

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
await page.setContent(buildHtml(heroSrc, vaultSrc), { waitUntil: 'load' });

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
