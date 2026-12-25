import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 11 — Web Automation Explained
 * Vibe: Crisp Porcelain, Azure Blue & Warm Amber (Light Theme — 6:4 ratio!)
 * 5 unique animated Ken Burns AI environment scenes (Scenes 1, 3, 4, 7, 8)
 * + dynamic center-by-default layout + smooth slide-in waving Otto cameos.
 */
function imgDataUrl(filePath) {
  return `data:image/jpeg;base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="210" height="256" style="overflow:visible;filter:drop-shadow(0 16px 28px rgba(2,132,199,0.22));flex-shrink:0;">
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
    background: linear-gradient(135deg, #f8fbff 0%, #eef5fc 55%, #f9fbfd 100%);
    color: #0f172a; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255,255,255,0.95); border-bottom: 1.5px solid #cbd5e1;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #0369a1; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #0284c7; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: #92400e; background: #fef3c7; border: 1px solid #fcd34d; }
  .prov-badge.diag { color: #075985; background: #e0f2fe; border-color: #7dd3fc; }
  .prov-badge.env { color: #0f766e; background: #ccfbf1; border-color: #5eead4; }
  .prov-badge.brand { color: #334155; background: #f1f5f9; border-color: #cbd5e1; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #0f172a; background: #e0f2fe; border: 1px solid #bae6fd; }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #cbd5e1; background: #ffffff;
    box-shadow: 0 18px 42px rgba(15, 23, 42, 0.08);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#0284c7,#f59e0b); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; overflow: hidden; }
  .env-bg { position: absolute; inset: -3%; width: 106%; height: 106%; object-fit: cover; will-change: transform; }
  .scrim-light { position: absolute; inset: 0; background: linear-gradient(120deg, rgba(248,251,255,0.88) 0%, rgba(248,251,255,0.70) 56%, rgba(248,251,255,0.42) 100%); }
  .scrim-dark { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,0.62) 0%, rgba(15,23,42,0.76) 100%); }
  .stage { position: absolute; inset: 0; padding: 44px 72px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; opacity: 0; z-index: 10; }
  .stage-inner { width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; transform-origin: center center; will-change: transform; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(15, 23, 42, 0.96); border: 1px solid #0284c7; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #0f172a; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #1e293b; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#38bdf8,#f59e0b); border-radius: 999px; width: 0%; }

  .tag { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #e0f2fe; border: 1.5px solid #0284c7; color: #075985; font-size: 13px; font-weight: 900; letter-spacing: 1.2px; margin-bottom: 14px; }
  .h2 { font-size: 48px; font-weight: 800; color: #0f172a; margin-bottom: 22px; line-height: 1.12; }
  .h2-light { font-size: 48px; font-weight: 800; color: #f8fafc; margin-bottom: 22px; line-height: 1.12; text-shadow: 0 4px 16px rgba(0,0,0,0.35); }
  .card { width: 100%; background: rgba(255,255,255,0.95); border: 2px solid #cbd5e1; border-radius: 18px; padding: 26px 32px; color: #0f172a; box-shadow: 0 14px 30px rgba(15,23,42,0.10); backdrop-filter: blur(8px); }
  .code { width: 100%; text-align: left; padding: 22px 28px; border-radius: 14px; background: rgba(15,23,42,0.95); color: #e0f2fe; border: 2px solid #0284c7; font-family: 'Ubuntu Mono', monospace; font-size: 22px; font-weight: 700; line-height: 1.45; }
  .wgrid { width: 100%; max-width: 1100px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
  .xl { width: 100%; border-collapse: collapse; font-size: 19px; background: #fff; border-radius: 14px; overflow: hidden; border: 2px solid #0284c7; }
  .xl th { background: #0369a1; color: #fff; padding: 14px 20px; text-align: left; font-size: 16px; }
  .xl td { padding: 14px 20px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #0f172a; text-align: left; }
  .pill { padding: 5px 14px; border-radius: 999px; background: #e0f2fe; color: #075985; font-weight: 800; font-size: 14px; }
  .okpill { padding: 5px 14px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 800; font-size: 14px; }
  .otto-dock { position: absolute; right: 44px; bottom: 26px; display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 50; opacity: 0; transform: translateX(120px); will-change: transform, opacity; }
  .bubble { background: #fff; border: 2.5px solid #0284c7; border-radius: 20px; padding: 16px 22px; max-width: 310px; font-size: 17px; font-weight: 700; color: #0f172a; text-align: center; box-shadow: 0 16px 32px rgba(2,132,199,0.20); }
`;

function buildHtml(imgs) {
  const otto = ottoMiniSvg();
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 11 • WEB</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- S1: AI Environment — Porcelain Studio Browser Hero -->
    <div class="scene" id="sc1">
      <img class="env-bg" id="s1_bg" src="${imgs.s1}" alt="" />
      <div class="scrim-light"></div>
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">UIPATH COMMUNITY AJIET • EPISODE 11</span>
          <div style="font-size:62px;font-weight:800;line-height:1.06;color:#0f172a;margin-bottom:16px;">Web <span style="color:#0284c7;">Automation</span><br/>Explained</div>
          <div style="font-size:24px;color:#334155;margin-bottom:26px;">Automate browsers, fill out forms &amp; extract structured web data.</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span class="pill">Use Browser</span><span class="pill">Type Into</span><span class="pill">Click</span><span class="pill">Extract Table</span>
          </div>
        </div>
        <div class="card" style="padding:24px;border-color:#7dd3fc;">
          <div style="font-weight:800;color:#0369a1;margin-bottom:12px;">🌐 Automated Web Flow</div>
          <div class="mono" style="font-size:17px;line-height:1.8;color:#1e293b;">
            Open Browser → Search Keyword<br/>
            Fill Form &amp; Submit ✓<br/>
            Extract Table → Export Excel
          </div>
        </div>
      </div>
    </div>

    <!-- S2 + OTTO -->
    <div class="scene" id="sc2">
      <div class="stage" id="s2a"><span class="tag">STAGE 1 • CORE ACTIONS</span><div class="h2">Automate Any Browser Task</div>
        <div class="wgrid">
          <div class="card"><b>🧭 Navigate</b><div style="margin-top:8px;color:#475569;">Open sites &amp; switch pages automatically.</div></div>
          <div class="card"><b>⌨ Interact</b><div style="margin-top:8px;color:#475569;">Click buttons, type text &amp; pick dropdowns.</div></div>
          <div class="card"><b>📊 Extract</b><div style="margin-top:8px;color:#475569;">Collect product lists &amp; web tables cleanly.</div></div>
        </div>
      </div>
      <div class="stage" id="s2b">
        <div class="stage-inner" id="s2b_in">
          <span class="tag">STAGE 2 • KEY ACTIVITIES</span><div class="h2">5 Essential Web Automation Activities</div>
          <div class="code" style="max-width:980px;">Use Application/Browser  •  Click  •  Type Into<br/>Get Text  •  Extract Table Data → DataTable</div>
        </div>
        <div class="otto-dock" id="s2b_otto"><div class="bubble">Master these <b>5 activities</b> and you can automate almost any website!</div>${otto}</div>
      </div>
    </div>

    <!-- S3: AI Environment — Browser Scope -->
    <div class="scene" id="sc3">
      <img class="env-bg" id="s3_bg" src="${imgs.s3}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s3a"><span class="tag">STAGE 1 • BROWSER EXTENSION</span><div class="h2-light">Use Application / Browser Scope</div>
        <div class="code" style="max-width:980px;">Browser Extension Enabled ✓<br/>URL: <span style="color:#fde047;">"https://practice-site.example"</span> (Safe Test Site)</div>
      </div>
      <div class="stage" id="s3b"><span class="tag">STAGE 2 • SCOPE CONTAINER</span><div class="h2-light">All Web Actions Live Inside One Scope</div>
        <div class="card" style="max-width:940px;font-size:23px;font-weight:700;">Navigate, type, click &amp; extract inside a single connected browser session!</div>
      </div>
    </div>

    <!-- S4: AI Environment — Web Elements + Animated Cursor -->
    <div class="scene" id="sc4">
      <img class="env-bg" id="s4_bg" src="${imgs.s4}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s4a"><span class="tag">STAGE 1 • TYPE INTO</span><div class="h2-light">Type Search Keyword Automatically</div>
        <div class="code" style="max-width:960px;">Type Into → Search Box<br/>Text: <span style="color:#7dd3fc;">"UiPath Automation"</span></div>
      </div>
      <div class="stage" id="s4b"><span class="tag">STAGE 2 • CLICK BUTTON ✓</span><div class="h2-light">Trigger Search &amp; View Results</div>
        <div class="card" style="max-width:900px;font-size:23px;font-weight:700;">Click <b style="color:#0284c7;">Search Button</b> → Results load immediately!</div>
      </div>
    </div>

    <!-- S5 + OTTO -->
    <div class="scene" id="sc5">
      <div class="stage" id="s5a"><span class="tag">STAGE 1 • REGISTRATION FORM</span><div class="h2">Fill Fields With Type Into &amp; Select Item</div>
        <div class="code" style="max-width:980px;">Name: <span style="color:#86efac;">"Sample Student"</span> • Email: "student@example.edu"<br/>Department Dropdown (Select Item): <span style="color:#fde047;">"Computer Science"</span></div>
      </div>
      <div class="stage" id="s5b">
        <div class="stage-inner" id="s5b_in">
          <span class="tag">STAGE 2 • SUBMIT ✓</span><div class="h2">Click Submit &amp; Verify Confirmation</div>
          <div class="card" style="max-width:900px;font-size:23px;font-weight:700;">Form Submitted Successfully ✓ <span class="okpill">Confirmed</span></div>
        </div>
        <div class="otto-dock" id="s5b_otto"><div class="bubble">Always test forms on a <b>practice or sandbox site</b> first!</div>${otto}</div>
      </div>
    </div>

    <!-- S6 -->
    <div class="scene" id="sc6">
      <div class="stage" id="s6a"><span class="tag">STAGE 1 • GET TEXT</span><div class="h2">Capture One Single Element Value</div>
        <div class="code" style="max-width:960px;">Get Text → Product Name → <span style="color:#fde047;">productName</span> (String)</div>
      </div>
      <div class="stage" id="s6b"><span class="tag">STAGE 2 • EXTRACT TABLE DATA</span><div class="h2">Capture Entire Tables in One Step</div>
        <div class="card" style="max-width:980px;font-size:23px;font-weight:700;">Extract Table Data returns a structured <b>DataTable</b> ready for <b>For Each Row</b>!</div>
      </div>
    </div>

    <!-- S7: AI Environment — Data Extraction to Excel -->
    <div class="scene" id="sc7">
      <img class="env-bg" id="s7_bg" src="${imgs.s7}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s7a"><span class="tag">STAGE 1 • EXTRACT TO DATATABLE</span><div class="h2-light">Web Table → <span class="mono" style="color:#7dd3fc;">extractedData</span></div>
        <div class="code" style="max-width:980px;">Columns: Product Name | Category | Price<br/>Next: Use Excel File → Write Range (extractedData)</div>
      </div>
      <div class="stage" id="s7b">
        <div class="stage-inner" id="s7b_in">
          <span class="tag">STAGE 2 • EXPORTED TO EXCEL ✓</span><div class="h2-light">Clean Structured Rows Ready to Share</div>
          <table class="xl" style="max-width:980px;"><thead><tr><th>Product Name</th><th>Category</th><th>Price</th></tr></thead><tbody>
            <tr><td>Wireless Mouse</td><td>Accessories</td><td class="mono">₹ 799</td></tr>
            <tr><td>Mechanical Keyboard</td><td>Accessories</td><td class="mono">₹ 2,499</td></tr>
            <tr><td>USB-C Hub</td><td>Adapters</td><td class="mono">₹ 1,299</td></tr>
          </tbody></table>
        </div>
        <div class="otto-dock" id="s7b_otto"><div class="bubble">From <b>live web table straight to Excel</b> in just 3 activities!</div>${otto}</div>
      </div>
    </div>

    <!-- S8: AI Environment — Reliability & Privacy -->
    <div class="scene" id="sc8">
      <img class="env-bg" id="s8_bg" src="${imgs.s8}" alt="" />
      <div class="scrim-dark"></div>
      <div class="stage" id="s8a"><span class="tag">STAGE 1 • STABILITY</span><div class="h2-light">Handle Slow Pages &amp; Dynamic UIs</div>
        <div class="wgrid" style="max-width:1080px;">
          <div class="card"><b>Stable Selectors</b><div style="margin-top:8px;color:#475569;">Avoid brittle positions when layouts change.</div></div>
          <div class="card"><b>Check App State</b><div style="margin-top:8px;color:#475569;">Wait for elements instead of fixed delays.</div></div>
          <div class="card"><b>Privacy &amp; Terms</b><div style="margin-top:8px;color:#475569;">Automate only authorized websites.</div></div>
        </div>
      </div>
      <div class="stage" id="s8b"><span class="tag">STAGE 2 • GOLDEN RULE ✓</span><div class="h2-light">Smart Waits Beat Fixed Delays</div>
        <div class="code" style="max-width:960px;">Wait for Element / Check App State ✓  (vs fragile 5s Delay)</div>
      </div>
    </div>

    <!-- S9 -->
    <div class="scene" id="sc9">
      <div class="stage" style="opacity:1;display:grid;grid-template-columns:1.08fr 0.92fr;gap:48px;align-items:center;text-align:left;">
        <div>
          <span class="tag">EPISODE 11 COMPLETE ✓</span>
          <div class="h2">Web Automation Mastered!</div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:20px;font-weight:700;">
            <div class="card" style="padding:16px 22px;">✓ Use Application/Browser, Click &amp; Type Into</div>
            <div class="card" style="padding:16px 22px;">✓ Automated Web Forms &amp; Select Item</div>
            <div class="card" style="padding:16px 22px;">✓ Extract Table Data → Excel Workbook</div>
          </div>
        </div>
        <div class="card" style="text-align:center;padding:34px;border-color:#0284c7;">
          <div style="font-size:14px;font-weight:900;color:#0284c7;letter-spacing:1.4px;margin-bottom:8px;">UP NEXT • EPISODE 12</div>
          <div style="font-size:38px;font-weight:800;margin-bottom:10px;">Orchestrator<br/>&amp; Robots</div>
          <div style="font-size:18px;color:#475569;">Publish, schedule &amp; monitor your automations centrally.</div>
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
  if (si === 2) $('s3_bg').style.transform = \`scale(\${(1.06 - u * 0.06).toFixed(4)}) translateX(\${(-14 + u * 28).toFixed(1)}px)\`;
  if (si === 3) $('s4_bg').style.transform = \`scale(\${(1.0 + u * 0.07).toFixed(4)}) translateY(\${(-8 + u * 16).toFixed(1)}px)\`;
  if (si === 6) $('s7_bg').style.transform = \`scale(\${(1.04 - u * 0.05).toFixed(4)}) translateX(\${(12 - u * 24).toFixed(1)}px)\`;
  if (si === 7) $('s8_bg').style.transform = \`scale(\${(1.0 + u * 0.06).toFixed(4)}) translateX(\${(-10 + u * 20).toFixed(1)}px)\`;
  document.querySelectorAll('.ottoWave').forEach(el => {
    const w = Math.sin(tSec * 5.0) * 10;
    el.setAttribute('transform', \`translate(264,240) rotate(\${w.toFixed(1)})\`);
  });
  const b = $('topBadge'), c = $('topChapter');
  const map = [
    ['AI-ENHANCED ENVIRONMENT • EPISODE 11', 'env', 'Scene 1 • Introduction'],
    ['WEB • OVERVIEW', 'diag', 'Scene 2 • Understanding Web Automation'],
    ['AI ENVIRONMENT • CONCEPTUAL UI', 'env', 'Scene 3 • Browser Scope'],
    ['AI ENVIRONMENT • CONCEPTUAL UI', 'env', 'Scene 4 • Interacting with Elements'],
    ['CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING', '', 'Scene 5 • Automating a Web Form'],
    ['WEB • EXTRACTION', 'diag', 'Scene 6 • Extracting Information'],
    ['AI ENVIRONMENT • TABLE TO EXCEL', 'env', 'Scene 7 • Web Data Extraction'],
    ['AI ENVIRONMENT • BEST PRACTICES', 'env', 'Scene 8 • Reliability & Challenges'],
    ['RECAP & UP NEXT', 'brand', 'Scene 9 • Recap & Conclusion'],
  ];
  b.textContent = map[si][0]; b.className = 'prov-badge' + (map[si][1] ? ' '+map[si][1] : ''); c.textContent = map[si][2];
  if (si === 1) { showStage(['s2a','s2b'], u, [0, 0.50]); applyOttoCameo('s2b_otto', 's2b_in', clamp((u - 0.50) / 0.50)); }
  if (si === 2) showStage(['s3a','s3b'], u, [0, 0.54]);
  if (si === 3) showStage(['s4a','s4b'], u, [0, 0.54]);
  if (si === 4) { showStage(['s5a','s5b'], u, [0, 0.52]); applyOttoCameo('s5b_otto', 's5b_in', clamp((u - 0.52) / 0.48)); }
  if (si === 5) showStage(['s6a','s6b'], u, [0, 0.52]);
  if (si === 6) { showStage(['s7a','s7b'], u, [0, 0.52]); applyOttoCameo('s7b_otto', 's7b_in', clamp((u - 0.52) / 0.48)); }
  if (si === 7) showStage(['s8a','s8b'], u, [0, 0.56]);
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, scenes, totalDur, renderFps = 20, outFps = 30, assetsDir } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));

const imgs = {
  s1: imgDataUrl(path.join(assetsDir, 's1_browser_hero.jpg')),
  s3: imgDataUrl(path.join(assetsDir, 's3_browser_scope.jpg')),
  s4: imgDataUrl(path.join(assetsDir, 's4_web_elements.jpg')),
  s7: imgDataUrl(path.join(assetsDir, 's7_data_extract.jpg')),
  s8: imgDataUrl(path.join(assetsDir, 's8_reliability.jpg')),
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
