import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 3 Continuous Animated Motion Engine v2 — Word-Synced, Zero Slow-Mo Reveals
 * - Snappy 0.22s real-time scene transitions (never slow fraction-based fades!)
 * - Cards are crisp & visible immediately — zero sluggish opacity creeping
 * - Every highlight, cursor action, modal pop, error shake & pill triggers on exact TTS word cues
 */
const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: linear-gradient(135deg, #f8fbff 0%, #eef5fc 55%, #f6f9fe 100%);
    color: #0f172a;
    display: flex; flex-direction: column;
    position: relative;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255, 255, 255, 0.96);
    border-bottom: 1px solid #d7e3f1;
    padding: 0 42px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #0f172a; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #fa5a1e; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge {
    padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #b45309; background: #fffbeb; border: 1px solid #fcd34d;
  }
  .prov-badge.diag { color: #0369a1; background: #e0f2fe; border-color: #7dd3fc; }
  .prov-badge.brand { color: #334155; background: #f1f5f9; border-color: #cbd5e1; }
  .chapter-pill {
    padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700;
    color: #0f172a; background: #e2ecf7; border: 1px solid #cbd5e1;
  }

  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #d4e1f0;
    background: #ffffff;
    box-shadow: 0 18px 42px rgba(15, 23, 42, 0.06);
  }
  .cam { position: absolute; inset: 0; transform-origin: 0 0; will-change: transform; }
  .scene { position: absolute; inset: 0; opacity: 0; pointer-events: none; will-change: transform, opacity; }

  .caption-dock {
    height: 146px; flex-shrink: 0; z-index: 40;
    margin: 14px 42px 0; padding: 14px 24px;
    border-radius: 14px 14px 0 0;
    background: rgba(15, 23, 42, 0.94);
    border: 1px solid #1e293b; border-bottom: none;
    display: flex; align-items: flex-start;
  }
  .footer {
    height: 40px; flex-shrink: 0; z-index: 40; background: #0f172a;
    padding: 0 42px 8px; display: flex; align-items: center; justify-content: center;
  }
  .progress-track { width: 100%; height: 5px; background: #334155; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, #0284c7, #fa5a1e); border-radius: 999px; width: 0%; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }
  .orb { position: absolute; border-radius: 50%; pointer-events: none; filter: blur(36px); opacity: 0.42; z-index: 0; }

  .ide { position: absolute; inset: 0; display: flex; flex-direction: column; background: #f8fafc; color: #0f172a; }
  .ide-titlebar {
    height: 38px; background: #e8eff8; border-bottom: 1px solid #cbd5e1;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
    font-size: 13px; color: #334155;
  }
  .win-dots { display: flex; gap: 7px; align-items: center; }
  .wd { width: 10px; height: 10px; border-radius: 50%; background: #94a3b8; }
  .ide-ribbon {
    height: 46px; background: #ffffff; border-bottom: 1px solid #d5e0ec;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
  }
  .rgroup { display: flex; align-items: center; gap: 8px; }
  .rbtn {
    padding: 6px 14px; border-radius: 7px; font-size: 13px; font-weight: 700;
    color: #334155; background: #f1f5f9; border: 1px solid #cbd5e1;
  }
  .rbtn.active { background: #e0f2fe; border-color: #0284c7; color: #0369a1; }
  .rbtn.run { background: #dcfce7; border-color: #16a34a; color: #166534; }
  .ide-body { flex: 1; display: grid; grid-template-columns: 310px 1fr 370px; min-height: 0; }
  .panel { display: flex; flex-direction: column; min-height: 0; }
  .panel-left { background: #f8fafc; border-right: 1px solid #cbd5e1; }
  .panel-center {
    background: #ffffff;
    background-image: radial-gradient(#cbd5e1 1.1px, transparent 1.1px);
    background-size: 24px 24px;
    position: relative;
  }
  .panel-right { background: #f8fafc; border-left: 1px solid #cbd5e1; }
  .panel-head {
    height: 34px; padding: 0 14px; background: #eff4fa; border-bottom: 1px solid #cbd5e1;
    display: flex; align-items: center; justify-content: space-between;
    font-size: 12px; font-weight: 800; letter-spacing: 0.8px; color: #475569; text-transform: uppercase;
  }
  .tree-item {
    margin: 5px 12px; padding: 8px 11px; border-radius: 8px; font-size: 14px; color: #1e293b;
    display: flex; align-items: center; gap: 9px; border: 1.5px solid #e2e8f0; background: #fff;
  }
  .tree-item.sel { background: #e0f2fe; border-color: #0284c7; color: #0c4a6e; font-weight: 700; transform: translateX(4px); }
  .ico { width: 22px; height: 22px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; flex-shrink: 0; }

  .seq-box {
    width: 660px; background: #ffffff; border: 2px solid #cbd5e1; border-radius: 14px;
    overflow: hidden; box-shadow: 0 16px 38px rgba(15,23,42,0.08);
  }
  .seq-head {
    padding: 9px 16px; background: #eff4fa; border-bottom: 1px solid #cbd5e1;
    display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 800; color: #1e293b;
  }
  .seq-body { padding: 12px 16px; display: flex; flex-direction: column; gap: 7px; }
  .act-card {
    background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 8px 12px;
    display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px;
  }
  .act-card.active { background: #e0f2fe; border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2,132,199,0.20); }
  .act-card.running { background: #dcfce7; border-color: #16a34a; box-shadow: 0 0 0 3px rgba(22,163,74,0.22); }

  .ide-bottom { height: 156px; flex-shrink: 0; background: #ffffff; border-top: 2px solid #cbd5e1; display: flex; flex-direction: column; position: relative; }
  .bot-tabs { height: 32px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; align-items: center; padding: 0 14px; gap: 18px; font-size: 12px; font-weight: 800; }
  .btab { color: #64748b; padding: 6px 2px; }
  .btab.active { color: #0284c7; border-bottom: 2px solid #0284c7; }
  .var-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .var-table th { text-align: left; padding: 6px 14px; color: #64748b; font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
  .var-table td { padding: 7px 14px; color: #0f172a; border-bottom: 1px solid #f1f5f9; }
  .var-table tr.hi td { background: #e0f2fe; font-weight: 700; color: #0c4a6e; }
  .var-table tr.live td { background: #dcfce7; font-weight: 700; color: #14532d; }

  .prop-list { padding: 10px 14px; display: flex; flex-direction: column; gap: 7px; }
  .prop-row {
    display: grid; grid-template-columns: 104px 1fr; gap: 8px; align-items: center;
    padding: 7px 9px; border-radius: 7px; background: #fff; border: 1.5px solid #e2e8f0; font-size: 13px;
  }
  .prop-row.hi { border-color: #0284c7; background: #e0f2fe; }

  .step-pill {
    position: absolute; top: 12px; left: 18px; padding: 6px 14px; border-radius: 999px;
    font-size: 13px; font-weight: 800; background: #0f172a; color: #f8fafc; z-index: 6;
    box-shadow: 0 6px 16px rgba(15,23,42,0.18);
  }
  .modal-ov {
    position: absolute; inset: 0; background: rgba(15, 23, 42, 0.42); z-index: 60;
    display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none;
  }
  .modal-card {
    width: 560px; background: #ffffff; border: 2px solid #cbd5e1; border-radius: 16px;
    box-shadow: 0 28px 64px rgba(15,23,42,0.22); overflow: hidden; color: #0f172a;
  }
  .modal-head { padding: 12px 20px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 15px; font-weight: 800; }
  .modal-body { padding: 22px; display: flex; flex-direction: column; gap: 12px; }
  .modal-input { padding: 11px 15px; border-radius: 9px; background: #f8fafc; border: 2px solid #0284c7; font-size: 22px; font-weight: 700; color: #0f172a; min-height: 50px; }
  .modal-foot { padding: 0 22px 18px; display: flex; justify-content: flex-end; }
  .mbtn { padding: 9px 26px; border-radius: 8px; font-size: 15px; font-weight: 800; background: #0284c7; color: #fff; border: none; }

  #cursor { position: absolute; width: 32px; height: 32px; z-index: 90; pointer-events: none; opacity: 0; filter: drop-shadow(0 4px 8px rgba(15,23,42,0.35)); }
  #ripple { position: absolute; width: 70px; height: 70px; border-radius: 50%; border: 4px solid #0284c7; z-index: 85; pointer-events: none; opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
  #dataPill {
    position: absolute; z-index: 82; pointer-events: none; opacity: 0;
    padding: 9px 20px; border-radius: 999px;
    background: linear-gradient(90deg, #0284c7, #059669); color: #fff;
    font-size: 16px; font-weight: 800; box-shadow: 0 12px 26px rgba(2,132,199,0.35);
    transform: translate(-50%, -50%);
  }
  .fade-light { position: absolute; inset: 0; background: #f6f9fe; opacity: 0; z-index: 120; pointer-events: none; }
  .dt-prog { height: 5px; width: 0%; border-radius: 999px; margin-top: 6px; }
  .stamp {
    position: absolute; top: 14px; right: 16px; padding: 5px 12px; border-radius: 8px;
    border: 2px solid #dc2626; color: #dc2626; font-size: 12px; font-weight: 900; letter-spacing: 1px;
    transform: rotate(-7deg); opacity: 0; background: rgba(254,242,242,0.95);
  }
  .vfx-layer {
    position: absolute; inset: 0; pointer-events: none; z-index: 2; overflow: hidden;
  }
  .vfx-dot {
    position: absolute; width: 7px; height: 7px; border-radius: 50%;
    background: #0284c7; opacity: 0.16;
  }
  .vfx-dot.org { background: #fa5a1e; opacity: 0.14; }
  .beat-bar {
    position: absolute; top: 0; left: 0; height: 4px; width: 0%;
    background: linear-gradient(90deg, #0284c7, #38bdf8, #fa5a1e);
    z-index: 95; border-radius: 0 99px 99px 0;
  }
`;

function buildHtml() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot" id="bdot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 3 • BEGINNERS</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>

  <div class="viewport">
    <div class="cam" id="cam">

      <!-- SCENE 1 -->
      <div class="scene" id="sc1" style="background:linear-gradient(135deg,#ffffff 0%,#f0f7ff 100%); padding:54px 66px; display:grid; grid-template-columns:1.18fr 0.82fr; gap:44px; align-items:center;">
        <div class="orb" id="orb1a" style="width:420px;height:420px;background:#7dd3fc;top:-80px;right:-60px;"></div>
        <div class="orb" id="orb1b" style="width:360px;height:360px;background:#fed7aa;bottom:-90px;left:-60px;"></div>
        <div style="position:relative;z-index:2;">
          <div style="font-size:15px; font-weight:800; letter-spacing:2px; color:#0284c7; margin-bottom:14px;">UIPATH COMMUNITY AJIET • EPISODE 3</div>
          <div style="font-size:64px; font-weight:800; line-height:1.06; color:#0f172a; margin-bottom:18px;">Variables &amp; <span style="color:#fa5a1e;">Data Types</span></div>
          <div style="font-size:26px; font-weight:600; color:#475569; margin-bottom:30px;">Store, reuse &amp; manage data inside your automations.</div>
          <div style="display:flex; gap:12px; flex-wrap:wrap;">
            ${['String', 'Int32', 'Double', 'Boolean', 'Assign Activity'].map((c, i) => `
              <span id="s1c${i}" style="padding:10px 18px; border-radius:10px; background:#f8fafc; border:2px solid #cbd5e1; font-size:17px; font-weight:700; color:#1e293b;">${c}</span>`).join('')}
          </div>
        </div>
        <div id="s1right" style="position:relative;z-index:2; background:#ffffff; border:2px solid #bae6fd; border-radius:20px; padding:32px; box-shadow:0 22px 48px rgba(14,116,144,0.12); display:flex; flex-direction:column; gap:16px;">
          <div style="font-size:13px; font-weight:800; letter-spacing:1.4px; color:#ea580c;">PREVIOUSLY ON EPISODE 2</div>
          <div style="font-size:24px; font-weight:800; color:#0f172a;">Activities &amp; Sequences ✓</div>
          <div style="display:flex; align-items:center; gap:8px; color:#0284c7; font-size:14px; font-weight:800;">
            <span style="flex:1; height:3px; background:linear-gradient(90deg,#0284c7,#fa5a1e); border-radius:99px;"></span>NEXT STEP ↓
          </div>
          <div style="font-size:13px; font-weight:800; letter-spacing:1.4px; color:#0284c7;">TODAY'S BIG QUESTION</div>
          <div style="font-size:24px; font-weight:700; color:#0f172a; line-height:1.35;">Where does collected user data actually go?</div>
          <div id="s1goal" style="padding:14px 18px; border-radius:12px; background:#e0f2fe; border:2px solid #38bdf8; font-size:17px; font-weight:800; color:#0c4a6e;">
            Build: Student Information Automation
          </div>
        </div>
      </div>

      <!-- SCENE 2 -->
      <div class="scene" id="sc2" style="background:linear-gradient(135deg, #ffffff 0%, #f1f7fd 100%); padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:28px;">
        <div>
          <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">THE LABELED CONTAINER METAPHOR</div>
          <div style="font-size:44px; font-weight:800; color:#0f172a;">What Are Variables?</div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1.1fr; gap:44px; align-items:center;">
          <div id="s2scope" style="display:flex; flex-direction:column; align-items:center; gap:16px; padding:28px; border-radius:28px; border:3px dashed #7dd3fc; background:rgba(224,242,254,0.28);">
            <div style="font-size:12px; font-weight:900; letter-spacing:1.6px; color:#0369a1;">SCOPE: SEQUENCE CONTAINER</div>
            <div id="s2box" style="width:410px; border-radius:22px; background:#ffffff; border:3px solid #0284c7; box-shadow:0 24px 50px rgba(2,132,199,0.18); overflow:hidden;">
              <div style="padding:12px 22px; background:#0284c7; color:#fff; display:flex; justify-content:space-between; font-size:16px; font-weight:800;">
                <span class="mono">studentName</span><span>String</span>
              </div>
              <div style="padding:40px 24px; text-align:center; background:#f0f9ff;">
                <div style="font-size:13px; color:#64748b; font-weight:800; margin-bottom:8px;">STORED VALUE IN MEMORY</div>
                <div id="s2val" class="mono" style="font-size:44px; font-weight:800; color:#0f172a;">"Alex"</div>
              </div>
              <div style="padding:10px 22px; background:#e0f2fe; font-size:14px; font-weight:700; color:#0369a1; text-align:center;">
                Reused by any activity inside this scope
              </div>
            </div>
            <div id="s2flowTag" style="padding:7px 16px; border-radius:999px; background:#fff; border:1.5px solid #cbd5e1; font-size:14px; font-weight:700; color:#334155;">
              Input Dialog → <span class="mono" style="color:#0284c7;">studentName</span> → Message Box
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:18px;">
            ${[
              ['1. NAME', '#0284c7', 'Identifies the variable', 'Example: studentName, studentMarks'],
              ['2. DATA TYPE', '#fa5a1e', 'Defines what kind of data fits', 'Example: String, Int32, Double, Boolean'],
              ['3. SCOPE', '#059669', 'Controls where it is accessible', 'Example: Sequence or Flowchart container'],
            ].map((p, i) => `
              <div id="s2p${i}" style="padding:22px 28px; border-radius:16px; background:#ffffff; border:2.5px solid #cbd5e1; box-shadow:0 10px 24px rgba(15,23,42,0.05);">
                <div style="font-size:13px; font-weight:800; letter-spacing:1.4px; color:${p[1]}; margin-bottom:6px;">${p[0]}</div>
                <div style="font-size:24px; font-weight:800; color:#0f172a; margin-bottom:4px;">${p[2]}</div>
                <div class="mono" style="font-size:15px; color:#64748b;">${p[3]}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- SCENE 3 -->
      <div class="scene" id="sc3">
        <div class="ide">
          <div class="ide-titlebar">
            <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:10px; font-weight:700;">UiPath Studio (Conceptual View) — Variables Panel</span></div>
            <span>Main.xaml</span>
          </div>
          <div class="panel-center" style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; padding:26px;">
            <div class="step-pill" id="s3banner">Step 1: Open Variables Panel</div>
            <div class="seq-box" style="width:720px; padding:26px; text-align:center;">
              <div style="font-size:22px; font-weight:800; color:#0f172a; margin-bottom:10px;">Sequence — Student Greeting</div>
              <div style="display:flex; justify-content:center; gap:12px; margin-bottom:12px;">
                <span id="s3vbadge" style="padding:8px 18px; border-radius:999px; background:#e0f2fe; border:2px solid #0284c7; font-size:15px; font-weight:800; color:#0c4a6e;">var: studentName (String)</span>
                <span id="s3sbadge" style="padding:8px 18px; border-radius:999px; background:#dcfce7; border:2px solid #16a34a; font-size:15px; font-weight:800; color:#14532d;">Scope: Sequence</span>
              </div>
              <div style="font-size:16px; color:#64748b;">Clear, descriptive names make workflows easy to read, maintain &amp; debug.</div>
            </div>
            <div id="s3tip" style="display:flex; gap:16px;">
              <span style="padding:8px 16px; border-radius:10px; background:#ecfdf5; border:1.5px solid #10b981; font-size:15px; font-weight:700; color:#065f46;">✓ studentName</span>
              <span style="padding:8px 16px; border-radius:10px; background:#fef2f2; border:1.5px solid #ef4444; font-size:15px; font-weight:700; color:#991b1b;">✗ var1 / temp / x</span>
            </div>
          </div>
          <div class="ide-bottom" style="height:260px;">
            <div class="bot-tabs"><span class="btab active">Variables</span><span class="btab">Arguments</span><span class="btab">Imports</span></div>
            <table class="var-table">
              <thead><tr><th>Name</th><th>Variable type</th><th>Scope</th><th>Default</th></tr></thead>
              <tbody>
                <tr id="s3row" class="hi">
                  <td class="mono" id="s3name"></td>
                  <td id="s3type" style="color:#0284c7; font-weight:800;"></td>
                  <td>Sequence</td>
                  <td class="mono" style="color:#64748b;">""</td>
                </tr>
                <tr><td colspan="4" style="padding:14px; color:#0284c7; font-weight:800;">+ Create Variable</td></tr>
              </tbody>
            </table>
            <div id="s3dd" style="position:absolute; left:490px; bottom:58px; width:220px; background:#fff; border:2px solid #0284c7; border-radius:10px; box-shadow:0 16px 36px rgba(15,23,42,0.16); padding:6px; opacity:0; z-index:40;">
              <div style="padding:7px 12px; border-radius:6px; font-size:14px; font-weight:700; background:#e0f2fe; color:#0369a1;">String (Text)</div>
              <div style="padding:7px 12px; font-size:14px; color:#334155;">Int32 (Whole #)</div>
              <div style="padding:7px 12px; font-size:14px; color:#334155;">Double (Decimal)</div>
              <div style="padding:7px 12px; font-size:14px; color:#334155;">Boolean (True/False)</div>
            </div>
          </div>
        </div>
      </div>

      <!-- SCENE 4: 4 DATA TYPES — ALL VISIBLE IMMEDIATELY, EXACT WORD-CUE SPOTLIGHT -->
      <div class="scene" id="sc4" style="background:linear-gradient(135deg, #f8fbff 0%, #eef5fc 100%); padding:48px 58px; display:flex; flex-direction:column; justify-content:center; gap:28px;">
        <div>
          <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">CHOOSING THE RIGHT CONTAINER</div>
          <div style="font-size:44px; font-weight:800; color:#0f172a;">4 Common UiPath Data Types</div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:24px;">
          ${[
            ['String', '#0284c7', '#e0f2fe', 'Text Values', 'Student name, department, emails', '"Alex"'],
            ['Int32', '#fa5a1e', '#fff1e6', 'Whole Numbers', 'Age, counts, student ID', '21'],
            ['Double', '#7c3aed', '#f3e8ff', 'Decimal Values', 'Marks, percentages, prices', '87.5'],
            ['Boolean', '#059669', '#dcfce7', 'True or False', 'Passed exam? Valid record?', 'True'],
          ].map((dt, i) => `
            <div id="s4c${i}" style="background:#ffffff; border:2.5px solid #cbd5e1; border-radius:20px; padding:26px 24px; box-shadow:0 16px 36px rgba(15,23,42,0.06); display:flex; flex-direction:column; gap:12px;">
              <div style="display:inline-block; align-self:flex-start; padding:6px 14px; border-radius:999px; background:${dt[2]}; color:${dt[1]}; font-size:13px; font-weight:800;">${dt[3]}</div>
              <div class="mono" style="font-size:38px; font-weight:800; color:${dt[1]};">${dt[0]}</div>
              <div style="font-size:17px; color:#475569; line-height:1.45;">${dt[4]}</div>
              <div class="mono" style="margin-top:6px; padding:12px 14px; border-radius:10px; background:#f8fafc; border:1.5px solid #e2e8f0; font-size:22px; font-weight:800; color:#0f172a; text-align:center;">${dt[5]}</div>
              <div class="dt-prog" id="s4bar${i}" style="background:${dt[1]};"></div>
            </div>`).join('')}
        </div>
        <div style="padding:16px 24px; border-radius:12px; background:#0f172a; color:#f8fafc; font-size:18px; font-weight:600; text-align:center;">
          Right data type = fewer bugs, clean math, accurate comparisons &amp; safer workflows.
        </div>
      </div>

      <!-- SCENE 5: ASSIGN ACTIVITY — ALL VISIBLE, ACTIVE WORD-SYNCED DEMOS -->
      <div class="scene" id="sc5" style="background:linear-gradient(135deg, #ffffff 0%, #f1f7fd 100%); padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:28px;">
        <div>
          <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">UPDATING &amp; CONVERTING VALUES</div>
          <div style="font-size:44px; font-weight:800; color:#0f172a;">The Assign Activity</div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:30px;">
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div id="s5a0" style="background:#fff; border:2.5px solid #cbd5e1; border-radius:16px; padding:22px 26px;">
              <div style="font-size:13px; font-weight:800; color:#0284c7; margin-bottom:10px;">ASSIGN #1 · STRING</div>
              <div style="display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:center;" class="mono">
                <div style="padding:12px; border-radius:9px; background:#e0f2fe; font-size:20px; font-weight:800; color:#0c4a6e;">studentName</div>
                <span style="font-size:24px; font-weight:800; color:#0284c7;">=</span>
                <div id="s5v0" style="padding:12px; border-radius:9px; background:#f8fafc; border:1.5px solid #cbd5e1; font-size:20px; font-weight:800; min-height:48px;">"Alex"</div>
              </div>
            </div>
            <div id="s5a1" style="background:#fff; border:2.5px solid #cbd5e1; border-radius:16px; padding:22px 26px;">
              <div style="font-size:13px; font-weight:800; color:#fa5a1e; margin-bottom:10px;">ASSIGN #2 · INT32</div>
              <div style="display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:center;" class="mono">
                <div style="padding:12px; border-radius:9px; background:#fff1e6; font-size:20px; font-weight:800; color:#9a3412;">studentAge</div>
                <span style="font-size:24px; font-weight:800; color:#fa5a1e;">=</span>
                <div id="s5v1" style="padding:12px; border-radius:9px; background:#f8fafc; border:1.5px solid #cbd5e1; font-size:20px; font-weight:800; min-height:48px;">21</div>
              </div>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div id="s5bad" style="position:relative; background:#fef2f2; border:2.5px solid #ef4444; border-radius:16px; padding:24px;">
              <div class="stamp" id="s5stamp">TYPE ERROR</div>
              <div style="font-size:14px; font-weight:800; color:#b91c1c; margin-bottom:10px;">✕ TYPE MISMATCH ERROR</div>
              <div class="mono" style="font-size:21px; font-weight:800; color:#7f1d1d;">Int32 age = "Alex"</div>
              <div style="font-size:16px; color:#991b1b; margin-top:8px;">Cannot assign text directly to an integer variable!</div>
            </div>
            <div id="s5good" style="background:#ecfdf5; border:2.5px solid #10b981; border-radius:16px; padding:24px;">
              <div style="font-size:14px; font-weight:800; color:#047857; margin-bottom:10px;">✓ CONVERT TEXT → INTEGER</div>
              <div class="mono" style="font-size:21px; font-weight:800; color:#064e3b;">studentMarks = CInt("75") → 75</div>
              <div style="font-size:16px; color:#065f46; margin-top:8px;">Safe conversion before math or comparisons.</div>
            </div>
          </div>
        </div>
      </div>

      <!-- SCENE 6: STUDENT INFO AUTOMATION -->
      <div class="scene" id="sc6">
        <div class="ide">
          <div class="ide-titlebar">
            <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:10px; font-weight:700;">UiPath Studio (Conceptual Simulation) — StudentInfoAutomation</span></div>
            <span>Main.xaml • Windows (VB)</span>
          </div>
          <div class="ide-ribbon">
            <div class="rgroup"><span class="rbtn active">Design</span><span class="rbtn" id="s6run">▶ Run File</span><span class="rbtn">Save</span></div>
            <span style="font-size:12px; color:#64748b;">Project: <strong style="color:#0f172a;">StudentInfoAutomation</strong></span>
          </div>
          <div class="ide-body">
            <div class="panel panel-left">
              <div class="panel-head"><span>Activities</span><span>Available</span></div>
              <div class="tree-item"><span class="ico" style="background:#0284c7">In</span><span>Input Dialog</span></div>
              <div class="tree-item"><span class="ico" style="background:#fa5a1e">As</span><span>Assign</span></div>
              <div class="tree-item"><span class="ico" style="background:#059669">Mb</span><span>Message Box</span></div>
            </div>
            <div class="panel panel-center" style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:14px;">
              <div class="step-pill" id="s6banner">Build Student Information Automation</div>
              <div class="seq-box" style="margin-top:26px;">
                <div class="seq-head"><span>Sequence — Student Info Workflow</span><span style="font-size:12px; color:#64748b;">Top → Bottom</span></div>
                <div class="seq-body">
                  <div class="act-card" id="a6_1"><span><strong style="color:#0284c7;">1. Input Dialog</strong> · Enter Student Name</span><span class="mono">→ studentName</span></div>
                  <div class="act-card" id="a6_2"><span><strong style="color:#0284c7;">2. Input Dialog</strong> · Enter Marks</span><span class="mono">→ marksInput</span></div>
                  <div class="act-card" id="a6_3"><span><strong style="color:#fa5a1e;">3. Assign</strong> · Convert to Int32</span><span class="mono">studentMarks = CInt(marksInput)</span></div>
                  <div class="act-card" id="a6_4"><span><strong style="color:#fa5a1e;">4. Assign</strong> · Check Pass Condition</span><span class="mono">hasPassed = studentMarks &gt;= 40</span></div>
                  <div class="act-card" id="a6_5"><span><strong style="color:#059669;">5. Message Box</strong> · Display Result</span><span class="mono">Name + Marks + Passed</span></div>
                </div>
              </div>
            </div>
            <div class="panel panel-right">
              <div class="panel-head"><span>Live Evaluation</span><span>VB</span></div>
              <div class="prop-list">
                <div class="prop-row" id="p6_1"><span style="color:#64748b;font-weight:700;">studentName</span><span class="mono" id="pv6_1">—</span></div>
                <div class="prop-row" id="p6_2"><span style="color:#64748b;font-weight:700;">marksInput</span><span class="mono" id="pv6_2">—</span></div>
                <div class="prop-row" id="p6_3"><span style="color:#64748b;font-weight:700;">studentMarks</span><span class="mono" id="pv6_3">—</span></div>
                <div class="prop-row" id="p6_4"><span style="color:#64748b;font-weight:700;">hasPassed</span><span class="mono" id="pv6_4">—</span></div>
              </div>
            </div>
          </div>
          <div class="ide-bottom">
            <div class="bot-tabs"><span class="btab active">Variables (Live Values)</span></div>
            <table class="var-table">
              <thead><tr><th>Name</th><th>Type</th><th>Scope</th><th>Value</th></tr></thead>
              <tbody>
                <tr id="vr1"><td class="mono">studentName</td><td>String</td><td>Sequence</td><td class="mono" id="vv1">""</td></tr>
                <tr id="vr2"><td class="mono">marksInput</td><td>String</td><td>Sequence</td><td class="mono" id="vv2">""</td></tr>
                <tr id="vr3"><td class="mono">studentMarks</td><td>Int32</td><td>Sequence</td><td class="mono" id="vv3">0</td></tr>
                <tr id="vr4"><td class="mono">hasPassed</td><td>Boolean</td><td>Sequence</td><td class="mono" id="vv4">False</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="modal-ov" id="m6in">
          <div class="modal-card" id="m6inCard">
            <div class="modal-head"><span id="m6title">Input Dialog</span><span style="color:#b45309;font-size:11px;">CONCEPTUAL POPUP</span></div>
            <div class="modal-body">
              <div id="m6lbl" style="font-size:18px; color:#334155;">Enter value:</div>
              <div class="modal-input" id="m6val"></div>
            </div>
            <div class="modal-foot"><button class="mbtn">OK</button></div>
          </div>
        </div>
        <div class="modal-ov" id="m6msg">
          <div class="modal-card" id="m6msgCard" style="border-color:#10b981;">
            <div class="modal-head"><span>Student Result</span><span style="color:#059669;font-size:11px;">CONCEPTUAL POPUP</span></div>
            <div class="modal-body">
              <div style="font-size:24px; font-weight:800; line-height:1.55; padding:18px 22px; border-radius:12px; background:#ecfdf5; border:1.5px solid #10b981; color:#064e3b;">
                Student Name: Alex<br/>Marks: 75<br/>Result: <span style="color:#059669;">Passed ✓</span>
              </div>
            </div>
            <div class="modal-foot"><button class="mbtn" style="background:#059669;">OK</button></div>
          </div>
        </div>
      </div>

      <!-- SCENE 7 -->
      <div class="scene" id="sc7" style="background:linear-gradient(135deg,#ffffff 0%,#f0f7ff 100%); padding:54px 66px; display:grid; grid-template-columns:1.1fr 0.9fr; gap:44px; align-items:center;">
        <div>
          <div style="font-size:14px; font-weight:800; letter-spacing:2px; color:#0284c7; margin-bottom:12px;">QUICK RECAP • EPISODE 3</div>
          <div style="font-size:50px; font-weight:800; line-height:1.1; color:#0f172a; margin-bottom:24px;">You Mastered Variables &amp; Data Types!</div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${[
              'Variables store & reuse data (Name · Type · Scope)',
              'String, Int32, Double & Boolean fundamentals',
              'Assign activity + CInt() type conversion',
              'Built Student Information Automation ✓',
            ].map((t, i) => `
              <div id="s7i${i}" style="padding:13px 18px; border-radius:12px; background:#f8fafc; border:2px solid #cbd5e1; font-size:18px; font-weight:700; color:#1e293b;">${t}</div>`).join('')}
          </div>
        </div>
        <div id="s7card" style="background:#f0f9ff; border:2.5px solid #38bdf8; border-radius:22px; padding:36px; box-shadow:0 22px 48px rgba(14,116,144,0.14);">
          <div style="font-size:13px; font-weight:800; letter-spacing:1.6px; color:#ea580c; margin-bottom:12px;">UP NEXT • EPISODE 4</div>
          <div style="font-size:34px; font-weight:800; color:#0f172a; line-height:1.2; margin-bottom:14px;">Conditional Logic in UiPath</div>
          <div style="font-size:19px; color:#334155; font-weight:600; margin-bottom:22px;">If, Else &amp; Switch activities — teach your bots to make smart decisions.</div>
          <div style="display:flex; gap:10px; margin-bottom:22px;">
            ${['If', 'Else', 'Switch'].map((x, i) => `<span id="s7ch${i}" style="padding:9px 20px; border-radius:10px; background:#fff; border:2px solid #0284c7; font-family:Ubuntu Mono,monospace; font-size:17px; font-weight:800; color:#0369a1;">${x}</span>`).join('')}
          </div>
          <div style="font-size:15px; font-weight:800; color:#0284c7;">UiPath Community AJIET — <span style="color:#fa5a1e;">Learn. Automate. Innovate.</span></div>
        </div>
      </div>

      <div class="vfx-layer" id="vfxLayer">
        ${Array.from({length: 14}, (_, i) => `<div class="vfx-dot ${i%3===0?'org':''}" id="vd${i}"></div>`).join('')}
      </div>
      <div class="beat-bar" id="beatBar"></div>
      <div id="dataPill"></div>
      <div id="ripple"></div>
      <svg id="cursor" viewBox="0 0 28 28">
        <path d="M4 3 L4 23 L9.5 18 L14 26 L17.5 24 L13 16 L20 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
      </svg>
    </div>
  </div>

  <div class="caption-dock"></div>
  <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>

<script>
const $ = id => document.getElementById(id);
const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*clamp(t);
const ease = t => { t=clamp(t); return t<0.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; };
const easeOutBack = t => { t=clamp(t); const c1=1.70158, c3=c1+1; return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2); };
const seg = (t,a,b) => ease((t-a)/Math.max(0.001, b-a));
const typeStr = (s,t,a,b) => {
  if (t < a) return '';
  if (t >= b) return s;
  const n = Math.floor(((t-a)/(b-a))*s.length + 0.001);
  return s.slice(0, Math.min(s.length, Math.max(0, n))) + (Math.floor(t*10)%2===0 ? '|' : '');
};
function glide(t, pts) {
  if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
  for (let i=0;i<pts.length-1;i++){
    if (t <= pts[i+1][0]){
      const p = ease((t-pts[i][0])/Math.max(0.001, pts[i+1][0]-pts[i][0]));
      return [lerp(pts[i][1],pts[i+1][1],p), lerp(pts[i][2],pts[i+1][2],p)];
    }
  }
  return [pts[pts.length-1][1], pts[pts.length-1][2]];
}
function showCur(x,y,vis=true){ $('cursor').style.opacity=vis?'1':'0'; $('cursor').style.left=x+'px'; $('cursor').style.top=y+'px'; }
function showRipple(x,y,tSec,t0){
  const dt = (tSec - t0) / 0.45;
  if (dt >= 0 && dt <= 1) {
    $('ripple').style.opacity = String(1 - dt);
    $('ripple').style.left = x + 'px'; $('ripple').style.top = y + 'px';
    $('ripple').style.transform = \`translate(-50%,-50%) scale(\${lerp(0.25, 1.35, dt)})\`;
  }
}
function setCam(s,cx,cy){
  const W=1836,H=800;
  const tx=Math.min(0,Math.max(W-W*s,W/2-cx*W*s));
  const ty=Math.min(0,Math.max(H-H*s,H/2-cy*H*s));
  $('cam').style.transform=\`translate(\${tx.toFixed(1)}px,\${ty.toFixed(1)}px) scale(\${s.toFixed(4)})\`;
}
// Snappy 0.22s real-time scene transition (ZERO slow-mo fades!)
function enterScene(id, tSec, dur) {
  const el = $(id);
  const inP = clamp(tSec / 0.22);
  const rem = dur - tSec;
  const outP = rem < 0.18 ? clamp((0.18 - rem) / 0.18) : 0;
  el.style.opacity = String(Math.min(inP, 1 - outP));
  el.style.transform = \`translateX(\${lerp(32, 0, ease(inP)) - lerp(0, 24, ease(outP))}px)\`;
}

window.setFrame = function(scIdx, tSec, dur, globalProg, cues={}) {
  const u = clamp(tSec / Math.max(0.001, dur));
  $('pfill').style.width = (clamp(globalProg)*100).toFixed(2)+'%';
  $('bdot').style.transform = \`scale(\${1 + 0.25*Math.sin(globalProg*90)})\`;
  ['sc1','sc2','sc3','sc4','sc5','sc6','sc7'].forEach(id => { $(id).style.opacity='0'; $(id).style.transform='none'; });
  $('dataPill').style.opacity='0'; $('ripple').style.opacity='0'; showCur(0,0,false);
  // Continuous subtle YouTube camera drift & VFX particles (ZERO >5s static intervals!)
  const beatPhase = (tSec % 4.0) / 4.0;
  const beatPulse = Math.sin(beatPhase * Math.PI);
  const camZoom = (scIdx === 2 || scIdx === 5) ? 1.0 : (1.0 + 0.022 * Math.sin(tSec * 0.55) + 0.010 * beatPulse);
  const camX = (scIdx === 2 || scIdx === 5) ? 0.5 : (0.5 + 0.012 * Math.sin(tSec * 0.42));
  const camY = (scIdx === 2 || scIdx === 5) ? 0.5 : (0.5 + 0.010 * Math.cos(tSec * 0.38));
  setCam(camZoom, camX, camY);
  $('beatBar').style.width = (u * 100).toFixed(2) + '%';
  $('vfxLayer').style.opacity = (scIdx === 2 || scIdx === 5) ? '0.0' : '1.0';
  for (let i=0;i<14;i++) {
    const px = ((i * 157 + tSec * (28 + (i%4)*11)) % 1920);
    const py = 90 + ((i * 93) % 680) + Math.sin(tSec * (1.2 + (i%3)*0.4) + i) * 24;
    const sc = 0.7 + 0.5 * Math.sin(tSec * 2.1 + i * 0.8);
    $('vd'+i).style.left = px.toFixed(1) + 'px';
    $('vd'+i).style.top = py.toFixed(1) + 'px';
    $('vd'+i).style.transform = \`scale(\${sc.toFixed(2)})\`;
  }

  const badge = $('topBadge'), chap = $('topChapter');

  if (scIdx === 0) {
    enterScene('sc1', tSec, dur);
    badge.textContent='EPISODE 3 • BEGINNERS'; badge.className='prov-badge brand'; chap.textContent='Scene 1 • Introduction';
    $('orb1a').style.transform = \`translate(\${Math.sin(tSec*0.9)*28}px, \${Math.cos(tSec*0.7)*22}px)\`;
    $('orb1b').style.transform = \`translate(\${Math.cos(tSec*0.8)*24}px, \${Math.sin(tSec*0.9)*18}px)\`;
    const activeChip = Math.floor((tSec * 0.65) % 5);
    for (let i=0;i<5;i++){
      const hi = i === activeChip;
      $('s1c'+i).style.borderColor = hi ? '#0284c7' : '#cbd5e1';
      $('s1c'+i).style.transform = \`scale(\${hi ? 1.07 : 1}) translateY(\${hi ? -4 : 0}px)\`;
    }
    $('s1goal').style.boxShadow = \`0 0 0 \${2 + 3*Math.sin(tSec*4)}px rgba(2,132,199,0.22)\`;
    return;
  }

  if (scIdx === 1) {
    enterScene('sc2', tSec, dur);
    badge.textContent='PROGRAMMATIC_DIAGRAM'; badge.className='prov-badge diag'; chap.textContent='Scene 2 • What Are Variables?';
    const cName = cues.name ?? dur*0.48, cType = cues.dtype ?? dur*0.64, cScope = cues.scope ?? dur*0.78;
    const vals = ['"Alex"', '"Maya"', '"Sam"'];
    $('s2val').textContent = vals[Math.floor(tSec / 4.5) % 3];
    $('s2box').style.transform = \`translateY(\${Math.sin(tSec*2.5)*5}px)\`;
    $('s2scope').style.borderColor = tSec >= cScope ? '#059669' : '#7dd3fc';
    const tPill = ((tSec - 2.0) % 7.0);
    if (tSec > 2.0 && tPill >= 0 && tPill < 1.1) {
      const pt = ease(tPill / 1.1);
      $('dataPill').style.opacity = '1';
      $('dataPill').textContent = vals[Math.floor(tSec / 4.5) % 3];
      $('dataPill').style.left = lerp(110, 420, pt) + 'px';
      $('dataPill').style.top = lerp(180, 400, pt) + 'px';
    }
    const ts = [cName, cType, cScope, dur];
    for (let i=0;i<3;i++){
      const hi = tSec >= ts[i] && tSec < ts[i+1];
      $('s2p'+i).style.borderColor = hi ? '#0284c7' : (tSec >= ts[i+1] ? '#10b981' : '#cbd5e1');
      $('s2p'+i).style.transform = hi ? 'translateX(12px) scale(1.03)' : 'none';
      $('s2p'+i).style.boxShadow = hi ? '0 16px 34px rgba(2,132,199,0.22)' : '0 8px 18px rgba(15,23,42,0.05)';
    }
    return;
  }

  if (scIdx === 2) {
    enterScene('sc3', tSec, dur);
    badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 3 • Creating Variables';
    const cCreate = cues.create ?? dur*0.22, cName = cues.name ?? dur*0.36, cType = cues.dtype ?? dur*0.56, cScope = cues.scope ?? dur*0.74;
    const z = tSec > cCreate - 0.5 && tSec < cScope + 2.0 ? 1 : 0;
    setCam(lerp(1, 1.09, z * 0.8), 0.44, 0.78);
    $('s3banner').textContent = tSec < cCreate ? 'Step 1: Open Variables Panel' : tSec < cName ? 'Step 2: Click + Create Variable' : tSec < cType ? 'Step 3: Type studentName' : tSec < cScope ? 'Step 4: Select Type → String' : 'Step 5: Configure Scope';
    $('s3row').style.opacity = tSec >= cCreate ? '1' : '0.25';
    $('s3name').textContent = tSec >= cName ? typeStr('studentName', tSec, cName, cName + 1.4) : '';
    $('s3dd').style.opacity = (tSec >= cType && tSec < cType + 2.4) ? '1' : '0';
    $('s3type').textContent = tSec >= cType + 1.6 ? 'String' : '(select type)';
    $('s3vbadge').style.borderColor = tSec >= cName ? '#0284c7' : '#cbd5e1';
    $('s3sbadge').style.borderColor = tSec >= cScope ? '#16a34a' : '#cbd5e1';
    const [cx,cy] = glide(tSec, [[0.5,820,340],[cCreate,130,720],[cName,220,660],[cType,590,665],[cScope,890,640]]);
    showCur(cx,cy, tSec > 0.3 && tSec < dur - 1.5);
    showRipple(130, 720, tSec, cCreate);
    showRipple(590, 665, tSec, cType);
    return;
  }

  if (scIdx === 3) {
    enterScene('sc4', tSec, dur);
    badge.textContent='PROGRAMMATIC_DIAGRAM'; badge.className='prov-badge diag'; chap.textContent='Scene 4 • Understanding Data Types';
    // Exact word-synced cues! Zero slow-mo reveals — all 4 cards crisp from frame 1!
    const ts = [cues.string ?? dur*0.14, cues.int32 ?? dur*0.35, cues.double ?? dur*0.56, cues.boolean ?? dur*0.75, dur];
    const cols = ['#0284c7','#fa5a1e','#7c3aed','#059669'];
    for (let i=0;i<4;i++){
      const hi = tSec >= ts[i] && tSec < ts[i+1];
      const done = tSec >= ts[i+1];
      const prog = hi ? clamp((tSec - ts[i]) / Math.max(0.1, ts[i+1] - ts[i])) : (done ? 1 : 0);
      $('s4c'+i).style.transform = hi ? 'translateY(-14px) scale(1.05)' : 'none';
      $('s4c'+i).style.borderColor = hi ? cols[i] : (done ? '#94a3b8' : '#cbd5e1');
      $('s4c'+i).style.boxShadow = hi ? \`0 22px 46px \${cols[i]}33\` : '0 10px 24px rgba(15,23,42,0.05)';
      $('s4bar'+i).style.width = (prog*100).toFixed(1)+'%';
    }
    return;
  }

  if (scIdx === 4) {
    enterScene('sc5', tSec, dur);
    badge.textContent='PROGRAMMATIC_DIAGRAM'; badge.className='prov-badge diag'; chap.textContent='Scene 5 • Assign Activity';
    const cName = cues.name ?? dur*0.24, cAge = cues.age ?? dur*0.38, cMis = cues.mismatch ?? dur*0.62, cConv = cues.convert ?? dur*0.78;
    $('s5a0').style.borderColor = (tSec >= cName && tSec < cAge) ? '#0284c7' : '#cbd5e1';
    $('s5a0').style.transform = (tSec >= cName && tSec < cAge) ? 'scale(1.03)' : 'none';
    $('s5a1').style.borderColor = (tSec >= cAge && tSec < cMis) ? '#fa5a1e' : '#cbd5e1';
    $('s5a1').style.transform = (tSec >= cAge && tSec < cMis) ? 'scale(1.03)' : 'none';
    const shake = (tSec >= cMis && tSec < cMis + 0.9) ? Math.sin((tSec - cMis) * 48) * 8 * (1 - (tSec - cMis)/0.9) : 0;
    $('s5bad').style.transform = \`translateX(\${shake.toFixed(1)}px)\`;
    $('s5stamp').style.opacity = tSec >= cMis ? '1' : '0';
    $('s5good').style.transform = (tSec >= cConv) ? 'scale(1.03)' : 'none';
    if (tSec >= cConv && tSec < cConv + 2.2) {
      const pt = ease((tSec - cConv) / 2.2);
      $('dataPill').style.opacity = '1';
      $('dataPill').textContent = pt < 0.5 ? 'CInt("75")' : '75 (Int32) ✓';
      $('dataPill').style.left = lerp(1020, 1480, pt) + 'px';
      $('dataPill').style.top = '540px';
    }
    return;
  }

  if (scIdx === 5) {
    enterScene('sc6', tSec, dur);
    badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 6 • Student Info Automation';
    $('m6in').style.opacity='0'; $('m6msg').style.opacity='0';
    const cRun = cues.run ?? dur*0.56, cIn1 = cues.in1 ?? dur*0.60, cIn2 = cues.in2 ?? dur*0.70, cConv = cues.conv ?? dur*0.79, cMsg = cues.msg ?? dur*0.86;
    ['a6_1','a6_2','a6_3','a6_4','a6_5'].forEach((id,i)=>{
      const ts = [0, dur*0.14, dur*0.26, dur*0.38, dur*0.48, cRun];
      $(id).className = 'act-card' + (tSec >= ts[i] && tSec < ts[i+1] ? ' active' : '');
    });
    ['vr1','vr2','vr3','vr4'].forEach(id=>$(id).className='');
    ['p6_1','p6_2','p6_3','p6_4'].forEach(id=>$(id).className='prop-row');
    $('s6run').className = tSec >= cRun ? 'rbtn run' : 'rbtn';
    $('s6run').textContent = tSec >= cRun ? (tSec < cMsg + 3 ? '● Running...' : '✓ Finished') : '▶ Run File';

    if (tSec < cRun) {
      $('s6banner').textContent = 'Building 5-Step Student Information Workflow';
      const [cx,cy] = glide(tSec, [[0.5,150,150],[dur*0.22,650,240],[dur*0.42,150,200],[cRun,185,62]]);
      showCur(cx,cy, true); showRipple(185, 62, tSec, cRun);
    } else if (tSec < cIn2) {
      $('s6banner').textContent = 'Running — Input Dialog 1: Enter Name';
      $('m6in').style.opacity='1'; $('m6inCard').style.transform=\`scale(\${lerp(0.90,1,easeOutBack(clamp((tSec-cRun)/0.25)))})\`;
      $('m6title').textContent='Student Name'; $('m6lbl').textContent='Enter the student name:';
      $('m6val').textContent = typeStr('Alex', tSec, cIn1, cIn1 + 1.0);
    } else if (tSec < cConv) {
      $('s6banner').textContent = 'Running — Input Dialog 2: Enter Marks';
      $('vv1').textContent='"Alex"'; $('pv6_1').textContent='"Alex"'; $('vr1').className='live';
      $('m6in').style.opacity='1'; $('m6inCard').style.transform='scale(1)';
      $('m6title').textContent='Student Marks'; $('m6lbl').textContent='Enter marks (0–100):';
      $('m6val').textContent = typeStr('75', tSec, cIn2, cIn2 + 0.9);
    } else if (tSec < cMsg) {
      $('s6banner').textContent = 'Assign: CInt("75") → 75 | 75 >= 40 → True';
      $('vv1').textContent='"Alex"'; $('pv6_1').textContent='"Alex"';
      $('vv2').textContent='"75"'; $('pv6_2').textContent='"75"';
      $('vv3').textContent='75'; $('pv6_3').textContent='75 (Int32)'; $('vr3').className='live'; $('p6_3').className='prop-row hi';
      $('vv4').textContent='True'; $('pv6_4').textContent='True (Boolean)'; $('vr4').className='live'; $('p6_4').className='prop-row hi';
      $('a6_3').className='act-card running'; $('a6_4').className='act-card running';
      $('dataPill').style.opacity='1'; $('dataPill').textContent='CInt("75") → 75 → Passed ✓';
      $('dataPill').style.left=lerp(720, 1200, clamp((tSec-cConv)/Math.max(0.5,cMsg-cConv)))+'px';
      $('dataPill').style.top='520px';
    } else {
      $('s6banner').textContent = 'Message Box Output Displayed!';
      $('vv1').textContent='"Alex"'; $('vv2').textContent='"75"'; $('vv3').textContent='75'; $('vv4').textContent='True';
      $('pv6_1').textContent='"Alex"'; $('pv6_2').textContent='"75"'; $('pv6_3').textContent='75'; $('pv6_4').textContent='True';
      $('a6_5').className='act-card running';
      $('m6msg').style.opacity = tSec < dur - 0.8 ? '1' : '0';
      $('m6msgCard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cMsg)/0.25)))})\`;
    }
    return;
  }

  enterScene('sc7', tSec, dur);
  badge.textContent='RECAP & UP NEXT'; badge.className='prov-badge brand'; chap.textContent='Scene 7 • Recap & Outro';
  const step = Math.floor(clamp(u / 0.55) * 4);
  for (let i=0;i<4;i++){
    $('s7i'+i).style.borderColor = i <= step ? '#10b981' : '#cbd5e1';
    $('s7i'+i).style.transform = i === step && u < 0.60 ? 'translateX(8px) scale(1.02)' : 'none';
  }
  for (let i=0;i<3;i++) $('s7ch'+i).style.transform=\`translateY(\${Math.sin(tSec*3.2 + i*1.2)*5}px)\`;
};
</script>
</body></html>`;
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

const t0 = Date.now();
for (let i = 0; i < totalFrames; i++) {
  const t = i / renderFps;
  let si = scenes.length - 1;
  for (let k = 0; k < scenes.length; k++) {
    if (t <= scenes[k].end_timestamp) { si = k; break; }
  }
  const sc = scenes[si];
  const tSec = Math.max(0, Math.min(sc.duration, t - sc.start_timestamp));
  await page.evaluate(({ si, tSec, dur, gp, cues }) => window.setFrame(si, tSec, dur, gp, cues),
    { si, tSec, dur: sc.duration, gp: t / Math.max(0.001, totalDur), cues: sc.cues || {} });
  const buf = await page.screenshot({ type: 'jpeg', quality: 88, fullPage: false });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i > 0 && i % 600 === 0) {
    console.log(`[ep3-v2] frame ${i}/${totalFrames} (t=${t.toFixed(1)}s) | ${(i / ((Date.now()-t0)/1000)).toFixed(1)} fps`);
  }
}
ff.stdin.end();
await browser.close();
const code = await new Promise(r => ff.on('close', r));
if (code !== 0) { console.error(ffErr); process.exit(code || 1); }
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, outputVideoPath }));
