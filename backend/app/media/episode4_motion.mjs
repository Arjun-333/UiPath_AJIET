import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Episode 4 Continuous Animated Motion Engine v2 — Word-Synced, Zero Slow-Mo Reveals
 * - Snappy 0.22s real-time scene transitions (never slow fraction-based fades!)
 * - Every card crisp & visible immediately — zero sluggish opacity creeping
 * - Every highlight, modal pop, operator spotlight & case match triggers on exact TTS word cues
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

  .ide { position: absolute; inset: 0; display: flex; flex-direction: column; background: #f8fafc; color: #0f172a; }
  .ide-titlebar { height: 36px; background: #e8eff8; border-bottom: 1px solid #cbd5e1; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #334155; }
  .win-dots { display: flex; gap: 7px; align-items: center; }
  .wd { width: 10px; height: 10px; border-radius: 50%; background: #94a3b8; }
  .ide-ribbon { height: 44px; background: #ffffff; border-bottom: 1px solid #d5e0ec; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; }
  .rgroup { display: flex; align-items: center; gap: 8px; }
  .rbtn { padding: 5px 14px; border-radius: 7px; font-size: 13px; font-weight: 700; color: #334155; background: #f1f5f9; border: 1px solid #cbd5e1; }
  .rbtn.active { background: #e0f2fe; border-color: #0284c7; color: #0369a1; }
  .rbtn.run { background: #dcfce7; border-color: #16a34a; color: #166534; }
  .ide-body { flex: 1; display: grid; grid-template-columns: 290px 1fr 350px; min-height: 0; }
  .panel { display: flex; flex-direction: column; min-height: 0; }
  .panel-left { background: #f8fafc; border-right: 1px solid #cbd5e1; }
  .panel-center { background: #ffffff; background-image: radial-gradient(#cbd5e1 1.1px, transparent 1.1px); background-size: 24px 24px; position: relative; display: flex; align-items: center; justify-content: center; }
  .panel-right { background: #f8fafc; border-left: 1px solid #cbd5e1; }
  .panel-head { height: 32px; padding: 0 14px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 800; letter-spacing: 0.8px; color: #475569; text-transform: uppercase; }
  .tree-item { margin: 5px 12px; padding: 8px 11px; border-radius: 8px; font-size: 14px; color: #1e293b; display: flex; align-items: center; gap: 9px; border: 1.5px solid #e2e8f0; background: #fff; }
  .tree-item.sel { background: #e0f2fe; border-color: #0284c7; color: #0c4a6e; font-weight: 700; transform: translateX(4px); }
  .ico { width: 22px; height: 22px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; flex-shrink: 0; }
  .seq-box { width: 740px; background: #ffffff; border: 2px solid #cbd5e1; border-radius: 14px; overflow: hidden; box-shadow: 0 16px 36px rgba(15,23,42,0.08); }
  .seq-head { padding: 8px 16px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 800; color: #1e293b; }
  .seq-body { padding: 12px 16px; display: flex; flex-direction: column; gap: 10px; }
  .act-card { background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 9px 13px; font-size: 13px; }
  .ide-bottom { height: 110px; flex-shrink: 0; background: #ffffff; border-top: 2px solid #cbd5e1; display: flex; flex-direction: column; }
  .bot-tabs { height: 28px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; align-items: center; padding: 0 14px; gap: 18px; font-size: 11px; font-weight: 800; }
  .btab { color: #64748b; }
  .btab.active { color: #0284c7; }
  .var-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .var-table th { text-align: left; padding: 5px 14px; color: #64748b; font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
  .var-table td { padding: 7px 14px; color: #0f172a; border-bottom: 1px solid #f1f5f9; }
  .var-table tr.hi td { background: #e0f2fe; font-weight: 700; color: #0c4a6e; }
  .var-table tr.pass td { background: #dcfce7; font-weight: 700; color: #14532d; }
  .var-table tr.fail td { background: #fee2e2; font-weight: 700; color: #7f1d1d; }
  .prop-list { padding: 10px 14px; display: flex; flex-direction: column; gap: 7px; }
  .prop-row { display: grid; grid-template-columns: 108px 1fr; gap: 8px; align-items: center; padding: 7px 10px; border-radius: 7px; background: #fff; border: 1.5px solid #e2e8f0; font-size: 13px; }
  .prop-row.hi { border-color: #0284c7; background: #e0f2fe; }
  .step-pill { position: absolute; top: 12px; left: 16px; padding: 6px 14px; border-radius: 999px; font-size: 13px; font-weight: 800; background: #0f172a; color: #f8fafc; z-index: 6; }
  .modal-ov { position: absolute; inset: 0; background: rgba(15, 23, 42, 0.36); z-index: 60; display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; }
  .modal-card { width: 540px; background: #ffffff; border: 2px solid #cbd5e1; border-radius: 16px; box-shadow: 0 28px 64px rgba(15,23,42,0.22); overflow: hidden; color: #0f172a; }
  .modal-head { padding: 12px 20px; background: #eff4fa; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 15px; font-weight: 800; }
  .modal-body { padding: 26px 24px; text-align: center; }
  .modal-foot { padding: 0 22px 18px; display: flex; justify-content: center; }
  .mbtn { padding: 9px 28px; border-radius: 8px; font-size: 15px; font-weight: 800; background: #0284c7; color: #fff; border: none; }
  .case-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 8px; }
  .case-box { border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 8px 6px; background: #f8fafc; text-align: center; font-size: 12px; }
  .case-box.hi { background: #dcfce7; border-color: #16a34a; box-shadow: 0 0 0 3px rgba(22,163,74,0.22); }
  .case-box.def { background: #fef3c7; border-color: #d97706; box-shadow: 0 0 0 3px rgba(217,119,6,0.24); }
  .vfx-layer { position: absolute; inset: 0; pointer-events: none; z-index: 2; overflow: hidden; }
  .vfx-dot { position: absolute; width: 7px; height: 7px; border-radius: 50%; background: #0284c7; opacity: 0.16; }
  .vfx-dot.org { background: #fa5a1e; opacity: 0.14; }
  .beat-bar { position: absolute; top: 0; left: 0; height: 4px; width: 0%; background: linear-gradient(90deg, #0284c7, #38bdf8, #fa5a1e); z-index: 95; }
`;

function buildHtml() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot" id="bdot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">EPISODE 4 • BEGINNERS</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>
  <div class="viewport">
    <div class="beat-bar" id="beatBar"></div>
    <div class="vfx-layer" id="vfxLayer">
      ${Array.from({length: 14}, (_, i) => `<div class="vfx-dot ${i%3===0?'org':''}" id="vd${i}"></div>`).join('')}
    </div>
    <div class="cam" id="cam">

    <!-- SCENE 1 -->
    <div class="scene" id="sc1" style="background:radial-gradient(circle at 82% 20%, rgba(186,230,253,0.55), transparent 46%), radial-gradient(circle at 12% 85%, rgba(254,215,170,0.45), transparent 45%), #ffffff; padding:54px 66px; display:grid; grid-template-columns:1.15fr 0.85fr; gap:44px; align-items:center;">
      <div>
        <div style="font-size:15px; font-weight:800; letter-spacing:2px; color:#0284c7; margin-bottom:14px;">UIPATH COMMUNITY AJIET • EPISODE 4</div>
        <div style="font-size:58px; font-weight:800; line-height:1.08; color:#0f172a; margin-bottom:18px;">Conditional Logic<br/><span style="color:#fa5a1e;">If, Else &amp; Switch</span></div>
        <div style="font-size:24px; font-weight:600; color:#475569; margin-bottom:28px;">Teach your automation to think before it acts.</div>
        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          ${['If / Else', 'Conditions', 'Operators', 'Switch', 'Default Case'].map((c, i) => `
            <span id="s1c${i}" style="padding:10px 18px; border-radius:10px; background:#f8fafc; border:2px solid #cbd5e1; font-size:17px; font-weight:700; color:#1e293b;">${c}</span>`).join('')}
        </div>
      </div>
      <div style="background:#f8fafc; border:2px solid #bae6fd; border-radius:20px; padding:30px; box-shadow:0 22px 48px rgba(14,116,144,0.12); display:flex; flex-direction:column; gap:16px;">
        <div style="font-size:13px; font-weight:800; letter-spacing:1.4px; color:#ea580c;">PREVIOUSLY ON EPISODE 3</div>
        <div style="font-size:22px; font-weight:800; color:#0f172a;">Variables &amp; Data Types ✓</div>
        <div style="height:2px; background:#e2e8f0;"></div>
        <div style="font-size:13px; font-weight:800; letter-spacing:1.4px; color:#0284c7;">REAL-WORLD DECISIONS</div>
        <div id="s1ex1" style="padding:14px 16px; border-radius:12px; background:#ffffff; border:2px solid #cbd5e1; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:700; font-size:17px;">Exam Marks ≥ 40?</span>
          <span style="font-size:14px; font-weight:800; color:#16a34a; background:#dcfce7; padding:4px 10px; border-radius:999px;">Pass / Fail</span>
        </div>
        <div id="s1ex2" style="padding:14px 16px; border-radius:12px; background:#ffffff; border:2px solid #cbd5e1; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:700; font-size:17px;">Employee Attendance</span>
          <span style="font-size:14px; font-weight:800; color:#0369a1; background:#e0f2fe; padding:4px 10px; border-radius:999px;">Present / Absent / Leave</span>
        </div>
      </div>
    </div>

    <!-- SCENE 2 -->
    <div class="scene" id="sc2" style="background:linear-gradient(135deg, #ffffff 0%, #f1f7fd 100%); padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">THE DECISION-MAKING FLOW</div>
        <div style="font-size:44px; font-weight:800; color:#0f172a;">What Is Conditional Logic?</div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1.25fr; gap:40px; align-items:center;">
        <div style="background:#ffffff; border:2px solid #cbd5e1; border-radius:20px; padding:30px;">
          <div style="font-size:14px; font-weight:800; color:#ea580c; letter-spacing:1.2px; margin-bottom:10px;">EVERYDAY ANALOGY</div>
          <div style="font-size:28px; font-weight:800; color:#0f172a; margin-bottom:14px;">Movie Theatre Entry</div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div id="s2t1" style="padding:14px 16px; border-radius:12px; background:#f8fafc; border:2px solid #cbd5e1; font-size:19px; font-weight:600;">Condition: <b>Has a valid ticket?</b></div>
            <div id="s2t2" style="padding:14px 16px; border-radius:12px; background:#dcfce7; border:2px solid #16a34a; font-size:19px; font-weight:700; color:#14532d;">TRUE → You can enter ✓</div>
            <div id="s2t3" style="padding:14px 16px; border-radius:12px; background:#fee2e2; border:2px solid #dc2626; font-size:19px; font-weight:700; color:#7f1d1d;">FALSE → Cannot enter ✗</div>
          </div>
        </div>
        <div style="background:#f8fafc; border:2px solid #bae6fd; border-radius:20px; padding:34px; display:flex; flex-direction:column; align-items:center; gap:26px;">
          <div id="s2cond" style="padding:20px 36px; border-radius:16px; background:#0284c7; color:#fff; font-size:24px; font-weight:800;">Evaluate Condition</div>
          <div style="width:100%; display:grid; grid-template-columns:1fr 1fr; gap:28px;">
            <div id="s2true" style="background:#ffffff; border:3px solid #16a34a; border-radius:16px; padding:24px; text-align:center;">
              <div style="font-size:14px; font-weight:800; color:#16a34a;">IF TRUE</div>
              <div style="font-size:22px; font-weight:800; color:#0f172a; margin-top:6px;">Run Action A</div>
            </div>
            <div id="s2false" style="background:#ffffff; border:3px solid #dc2626; border-radius:16px; padding:24px; text-align:center;">
              <div style="font-size:14px; font-weight:800; color:#dc2626;">IF FALSE</div>
              <div style="font-size:22px; font-weight:800; color:#0f172a; margin-top:6px;">Run Action B</div>
            </div>
          </div>
          <div style="display:flex; gap:16px;">
            <span id="s2pi0" style="padding:9px 20px; border-radius:999px; background:#e0f2fe; border:2px solid #0284c7; color:#0c4a6e; font-size:17px; font-weight:800;">If Activity (2 paths)</span>
            <span id="s2pi1" style="padding:9px 20px; border-radius:999px; background:#fff7ed; border:2px solid #fa5a1e; color:#9a3412; font-size:17px; font-weight:800;">Switch Activity (Many paths)</span>
          </div>
        </div>
      </div>
    </div>

    <!-- SCENE 3 -->
    <div class="scene" id="sc3" style="background:linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%); padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-end;">
        <div>
          <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">TWO POSSIBLE OUTCOMES</div>
          <div style="font-size:44px; font-weight:800; color:#0f172a;">Anatomy of the If Activity</div>
        </div>
        <div style="padding:10px 20px; border-radius:12px; background:#ffffff; border:2px solid #cbd5e1; font-size:18px; font-weight:700;">
          <span class="mono" style="color:#0284c7;">studentMarks</span> = <span id="s3mark" class="mono" style="color:#fa5a1e;">75</span> <span style="font-size:14px; color:#64748b;">(Int32)</span>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:24px;">
        <div id="s3c0" style="background:#ffffff; border:3px solid #0284c7; border-radius:18px; padding:26px;">
          <div style="font-size:13px; font-weight:800; color:#0284c7;">1. CONDITION</div>
          <div style="font-size:26px; font-weight:800; color:#0f172a; margin:8px 0 12px;">Boolean Expression</div>
          <div class="mono" style="padding:14px; border-radius:10px; background:#e0f2fe; color:#0c4a6e; font-size:20px; font-weight:800; text-align:center;">studentMarks &gt;= 40</div>
          <div id="s3eval" style="margin-top:14px; padding:10px; border-radius:9px; background:#dcfce7; font-size:17px; font-weight:700; text-align:center; color:#14532d;">Evaluates: 75 &gt;= 40 → TRUE</div>
        </div>
        <div id="s3c1" style="background:#ffffff; border:3px solid #16a34a; border-radius:18px; padding:26px;">
          <div style="font-size:13px; font-weight:800; color:#16a34a;">2. THEN SECTION</div>
          <div style="font-size:26px; font-weight:800; color:#0f172a; margin:8px 0 12px;">When Condition Is True</div>
          <div style="padding:14px; border-radius:10px; background:#dcfce7; color:#14532d; font-size:19px; font-weight:700; text-align:center;">Message Box:<br/>"Student Passed!"</div>
        </div>
        <div id="s3c2" style="background:#ffffff; border:3px solid #dc2626; border-radius:18px; padding:26px;">
          <div style="font-size:13px; font-weight:800; color:#dc2626;">3. ELSE SECTION</div>
          <div style="font-size:26px; font-weight:800; color:#0f172a; margin:8px 0 12px;">When Condition Is False</div>
          <div style="padding:14px; border-radius:10px; background:#fee2e2; color:#7f1d1d; font-size:19px; font-weight:700; text-align:center;">Message Box:<br/>"Student Failed!"</div>
        </div>
      </div>
      <div style="padding:16px 26px; border-radius:12px; background:#0f172a; color:#f8fafc; font-size:19px; font-weight:600; text-align:center;">
        Key idea: The <b style="color:#38bdf8;">Condition</b> evaluates True or False — <b style="color:#4ade80;">Then</b> / <b style="color:#f87171;">Else</b> run the action.
      </div>
    </div>

    <!-- SCENE 4: IF WORKFLOW IDE -->
    <div class="scene" id="sc4">
      <div class="ide">
        <div class="ide-titlebar"><div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:8px; font-weight:700;">UiPath Studio (Conceptual View) — PassFailCheck • Main.xaml</span></div><div style="font-size:12px; color:#64748b;">If Activity Workflow</div></div>
        <div class="ide-ribbon"><div class="rgroup"><div class="rbtn active">Design</div><div class="rbtn run">▶ Run</div><div class="rbtn">Debug</div></div><div class="rbtn">Save</div></div>
        <div class="ide-body">
          <div class="panel panel-left"><div class="panel-head">Activities</div>
            <div class="tree-item" id="s4tAssign"><span class="ico" style="background:#0284c7;">=</span>Assign</div>
            <div class="tree-item" id="s4tIf"><span class="ico" style="background:#fa5a1e;">If</span>If</div>
            <div class="tree-item"><span class="ico" style="background:#16a34a;">M</span>Message Box</div>
          </div>
          <div class="panel panel-center">
            <div class="step-pill" id="s4step">Step 1: Create studentMarks (Int32)</div>
            <div class="seq-box">
              <div class="seq-head"><span>Main Sequence</span><span style="font-size:12px; color:#64748b;">If Demo</span></div>
              <div class="seq-body">
                <div class="act-card"><div style="display:flex; justify-content:space-between; font-weight:800;"><span>Assign — studentMarks</span><span class="mono" style="color:#0284c7;" id="s4assignExpr">studentMarks = 75</span></div></div>
                <div class="act-card">
                  <div style="font-weight:800; margin-bottom:6px;">If — Condition</div>
                  <div class="mono" style="padding:7px 12px; border-radius:7px; background:#e0f2fe; color:#0c4a6e; font-weight:800; margin-bottom:8px;">studentMarks &gt;= 40</div>
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                    <div id="s4thenBox" style="border:1.5px solid #86efac; background:#f0fdf4; border-radius:8px; padding:10px;"><div style="font-size:11px; font-weight:800; color:#15803d;">THEN</div><div style="font-size:12px; color:#166534;">"Congratulations! You have passed."</div></div>
                    <div id="s4elseBox" style="border:1.5px solid #fca5a5; background:#fef2f2; border-radius:8px; padding:10px;"><div style="font-size:11px; font-weight:800; color:#b91c1c;">ELSE</div><div style="font-size:12px; color:#991b1b;">"Sorry, you have failed."</div></div>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-ov" id="s4modal"><div class="modal-card" id="s4mcard">
              <div class="modal-head"><span>Message Box Output</span><span>—  ×</span></div>
              <div class="modal-body">
                <div id="s4mBadge" style="display:inline-block; padding:5px 14px; border-radius:999px; font-size:13px; font-weight:800; margin-bottom:12px;"></div>
                <div id="s4mText" style="font-size:26px; font-weight:800; color:#0f172a;"></div>
              </div>
              <div class="modal-foot"><button class="mbtn">OK</button></div>
            </div></div>
          </div>
          <div class="panel panel-right"><div class="panel-head">Properties</div><div class="prop-list">
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">To</span><span class="mono" style="font-weight:700;">studentMarks</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Value</span><span class="mono" style="font-weight:700;" id="s4pValTxt">75</span></div>
            <div class="prop-row hi"><span style="color:#64748b;font-weight:700;">Condition</span><span class="mono" style="font-weight:700;">studentMarks &gt;= 40</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Result</span><span class="mono" style="font-weight:800;" id="s4pResTxt">Waiting...</span></div>
          </div></div>
        </div>
        <div class="ide-bottom"><div class="bot-tabs"><span class="btab active">Variables</span></div>
          <table class="var-table"><thead><tr><th>Name</th><th>Type</th><th>Scope</th><th>Value</th></tr></thead>
            <tbody><tr id="s4vrow"><td class="mono">studentMarks</td><td>Int32</td><td>Sequence</td><td class="mono" id="s4vval">75</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- SCENE 5: OPERATORS — ALL VISIBLE IMMEDIATELY -->
    <div class="scene" id="sc5" style="background:linear-gradient(135deg, #ffffff 0%, #f1f7fd 100%); padding:44px 66px; display:flex; flex-direction:column; justify-content:center; gap:24px;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:4px;">BUILDING SMARTER CONDITIONS</div>
        <div style="font-size:42px; font-weight:800; color:#0f172a;">Comparison &amp; Logical Operators</div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(6, 1fr); gap:14px;">
        ${[
          ['&gt;', 'Greater Than', '75 &gt; 40 → True'],
          ['&lt;', 'Less Than', '30 &lt; 40 → True'],
          ['&gt;=', 'Greater or Equal', '40 &gt;= 40 → True'],
          ['&lt;=', 'Less or Equal', '40 &lt;= 100 → True'],
          ['=', 'Equal To', '40 = 40 → True'],
          ['&lt;&gt;', 'Not Equal', '30 &lt;&gt; 40 → True'],
        ].map((o, i) => `
          <div id="s5op${i}" style="background:#ffffff; border:2.5px solid #cbd5e1; border-radius:16px; padding:18px 14px; text-align:center;">
            <div class="mono" style="font-size:38px; font-weight:800; color:#0284c7;">${o[0]}</div>
            <div style="font-size:15px; font-weight:800; color:#0f172a; margin-top:6px;">${o[1]}</div>
            <div class="mono" style="font-size:12px; color:#64748b; margin-top:6px;">${o[2]}</div>
          </div>`).join('')}
      </div>
      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:20px;">
        <div id="s5lg0" style="background:#ffffff; border:2.5px solid #16a34a; border-radius:16px; padding:22px;">
          <div style="display:flex; justify-content:space-between; align-items:center;"><span class="mono" style="font-size:28px; font-weight:800; color:#16a34a;">AND</span><span style="font-size:12px; font-weight:800; color:#15803d; background:#dcfce7; padding:4px 10px; border-radius:999px;">BOTH TRUE</span></div>
          <div class="mono" style="margin-top:10px; padding:9px 12px; background:#f0fdf4; border-radius:8px; font-size:13px; color:#14532d; font-weight:700;">marks &gt;= 40 And marks &lt;= 100</div>
        </div>
        <div id="s5lg1" style="background:#ffffff; border:2.5px solid #0284c7; border-radius:16px; padding:22px;">
          <div style="display:flex; justify-content:space-between; align-items:center;"><span class="mono" style="font-size:28px; font-weight:800; color:#0284c7;">OR</span><span style="font-size:12px; font-weight:800; color:#0369a1; background:#e0f2fe; padding:4px 10px; border-radius:999px;">AT LEAST ONE</span></div>
          <div class="mono" style="margin-top:10px; padding:9px 12px; background:#f0f9ff; border-radius:8px; font-size:13px; color:#0c4a6e; font-weight:700;">isAdmin Or isManager</div>
        </div>
        <div id="s5lg2" style="background:#ffffff; border:2.5px solid #fa5a1e; border-radius:16px; padding:22px;">
          <div style="display:flex; justify-content:space-between; align-items:center;"><span class="mono" style="font-size:28px; font-weight:800; color:#fa5a1e;">NOT</span><span style="font-size:12px; font-weight:800; color:#9a3412; background:#fff7ed; padding:4px 10px; border-radius:999px;">REVERSES</span></div>
          <div class="mono" style="margin-top:10px; padding:9px 12px; background:#fff7ed; border-radius:8px; font-size:13px; color:#9a3412; font-weight:700;">Not isExpired</div>
        </div>
      </div>
    </div>

    <!-- SCENE 6: SWITCH CONCEPT -->
    <div class="scene" id="sc6" style="background:linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%); padding:46px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#fa5a1e; margin-bottom:6px;">HANDLING MULTIPLE OUTCOMES CLEANLY</div>
        <div style="font-size:44px; font-weight:800; color:#0f172a;">Understanding the Switch Activity</div>
      </div>
      <div style="display:flex; flex-direction:column; align-items:center; gap:22px;">
        <div style="padding:16px 34px; border-radius:14px; background:#0f172a; color:#f8fafc; font-size:22px; font-weight:800;">
          Switch Expression: <span class="mono" style="color:#38bdf8;">studentGrade</span> <span style="font-size:14px; color:#94a3b8;">(TypeArgument: String)</span>
        </div>
        <div style="width:100%; display:grid; grid-template-columns:repeat(5, 1fr); gap:16px;">
          ${[
            ['Case "A"', 'Excellent performance!', '#16a34a', '#dcfce7'],
            ['Case "B"', 'Good performance!', '#0284c7', '#e0f2fe'],
            ['Case "C"', 'Average performance.', '#7c3aed', '#f3e8ff'],
            ['Case "D"', 'Needs improvement.', '#ea580c', '#ffedd5'],
            ['Default', 'No match (e.g., "E")', '#b45309', '#fef3c7'],
          ].map((c, i) => `
            <div id="s6g${i}" style="background:#ffffff; border:2.5px solid ${c[2]}; border-radius:16px; padding:22px 16px; text-align:center;">
              <div style="display:inline-block; padding:5px 14px; border-radius:999px; background:${c[3]}; color:${c[2]}; font-size:15px; font-weight:800; margin-bottom:10px;">${c[0]}</div>
              <div style="font-size:18px; font-weight:700; color:#0f172a;">${c[1]}</div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <!-- SCENE 7: SWITCH WORKFLOW IDE -->
    <div class="scene" id="sc7">
      <div class="ide">
        <div class="ide-titlebar"><div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:8px; font-weight:700;">UiPath Studio (Conceptual View) — GradeSwitch • Main.xaml</span></div><div style="font-size:12px; color:#64748b;">Switch&lt;String&gt; Workflow</div></div>
        <div class="ide-ribbon"><div class="rgroup"><div class="rbtn active">Design</div><div class="rbtn run">▶ Run</div><div class="rbtn">Debug</div></div><div class="rbtn">Save</div></div>
        <div class="ide-body">
          <div class="panel panel-left"><div class="panel-head">Activities</div>
            <div class="tree-item"><span class="ico" style="background:#0284c7;">=</span>Assign</div>
            <div class="tree-item sel"><span class="ico" style="background:#fa5a1e;">S</span>Switch</div>
            <div class="tree-item"><span class="ico" style="background:#16a34a;">M</span>Message Box</div>
          </div>
          <div class="panel panel-center">
            <div class="step-pill" id="s7step">Build Switch&lt;String&gt; with Cases A–D &amp; Default</div>
            <div class="seq-box" style="width:760px;">
              <div class="seq-head"><span>Main Sequence</span><span style="font-size:12px; color:#64748b;">Switch&lt;String&gt;</span></div>
              <div class="seq-body">
                <div class="act-card"><div style="display:flex; justify-content:space-between; font-weight:800;"><span>Assign — studentGrade</span><span class="mono" style="color:#0284c7;" id="s7expr">studentGrade = "A"</span></div></div>
                <div class="act-card">
                  <div style="font-weight:800; display:flex; justify-content:space-between;"><span>Switch&lt;String&gt;</span><span class="mono" style="color:#fa5a1e;">Expression: studentGrade</span></div>
                  <div class="case-grid">
                    <div class="case-box" id="s7cA"><b>Case "A"</b><br/>Excellent</div>
                    <div class="case-box" id="s7cB"><b>Case "B"</b><br/>Good</div>
                    <div class="case-box" id="s7cC"><b>Case "C"</b><br/>Average</div>
                    <div class="case-box" id="s7cD"><b>Case "D"</b><br/>Needs Work</div>
                    <div class="case-box" id="s7cDef"><b>Default</b><br/>Invalid Grade</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-ov" id="s7modal"><div class="modal-card" id="s7mcard">
              <div class="modal-head"><span>Message Box Output</span><span>—  ×</span></div>
              <div class="modal-body">
                <div id="s7mBadge" style="display:inline-block; padding:5px 14px; border-radius:999px; font-size:13px; font-weight:800; margin-bottom:12px;"></div>
                <div id="s7mText" style="font-size:26px; font-weight:800; color:#0f172a;"></div>
              </div>
              <div class="modal-foot"><button class="mbtn">OK</button></div>
            </div></div>
          </div>
          <div class="panel panel-right"><div class="panel-head">Properties</div><div class="prop-list">
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">TypeArgument</span><span class="mono" style="font-weight:800; color:#0284c7;">String</span></div>
            <div class="prop-row hi"><span style="color:#64748b;font-weight:700;">Expression</span><span class="mono" style="font-weight:800;">studentGrade</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Active Value</span><span class="mono" style="font-weight:800;" id="s7pVal">"A"</span></div>
            <div class="prop-row"><span style="color:#64748b;font-weight:700;">Matched Case</span><span class="mono" style="font-weight:800;" id="s7pMatch">—</span></div>
          </div></div>
        </div>
        <div class="ide-bottom"><div class="bot-tabs"><span class="btab active">Variables</span></div>
          <table class="var-table"><thead><tr><th>Name</th><th>Type</th><th>Scope</th><th>Value</th></tr></thead>
            <tbody><tr class="hi"><td class="mono">studentGrade</td><td>String</td><td>Sequence</td><td class="mono" id="s7vval">"A"</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- SCENE 8 -->
    <div class="scene" id="sc8" style="background:linear-gradient(135deg, #ffffff 0%, #f1f7fd 100%); padding:48px 66px; display:flex; flex-direction:column; justify-content:center; gap:26px;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:6px;">CHOOSING THE RIGHT ACTIVITY</div>
        <div style="font-size:44px; font-weight:800; color:#0f172a;">If vs Switch</div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:32px;">
        <div id="s8left" style="background:#ffffff; border:3px solid #0284c7; border-radius:20px; padding:32px;">
          <div style="font-size:28px; font-weight:800; color:#0284c7; margin-bottom:10px;">Use If Activity</div>
          <div style="font-size:19px; color:#334155; margin-bottom:18px;">Best for <b>two execution paths</b> and flexible Boolean conditions.</div>
          <div style="display:flex; flex-direction:column; gap:10px; font-size:18px; font-weight:600; color:#0f172a;">
            <div style="padding:11px 14px; background:#f0f9ff; border-radius:10px;">✓ Payment successful or failed?</div>
            <div style="padding:11px 14px; background:#f0f9ff; border-radius:10px;">✓ Student passed or failed?</div>
            <div style="padding:11px 14px; background:#f0f9ff; border-radius:10px;">✓ Document approved or rejected?</div>
          </div>
        </div>
        <div id="s8right" style="background:#ffffff; border:3px solid #fa5a1e; border-radius:20px; padding:32px;">
          <div style="font-size:28px; font-weight:800; color:#fa5a1e; margin-bottom:10px;">Use Switch Activity</div>
          <div style="font-size:19px; color:#334155; margin-bottom:18px;">Best for <b>multiple fixed values</b> from a single expression.</div>
          <div style="display:flex; flex-direction:column; gap:10px; font-size:18px; font-weight:600; color:#0f172a;">
            <div style="padding:11px 14px; background:#fff7ed; border-radius:10px;">✓ Handling different payment methods</div>
            <div style="padding:11px 14px; background:#fff7ed; border-radius:10px;">✓ Processing order statuses</div>
            <div style="padding:11px 14px; background:#fff7ed; border-radius:10px;">✓ Menu or category selections</div>
          </div>
        </div>
      </div>
      <div style="padding:15px 24px; border-radius:12px; background:#0f172a; color:#f8fafc; font-size:18px; font-weight:600; text-align:center;">
        Switch doesn't replace If — pick the activity that keeps your workflow clearest to read.
      </div>
    </div>

    <!-- SCENE 9 -->
    <div class="scene" id="sc9" style="background:radial-gradient(circle at 80% 25%, rgba(186,230,253,0.5), transparent 45%), #ffffff; padding:48px 66px; display:grid; grid-template-columns:1.1fr 0.9fr; gap:44px; align-items:center;">
      <div>
        <div style="font-size:14px; font-weight:800; letter-spacing:1.6px; color:#0284c7; margin-bottom:8px;">QUICK RECAP</div>
        <div style="font-size:44px; font-weight:800; color:#0f172a; margin-bottom:22px;">What We Learned</div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          ${[
            'Conditional logic lets workflows make decisions',
            'If / Else evaluates True or False paths',
            'Comparison & logical operators (AND, OR, NOT)',
            'Switch handles multiple cases + Default cleanly',
          ].map((t, i) => `
            <div id="s9i${i}" style="padding:16px 20px; border-radius:12px; background:#f8fafc; border:2px solid #cbd5e1; font-size:20px; font-weight:700; color:#0f172a; display:flex; align-items:center; gap:12px;">
              <span style="color:#16a34a; font-size:22px;">✓</span>${t}
            </div>`).join('')}
        </div>
      </div>
      <div style="background:#f8fafc; border:2.5px solid #bae6fd; border-radius:22px; padding:34px; box-shadow:0 22px 48px rgba(2,132,199,0.12);">
        <div style="font-size:14px; font-weight:800; letter-spacing:1.5px; color:#fa5a1e; margin-bottom:10px;">UP NEXT • EPISODE 5</div>
        <div style="font-size:36px; font-weight:800; color:#0f172a; line-height:1.18; margin-bottom:14px;">Loops in UiPath<br/>For Each &amp; While</div>
        <div style="font-size:18px; color:#475569; margin-bottom:20px;">Automate repetitive tasks across hundreds of records or Excel rows automatically.</div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <span id="s9ch0" style="padding:8px 16px; border-radius:999px; background:#e0f2fe; color:#0369a1; font-weight:800; font-size:15px;">For Each</span>
          <span id="s9ch1" style="padding:8px 16px; border-radius:999px; background:#dcfce7; color:#15803d; font-weight:800; font-size:15px;">While Loop</span>
          <span id="s9ch2" style="padding:8px 16px; border-radius:999px; background:#fff7ed; color:#c2410c; font-weight:800; font-size:15px;">Excel Rows</span>
        </div>
      </div>
    </div>

  </div></div>
  <div class="caption-dock"></div>
  <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>

<script>
const $ = id => document.getElementById(id);
const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b, x));
const ease = t => 1 - Math.pow(1 - clamp(t), 3);
const easeOutBack = t => { t=clamp(t); const c1=1.70158, c3=c1+1; return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2); };
const lerp = (a, b, t) => a + (b - a) * clamp(t);

function enterScene(id, tSec, dur) {
  const el = $(id);
  const inP = clamp(tSec / 0.22);
  const rem = dur - tSec;
  const outP = rem < 0.18 ? clamp((0.18 - rem) / 0.18) : 0;
  el.style.opacity = String(Math.min(inP, 1 - outP));
  el.style.transform = \`translateX(\${lerp(32, 0, ease(inP)) - lerp(0, 24, ease(outP))}px)\`;
}

window.setFrame = (si, tSec, dur, gp, cues={}) => {
  for (let i = 1; i <= 9; i++) { $('sc'+i).style.opacity='0'; $('sc'+i).style.transform='none'; }
  $('s4modal').style.opacity = '0'; $('s7modal').style.opacity = '0';
  $('pfill').style.width = (gp * 100).toFixed(2) + '%';
  $('bdot').style.transform = \`scale(\${1 + 0.25*Math.sin(gp*100)})\`;
  // Continuous subtle YouTube camera drift & VFX particles (ZERO >5s static intervals!)
  const u = clamp(tSec / Math.max(0.001, dur));
  const beatPulse = Math.sin(((tSec % 4.0) / 4.0) * Math.PI);
  const isIDE = (si === 3 || si === 6);
  const camS = isIDE ? (1.0 + 0.008 * beatPulse) : (1.0 + 0.022 * Math.sin(tSec * 0.55) + 0.010 * beatPulse);
  const W=1836, H=800, cx = isIDE ? 0.5 : (0.5 + 0.012*Math.sin(tSec*0.42)), cy = isIDE ? 0.5 : (0.5 + 0.010*Math.cos(tSec*0.38));
  const tx=Math.min(0,Math.max(W-W*camS,W/2-cx*W*camS)), ty=Math.min(0,Math.max(H-H*camS,H/2-cy*H*camS));
  $('cam').style.transform=\`translate(\${tx.toFixed(1)}px,\${ty.toFixed(1)}px) scale(\${camS.toFixed(4)})\`;
  $('beatBar').style.width = (u * 100).toFixed(2) + '%';
  $('vfxLayer').style.opacity = isIDE ? '0.0' : '1.0';
  for (let i=0;i<14;i++) {
    const px = ((i * 157 + tSec * (28 + (i%4)*11)) % 1920);
    const py = 90 + ((i * 93) % 680) + Math.sin(tSec * (1.2 + (i%3)*0.4) + i) * 24;
    const sc = 0.7 + 0.5 * Math.sin(tSec * 2.1 + i * 0.8);
    $('vd'+i).style.left = px.toFixed(1) + 'px';
    $('vd'+i).style.top = py.toFixed(1) + 'px';
    $('vd'+i).style.transform = \`scale(\${sc.toFixed(2)})\`;
  }
  const badge = $('topBadge'), chap = $('topChapter');

  if (si === 0) {
    enterScene('sc1', tSec, dur); badge.textContent='EPISODE 4 • BEGINNERS'; badge.className='prov-badge brand'; chap.textContent='Scene 1 • Introduction';
    const act = Math.floor((tSec * 0.7) % 5);
    for (let i=0;i<5;i++) { $('s1c'+i).style.borderColor = i===act ? '#0284c7' : '#cbd5e1'; $('s1c'+i).style.transform = i===act ? 'translateY(-4px) scale(1.06)' : 'none'; }
    const cEx1 = cues.marks ?? dur*0.35, cEx2 = cues.attendance ?? dur*0.56;
    $('s1ex1').style.borderColor = (tSec >= cEx1 && tSec < cEx2) ? '#16a34a' : '#cbd5e1';
    $('s1ex2').style.borderColor = tSec >= cEx2 ? '#0284c7' : '#cbd5e1';
    return;
  }
  if (si === 1) {
    enterScene('sc2', tSec, dur); badge.textContent='DIAGRAM • CONCEPT'; badge.className='prov-badge diag'; chap.textContent='Scene 2 • Conditional Logic';
    const cT = cues.true ?? dur*0.44, cF = cues.false ?? dur*0.56, cSw = cues.switch ?? dur*0.80;
    $('s2true').style.transform = (tSec >= cT && tSec < cF) ? 'scale(1.05)' : 'none';
    $('s2false').style.transform = (tSec >= cF && tSec < cSw) ? 'scale(1.05)' : 'none';
    $('s2pi0').style.transform = (tSec >= cSw - 3 && tSec < cSw) ? 'scale(1.08)' : 'none';
    $('s2pi1').style.transform = (tSec >= cSw) ? 'scale(1.08)' : 'none';
    return;
  }
  if (si === 2) {
    enterScene('sc3', tSec, dur); badge.textContent='DIAGRAM • IF ACTIVITY'; badge.className='prov-badge diag'; chap.textContent='Scene 3 • Understanding If';
    const cCond = cues.cond ?? dur*0.16, cThen = cues.then ?? dur*0.26, cElse = cues.else ?? dur*0.36, cFail = cues.fail ?? dur*0.72;
    $('s3c0').style.transform = (tSec >= cCond && tSec < cThen) ? 'translateY(-8px) scale(1.03)' : 'none';
    $('s3c1').style.transform = (tSec >= cThen && tSec < cElse) ? 'translateY(-8px) scale(1.03)' : 'none';
    $('s3c2').style.transform = (tSec >= cElse && tSec < cFail) ? 'translateY(-8px) scale(1.03)' : 'none';
    const isPass = tSec < cFail;
    $('s3mark').textContent = isPass ? '75' : '30';
    $('s3eval').textContent = isPass ? 'Evaluates: 75 >= 40 → TRUE' : 'Evaluates: 30 >= 40 → FALSE';
    $('s3eval').style.background = isPass ? '#dcfce7' : '#fee2e2';
    $('s3eval').style.color = isPass ? '#14532d' : '#7f1d1d';
    return;
  }
  if (si === 3) {
    enterScene('sc4', tSec, dur); badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 4 • Build If Workflow';
    const cRun1 = cues.run1 ?? dur*0.58, cChg = cues.change ?? dur*0.72, cRun2 = cues.run2 ?? dur*0.80;
    $('s4thenBox').style.boxShadow = (tSec >= cRun1 && tSec < cChg) ? '0 0 0 3px rgba(22,163,74,0.4)' : 'none';
    $('s4elseBox').style.boxShadow = (tSec >= cRun2) ? '0 0 0 3px rgba(220,38,38,0.4)' : 'none';
    if (tSec < cRun1) {
      $('s4step').textContent = 'Configure Assign (75) & If (studentMarks >= 40)';
      $('s4vval').textContent = '75'; $('s4vrow').className = 'hi'; $('s4pValTxt').textContent = '75';
      $('s4pResTxt').textContent = 'Ready to Run'; $('s4pResTxt').style.color = '#0284c7';
    } else if (tSec < cChg) {
      $('s4step').textContent = 'Run 1: studentMarks = 75 → True (Then)';
      $('s4vval').textContent = '75'; $('s4vrow').className = 'pass'; $('s4assignExpr').textContent = 'studentMarks = 75';
      $('s4pValTxt').textContent = '75'; $('s4pResTxt').textContent = 'True (Then)'; $('s4pResTxt').style.color = '#16a34a';
      $('s4modal').style.opacity = '1'; $('s4mcard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cRun1)/0.22)))})\`;
      $('s4mBadge').textContent = 'studentMarks = 75 → TRUE'; $('s4mBadge').style.background = '#dcfce7'; $('s4mBadge').style.color = '#14532d';
      $('s4mText').textContent = 'Congratulations! You have passed.';
    } else if (tSec < cRun2) {
      $('s4step').textContent = 'Update Assign → Change 75 to 30';
      $('s4vval').textContent = '30'; $('s4vrow').className = 'hi'; $('s4assignExpr').textContent = 'studentMarks = 30';
      $('s4pValTxt').textContent = '30'; $('s4pResTxt').textContent = 'Re-running...'; $('s4pResTxt').style.color = '#0284c7';
    } else {
      $('s4step').textContent = 'Run 2: studentMarks = 30 → False (Else)';
      $('s4vval').textContent = '30'; $('s4vrow').className = 'fail'; $('s4assignExpr').textContent = 'studentMarks = 30';
      $('s4pValTxt').textContent = '30'; $('s4pResTxt').textContent = 'False (Else)'; $('s4pResTxt').style.color = '#dc2626';
      $('s4modal').style.opacity = '1'; $('s4mcard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cRun2)/0.22)))})\`;
      $('s4mBadge').textContent = 'studentMarks = 30 → FALSE'; $('s4mBadge').style.background = '#fee2e2'; $('s4mBadge').style.color = '#7f1d1d';
      $('s4mText').textContent = 'Sorry, you have failed.';
    }
    return;
  }
  if (si === 4) {
    enterScene('sc5', tSec, dur); badge.textContent='DIAGRAM • OPERATORS'; badge.className='prov-badge diag'; chap.textContent='Scene 5 • Operators';
    const ops = [cues.gt??dur*0.08, cues.lt??dur*0.16, cues.gte??dur*0.24, cues.lte??dur*0.32, cues.eq??dur*0.40, cues.neq??dur*0.46, cues.and??dur*0.58];
    for (let i=0;i<6;i++) {
      const hi = tSec >= ops[i] && tSec < ops[i+1];
      $('s5op'+i).style.borderColor = hi ? '#0284c7' : '#cbd5e1';
      $('s5op'+i).style.transform = hi ? 'translateY(-8px) scale(1.05)' : 'none';
    }
    const lgs = [cues.and??dur*0.58, cues.or??dur*0.76, cues.not??dur*0.84, dur];
    for (let i=0;i<3;i++) $('s5lg'+i).style.transform = (tSec >= lgs[i] && tSec < lgs[i+1]) ? 'translateY(-6px) scale(1.04)' : 'none';
    return;
  }
  if (si === 5) {
    enterScene('sc6', tSec, dur); badge.textContent='DIAGRAM • SWITCH'; badge.className='prov-badge diag'; chap.textContent='Scene 6 • Understanding Switch';
    const gs = [cues.gA??dur*0.18, cues.gB??dur*0.27, cues.gC??dur*0.35, cues.gD??dur*0.43, cues.def??dur*0.72, dur];
    for (let i=0;i<5;i++) $('s6g'+i).style.transform = (tSec >= gs[i] && tSec < gs[i+1]) ? 'translateY(-10px) scale(1.05)' : 'none';
    return;
  }
  if (si === 6) {
    enterScene('sc7', tSec, dur); badge.textContent='CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING'; badge.className='prov-badge'; chap.textContent='Scene 7 • Build Switch Workflow';
    ['s7cA','s7cB','s7cC','s7cD','s7cDef'].forEach(id => $(id).className = 'case-box');
    const cExecA = cues.execA ?? dur*0.60, cExecC = cues.execC ?? dur*0.74, cExecE = cues.execE ?? dur*0.85;
    if (tSec < cExecA) {
      $('s7step').textContent = 'Configure Cases A, B, C, D & Default';
      $('s7vval').textContent = '"A"'; $('s7pVal').textContent = '"A"'; $('s7pMatch').textContent = 'Configuring...';
    } else if (tSec < cExecC) {
      $('s7step').textContent = 'Run 1: studentGrade = "A" → Case "A"';
      $('s7vval').textContent = '"A"'; $('s7pVal').textContent = '"A"'; $('s7expr').textContent = 'studentGrade = "A"';
      $('s7pMatch').textContent = 'Case "A"'; $('s7cA').className = 'case-box hi';
      $('s7modal').style.opacity = '1'; $('s7mcard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cExecA)/0.22)))})\`;
      $('s7mBadge').textContent = 'studentGrade = "A" → Case "A"'; $('s7mBadge').style.background = '#dcfce7'; $('s7mBadge').style.color = '#14532d';
      $('s7mText').textContent = 'Excellent performance!';
    } else if (tSec < cExecE) {
      $('s7step').textContent = 'Run 2: studentGrade = "C" → Case "C"';
      $('s7vval').textContent = '"C"'; $('s7pVal').textContent = '"C"'; $('s7expr').textContent = 'studentGrade = "C"';
      $('s7pMatch').textContent = 'Case "C"'; $('s7cC').className = 'case-box hi';
      $('s7modal').style.opacity = '1'; $('s7mcard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cExecC)/0.22)))})\`;
      $('s7mBadge').textContent = 'studentGrade = "C" → Case "C"'; $('s7mBadge').style.background = '#e0f2fe'; $('s7mBadge').style.color = '#0c4a6e';
      $('s7mText').textContent = 'Average performance.';
    } else {
      $('s7step').textContent = 'Run 3: studentGrade = "E" → Default';
      $('s7vval').textContent = '"E"'; $('s7pVal').textContent = '"E"'; $('s7expr').textContent = 'studentGrade = "E"';
      $('s7pMatch').textContent = 'Default'; $('s7cDef').className = 'case-box def';
      $('s7modal').style.opacity = '1'; $('s7mcard').style.transform = \`scale(\${lerp(0.88,1,easeOutBack(clamp((tSec-cExecE)/0.22)))})\`;
      $('s7mBadge').textContent = 'studentGrade = "E" → Default'; $('s7mBadge').style.background = '#fef3c7'; $('s7mBadge').style.color = '#92400e';
      $('s7mText').textContent = 'Invalid grade entered.';
    }
    return;
  }
  if (si === 7) {
    enterScene('sc8', tSec, dur); badge.textContent='COMPARISON • BEST PRACTICES'; badge.className='prov-badge diag'; chap.textContent='Scene 8 • If vs Switch';
    const cSw = cues.switch ?? dur*0.35;
    $('s8left').style.transform = tSec < cSw ? 'scale(1.03)' : 'none';
    $('s8right').style.transform = tSec >= cSw ? 'scale(1.03)' : 'none';
    return;
  }
  enterScene('sc9', tSec, dur); badge.textContent='RECAP & UP NEXT'; badge.className='prov-badge brand'; chap.textContent='Scene 9 • Recap & Outro';
  const step = Math.floor(clamp(tSec / Math.max(1, dur*0.55)) * 4);
  for (let i=0;i<4;i++) $('s9i'+i).style.borderColor = i <= step ? '#10b981' : '#cbd5e1';
  for (let i=0;i<3;i++) $('s9ch'+i).style.transform = \`translateY(\${Math.sin(tSec*3.2 + i*1.2)*5}px)\`;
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
    console.log(`[ep4-v2] frame ${i}/${totalFrames} (t=${t.toFixed(1)}s) | ${(i / ((Date.now()-t0)/1000)).toFixed(1)} fps`);
  }
}
ff.stdin.end();
await browser.close();
const code = await new Promise(r => ff.on('close', r));
if (code !== 0) { console.error(ffErr); process.exit(code || 1); }
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, outputVideoPath }));
