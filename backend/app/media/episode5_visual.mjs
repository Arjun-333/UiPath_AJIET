import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 5 Bespoke Visual Storytelling Engine — ZERO generic 4-card grids!
 * 8 distinct animated visual archetypes:
 *   S1: Hero + 100x Message Box duplication chaos vs 1 Loop comparison
 *   S2: Orbiting SVG Loop Track (packet laps 1->5)
 *   S3: Conveyor Belt Queue -> Glowing CurrentItem Scanner (Alex -> Rahul -> Priya)
 *   S4: Conceptual UiPath Studio IDE (For Each<String> + live Welcome popups!)
 *   S5: Animated SVG Flowchart Diamond (counter <= 5? -> TRUE loop / FALSE exit)
 *   S6: Conceptual UiPath Studio IDE (While + live counter 1->6 & evaluator!)
 *   S7: Split Battle (Auto-advancing For Each vs spinning RED Infinite Loop Trap!)
 *   S8: Visual Recap + Animated Spreadsheet Data Table preview (Ep 6 teaser!)
 */
const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: radial-gradient(circle at 20% 0%, #172554 0%, #0b1120 48%, #070b14 100%);
    color: #f1f5f9; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(11,17,32,0.92); border-bottom: 1px solid rgba(56,189,248,0.22);
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #f8fafc; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #fb923c; box-shadow: 0 0 10px #fb923c; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge {
    padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #fcd34d; background: rgba(245,158,11,0.14); border: 1px solid rgba(251,191,36,0.45);
  }
  .prov-badge.diag { color: #7dd3fc; background: rgba(14,165,233,0.16); border-color: rgba(56,189,248,0.45); }
  .prov-badge.brand { color: #cbd5e1; background: rgba(148,163,184,0.14); border-color: rgba(148,163,184,0.35); }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #e2e8f0; background: #1e293b; border: 1px solid rgba(148,163,184,0.28); }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid rgba(56,189,248,0.28); background: #0f172a;
    box-shadow: 0 24px 60px rgba(0,0,0,0.45);
  }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg,#38bdf8,#818cf8,#fb923c); z-index: 95; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; will-change: transform, opacity; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: rgba(15,23,42,0.94); border: 1px solid #1e293b; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: #0f172a; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: #334155; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg,#0284c7,#fa5a1e); border-radius: 999px; width: 0%; }

  /* IDE Shell */
  .ide { position: absolute; inset: 0; display: flex; flex-direction: column; background: #f8fafc; color: #0f172a; }
  .ide-titlebar { height: 36px; background: #e8eff8; border-bottom: 1px solid #cbd5e1; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #334155; }
  .win-dots { display: flex; gap: 7px; align-items: center; }
  .wd { width: 10px; height: 10px; border-radius: 50%; background: #94a3b8; }
  .ide-ribbon { height: 44px; background: #ffffff; border-bottom: 1px solid #d5e0ec; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; }
  .rgroup { display: flex; gap: 8px; align-items: center; }
  .rbtn { padding: 5px 14px; border-radius: 7px; font-size: 13px; font-weight: 700; color: #334155; background: #f1f5f9; border: 1px solid #cbd5e1; }
  .rbtn.active { background: #e0f2fe; border-color: #0284c7; color: #0369a1; }
  .rbtn.run { background: #dcfce7; border-color: #16a34a; color: #166534; }
  .ide-body { flex: 1; display: grid; grid-template-columns: 280px 1fr 340px; min-height: 0; }
  .panel-left { background: #f8fafc; border-right: 1px solid #cbd5e1; }
  .panel-center { background: #fff; background-image: radial-gradient(#cbd5e1 1.1px, transparent 1.1px); background-size: 24px 24px; position: relative; display: flex; align-items: center; justify-content: center; }
  .panel-right { background: #f8fafc; border-left: 1px solid #cbd5e1; }
  .panel-head { height: 32px; padding: 0 14px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; align-items: center; font-size: 12px; font-weight: 800; letter-spacing: 0.8px; color: #475569; text-transform: uppercase; }
  .tree-item { margin: 6px 12px; padding: 8px 11px; border-radius: 8px; font-size: 14px; color: #1e293b; display: flex; align-items: center; gap: 9px; border: 1.5px solid #e2e8f0; background: #fff; }
  .tree-item.sel { background: #e0f2fe; border-color: #0284c7; color: #0c4a6e; font-weight: 700; }
  .ico { width: 22px; height: 22px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; }
  .prop-list { padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; }
  .prop-row { display: grid; grid-template-columns: 108px 1fr; gap: 8px; align-items: center; padding: 8px 10px; border-radius: 7px; background: #fff; border: 1.5px solid #e2e8f0; font-size: 13px; }
  .prop-row.hi { border-color: #0284c7; background: #e0f2fe; }
  .ide-bottom { height: 106px; flex-shrink: 0; background: #fff; border-top: 2px solid #cbd5e1; }
  .var-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .var-table th { text-align: left; padding: 6px 14px; color: #64748b; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
  .var-table td { padding: 8px 14px; border-bottom: 1px solid #f1f5f9; }
  .modal-card {
    width: 470px; background: #fff; border: 2.5px solid #0284c7; border-radius: 16px;
    box-shadow: 0 26px 56px rgba(15,23,42,0.22); overflow: hidden;
  }
  .modal-head { padding: 11px 18px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; }
  .modal-body { padding: 26px 22px; text-align: center; }
  .mbtn { padding: 8px 26px; border-radius: 8px; font-size: 14px; font-weight: 800; background: #0284c7; color: #fff; border: none; margin-top: 12px; }
  .xl-tbl { width: 100%; border-collapse: collapse; font-size: 16px; }
  .xl-tbl th { background: #0f172a; color: #fff; padding: 10px 14px; text-align: left; font-size: 13px; letter-spacing: 0.6px; }
  .xl-tbl td { padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: 600; }
`;

function buildHtml() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot" id="bdot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 5 • BEGINNERS</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport"><div class="beat-bar" id="beatBar"></div>

    <!-- SCENE 1: HERO + 100x BOX CHAOS VS 1 LOOP (DARK, ZERO HARSH WHITE BOXES) -->
    <div class="scene" id="sc1" style="background:radial-gradient(circle at 80% 18%,rgba(56,189,248,0.24),transparent 46%),radial-gradient(circle at 12% 85%,rgba(251,146,60,0.18),transparent 44%),#0b1120; padding:52px 66px; display:grid; grid-template-columns:1.05fr 0.95fr; gap:44px; align-items:center;">
      <div>
        <div style="font-size:15px; font-weight:800; letter-spacing:2px; color:#38bdf8; margin-bottom:14px;">UIPATH COMMUNITY AJIET • EPISODE 5</div>
        <div style="font-size:66px; font-weight:800; line-height:1.05; margin-bottom:16px; color:#f8fafc;">UiPath <span style="color:#fb923c;">Loops</span><br/>Explained</div>
        <div style="font-size:25px; font-weight:600; color:#cbd5e1; margin-bottom:28px;">For Each &amp; While — stop repeating activities manually!</div>
        <div style="display:flex; gap:14px; align-items:center;">
          <span style="padding:11px 22px; border-radius:12px; background:rgba(14,165,233,0.18); border:2px solid #38bdf8; color:#e0f2fe; font-size:18px; font-weight:800;">For Each</span>
          <span style="padding:11px 22px; border-radius:12px; background:rgba(251,146,60,0.18); border:2px solid #fb923c; color:#ffedd5; font-size:18px; font-weight:800;">While Loop</span>
          <span style="padding:11px 22px; border-radius:12px; background:rgba(16,185,129,0.18); border:2px solid #10b981; color:#a7f3d0; font-size:18px; font-weight:800;">Zero Manual Copies</span>
        </div>
      </div>
      <div style="display:grid; grid-template-rows:1fr 1fr; gap:20px;">
        <div id="s1bad" style="background:rgba(127,29,29,0.28); border:2.5px solid #ef4444; border-radius:20px; padding:22px; position:relative; overflow:hidden;">
          <div style="font-size:13px; font-weight:900; color:#fca5a5; letter-spacing:1.2px; margin-bottom:10px;">✕ WITHOUT LOOPS (100 DUPLICATES!)</div>
          <div id="s1chaos" style="display:grid; grid-template-columns:repeat(6,1fr); gap:7px;"></div>
        </div>
        <div id="s1good" style="background:rgba(6,78,59,0.34); border:2.5px solid #10b981; border-radius:20px; padding:24px; display:flex; align-items:center; justify-content:space-between;">
          <div>
            <div style="font-size:13px; font-weight:900; color:#6ee7b7; letter-spacing:1.2px; margin-bottom:6px;">✓ WITH A LOOP</div>
            <div style="font-size:28px; font-weight:800; color:#ecfdf5;">1 Activity → Runs <span class="mono" style="color:#34d399;" id="s1cnt">100</span>×</div>
          </div>
          <svg width="96" height="96" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(16,185,129,0.25)" stroke-width="10"/>
            <circle id="s1ring" cx="50" cy="50" r="36" fill="none" stroke="#34d399" stroke-width="10" stroke-dasharray="160 70" stroke-linecap="round" transform="rotate(0 50 50)"/>
          </svg>
        </div>
      </div>
    </div>

    <!-- SCENE 2: 3-STAGE PROGRESSIVE VISUAL (ORBIT -> 5 BOXES VS 1 -> DUAL TRACK) -->
    <div class="scene" id="sc2" style="background:radial-gradient(circle at 25% 50%,rgba(56,189,248,0.16),transparent 48%),#0f172a;">
      <!-- Stage A (0..38%): Orbiting SVG Loop Track -->
      <div id="s2stA" style="position:absolute; inset:0; padding:44px 66px; display:grid; grid-template-columns:1fr 1fr; gap:44px; align-items:center;">
        <div style="display:flex; justify-content:center;">
          <svg width="520" height="520" viewBox="0 0 560 560">
            <circle cx="280" cy="280" r="190" fill="none" stroke="#1e293b" stroke-width="34"/>
            <circle id="s2arc" cx="280" cy="280" r="190" fill="none" stroke="#38bdf8" stroke-width="14" stroke-dasharray="280 920" stroke-linecap="round"/>
            <g id="s2orbiter"><circle cx="280" cy="90" r="24" fill="#fb923c" stroke="#0f172a" stroke-width="6"/><text x="280" y="96" text-anchor="middle" fill="#0f172a" font-size="16" font-weight="800" id="s2orbTxt">1</text></g>
            <text x="280" y="238" text-anchor="middle" fill="#94a3b8" font-size="18" font-weight="800" letter-spacing="2">ITERATION</text>
            <text x="280" y="330" text-anchor="middle" fill="#f8fafc" font-size="94" font-weight="800" id="s2num">1 / 5</text>
            <text x="280" y="378" text-anchor="middle" fill="#38bdf8" font-size="20" font-weight="700">Same Logic • Repeats Automatically</text>
          </svg>
        </div>
        <div style="display:flex; flex-direction:column; gap:18px;">
          <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#38bdf8;">WHAT IS A LOOP?</div>
          <div style="font-size:50px; font-weight:800; line-height:1.1; color:#f8fafc;">Write Once.<br/>Repeat Automatically.</div>
          <div style="font-size:21px; color:#cbd5e1;">Instead of duplicating activities, place them inside a loop and let UiPath execute them repeatedly.</div>
        </div>
      </div>
      <!-- Stage B (38..72%): Without Loop (5 copies) vs With Loop (1 block) -->
      <div id="s2stB" style="position:absolute; inset:0; padding:44px 66px; display:grid; grid-template-columns:1fr 1fr; gap:44px; align-items:center; opacity:0;">
        <div style="background:rgba(127,29,29,0.28); border:3px solid #ef4444; border-radius:22px; padding:34px 36px; display:flex; flex-direction:column; justify-content:center; gap:14px;">
          <div style="font-size:15px; font-weight:900; color:#fca5a5; letter-spacing:1.4px; margin-bottom:4px;">✕ WITHOUT A LOOP (5 ACTIVITIES)</div>
          ${[1,2,3,4,5].map(n=>`<div style="padding:15px 20px; border-radius:10px; background:#0f172a; border:1.5px solid #ef4444; font-family:Ubuntu Mono; font-size:21px; font-weight:700; color:#fecaca;">Display Number: ${n}</div>`).join('')}
        </div>
        <div style="background:rgba(6,78,59,0.30); border:3px solid #10b981; border-radius:22px; padding:42px; display:flex; flex-direction:column; justify-content:center; gap:22px; text-align:center;">
          <div style="font-size:15px; font-weight:900; color:#6ee7b7; letter-spacing:1.4px;">✓ WITH A LOOP (1 CLEAN BLOCK)</div>
          <div style="padding:44px 30px; border-radius:18px; background:#0f172a; border:2.5px solid #10b981; font-family:Ubuntu Mono; font-size:32px; font-weight:800; color:#34d399; line-height:1.4;">Repeat (1 → 5)<br/><span style="color:#f8fafc; font-size:24px;">Display Number: i</span></div>
          <div style="font-size:21px; color:#a7f3d0; font-weight:600;">Works for Excel rows, files, emails &amp; lists!</div>
        </div>
      </div>
      <!-- Stage C (72..100%): Two Loop Types Overview -->
      <div id="s2stC" style="position:absolute; inset:0; padding:44px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px; opacity:0;">
        <div style="text-align:center; font-size:44px; font-weight:800; color:#f8fafc;">2 Core UiPath Looping Activities</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:36px;">
          <div style="padding:36px; border-radius:22px; background:rgba(14,165,233,0.16); border:3px solid #38bdf8; text-align:center;">
            <div style="font-size:16px; font-weight:900; color:#7dd3fc; margin-bottom:8px;">① COLLECTION-BASED</div>
            <div style="font-size:42px; font-weight:800; color:#f8fafc; margin-bottom:10px;">For Each</div>
            <div style="font-size:20px; color:#e0f2fe;">Process every item in a list, folder, or Excel table automatically.</div>
          </div>
          <div style="padding:36px; border-radius:22px; background:rgba(251,146,60,0.16); border:3px solid #fb923c; text-align:center;">
            <div style="font-size:16px; font-weight:900; color:#fdba74; margin-bottom:8px;">② CONDITION-BASED</div>
            <div style="font-size:42px; font-weight:800; color:#f8fafc; margin-bottom:10px;">While</div>
            <div style="font-size:20px; color:#ffedd5;">Repeat activities as long as a Boolean condition stays True.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- SCENE 3: 3-STAGE PROGRESSIVE VISUAL (COLLECTIONS -> CONVEYOR BELT -> DONE SUMMARY) -->
    <div class="scene" id="sc3" style="background:radial-gradient(circle at 50% 45%,rgba(129,140,248,0.16),transparent 52%),#0b1120;">
      <!-- Stage A (0..32%): What is a Collection? -->
      <div id="s3stA" style="position:absolute; inset:0; padding:48px 66px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:26px;">
        <div style="font-size:14px; font-weight:800; letter-spacing:1.8px; color:#38bdf8;">WHAT IS A COLLECTION?</div>
        <div style="font-size:46px; font-weight:800; color:#f8fafc;">A Group of Values Processed One by One</div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:28px; width:100%; max-width:1180px;">
          <div style="padding:28px; border-radius:18px; background:#111c33; border:2.5px solid #38bdf8; text-align:center;"><div style="font-size:44px;margin-bottom:8px;">👥</div><div style="font-size:24px;font-weight:800;color:#e0f2fe;">Student Names</div><div class="mono" style="color:#7dd3fc;margin-top:6px;">["Alex", "Rahul", "Priya"]</div></div>
          <div style="padding:28px; border-radius:18px; background:#111c33; border:2.5px solid #818cf8; text-align:center;"><div style="font-size:44px;margin-bottom:8px;">📁</div><div style="font-size:24px;font-weight:800;color:#e0e7ff;">Folder Files</div><div class="mono" style="color:#a5b4fc;margin-top:6px;">["inv1.pdf", "inv2.pdf"]</div></div>
          <div style="padding:28px; border-radius:18px; background:#111c33; border:2.5px solid #10b981; text-align:center;"><div style="font-size:44px;margin-bottom:8px;">📊</div><div style="font-size:24px;font-weight:800;color:#d1fae5;">Excel Records</div><div class="mono" style="color:#6ee7b7;margin-top:6px;">Row 1 → Row 2 → Row N</div></div>
        </div>
      </div>
      <!-- Stage B (32..78%): Conveyor Belt CurrentItem Scanner -->
      <div id="s3stB" style="position:absolute; inset:0; padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px; opacity:0;">
        <div style="text-align:center;">
          <div style="font-size:14px; font-weight:800; letter-spacing:1.8px; color:#38bdf8; margin-bottom:6px;">HOW FOR EACH PROCESSES A COLLECTION</div>
          <div style="font-size:46px; font-weight:800; color:#f8fafc;">The <span class="mono" style="color:#fb923c;">CurrentItem</span> Conveyor Belt</div>
        </div>
        <div style="position:relative; height:240px; min-height:240px; flex-shrink:0; width:100%; border-radius:26px; background:#111c33; border:3px solid #334155; overflow:hidden; display:flex; align-items:center; justify-content:center;">
          <div style="position:absolute; left:0; right:0; top:50%; height:10px; background:repeating-linear-gradient(90deg,#94a3b8 0 28px,transparent 28px 52px); transform:translateY(-50%);" id="s3belt"></div>
          <div style="position:relative; z-index:20; width:350px; height:162px; border-radius:22px; border:4px solid #fb923c; background:#0f172a; box-shadow:0 0 0 10px rgba(251,146,60,0.18), 0 22px 44px rgba(0,0,0,0.55); display:flex; flex-direction:column; align-items:center; justify-content:center;">
            <div style="font-size:12px; font-weight:900; letter-spacing:1.5px; color:#fb923c; margin-bottom:8px;">ACTIVE: CurrentItem</div>
            <div class="mono" id="s3active" style="font-size:44px; font-weight:800; color:#f8fafc;">"Alex"</div>
          </div>
          <div id="s3p0" style="position:absolute; z-index:6; padding:16px 32px; border-radius:999px; background:#0284c7; color:#fff; font-size:24px; font-weight:800;">Alex</div>
          <div id="s3p1" style="position:absolute; z-index:6; padding:16px 32px; border-radius:999px; background:#7c3aed; color:#fff; font-size:24px; font-weight:800;">Rahul</div>
          <div id="s3p2" style="position:absolute; z-index:6; padding:16px 32px; border-radius:999px; background:#059669; color:#fff; font-size:24px; font-weight:800;">Priya</div>
        </div>
        <div style="display:flex; justify-content:center; gap:24px; font-size:20px; font-weight:700;">
          <span id="s3st0" style="padding:10px 22px; border-radius:12px; border:2px solid #334155; background:#1e293b; color:#f8fafc;">1. Alex</span>
          <span style="color:#64748b;">→</span>
          <span id="s3st1" style="padding:10px 22px; border-radius:12px; border:2px solid #334155; background:#1e293b; color:#f8fafc;">2. Rahul</span>
          <span style="color:#64748b;">→</span>
          <span id="s3st2" style="padding:10px 22px; border-radius:12px; border:2px solid #334155; background:#1e293b; color:#f8fafc;">3. Priya</span>
          <span style="color:#64748b;">→</span>
          <span id="s3st3" style="padding:10px 22px; border-radius:12px; border:2px solid #10b981; background:rgba(16,185,129,0.20); color:#6ee7b7;">Loop Complete ✓</span>
        </div>
      </div>
      <!-- Stage C (78..100%): Auto-Exit Summary -->
      <div id="s3stC" style="position:absolute; inset:0; padding:48px 66px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:22px; opacity:0;">
        <div style="padding:10px 24px; border-radius:999px; background:rgba(16,185,129,0.22); border:2px solid #10b981; color:#6ee7b7; font-size:16px; font-weight:900; letter-spacing:1.4px;">ALL 3 ITEMS PROCESSED ✓</div>
        <div style="font-size:46px; font-weight:800; color:#f8fafc;">Loop Finishes Automatically</div>
        <div style="display:flex; gap:18px;">
          <span style="padding:14px 28px; border-radius:14px; background:#064e3b; border:2px solid #10b981; color:#ecfdf5; font-size:22px; font-weight:800;">✓ Alex</span>
          <span style="padding:14px 28px; border-radius:14px; background:#064e3b; border:2px solid #10b981; color:#ecfdf5; font-size:22px; font-weight:800;">✓ Rahul</span>
          <span style="padding:14px 28px; border-radius:14px; background:#064e3b; border:2px solid #10b981; color:#ecfdf5; font-size:22px; font-weight:800;">✓ Priya</span>
        </div>
      </div>
    </div>

    <!-- SCENE 4: LIVE IDE — FOR EACH WORKFLOW -->
    <div class="scene" id="sc4">
      <div class="ide">
        <div class="ide-titlebar"><div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:8px;font-weight:700;">UiPath Studio (Conceptual View) — ForEachDemo • Main.xaml</span></div><span>For Each&lt;String&gt;</span></div>
        <div class="ide-ribbon"><div class="rgroup"><div class="rbtn active">Design</div><div class="rbtn run">▶ Run</div></div><div class="rbtn">Save</div></div>
        <div class="ide-body">
          <div class="panel-left"><div class="panel-head">Activities</div>
            <div class="tree-item sel"><span class="ico" style="background:#fa5a1e;">FE</span>For Each</div>
            <div class="tree-item"><span class="ico" style="background:#16a34a;">M</span>Message Box</div>
          </div>
          <div class="panel-center">
            <div style="position:relative; width:640px;">
              <div style="background:#fff; border:2.5px solid #fa5a1e; border-radius:14px; overflow:hidden; box-shadow:0 16px 36px rgba(15,23,42,0.09);">
                <div style="padding:10px 16px; background:#fff7ed; border-bottom:1.5px solid #fed7aa; font-weight:800; color:#9a3412; display:flex; justify-content:space-between;">
                  <span>For Each&lt;String&gt;</span><span class="mono">item in students</span>
                </div>
                <div style="padding:16px;">
                  <div style="display:flex; gap:10px; justify-content:center; margin-bottom:16px;">
                    ${['Alex','Rahul','Priya','Sneha'].map((n,i)=>`<span id="s4n${i}" class="mono" style="padding:8px 16px; border-radius:10px; border:2px solid #cbd5e1; font-size:17px; font-weight:800;">"${n}"</span>`).join('')}
                  </div>
                  <div style="padding:16px; border-radius:10px; background:#f0fdf4; border:2px solid #16a34a; text-align:center;">
                    <div style="font-size:12px; font-weight:900; color:#15803d; margin-bottom:4px;">BODY • MESSAGE BOX</div>
                    <div class="mono" style="font-size:20px; font-weight:800; color:#0f172a;">"Welcome, " + item + "!"</div>
                  </div>
                </div>
              </div>
              <div id="s4pop" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; opacity:0;">
                <div class="modal-card"><div class="modal-head"><span>Message Box Output</span><span>×</span></div>
                  <div class="modal-body">
                    <div id="s4pBadge" style="display:inline-block; padding:4px 12px; border-radius:999px; background:#e0f2fe; color:#0369a1; font-size:13px; font-weight:800; margin-bottom:8px;">Iteration 1 of 4</div>
                    <div id="s4pTxt" style="font-size:32px; font-weight:800;">Welcome, Alex!</div>
                    <button class="mbtn">OK</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="panel-right"><div class="panel-head">Properties</div><div class="prop-list">
            <div class="prop-row hi"><span style="color:#64748b;font-weight:700;">TypeArgument</span><span class="mono" style="font-weight:800;color:#0284c7;">String</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Current item</span><span class="mono" style="font-weight:800;" id="s4cur">"Alex"</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Iteration</span><span class="mono" style="font-weight:800;" id="s4it">1 / 4</span></div>
          </div></div>
        </div>
        <div class="ide-bottom"><table class="var-table"><thead><tr><th>Name</th><th>Type</th><th>Value</th></tr></thead><tbody><tr><td class="mono">item</td><td>String</td><td class="mono" id="s4v">"Alex"</td></tr></tbody></table></div>
      </div>
    </div>

    <!-- SCENE 5: ANIMATED SVG FLOWCHART DIAMOND (DARK) -->
    <div class="scene" id="sc5" style="background:radial-gradient(circle at 50% 45%,rgba(56,189,248,0.14),transparent 52%),#0b1120; display:flex; align-items:center; justify-content:center; padding:34px;">
      <svg width="1600" height="680" viewBox="0 0 1600 680">
        <!-- Start -->
        <rect x="70" y="290" width="240" height="92" rx="18" fill="#0f172a"/>
        <text x="190" y="328" text-anchor="middle" fill="#94a3b8" font-size="14" font-weight="800">INITIALIZE</text>
        <text x="190" y="362" text-anchor="middle" fill="#fff" font-size="26" font-weight="800" font-family="Ubuntu Mono">counter = 1</text>
        <line x1="310" y1="336" x2="430" y2="336" stroke="#0284c7" stroke-width="8"/>
        <!-- Decision Diamond -->
        <polygon id="s5dia" points="620,170 810,336 620,502 430,336" fill="#e0f2fe" stroke="#0284c7" stroke-width="6"/>
        <text x="620" y="318" text-anchor="middle" fill="#0369a1" font-size="16" font-weight="800">CONDITION</text>
        <text x="620" y="356" text-anchor="middle" fill="#0f172a" font-size="30" font-weight="800" font-family="Ubuntu Mono">counter &lt;= 5</text>
        <text id="s5eval" x="620" y="396" text-anchor="middle" fill="#16a34a" font-size="22" font-weight="800">1 &lt;= 5 → TRUE ✓</text>
        <!-- TRUE branch -> Body -> Loop back -->
        <line x1="810" y1="336" x2="960" y2="336" stroke="#16a34a" stroke-width="8"/>
        <text x="885" y="316" text-anchor="middle" fill="#16a34a" font-size="18" font-weight="800">TRUE</text>
        <rect id="s5body" x="960" y="254" width="320" height="164" rx="20" fill="#dcfce7" stroke="#16a34a" stroke-width="5"/>
        <text x="1120" y="298" text-anchor="middle" fill="#14532d" font-size="16" font-weight="800">LOOP BODY</text>
        <text x="1120" y="340" text-anchor="middle" fill="#0f172a" font-size="24" font-weight="800" font-family="Ubuntu Mono" id="s5print">Print: 1</text>
        <text x="1120" y="384" text-anchor="middle" fill="#047857" font-size="22" font-weight="800" font-family="Ubuntu Mono">counter = counter + 1</text>
        <!-- Curved Loop-back arrow -->
        <path id="s5loopPath" d="M1120,254 C1120,86 620,86 620,164" fill="none" stroke="#16a34a" stroke-width="7" stroke-dasharray="18 12"/>
        <!-- FALSE exit -->
        <line x1="620" y1="502" x2="620" y2="570" stroke="#dc2626" stroke-width="8"/>
        <rect id="s5stop" x="490" y="570" width="260" height="82" rx="16" fill="#fee2e2" stroke="#dc2626" stroke-width="5"/>
        <text x="620" y="619" text-anchor="middle" fill="#7f1d1d" font-size="24" font-weight="800">FALSE → STOP LOOP</text>
        <!-- Big Counter Badge -->
        <rect x="1330" y="266" width="210" height="140" rx="24" fill="#0f172a"/>
        <text x="1435" y="308" text-anchor="middle" fill="#94a3b8" font-size="15" font-weight="800">COUNTER</text>
        <text id="s5big" x="1435" y="378" text-anchor="middle" fill="#38bdf8" font-size="76" font-weight="800" font-family="Ubuntu Mono">1</text>
      </svg>
    </div>

    <!-- SCENE 6: LIVE IDE — WHILE WORKFLOW -->
    <div class="scene" id="sc6">
      <div class="ide">
        <div class="ide-titlebar"><div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:8px;font-weight:700;">UiPath Studio (Conceptual View) — WhileCounter • Main.xaml</span></div><span>While Loop</span></div>
        <div class="ide-ribbon"><div class="rgroup"><div class="rbtn active">Design</div><div class="rbtn run">▶ Run</div></div><div class="rbtn">Save</div></div>
        <div class="ide-body">
          <div class="panel-left"><div class="panel-head">Activities</div>
            <div class="tree-item"><span class="ico" style="background:#0284c7;">=</span>Assign</div>
            <div class="tree-item sel"><span class="ico" style="background:#fa5a1e;">W</span>While</div>
            <div class="tree-item"><span class="ico" style="background:#16a34a;">M</span>Message Box</div>
          </div>
          <div class="panel-center">
            <div style="position:relative; width:640px;">
              <div style="background:#fff; border:2.5px solid #0284c7; border-radius:14px; overflow:hidden; box-shadow:0 16px 36px rgba(15,23,42,0.09);">
                <div style="padding:10px 16px; background:#e0f2fe; border-bottom:1.5px solid #7dd3fc; font-weight:800; color:#0c4a6e; display:flex; justify-content:space-between;">
                  <span>While</span><span class="mono" id="s6cond">counter &lt;= 5  (TRUE)</span>
                </div>
                <div style="padding:16px; display:flex; flex-direction:column; gap:10px;">
                  <div style="padding:12px; border-radius:10px; background:#f0fdf4; border:1.5px solid #16a34a;" class="mono"><b>Message Box:</b> "Current number: " + counter.ToString()</div>
                  <div style="padding:12px; border-radius:10px; background:#fff7ed; border:1.5px solid #fa5a1e;" class="mono"><b>Assign:</b> counter = counter + 1</div>
                </div>
              </div>
              <div id="s6pop" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; opacity:0;">
                <div class="modal-card"><div class="modal-head"><span>Message Box Output</span><span>×</span></div>
                  <div class="modal-body">
                    <div id="s6pTxt" class="mono" style="font-size:32px; font-weight:800; color:#0f172a;">Current number: 1</div>
                    <button class="mbtn">OK</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="panel-right"><div class="panel-head">Live State</div><div class="prop-list">
            <div class="prop-row hi"><span style="color:#64748b;font-weight:700;">counter</span><span class="mono" style="font-size:22px;font-weight:800;color:#0284c7;" id="s6cnt">1</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Condition</span><span class="mono" style="font-weight:800;" id="s6eval">True</span></div>
          </div></div>
        </div>
        <div class="ide-bottom"><table class="var-table"><thead><tr><th>Name</th><th>Type</th><th>Value</th></tr></thead><tbody><tr><td class="mono">counter</td><td>Int32</td><td class="mono" id="s6v">1</td></tr></tbody></table></div>
      </div>
    </div>

    <!-- SCENE 7: SPLIT BATTLE (DARK, HIGH-CONTRAST PILLS) -->
    <div class="scene" id="sc7" style="background:radial-gradient(circle at 75% 40%,rgba(239,68,68,0.18),transparent 48%),#0b1120; padding:46px 66px; display:grid; grid-template-columns:1fr 1fr; gap:36px; align-items:center;">
      <div style="background:rgba(6,78,59,0.30); border:3px solid #10b981; border-radius:24px; padding:34px; text-align:center; height:470px; display:flex; flex-direction:column; justify-content:center; gap:18px;">
        <div style="font-size:14px; font-weight:900; color:#6ee7b7; letter-spacing:1.6px;">SAFE • AUTO-ADVANCING</div>
        <div style="font-size:38px; font-weight:800; color:#ecfdf5;">For Each Loop</div>
        <div style="display:flex; justify-content:center; gap:12px;">
          ${['File 1','File 2','File 3','Done ✓'].map((x,i)=>`<span id="s7f${i}" style="padding:12px 16px; border-radius:12px; background:#0f172a; border:2px solid #10b981; color:#ecfdf5; font-weight:800; font-size:16px;">${x}</span>`).join('')}
        </div>
        <div style="font-size:19px; color:#a7f3d0; font-weight:600;">Stops automatically when the collection ends.</div>
      </div>
      <div id="s7trap" style="background:rgba(127,29,29,0.30); border:3px solid #ef4444; border-radius:24px; padding:34px; text-align:center; height:470px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;">
        <div style="font-size:14px; font-weight:900; color:#fca5a5; letter-spacing:1.6px;">⚠ DANGER IN WHILE LOOPS</div>
        <div style="font-size:38px; font-weight:800; color:#fef2f2;">Infinite Loop Trap</div>
        <svg width="136" height="136" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(239,68,68,0.28)" stroke-width="12"/>
          <circle id="s7spin" cx="60" cy="60" r="44" fill="none" stroke="#f87171" stroke-width="12" stroke-dasharray="90 190" stroke-linecap="round"/>
          <text x="60" y="69" text-anchor="middle" fill="#fecaca" font-size="26" font-weight="900">∞</text>
        </svg>
        <div class="mono" style="font-size:18px; font-weight:800; color:#fecaca;">counter = 1 (forgot +1) → 1 &lt;= 5 FOREVER!</div>
      </div>
    </div>

    <!-- SCENE 8: RECAP + ANIMATED DATA TABLE TEASER (DARK) -->
    <div class="scene" id="sc8" style="background:radial-gradient(circle at 80% 25%,rgba(56,189,248,0.20),transparent 45%),#0b1120; padding:48px 66px; display:grid; grid-template-columns:1fr 1.08fr; gap:44px; align-items:center;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:8px;">EPISODE 5 COMPLETE ✓</div>
        <div style="font-size:48px; font-weight:800; margin-bottom:20px;">Loops Mastered!</div>
        <div style="display:flex; flex-direction:column; gap:12px; font-size:20px; font-weight:700;">
          <div style="padding:14px 18px; border-radius:12px; background:#e0f2fe; color:#0c4a6e;">✓ For Each + CurrentItem</div>
          <div style="padding:14px 18px; border-radius:12px; background:#fff7ed; color:#9a3412;">✓ While + Counter Condition</div>
          <div style="padding:14px 18px; border-radius:12px; background:#fee2e2; color:#7f1d1d;">✓ Avoid Infinite Loops</div>
        </div>
      </div>
      <div style="background:#111c33; border:2.5px solid #38bdf8; border-radius:22px; padding:30px; box-shadow:0 22px 46px rgba(14,165,233,0.22); color:#f8fafc;">
        <div style="font-size:14px; font-weight:800; letter-spacing:1.5px; color:#fb923c; margin-bottom:6px;">UP NEXT • EPISODE 6</div>
        <div style="font-size:36px; font-weight:800; margin-bottom:16px; color:#f8fafc;">Data Tables in UiPath</div>
        <table class="xl-tbl" style="background:#0f172a; color:#f8fafc;">
          <thead><tr><th>StudentName</th><th>Marks</th><th>Result</th></tr></thead>
          <tbody>
            <tr id="s8r0"><td>Alex</td><td class="mono">85</td><td style="color:#16a34a;">Pass ✓</td></tr>
            <tr id="s8r1"><td>Rahul</td><td class="mono">72</td><td style="color:#16a34a;">Pass ✓</td></tr>
            <tr id="s8r2"><td>Priya</td><td class="mono">38</td><td style="color:#dc2626;">Fail ✗</td></tr>
          </tbody>
        </table>
      </div>
    </div>

  </div>
  <div class="caption-dock"></div>
  <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>

<script>
const $ = id => document.getElementById(id);
const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
const ease = t => 1 - Math.pow(1 - clamp(t), 3);
const lerp = (a,b,t) => a + (b-a)*clamp(t);
// Populate 18 mini Message Box chaos tiles in Scene 1
$('s1chaos').innerHTML = Array.from({length:18}, (_,i)=>\`<div id="ch\${i}" style="padding:6px 4px;border-radius:6px;background:rgba(15,23,42,0.85);border:1.5px solid rgba(248,113,113,0.55);font-size:10px;font-weight:800;color:#fecaca;text-align:center;">Msg #\${i+1}</div>\`).join('');

function enterScene(id, tSec, dur) {
  const el = $(id), inP = clamp(tSec/0.22), rem = dur - tSec, outP = rem < 0.18 ? clamp((0.18-rem)/0.18) : 0;
  // Crisp full-frame centering (zero shrinking away from viewport edges!)
  const beatZ = 1.0 + 0.015 * (0.5 - 0.5 * Math.cos(tSec * 0.65));
  el.style.opacity = String(Math.min(inP, 1 - outP));
  el.style.transform = \`translateX(\${(lerp(24,0,ease(inP)) - lerp(0,20,ease(outP))).toFixed(1)}px) scale(\${beatZ.toFixed(4)})\`;
}

window.setFrame = (si, tSec, dur, gp) => {
  for (let i=1;i<=8;i++) { $('sc'+i).style.opacity='0'; $('sc'+i).style.transform='none'; }
  const u = clamp(tSec / Math.max(0.001, dur));
  $('pfill').style.width = (gp*100).toFixed(2)+'%';
  $('beatBar').style.width = (u*100).toFixed(2)+'%';
  $('bdot').style.transform = \`scale(\${1+0.25*Math.sin(gp*90)})\`;
  const badge = $('topBadge'), chap = $('topChapter');

  if (si === 0) {
    enterScene('sc1', tSec, dur); badge.textContent='EPISODE 5 • BEGINNERS'; badge.className='prov-badge brand'; chap.textContent='Scene 1 • Introduction';
    $('s1ring').setAttribute('transform', \`rotate(\${(tSec*110)%360} 50 50)\`);
    const lit = Math.floor((tSec*6)%18);
    for (let i=0;i<18;i++) { $('ch'+i).style.background = i===lit ? 'rgba(239,68,68,0.65)' : 'rgba(15,23,42,0.85)'; $('ch'+i).style.transform = i===lit ? 'scale(1.10)' : 'none'; }
    $('s1bad').style.transform = (u > 0.25 && u < 0.55) ? 'scale(1.03)' : 'none';
    $('s1good').style.transform = (u >= 0.55) ? 'scale(1.03)' : 'none';
    return;
  }
  if (si === 1) {
    enterScene('sc2', tSec, dur); badge.textContent='ANIMATION • LOOP TRACK'; badge.className='prov-badge diag'; chap.textContent='Scene 2 • What Are Loops?';
    $('s2stA').style.opacity = u < 0.38 ? '1' : '0';
    $('s2stB').style.opacity = (u >= 0.38 && u < 0.72) ? '1' : '0';
    $('s2stC').style.opacity = u >= 0.72 ? '1' : '0';
    const lap = (tSec * 0.45) % 5, deg = (lap % 1) * 360, n = Math.floor(lap) + 1;
    $('s2orbiter').setAttribute('transform', \`rotate(\${deg.toFixed(1)} 280 280)\`);
    $('s2arc').setAttribute('transform', \`rotate(\${(deg-45).toFixed(1)} 280 280)\`);
    $('s2orbTxt').textContent = String(n);
    $('s2num').textContent = \`\${n} / 5\`;
    return;
  }
  if (si === 2) {
    enterScene('sc3', tSec, dur); badge.textContent='ANIMATION • CONVEYOR BELT'; badge.className='prov-badge diag'; chap.textContent='Scene 3 • For Each Concept';
    $('s3stA').style.opacity = u < 0.32 ? '1' : '0';
    $('s3stB').style.opacity = (u >= 0.32 && u < 0.78) ? '1' : '0';
    $('s3stC').style.opacity = u >= 0.78 ? '1' : '0';
    const beltX = (tSec * 90) % 52;
    $('s3belt').style.backgroundPositionX = beltX.toFixed(1) + 'px';
    const names = ['Alex','Rahul','Priya'];
    const cyc = (tSec * 0.35) % 3, activeIdx = Math.floor(cyc);
    $('s3active').textContent = \`"\${names[activeIdx]}"\`;
    for (let i=0;i<3;i++) {
      const dist = ((i - cyc + 3) % 3);
      const x = dist < 1 ? lerp(880, 1500, dist) : lerp(180, 880, (3 - dist)/2);
      $('s3p'+i).style.left = (x - 70).toFixed(1) + 'px';
      $('s3p'+i).style.top = '90px';
      $('s3p'+i).style.opacity = String(i === activeIdx ? 0 : 0.92);
      $('s3st'+i).style.borderColor = i === activeIdx ? '#fb923c' : '#334155';
      $('s3st'+i).style.background = i === activeIdx ? 'rgba(251,146,60,0.20)' : '#1e293b';
      $('s3st'+i).style.color = '#f8fafc';
    }
    return;
  }
  if (si === 3) {
    enterScene('sc4', tSec, dur); badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 4 • Build For Each';
    const names = ['Alex','Rahul','Priya','Sneha'];
    const idx = Math.min(3, Math.floor(clamp((tSec - dur*0.45) / Math.max(1, dur*0.50)) * 4));
    const showing = tSec >= dur*0.45;
    for (let i=0;i<4;i++) {
      $('s4n'+i).style.background = (showing && i===idx) ? '#e0f2fe' : '#fff';
      $('s4n'+i).style.borderColor = (showing && i===idx) ? '#0284c7' : '#cbd5e1';
    }
    $('s4pop').style.opacity = showing ? '1' : '0';
    $('s4pBadge').textContent = \`Iteration \${idx+1} of 4\`;
    $('s4pTxt').textContent = \`Welcome, \${names[idx]}!\`;
    $('s4cur').textContent = \`"\${names[idx]}"\`;
    $('s4v').textContent = \`"\${names[idx]}"\`;
    $('s4it').textContent = \`\${idx+1} / 4\`;
    return;
  }
  if (si === 4) {
    enterScene('sc5', tSec, dur); badge.textContent='FLOWCHART • WHILE LOOP'; badge.className='prov-badge diag'; chap.textContent='Scene 5 • While Concept';
    $('s5loopPath').setAttribute('stroke-dashoffset', String(-(tSec*80)%30));
    const step = Math.floor((tSec * 0.45) % 6) + 1;
    const isStop = step === 6;
    $('s5big').textContent = String(step);
    $('s5eval').textContent = isStop ? '6 <= 5 → FALSE ✗' : \`\${step} <= 5 → TRUE ✓\`;
    $('s5eval').setAttribute('fill', isStop ? '#dc2626' : '#16a34a');
    $('s5print').textContent = isStop ? 'Loop Exited' : \`Print: \${step}\`;
    $('s5stop').setAttribute('fill', isStop ? '#fecaca' : '#fee2e2');
    return;
  }
  if (si === 5) {
    enterScene('sc6', tSec, dur); badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 6 • Build While';
    const running = tSec >= dur*0.42;
    const step = Math.min(6, Math.floor(clamp((tSec - dur*0.42) / Math.max(1, dur*0.52)) * 6) + 1);
    const stop = step === 6;
    $('s6cnt').textContent = String(step); $('s6v').textContent = String(step);
    $('s6eval').textContent = stop ? 'False (Stopped)' : 'True';
    $('s6eval').style.color = stop ? '#dc2626' : '#16a34a';
    $('s6cond').textContent = stop ? 'counter <= 5  (FALSE)' : 'counter <= 5  (TRUE)';
    $('s6pop').style.opacity = (running && !stop) ? '1' : '0';
    $('s6pTxt').textContent = \`Current number: \${step}\`;
    return;
  }
  if (si === 6) {
    enterScene('sc7', tSec, dur); badge.textContent='COMPARISON • INFINITE LOOP GUARD'; badge.className='prov-badge diag'; chap.textContent='Scene 7 • For Each vs While';
    $('s7spin').setAttribute('transform', \`rotate(\${(tSec*240)%360} 60 60)\`);
    const fi = Math.floor((tSec*1.1)%4);
    for (let i=0;i<4;i++) {
      $('s7f'+i).style.background = i===fi ? '#10b981' : '#0f172a';
      $('s7f'+i).style.color = i===fi ? '#052e16' : '#ecfdf5';
      $('s7f'+i).style.transform = i===fi ? 'scale(1.08)' : 'none';
    }
    $('s7trap').style.transform = \`translateX(\${(Math.sin(tSec*22)*2.5).toFixed(1)}px)\`;
    return;
  }
  enterScene('sc8', tSec, dur); badge.textContent='RECAP & UP NEXT'; badge.className='prov-badge brand'; chap.textContent='Scene 8 • Recap & Outro';
  const ri = Math.floor((tSec*0.9)%3);
  for (let i=0;i<3;i++) $('s8r'+i).style.background = i===ri ? 'rgba(56,189,248,0.22)' : '#0f172a';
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
