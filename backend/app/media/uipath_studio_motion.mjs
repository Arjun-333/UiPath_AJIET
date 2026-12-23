import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: #070b13; color: #f8fafc;
    display: flex; flex-direction: column;
    position: relative;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(11, 16, 28, 0.98);
    border-bottom: 1px solid #1e293b;
    padding: 0 42px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #e2e8f0; }
  .brand-dot { width: 9px; height: 9px; border-radius: 50%; background: #fa4616; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge {
    padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #fbbf24; background: rgba(120, 53, 15, 0.28); border: 1px solid rgba(251, 191, 36, 0.55);
  }
  .prov-badge.diag { color: #38bdf8; background: rgba(12, 74, 110, 0.30); border-color: rgba(56, 189, 248, 0.55); }
  .prov-badge.brand { color: #cbd5e1; background: rgba(30, 41, 59, 0.65); border-color: #334155; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 600; color: #e2e8f0; background: #111827; border: 1px solid #334155; }

  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 16px; border: 1px solid #223047; background: #090e18;
  }
  .cam {
    position: absolute; inset: 0; transform-origin: 0 0; will-change: transform;
  }
  .scene {
    position: absolute; inset: 0; opacity: 0; pointer-events: none;
  }

  .caption-dock {
    height: 148px; flex-shrink: 0; z-index: 40;
    margin: 14px 42px 0; padding: 14px 24px;
    border-radius: 14px 14px 0 0;
    background: rgba(6, 10, 18, 0.94);
    border: 1px solid rgba(148, 163, 184, 0.16); border-bottom: none;
    display: flex; align-items: flex-start; justify-content: space-between;
    color: #94a3b8; font-size: 13px; font-weight: 700; letter-spacing: 1px;
  }
  .footer {
    height: 42px; flex-shrink: 0; z-index: 40; background: #05080f; color: #64748b;
    padding: 0 42px 8px; display: flex; align-items: center; justify-content: space-between; font-size: 13px;
  }
  .progress-track { width: 64%; height: 5px; background: #1e293b; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, #38bdf8, #fa4616); border-radius: 999px; width: 0%; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }

  /* IDE Shell (1836 x 800 inside .viewport) */
  .ide { position: absolute; inset: 0; display: flex; flex-direction: column; background: #0d1321; }
  .ide-titlebar {
    height: 38px; background: #0a0f1a; border-bottom: 1px solid #1e293b;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
    font-size: 13px; color: #94a3b8;
  }
  .win-dots { display: flex; gap: 7px; align-items: center; }
  .wd { width: 10px; height: 10px; border-radius: 50%; background: #334155; }
  .ide-ribbon {
    height: 48px; background: #11192a; border-bottom: 1px solid #1e293b;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
  }
  .rgroup { display: flex; align-items: center; gap: 9px; }
  .rbtn {
    padding: 6px 14px; border-radius: 7px; font-size: 13px; font-weight: 700;
    color: #cbd5e1; background: #182235; border: 1px solid #2a3954;
  }
  .rbtn.active { background: #1e3a5f; border-color: #38bdf8; color: #f0f9ff; }
  .rbtn.run { background: #065f46; border-color: #10b981; color: #ecfdf5; }
  .rbtn.pulse { box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.35); border-color: #38bdf8; color: #fff; }
  .ide-body { flex: 1; display: grid; grid-template-columns: 330px 1fr 390px; min-height: 0; }
  .panel { display: flex; flex-direction: column; min-height: 0; }
  .panel-left { background: #0f172a; border-right: 1px solid #1e293b; }
  .panel-center { background: #090e18; position: relative; }
  .panel-right { background: #0f172a; border-left: 1px solid #1e293b; }
  .panel-head {
    height: 36px; padding: 0 14px; background: #131d31; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; justify-content: space-between;
    font-size: 12px; font-weight: 700; letter-spacing: 0.9px; color: #94a3b8; text-transform: uppercase;
  }
  .search-box {
    margin: 12px; padding: 9px 12px; border-radius: 8px;
    background: #070b13; border: 1.5px solid #334155; font-size: 14px; color: #e2e8f0;
    display: flex; align-items: center; justify-content: space-between; min-height: 38px;
  }
  .search-box.focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.22); }
  .tree { padding: 4px 12px 12px; display: flex; flex-direction: column; gap: 6px; }
  .tree-cat { font-size: 11px; color: #64748b; font-weight: 700; margin-top: 8px; padding-left: 4px; letter-spacing: 0.5px; }
  .tree-item {
    padding: 8px 11px; border-radius: 8px; font-size: 14px; color: #cbd5e1;
    display: flex; align-items: center; gap: 9px; border: 1.5px solid transparent;
  }
  .tree-item.sel { background: rgba(56, 189, 248, 0.16); border-color: #38bdf8; color: #fff; font-weight: 700; }
  .ico { width: 22px; height: 22px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; flex-shrink: 0; }
  .canvas-tabs { height: 36px; background: #0e1626; border-bottom: 1px solid #1e293b; display: flex; align-items: center; gap: 2px; padding: 0 12px; }
  .ctab { height: 36px; padding: 0 16px; display: flex; align-items: center; font-size: 13px; color: #94a3b8; border-bottom: 2px solid transparent; }
  .ctab.active { color: #f8fafc; font-weight: 700; border-bottom-color: #38bdf8; background: #090e18; }
  .canvas-area {
    flex: 1; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
    background-image: radial-gradient(#1e293b 1.1px, transparent 1.1px); background-size: 24px 24px;
    padding: 18px 28px;
  }
  .seq-box {
    width: 670px; background: #10192b; border: 1.5px solid #334155; border-radius: 12px;
    overflow: hidden; box-shadow: 0 20px 44px rgba(0,0,0,0.42);
  }
  .seq-head {
    padding: 10px 18px; background: #162238; border-bottom: 1px solid #293854;
    display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 700; color: #e2e8f0;
  }
  .seq-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 10px; min-height: 220px; justify-content: center; }
  .act-card { background: #0c1322; border: 1.5px solid #2a3954; border-radius: 10px; overflow: hidden; }
  .act-card.active { border-color: #38bdf8; box-shadow: 0 0 0 2.5px rgba(56,189,248,0.26); }
  .act-card.running { border-color: #10b981; box-shadow: 0 0 26px rgba(16,185,129,0.34); }
  .act-card.recap { border-color: #fbbf24; box-shadow: 0 0 0 2px rgba(251,191,36,0.25); }
  .act-head { padding: 9px 14px; background: #131e33; border-bottom: 1px solid #21304a; display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 700; }
  .act-fields { padding: 10px 14px; display: grid; grid-template-columns: 102px 1fr; gap: 6px 10px; font-size: 13px; align-items: center; }
  .af-k { color: #64748b; font-weight: 600; }
  .af-v { color: #e2e8f0; background: #070c16; border: 1px solid #1e293b; border-radius: 5px; padding: 4px 9px; min-height: 25px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .af-v.var { color: #38bdf8; border-color: rgba(56,189,248,0.5); }
  .af-v.expr { color: #fde68a; border-color: rgba(251,191,36,0.45); }
  .drop-slot { border: 2px dashed #334155; border-radius: 10px; padding: 20px; text-align: center; font-size: 14px; color: #64748b; }
  .drop-slot.hover { border-color: #38bdf8; color: #38bdf8; background: rgba(56,189,248,0.10); }

  .prop-list { padding: 10px 14px; display: flex; flex-direction: column; gap: 7px; }
  .prop-sec { font-size: 11px; color: #64748b; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; margin-top: 6px; }
  .prop-row {
    display: grid; grid-template-columns: 112px 1fr; gap: 8px; align-items: center;
    padding: 7px 9px; border-radius: 7px; background: #0b1220; border: 1.5px solid #1b273d; font-size: 13px;
  }
  .prop-row.hi { border-color: #38bdf8; background: rgba(56,189,248,0.14); box-shadow: 0 0 18px rgba(56,189,248,0.18); }
  .prop-row.hi-amber { border-color: #fbbf24; background: rgba(251,191,36,0.12); }
  .pk { color: #94a3b8; font-weight: 600; }
  .pv { color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-height: 16px; }
  .prop-note { margin: 8px 14px 12px; padding: 9px 11px; border-radius: 8px; background: rgba(15,23,42,0.92); border: 1px solid #334155; font-size: 12px; color: #94a3b8; line-height: 1.4; }

  .ide-bottom { height: 118px; flex-shrink: 0; background: #0b111e; border-top: 1px solid #1e293b; display: flex; flex-direction: column; }
  .bot-tabs { height: 30px; background: #10192b; border-bottom: 1px solid #1e293b; display: flex; align-items: center; padding: 0 14px; gap: 18px; font-size: 12px; }
  .btab { color: #64748b; font-weight: 700; }
  .btab.active { color: #38bdf8; }
  .var-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .var-table th { text-align: left; padding: 6px 14px; color: #64748b; font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; border-bottom: 1px solid #182338; }
  .var-table td { padding: 8px 14px; color: #e2e8f0; }
  .var-table tr.hi td { background: rgba(56, 189, 248, 0.16); color: #fff; font-weight: 700; }
  .var-table tr.live td { background: rgba(16, 185, 129, 0.22); color: #ecfdf5; font-weight: 700; }

  .step-pill {
    position: absolute; top: 14px; left: 20px; padding: 7px 15px; border-radius: 999px;
    font-size: 13px; font-weight: 700; background: rgba(11, 16, 28, 0.94);
    border: 1px solid #38bdf8; color: #e0f2fe; z-index: 6;
  }

  /* Global animated mouse cursor & ripple */
  #cursor {
    position: absolute; width: 32px; height: 32px; z-index: 90; pointer-events: none;
    transform: translate(-4px, -2px); opacity: 0;
    filter: drop-shadow(0 4px 10px rgba(0,0,0,0.7));
  }
  #ripple {
    position: absolute; width: 64px; height: 64px; border-radius: 50%;
    border: 3px solid #38bdf8; z-index: 85; pointer-events: none; opacity: 0;
    transform: translate(-50%, -50%) scale(0.2);
  }
  #dragGhost {
    position: absolute; z-index: 80; pointer-events: none; opacity: 0;
    padding: 10px 16px; border-radius: 10px;
    background: rgba(15, 23, 42, 0.95); border: 2px solid #38bdf8; color: #fff;
    font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 10px;
    box-shadow: 0 20px 44px rgba(0,0,0,0.6), 0 0 26px rgba(56,189,248,0.35);
    transform: translate(-50%, -50%);
  }
  #dataPill {
    position: absolute; z-index: 82; pointer-events: none; opacity: 0;
    padding: 8px 18px; border-radius: 999px;
    background: linear-gradient(90deg, #0284c7, #10b981); color: #fff;
    font-size: 15px; font-weight: 700; box-shadow: 0 0 32px rgba(16,185,129,0.55);
    transform: translate(-50%, -50%);
  }
  .modal-ov {
    position: absolute; inset: 0; background: rgba(3, 7, 15, 0.60); z-index: 60;
    display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none;
  }
  .modal-card {
    width: 540px; background: #141e30; border: 1.5px solid #475569; border-radius: 14px;
    box-shadow: 0 32px 72px rgba(0,0,0,0.68); overflow: hidden;
  }
  .modal-head { padding: 13px 20px; background: #0d1424; border-bottom: 1px solid #334155; display: flex; justify-content: space-between; font-size: 15px; font-weight: 700; }
  .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 14px; }
  .modal-input { padding: 12px 16px; border-radius: 8px; background: #070b13; border: 2px solid #38bdf8; font-size: 22px; font-weight: 700; color: #fff; min-height: 52px; }
  .modal-foot { padding: 0 24px 20px; display: flex; justify-content: flex-end; gap: 10px; }
  .mbtn { padding: 9px 26px; border-radius: 8px; font-size: 15px; font-weight: 700; background: #0284c7; color: #fff; border: none; }
  .fade-black { position: absolute; inset: 0; background: #000; opacity: 0; z-index: 120; pointer-events: none; }
`;

function buildHtml(heroDataUrl, backdropDataUrl) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
    <div class="top-right">
      <div class="prov-badge brand" id="topBadge">AI_GENERATED_IMAGE • OPENING</div>
      <div class="chapter-pill" id="topChapter">Scene 1 • Introduction</div>
    </div>
  </div>

  <div class="viewport" id="vp">
    <div class="cam" id="cam">

      <!-- SCENE 1: INTRO -->
      <div class="scene" id="sc1">
        <div id="s1bg" style="position:absolute; inset:0; background:url('${heroDataUrl}') center/cover no-repeat; transform-origin:58% 45%;"></div>
        <div style="position:absolute; inset:0; background:linear-gradient(90deg, rgba(7,11,19,0.92) 0%, rgba(7,11,19,0.72) 52%, rgba(7,11,19,0.34) 100%);"></div>
        <svg id="s1svg" viewBox="0 0 1836 800" style="position:absolute; inset:0; width:100%; height:100%;">
          <path id="s1path1" d="M980 280 C1120 220, 1260 360, 1460 250" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="600" stroke-dashoffset="600" opacity="0.55"/>
          <path id="s1path2" d="M1040 460 C1220 420, 1340 520, 1580 410" fill="none" stroke="#fa4616" stroke-width="2" stroke-dasharray="650" stroke-dashoffset="650" opacity="0.5"/>
          <circle id="s1dot" r="6" fill="#38bdf8" opacity="0.85"/>
        </svg>
        <div style="position:absolute; inset:0; display:grid; grid-template-columns:1.2fr 0.8fr; gap:36px; align-items:center; padding:52px 66px;">
          <div id="s1left">
            <div style="font-size:15px; font-weight:700; letter-spacing:2px; color:#38bdf8; margin-bottom:16px;">UIPATH COMMUNITY AJIET • BEGINNER SERIES • EPISODE 2</div>
            <div style="font-size:66px; font-weight:700; line-height:1.08; color:#fff; margin-bottom:20px;">UiPath Activities Explained</div>
            <div style="font-size:29px; font-weight:600; color:#cbd5e1; margin-bottom:32px;">Build Your First Real Automation</div>
            <div style="display:flex; gap:14px; flex-wrap:wrap;">
              <span id="s1c0" style="padding:11px 20px; border-radius:10px; background:rgba(15,23,42,0.9); border:1.5px solid #334155; font-size:17px; color:#e2e8f0;">Activities Panel</span>
              <span id="s1c1" style="padding:11px 20px; border-radius:10px; background:rgba(15,23,42,0.9); border:1.5px solid #334155; font-size:17px; color:#e2e8f0;">Sequences</span>
              <span id="s1c2" style="padding:11px 20px; border-radius:10px; background:rgba(15,23,42,0.9); border:1.5px solid #334155; font-size:17px; color:#e2e8f0;">Input Dialog &amp; Message Box</span>
            </div>
          </div>
          <div id="s1ep1" style="background:rgba(11,16,28,0.93); border:1.5px solid #334155; border-radius:16px; padding:30px; box-shadow:0 24px 60px rgba(0,0,0,0.55);">
            <div style="font-size:12px; font-weight:700; letter-spacing:1.4px; color:#fbbf24; margin-bottom:10px;">PREVIOUSLY ON EPISODE 1</div>
            <div style="font-size:27px; font-weight:700; color:#f8fafc; margin-bottom:12px;">UiPath &amp; RPA Foundations</div>
            <div style="font-size:17px; color:#94a3b8; line-height:1.55; margin-bottom:20px;">We explored UiPath, Robotic Process Automation, and got familiar with the UiPath Studio interface.</div>
            <div style="display:flex; align-items:center; justify-content:space-between; padding-top:14px; border-top:1px solid #1e293b; font-size:14px; font-weight:700;">
              <span id="s1chk" style="color:#34d399;">✓ FOUNDATION READY</span>
              <span style="color:#38bdf8;">NEXT → EPISODE 2</span>
            </div>
          </div>
        </div>
      </div>

      <!-- SCENE 2: WHAT ARE ACTIVITIES -->
      <div class="scene" id="sc2">
        <div class="ide">
          <div class="ide-titlebar">
            <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:10px; color:#e2e8f0; font-weight:700;">UiPath Studio (Conceptual View) — Activities Overview</span></div>
            <span>Modern Design Experience</span>
          </div>
          <div class="ide-body" style="grid-template-columns:340px 1fr;">
            <div class="panel panel-left">
              <div class="panel-head"><span>Activities</span><span>Filter</span></div>
              <div class="search-box" id="s2search"><span id="s2searchTxt">Search activities...</span><span style="color:#64748b">⌕</span></div>
              <div class="tree">
                <div class="tree-cat">CATEGORIES</div>
                <div class="tree-item" id="s2t0"><span class="ico" style="background:#059669">M</span><span>Messages</span></div>
                <div class="tree-item" id="s2t1"><span class="ico" style="background:#0284c7">U</span><span>User Input</span></div>
                <div class="tree-item" id="s2t2"><span class="ico" style="background:#7c3aed">F</span><span>Files &amp; Folders</span></div>
                <div class="tree-item" id="s2t3"><span class="ico" style="background:#d97706">W</span><span>Websites &amp; UI</span></div>
                <div class="tree-item" id="s2t4"><span class="ico" style="background:#0d9488">E</span><span>Excel &amp; Tables</span></div>
                <div class="tree-cat" style="margin-top:16px;">QUICK MATCH</div>
                <div class="tree-item" id="s2q" style="opacity:0;"><span class="ico" style="background:#0284c7">In</span><span>Input Dialog</span></div>
              </div>
            </div>
            <div class="panel panel-center" style="position:relative; padding:38px 46px; display:flex; flex-direction:column; justify-content:center;">
              <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(9,14,24,0.88), rgba(9,14,24,0.94)), url('${backdropDataUrl}') center/cover; z-index:0;"></div>
              <div style="position:relative; z-index:2;">
                <div style="font-size:14px; font-weight:700; letter-spacing:1.5px; color:#38bdf8; margin-bottom:6px;">BUILDING BLOCKS OF EVERY WORKFLOW</div>
                <div style="font-size:38px; font-weight:700; color:#fff; margin-bottom:28px;">What Are UiPath Activities?</div>
                <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:18px; position:relative;" id="s2grid">
                  ${[
                    ['OUTPUT', '#059669', 'Messages', 'Message Box, Log Message, Write Line'],
                    ['INTERACT', '#0284c7', 'User Input', 'Input Dialog, Ask & capture responses'],
                    ['LOCAL IO', '#7c3aed', 'Files & Folders', 'Read Text File, Copy File, Create Folder'],
                    ['UI AUTO', '#d97706', 'Websites & UI', 'Use App/Browser, Click, Type Into'],
                    ['DATA', '#0d9488', 'Excel & Tables', 'Read Range, Write Cell, Append Row'],
                  ].map((b, i) => `
                    <div id="s2b${i}" style="padding:22px 16px; border-radius:14px; background:rgba(15,23,42,0.88); border:2px solid #243044; position:relative;">
                      <div style="display:inline-block; padding:4px 9px; border-radius:6px; background:${b[1]}; color:#fff; font-size:11px; font-weight:700; margin-bottom:14px;">${b[0]}</div>
                      <div style="font-size:21px; font-weight:700; color:#f8fafc; margin-bottom:8px;">${b[2]}</div>
                      <div style="font-size:14px; color:#94a3b8; line-height:1.45;">${b[3]}</div>
                    </div>`).join('')}
                </div>
                <svg viewBox="0 0 1390 48" style="width:100%; height:48px; margin-top:14px;" id="s2arrows">
                  <path id="s2link" d="M 130 24 L 1260 24" stroke="#38bdf8" stroke-width="3.5" fill="none" stroke-dasharray="1130" stroke-dashoffset="1130" stroke-linecap="round"/>
                  <circle id="s2pkt" cx="130" cy="24" r="7" fill="#fbbf24" opacity="0"/>
                </svg>
                <div id="s2foot" style="margin-top:6px; padding:15px 22px; border-radius:10px; background:rgba(15,23,42,0.92); border:1px solid #334155; font-size:17px; color:#cbd5e1; display:flex; align-items:center; justify-content:space-between;">
                  <span>Each <strong style="color:#fff">Activity</strong> performs one clear action — search, drag, and configure properties.</span>
                  <span id="s2stepTag" style="color:#38bdf8; font-weight:700; font-size:14px;"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- SCENE 3: UNDERSTANDING SEQUENCES -->
      <div class="scene" id="sc3">
        <div style="position:absolute; inset:0; padding:44px 58px; display:flex; flex-direction:column; justify-content:center; gap:28px; background:radial-gradient(circle at 20% 25%, rgba(56,189,248,0.09), transparent 45%), #0b1120;">
          <div style="display:flex; justify-content:space-between; align-items:flex-end;">
            <div>
              <div style="font-size:14px; font-weight:700; letter-spacing:1.5px; color:#38bdf8; margin-bottom:8px;">SEQUENTIAL WORKFLOW EXECUTION</div>
              <div style="font-size:40px; font-weight:700; color:#f8fafc;">How a Sequence Runs Top-to-Bottom</div>
            </div>
            <div id="s3badge" style="font-size:15px; color:#e2e8f0; background:#11192a; padding:10px 18px; border-radius:10px; border:1px solid #334155;">Status: <strong id="s3status" style="color:#38bdf8;">Ready</strong></div>
          </div>
          <div style="position:relative; padding:34px 28px; border-radius:18px; background:#0d1424; border:1.5px solid #243044;">
            <svg viewBox="0 0 1664 260" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:1;">
              <rect id="s3border" x="4" y="4" width="1656" height="252" rx="16" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3850" stroke-dashoffset="3850" opacity="0.35"/>
              <path id="s3l0" d="M 380 130 L 430 130" stroke="#10b981" stroke-width="4" stroke-dasharray="55" stroke-dashoffset="55"/>
              <path id="s3l1" d="M 806 130 L 856 130" stroke="#10b981" stroke-width="4" stroke-dasharray="55" stroke-dashoffset="55"/>
              <path id="s3l2" d="M 1232 130 L 1282 130" stroke="#10b981" stroke-width="4" stroke-dasharray="55" stroke-dashoffset="55"/>
              <circle id="s3pkt" cx="200" cy="130" r="10" fill="#fbbf24" opacity="0" style="filter:drop-shadow(0 0 10px #fbbf24);"/>
            </svg>
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:50px; position:relative; z-index:2;">
              ${[
                ['STEP 1 • COLLECT', 'Input Dialog', 'Ask user for their name', 'Output → userName'],
                ['STEP 2 • PROCESS', 'Variable Storage', 'Store String in memory', 'userName = "Alex"'],
                ['STEP 3 • BUILD', 'Message Box', 'Compose greeting string', '"Hello, " + userName + "!"'],
                ['STEP 4 • OUTPUT', 'Dialog Shown', 'Display greeting & end', 'Execution Complete'],
              ].map((n, i) => `
                <div id="s3n${i}" style="padding:26px 22px; border-radius:14px; background:#101829; border:2px solid #243044;">
                  <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; margin-bottom:14px;">
                    <span style="color:#38bdf8">${n[0]}</span>
                    <span id="s3st${i}" style="color:#64748b">WAIT</span>
                  </div>
                  <div style="font-size:25px; font-weight:700; color:#fff; margin-bottom:8px;">${n[1]}</div>
                  <div style="font-size:16px; color:#94a3b8; margin-bottom:18px;">${n[2]}</div>
                  <div class="mono" style="font-size:13px; color:#fde68a; background:#070c16; border:1px solid #1e293b; border-radius:7px; padding:9px 11px;">${n[3]}</div>
                </div>`).join('')}
            </div>
          </div>
          <div style="display:flex; gap:18px; align-items:center; padding:18px 24px; border-radius:12px; background:#090e18; border:1px solid #1e293b; font-size:18px; color:#cbd5e1;">
            <span id="s3dot" style="width:12px; height:12px; border-radius:50%; background:#38bdf8; flex-shrink:0;"></span>
            <span id="s3caption">A <strong style="color:#fff">Sequence</strong> executes activities one after another in a clear, defined order.</span>
          </div>
        </div>
      </div>

      <!-- SCENE 4 / 5 / 6: SHARED ANIMATED UIPATH STUDIO IDE -->
      <div class="scene" id="scIDE">
        <div class="ide">
          <div class="ide-titlebar">
            <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span>
              <span style="margin-left:12px; color:#e2e8f0; font-weight:700;">UiPath Studio (Conceptual Simulation) — <span id="ideProjName">Start Page</span></span>
            </div>
            <span>Main.xaml • Windows (VB)</span>
          </div>
          <div class="ide-ribbon">
            <div class="rgroup">
              <span class="rbtn" id="btnHome">Home</span>
              <span class="rbtn" id="btnDesign">Design</span>
              <span class="rbtn" id="btnRun">▶ Run File</span>
              <span class="rbtn">Save</span>
            </div>
            <div class="rgroup"><span style="font-size:12px; color:#94a3b8;">Project: <strong style="color:#e2e8f0" id="ribProj">—</strong></span></div>
          </div>
          <div class="ide-body">
            <div class="panel panel-left">
              <div class="panel-head"><span>Activities</span><span>Available</span></div>
              <div class="search-box" id="ideSearch"><span id="ideSearchTxt">Search activities...</span><span style="color:#64748b">⌕</span></div>
              <div class="tree">
                <div class="tree-cat">SYSTEM › DIALOG</div>
                <div class="tree-item" id="tiInput"><span class="ico" style="background:#0284c7">In</span><span>Input Dialog</span></div>
                <div class="tree-item" id="tiMsg"><span class="ico" style="background:#059669">Mb</span><span>Message Box</span></div>
                <div class="tree-cat" id="catOther">WORKFLOW › CONTROL</div>
                <div class="tree-item" id="tiSeq"><span class="ico" style="background:#475569">Sq</span><span>Sequence</span></div>
                <div class="tree-item" id="tiIf"><span class="ico" style="background:#0d9488">If</span><span>If</span></div>
                <div class="tree-cat" id="catFile">SYSTEM › FILE</div>
                <div class="tree-item" id="tiFile"><span class="ico" style="background:#d97706">Tx</span><span>Read Text File</span></div>
              </div>
            </div>

            <div class="panel panel-center">
              <div class="canvas-tabs">
                <div class="ctab active">Main.xaml</div>
                <div class="ctab">project.json</div>
              </div>
              <div class="canvas-area">
                <div class="step-pill" id="ideBanner">New Process</div>
                <div class="seq-box" style="margin-top:24px; position:relative;" id="seqBox">
                  <div class="seq-head"><span>Sequence</span><span style="font-size:12px; color:#64748b;">Main Workflow</span></div>
                  <div class="seq-body">
                    <div class="drop-slot" id="dropSlot1">Drop activity here (Input Dialog)</div>
                    <div class="act-card" id="cardInput" style="display:none;">
                      <div class="act-head"><span><span class="ico" style="background:#0284c7; margin-right:8px;">In</span>Input Dialog</span><span id="inBadge" style="font-size:11px; color:#64748b;">System.Dialog</span></div>
                      <div class="act-fields">
                        <span class="af-k">Title</span><span class="af-v" id="ciTitle">""</span>
                        <span class="af-k">Label</span><span class="af-v" id="ciLabel">""</span>
                        <span class="af-k">Result</span><span class="af-v var mono" id="ciRes">(none)</span>
                      </div>
                    </div>
                    <svg id="seqConnSvg" viewBox="0 0 626 32" style="width:100%; height:32px; display:none;">
                      <line id="seqConnLine" x1="313" y1="0" x2="313" y2="26" stroke="#38bdf8" stroke-width="3" stroke-dasharray="28" stroke-dashoffset="28"/>
                      <polygon id="seqConnHead" points="306,20 320,20 313,30" fill="#38bdf8" opacity="0"/>
                      <text id="seqConnLbl" x="328" y="20" fill="#38bdf8" font-family="Ubuntu Mono, monospace" font-size="13" font-weight="700" opacity="0">userName</text>
                    </svg>
                    <div class="drop-slot" id="dropSlot2" style="display:none;">Drop next activity here (Message Box)</div>
                    <div class="act-card" id="cardMsg" style="display:none;">
                      <div class="act-head"><span><span class="ico" style="background:#059669; margin-right:8px;">Mb</span>Message Box</span><span style="font-size:11px; color:#64748b;">Caption: "Greeting"</span></div>
                      <div class="act-fields">
                        <span class="af-k">Text</span><span class="af-v expr mono" id="cmText">""</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div id="recapChips" style="display:flex; gap:14px; margin-top:20px; opacity:0;">
                  <span style="padding:8px 16px; border-radius:999px; background:#111c30; border:1.5px solid #0284c7; color:#e0f2fe; font-size:14px; font-weight:700;">✓ Activities</span>
                  <span style="padding:8px 16px; border-radius:999px; background:#111c30; border:1.5px solid #38bdf8; color:#e0f2fe; font-size:14px; font-weight:700;">✓ Sequences</span>
                  <span style="padding:8px 16px; border-radius:999px; background:#111c30; border:1.5px solid #10b981; color:#ecfdf5; font-size:14px; font-weight:700;">✓ Input Dialog + Message Box + Variables</span>
                </div>
              </div>
            </div>

            <div class="panel panel-right">
              <div class="panel-head"><span>Properties</span><span id="propTitle">Input Dialog</span></div>
              <div class="prop-list" id="propInput">
                <div class="prop-sec">Common</div>
                <div class="prop-row"><span class="pk">DisplayName</span><span class="pv">Input Dialog</span></div>
                <div class="prop-sec">Input</div>
                <div class="prop-row" id="prTitle"><span class="pk">Title</span><span class="pv" id="pvTitle">""</span></div>
                <div class="prop-row" id="prLabel"><span class="pk">Label</span><span class="pv" id="pvLabel">""</span></div>
                <div class="prop-row"><span class="pk">Options</span><span class="pv" style="color:#64748b">(String[])</span></div>
                <div class="prop-row"><span class="pk">IsPassword</span><span class="pv">False</span></div>
                <div class="prop-sec">Output</div>
                <div class="prop-row" id="prRes"><span class="pk">Result</span><span class="pv mono" style="color:#38bdf8" id="pvRes">(set variable)</span></div>
                <div class="prop-note"><strong style="color:#38bdf8">Official Property:</strong> <strong style="color:#fff">Result</strong> captures input into a <span class="mono">String</span> variable.</div>
              </div>
              <div class="prop-list" id="propMsg" style="display:none;">
                <div class="prop-sec">Common</div>
                <div class="prop-row"><span class="pk">DisplayName</span><span class="pv">Message Box</span></div>
                <div class="prop-sec">Input</div>
                <div class="prop-row" id="prText"><span class="pk">Text</span><span class="pv mono" style="color:#fde68a" id="pvText">""</span></div>
                <div class="prop-row" id="prCap"><span class="pk">Caption</span><span class="pv">"Greeting"</span></div>
                <div class="prop-row"><span class="pk">Buttons</span><span class="pv">Ok</span></div>
                <div class="prop-sec">Output</div>
                <div class="prop-row"><span class="pk">ChosenButton</span><span class="pv" style="color:#64748b">(optional)</span></div>
                <div class="prop-note"><strong style="color:#fbbf24">UiPath Docs note:</strong> Current Message Box uses <strong style="color:#fff">Caption</strong> for the dialog title (older versions used "Title").</div>
              </div>
            </div>
          </div>

          <div class="ide-bottom">
            <div class="bot-tabs">
              <span class="btab active" id="tabVars">Variables</span>
              <span class="btab">Arguments</span>
              <span class="btab" id="tabOut">Output</span>
            </div>
            <table class="var-table" id="varTbl">
              <thead><tr><th>Name</th><th>Variable type</th><th>Scope</th><th>Default / Live Value</th></tr></thead>
              <tbody>
                <tr id="varEmpty"><td colspan="4" style="color:#64748b;">No variables defined yet.</td></tr>
                <tr id="varRow" style="display:none;"><td class="mono">userName</td><td>String</td><td>Sequence</td><td class="mono" id="varVal">""</td></tr>
              </tbody>
            </table>
            <div id="outLog" class="mono" style="display:none; padding:10px 18px; font-size:13.5px; line-height:1.55; color:#94a3b8;"></div>
          </div>
        </div>

        <!-- New Process Modal -->
        <div class="modal-ov" id="modNewProj">
          <div class="modal-card">
            <div class="modal-head"><span>New Blank Process</span><span style="color:#64748b; font-size:12px;">CONCEPTUAL</span></div>
            <div class="modal-body">
              <div style="font-size:14px; color:#94a3b8;">Project Name</div>
              <div class="modal-input mono" id="npName"></div>
              <div style="font-size:13px; color:#64748b;">Compatibility: Windows • Language: Visual Basic</div>
            </div>
            <div class="modal-foot"><button class="mbtn" id="npCreate">Create</button></div>
          </div>
        </div>

        <!-- Runtime Input Dialog Modal -->
        <div class="modal-ov" id="modInput">
          <div class="modal-card">
            <div class="modal-head"><span>Welcome</span><span style="color:#fbbf24; font-size:11px;">CONCEPTUAL RUNTIME POPUP</span></div>
            <div class="modal-body">
              <div style="font-size:18px; color:#cbd5e1;">Enter your name.</div>
              <div class="modal-input" id="rtInputVal"></div>
            </div>
            <div class="modal-foot"><button class="mbtn" id="rtOkBtn">OK</button></div>
          </div>
        </div>

        <!-- Runtime Message Box Modal -->
        <div class="modal-ov" id="modMsg">
          <div class="modal-card" style="width:620px; border-color:#10b981;">
            <div class="modal-head"><span>Greeting</span><span style="color:#34d399; font-size:11px;">CONCEPTUAL RUNTIME POPUP</span></div>
            <div class="modal-body">
              <div style="font-size:23px; font-weight:700; color:#ecfdf5; padding:18px 20px; border-radius:10px; background:rgba(6,78,59,0.36); border:1px solid #10b981;">Hello, Alex! Welcome to UiPath automation.</div>
            </div>
            <div class="modal-foot"><button class="mbtn" style="background:#059669;" id="rtMsgOk">OK</button></div>
          </div>
        </div>
      </div>

      <!-- SCENE 7: OUTRO & END SCREEN -->
      <div class="scene" id="sc7">
        <div style="position:absolute; inset:0; background:radial-gradient(circle at 78% 28%, rgba(250,70,22,0.12), transparent 46%), #0b111e; padding:54px 66px; display:grid; grid-template-columns:1.12fr 0.88fr; gap:46px; align-items:center;">
          <div id="s7left">
            <div style="font-size:15px; font-weight:700; letter-spacing:2px; color:#38bdf8; margin-bottom:14px;">UIPATH COMMUNITY AJIET • LEARN. AUTOMATE. INNOVATE.</div>
            <div style="font-size:56px; font-weight:700; line-height:1.1; color:#fff; margin-bottom:20px;">You Built Your First Interactive Automation</div>
            <div style="font-size:22px; color:#94a3b8; line-height:1.5; margin-bottom:32px;">Like, share, and subscribe to follow our beginner-to-advanced UiPath series.</div>
            <div style="display:flex; align-items:center; gap:16px;">
              <div id="btnLike" style="padding:13px 26px; border-radius:999px; background:#182235; border:1.5px solid #334155; color:#f8fafc; font-size:19px; font-weight:700;">👍 Like</div>
              <div id="btnSub" style="padding:13px 32px; border-radius:999px; background:#dc2626; color:#fff; font-size:19px; font-weight:700; box-shadow:0 12px 28px rgba(220,38,38,0.35);">▶ Subscribe</div>
            </div>
          </div>
          <div id="s7card" style="background:#0f172a; border:2px solid #38bdf8; border-radius:18px; padding:34px; box-shadow:0 24px 64px rgba(0,0,0,0.48);">
            <div style="font-size:13px; font-weight:700; letter-spacing:1.6px; color:#fbbf24; margin-bottom:12px;">UP NEXT • END SCREEN</div>
            <div style="font-size:34px; font-weight:700; color:#fff; line-height:1.2; margin-bottom:14px;">Episode 3 — Variables and Data Types in UiPath</div>
            <div style="font-size:17px; color:#cbd5e1; line-height:1.5; margin-bottom:20px;">Understand how to store, type, and scope information inside real automation workflows.</div>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:22px;">
              ${['String', 'Int32', 'Boolean', 'GenericValue'].map((c, i) => `
                <span id="s7chip${i}" style="padding:6px 13px; border-radius:8px; background:#162238; border:1px solid #334155; font-family:Ubuntu Mono,monospace; font-size:14px; color:#38bdf8;">${c}</span>`).join('')}
            </div>
            <div style="height:6px; background:#1e293b; border-radius:999px; overflow:hidden; margin-bottom:14px;">
              <div id="s7nextBar" style="height:100%; width:0%; background:linear-gradient(90deg, #38bdf8, #fa4616); border-radius:999px;"></div>
            </div>
            <div style="font-size:15px; font-weight:700; color:#38bdf8;">UiPath Community AJIET — Learn. Automate. Innovate.</div>
          </div>
        </div>
      </div>

      <!-- Shared floating overlays -->
      <div id="dragGhost"><span class="ico" id="dgIco" style="background:#0284c7">In</span><span id="dgTxt">Input Dialog</span></div>
      <div id="dataPill">userName = "Alex"</div>
      <div id="ripple"></div>
      <svg id="cursor" viewBox="0 0 28 28">
        <path d="M4 3 L4 23 L9.5 18 L14 26 L17.5 24 L13 16 L20 16 Z" fill="#ffffff" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
      </svg>

    </div>
  </div>

  <div class="caption-dock">
    <span id="dockLeft">SCENE 1 OF 7 • LIVE NARRATION CAPTIONS</span>
    <span>EPISODE 2 • UIPATH ACTIVITIES EXPLAINED</span>
  </div>
  <div class="footer">
    <span>UiPath Community AJIET • 1920×1080 • 30 FPS • ANIMATED TUTORIAL</span>
    <div class="progress-track"><div class="progress-fill" id="pfill"></div></div>
  </div>
  <div class="fade-black" id="fadeBlack"></div>

<script>
const $ = id => document.getElementById(id);
const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t);
const ease = t => { t = clamp(t); return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const seg = (t, a, b) => ease((t - a) / Math.max(0.001, b - a));
const typeStr = (str, t, a, b) => {
  if (t < a) return '';
  if (t >= b) return str;
  const n = Math.max(0, Math.min(str.length, Math.floor(((t - a) / (b - a)) * str.length + 0.001)));
  return str.slice(0, n) + (Math.floor(t * 6) % 2 === 0 ? '|' : '');
};
function setCam(scale, cx, cy) {
  // Zoom around normalized focus (cx, cy) inside 1836x800 viewport
  const W = 1836, H = 800;
  const tx = (W / 2) - cx * W * scale;
  const ty = (H / 2) - cy * H * scale;
  const minTx = W - W * scale, minTy = H - H * scale;
  const fx = Math.min(0, Math.max(minTx, tx));
  const fy = Math.min(0, Math.max(minTy, ty));
  $('cam').style.transform = \`translate(\${fx.toFixed(1)}px, \${fy.toFixed(1)}px) scale(\${scale.toFixed(4)})\`;
}
function showCursor(x, y, vis=true) {
  const c = $('cursor');
  c.style.opacity = vis ? '1' : '0';
  c.style.left = x + 'px';
  c.style.top = y + 'px';
}
function showRipple(t, tc, x, y, color='#38bdf8') {
  const r = $('ripple');
  if (t >= tc && t < tc + 0.55) {
    const p = (t - tc) / 0.55;
    r.style.opacity = String((1 - p) * 0.9);
    r.style.borderColor = color;
    r.style.left = x + 'px'; r.style.top = y + 'px';
    r.style.transform = \`translate(-50%,-50%) scale(\${0.25 + p * 1.15})\`;
    return true;
  }
  return false;
}
function glidePath(t, pts) {
  // pts: [[time, x, y], ...]
  if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
  for (let i = 0; i < pts.length - 1; i++) {
    if (t <= pts[i+1][0]) {
      const p = ease((t - pts[i][0]) / Math.max(0.001, pts[i+1][0] - pts[i][0]));
      return [lerp(pts[i][1], pts[i+1][1], p), lerp(pts[i][2], pts[i+1][2], p)];
    }
  }
  return [pts[pts.length-1][1], pts[pts.length-1][2]];
}

const TOTAL = 253.64;

window.setGlobalTime = function(t) {
  $('pfill').style.width = (clamp(t / TOTAL) * 100).toFixed(2) + '%';
  $('fadeBlack').style.opacity = t > TOTAL - 0.9 ? String(seg(t, TOTAL - 0.9, TOTAL)) : (t < 0.4 ? String(1 - seg(t, 0, 0.4)) : '0');

  // Hide all scenes & shared overlays by default
  ['sc1','sc2','sc3','scIDE','sc7'].forEach(id => $(id).style.opacity = '0');
  $('dragGhost').style.opacity = '0';
  $('dataPill').style.opacity = '0';
  $('ripple').style.opacity = '0';
  showCursor(0, 0, false);
  setCam(1, 0.5, 0.5);

  const badge = $('topBadge');
  const chap = $('topChapter');

  // ==================== SCENE 1: 0.00 - 31.24 ====================
  if (t < 31.24) {
    $('sc1').style.opacity = '1';
    badge.textContent = 'AI_GENERATED_IMAGE • OPENING';
    badge.className = 'prov-badge brand';
    chap.textContent = 'Scene 1 • Introduction';
    $('dockLeft').textContent = 'SCENE 1 OF 7 • LIVE NARRATION CAPTIONS';

    const zp = lerp(1.00, 1.07, ease(t / 31.24));
    const px = lerp(0, -28, ease(t / 31.24));
    $('s1bg').style.transform = \`translateX(\${px}px) scale(\${zp.toFixed(4)})\`;
    $('s1left').style.transform = \`translateY(\${lerp(28, 0, seg(t, 0.1, 1.2))}px)\`;
    $('s1left').style.opacity = String(seg(t, 0.0, 0.9));

    const ep1In = seg(t, 3.8, 5.2);
    $('s1ep1').style.opacity = String(ep1In);
    $('s1ep1').style.transform = \`translateX(\${lerp(46, 0, ep1In)}px) scale(\${lerp(0.95, 1, ep1In)})\`;
    $('s1chk').style.opacity = String(seg(t, 10.0, 11.2));

    $('s1path1').style.strokeDashoffset = String(lerp(600, 0, seg(t, 2.0, 9.5)));
    $('s1path2').style.strokeDashoffset = String(lerp(650, 0, seg(t, 6.0, 14.5)));
    const dp = ((t * 0.22) % 1);
    $('s1dot').setAttribute('cx', String(lerp(980, 1460, dp)));
    $('s1dot').setAttribute('cy', String(265 + Math.sin(dp * Math.PI * 2) * 38));

    [20.4, 23.0, 25.2].forEach((ct, i) => {
      const hi = t >= ct && t < ct + 2.5;
      $('s1c'+i).style.borderColor = hi ? '#38bdf8' : (t >= ct ? '#10b981' : '#334155');
      $('s1c'+i).style.transform = hi ? 'translateY(-4px) scale(1.04)' : 'none';
      $('s1c'+i).style.boxShadow = hi ? '0 0 22px rgba(56,189,248,0.28)' : 'none';
    });
    if (t > 29.8) $('sc1').style.opacity = String(1 - seg(t, 29.8, 31.24));
    return;
  }

  // ==================== SCENE 2: 31.24 - 73.45 ====================
  if (t < 73.45) {
    const lt = t - 31.24;
    $('sc2').style.opacity = String(Math.min(seg(lt, 0, 0.45), 1 - seg(t, 72.7, 73.45)));
    badge.textContent = 'CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING';
    badge.className = 'prov-badge';
    chap.textContent = 'Scene 2 • What Are Activities?';
    $('dockLeft').textContent = 'SCENE 2 OF 7 • LIVE NARRATION CAPTIONS';

    // Exact narration-synced card focus times (seconds relative to video start)
    const cues = [43.5, 46.2, 48.3, 49.7, 51.4];
    const colors = ['#059669','#0284c7','#7c3aed','#d97706','#0d9488'];
    let activeIdx = -1;
    for (let i = 0; i < cues.length; i++) if (t >= cues[i]) activeIdx = i;
    if (t >= 54.0) activeIdx = -1;

    for (let i = 0; i < 5; i++) {
      const card = $('s2b'+i);
      const enter = seg(t, 34.0 + i * 0.45, 34.7 + i * 0.45);
      const isAct = (i === activeIdx);
      const bob = isAct ? -10 : (t > 54 && t < 68 ? Math.sin(t * 2.2 + i) * 3 : 0);
      card.style.opacity = String(enter);
      card.style.transform = \`translateY(\${lerp(36, bob, enter).toFixed(1)}px) scale(\${isAct ? 1.05 : 1})\`;
      card.style.borderColor = isAct ? colors[i] : (t > 67.5 ? '#38bdf8' : '#243044');
      card.style.boxShadow = isAct ? \`0 0 30px \${colors[i]}55\` : (t > 67.5 ? '0 0 18px rgba(56,189,248,0.18)' : 'none');
      $('s2t'+i).className = 'tree-item' + (isAct ? ' sel' : '');
    }

    // Animated connector arrow joining all 5 blocks ("By combining different activities...")
    const linkP = seg(t, 67.2, 71.4);
    $('s2link').style.strokeDashoffset = String(lerp(1130, 0, linkP));
    if (t > 67.6) {
      const px = lerp(130, 1260, ((t - 67.6) * 0.45) % 1);
      $('s2pkt').setAttribute('cx', String(px));
      $('s2pkt').setAttribute('opacity', '1');
    } else {
      $('s2pkt').setAttribute('opacity', '0');
    }

    // Camera pan/zoom onto Activities Panel during search/drag explanation (58.8 - 66.8s)
    if (t >= 58.6 && t < 67.2) {
      const zi = Math.min(seg(t, 58.6, 60.4), 1 - seg(t, 65.8, 67.2));
      setCam(lerp(1.0, 1.15, zi), lerp(0.5, 0.25, zi), lerp(0.5, 0.35, zi));
    }
    const s2q = $('s2q');
    if (t >= 61.8) {
      $('s2search').className = 'search-box focus';
      $('s2searchTxt').textContent = typeStr('Input Dialog', t, 61.8, 63.1);
      s2q.style.opacity = String(seg(t, 62.6, 63.1));
      s2q.className = 'tree-item sel';
    } else {
      $('s2search').className = 'search-box';
      $('s2searchTxt').textContent = 'Search activities...';
      s2q.style.opacity = '0';
    }
    $('s2stepTag').textContent = t < 58.6 ? '' : (t < 63.4 ? '1. Search' : (t < 65.2 ? '2. Drag' : '3. Configure'));

    // Smooth cursor hovering all 5 blocks + search + drag ghost
    const cxPts = [
      [35.0, 620, 420], [43.5, 510, 405], [46.2, 790, 405], [48.3, 1070, 405],
      [49.7, 1345, 405], [51.4, 1610, 405], [58.8, 170, 120], [61.8, 170, 122],
      [63.2, 170, 470], [65.1, 860, 430], [67.0, 920, 560],
    ];
    const [mx, my] = glidePath(t, cxPts);
    showCursor(mx, my, t >= 35.0 && t < 72.2);
    if (t >= 63.3 && t < 65.3) {
      $('dragGhost').style.opacity = String(Math.min(seg(t, 63.3, 63.5), 1 - seg(t, 65.0, 65.3)));
      $('dgIco').textContent = 'In'; $('dgIco').style.background = '#0284c7'; $('dgTxt').textContent = 'Input Dialog';
      $('dragGhost').style.left = mx + 'px'; $('dragGhost').style.top = my + 'px';
    }
    showRipple(t, 61.8, 170, 122);
    return;
  }

  // ==================== SCENE 3: 73.45 - 111.25 ====================
  if (t < 111.25) {
    $('sc3').style.opacity = String(Math.min(seg(t, 73.45, 74.1), 1 - seg(t, 110.5, 111.25)));
    badge.textContent = 'PROGRAMMATIC_DIAGRAM';
    badge.className = 'prov-badge diag';
    chap.textContent = 'Scene 3 • Understanding Sequences';
    $('dockLeft').textContent = 'SCENE 3 OF 7 • LIVE NARRATION CAPTIONS';

    $('s3border').style.strokeDashoffset = String(lerp(3850, 0, seg(t, 73.8, 78.8)));

    // Staggered drop-in of 4 Sequence nodes
    for (let i = 0; i < 4; i++) {
      const p = seg(t, 78.2 + i * 1.15, 79.0 + i * 1.15);
      $('s3n'+i).style.opacity = String(p);
      $('s3n'+i).style.transform = \`translateY(\${lerp(32, 0, p)}px)\`;
    }

    // Narration-synced execution phase
    let activeStep = -1;
    if (t >= 93.1 && t < 95.8) activeStep = 0;
    else if (t >= 95.8 && t < 98.9) activeStep = 1;
    else if (t >= 98.9 && t < 102.0) activeStep = 2;
    else if (t >= 102.0 && t < 105.0) activeStep = 3;
    else if (t >= 105.0) activeStep = Math.floor(((t - 105.0) / 1.4) % 4);

    const stLabels = ['Collecting Input', 'Storing in userName', 'Composing Greeting', 'Message Displayed'];
    $('s3status').textContent = activeStep >= 0 ? stLabels[activeStep] : 'Sequential Order Ready';

    for (let i = 0; i < 4; i++) {
      const n = $('s3n'+i), st = $('s3st'+i);
      const isDone = activeStep > i || (t >= 104.5 && t < 105.0);
      const isCur = activeStep === i;
      n.style.borderColor = isCur ? '#38bdf8' : (isDone ? '#10b981' : '#243044');
      n.style.boxShadow = isCur ? '0 0 34px rgba(56,189,248,0.28)' : 'none';
      n.style.transform = \`translateY(\${isCur ? -8 : 0}px) scale(\${isCur ? 1.03 : 1})\`;
      st.textContent = isDone ? '✓ DONE' : (isCur ? '● RUNNING' : 'WAIT');
      st.style.color = isDone ? '#34d399' : (isCur ? '#38bdf8' : '#64748b');
    }
    // Progressive connector draw & glowing packet
    [94.4, 97.4, 100.3].forEach((ct, i) => {
      $('s3l'+i).style.strokeDashoffset = String(lerp(55, 0, seg(t, ct, ct + 1.0)));
    });
    if (t >= 93.2) {
      const pp = t < 104.5 ? clamp((t - 93.2) / 11.2) : (((t - 105.0) / 5.6) % 1);
      $('s3pkt').setAttribute('cx', String(lerp(200, 1465, pp)));
      $('s3pkt').setAttribute('opacity', '1');
    } else {
      $('s3pkt').setAttribute('opacity', '0');
    }
    $('s3caption').innerHTML = activeStep === 0
      ? '<strong style="color:#38bdf8">First:</strong> Input Dialog collects your name and passes it to the next step.'
      : activeStep === 1
        ? '<strong style="color:#38bdf8">Next:</strong> The value <span class="mono" style="color:#fde68a">"Alex"</span> is stored in <span class="mono" style="color:#38bdf8">userName</span>.'
        : activeStep >= 2
          ? '<strong style="color:#10b981">Finally:</strong> Message Box displays the personalized welcome message.'
          : 'A <strong style="color:#fff">Sequence</strong> executes activities strictly one after another in linear order.';
    return;
  }

  // ==================== SHARED IDE: SCENES 4, 5, 6 (111.25 - 223.09) ====================
  if (t < 223.09) {
    $('scIDE').style.opacity = String(Math.min(seg(t, 111.25, 111.7), 1 - seg(t, 222.4, 223.09)));
    badge.textContent = 'CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING';
    badge.className = 'prov-badge';

    // Reset IDE elements each frame deterministically
    $('modNewProj').style.opacity = '0';
    $('modInput').style.opacity = '0';
    $('modMsg').style.opacity = '0';
    $('cardInput').style.display = 'none'; $('cardInput').className = 'act-card';
    $('cardMsg').style.display = 'none'; $('cardMsg').className = 'act-card';
    $('dropSlot1').style.display = 'block'; $('dropSlot1').className = 'drop-slot';
    $('dropSlot2').style.display = 'none'; $('dropSlot2').className = 'drop-slot';
    $('seqConnSvg').style.display = 'none';
    $('propInput').style.display = 'flex';
    $('propMsg').style.display = 'none';
    $('propTitle').textContent = 'Input Dialog';
    ['prTitle','prLabel','prRes','prText','prCap'].forEach(id => $(id).className = 'prop-row');
    $('tiInput').className = 'tree-item'; $('tiMsg').className = 'tree-item';
    $('tiInput').style.opacity = '1'; $('tiMsg').style.opacity = '1';
    $('catOther').style.opacity = '1'; $('tiSeq').style.opacity = '1'; $('tiIf').style.opacity = '1'; $('catFile').style.opacity = '1'; $('tiFile').style.opacity = '1';
    $('ideSearch').className = 'search-box'; $('ideSearchTxt').textContent = 'Search activities...';
    $('btnHome').className = 'rbtn'; $('btnDesign').className = 'rbtn active'; $('btnRun').className = 'rbtn'; $('btnRun').textContent = '▶ Run File';
    $('tabVars').className = 'btab active'; $('tabOut').className = 'btab';
    $('varTbl').style.display = 'table'; $('outLog').style.display = 'none';
    $('varEmpty').style.display = 'table-row'; $('varRow').style.display = 'none'; $('varRow').className = '';
    $('varVal').textContent = '""';
    $('inBadge').textContent = 'System.Dialog'; $('inBadge').style.color = '#64748b';
    $('recapChips').style.opacity = '0';
    $('seqConnLbl').setAttribute('opacity', '0');

    // ---------------- SCENE 4 (111.25 - 161.90) ----------------
    if (t < 161.90) {
      chap.textContent = 'Scene 4 • Build Your First Automation';
      $('dockLeft').textContent = 'SCENE 4 OF 7 • LIVE NARRATION CAPTIONS';
      const projCreated = t >= 118.2;
      $('ideProjName').textContent = projCreated ? 'FirstGreetingAutomation' : 'Start Page';
      $('ribProj').textContent = projCreated ? 'FirstGreetingAutomation' : '—';

      if (t < 118.2) {
        $('btnHome').className = 'rbtn active'; $('btnDesign').className = 'rbtn';
        $('ideBanner').textContent = 'Step 1/9 — Create New Blank Process';
        const mIn = Math.min(seg(t, 114.6, 115.2), 1 - seg(t, 117.8, 118.2));
        $('modNewProj').style.opacity = String(mIn);
        $('npName').textContent = typeStr('FirstGreetingAutomation', t, 115.3, 117.1);
        const [cx, cy] = glidePath(t, [[112.0, 520, 420],[114.4, 80, 62],[117.1, 1110, 488],[118.1, 900, 420]]);
        showCursor(cx, cy, true);
        showRipple(t, 117.6, 1110, 488);
      } else {
        // Smart camera pan/zoom following each build action
        if (t >= 122.0 && t < 127.0) {
          const z = Math.min(seg(t, 122.0, 123.3), 1 - seg(t, 126.2, 127.0));
          setCam(lerp(1, 1.18, z), lerp(0.5, 0.20, z), lerp(0.5, 0.30, z));
        } else if (t >= 129.4 && t < 140.4) {
          const z = Math.min(seg(t, 129.4, 130.6), 1 - seg(t, 139.6, 140.4));
          setCam(lerp(1, 1.18, z), lerp(0.5, 0.80, z), lerp(0.5, 0.42, z));
        } else if (t >= 145.6 && t < 156.6) {
          const z = Math.min(seg(t, 145.6, 146.9), 1 - seg(t, 155.8, 156.6));
          setCam(lerp(1, 1.16, z), lerp(0.5, 0.78, z), lerp(0.5, 0.38, z));
        }

        // Activities search & drag Input Dialog
        if (t >= 123.3 && t < 129.2) {
          $('ideSearch').className = 'search-box focus';
          $('ideSearchTxt').textContent = typeStr('Input Dialog', t, 123.6, 125.5);
          if (t >= 124.8) {
            $('tiInput').className = 'tree-item sel';
            $('tiMsg').style.opacity = '0.25'; $('catOther').style.opacity = '0.25';
            $('tiSeq').style.opacity = '0.25'; $('tiIf').style.opacity = '0.25';
            $('catFile').style.opacity = '0.25'; $('tiFile').style.opacity = '0.25';
          }
          $('ideBanner').textContent = t < 126.5 ? 'Step 3/9 — Search for Input Dialog' : 'Step 4/9 — Drag Input Dialog into Sequence';
        } else if (t >= 141.0 && t < 145.7) {
          $('ideSearch').className = 'search-box focus';
          $('ideSearchTxt').textContent = typeStr('Message Box', t, 141.1, 142.8);
          if (t >= 142.2) {
            $('tiMsg').className = 'tree-item sel';
            $('tiInput').style.opacity = '0.25'; $('catOther').style.opacity = '0.25';
            $('tiSeq').style.opacity = '0.25'; $('tiIf').style.opacity = '0.25';
            $('catFile').style.opacity = '0.25'; $('tiFile').style.opacity = '0.25';
          }
          $('ideBanner').textContent = 'Step 7/9 — Drag Message Box below Input Dialog';
        } else if (t < 123.3) {
          $('ideBanner').textContent = 'Step 2/9 — Activities Panel (Input Dialog & Message Box)';
        } else if (t < 132.0) {
          $('ideBanner').textContent = 'Step 5/9 — Set Title: "Welcome"';
        } else if (t < 135.2) {
          $('ideBanner').textContent = 'Step 5/9 — Set Label: "Enter your name."';
        } else if (t < 141.0) {
          $('ideBanner').textContent = 'Step 6/9 — Set Result Variable: userName';
        } else if (t < 156.8) {
          $('ideBanner').textContent = 'Step 8/9 — Enter Greeting Expression & Caption';
        } else {
          $('ideBanner').textContent = 'Step 9/9 — Completed Interactive Workflow!';
        }

        // Dropped Input Dialog card state
        const hasInput = t >= 128.4;
        if (hasInput) {
          $('dropSlot1').style.display = 'none';
          $('cardInput').style.display = 'block';
          $('cardInput').className = 'act-card' + (t < 141.0 || t >= 157.0 ? ' active' : '');
          const sTitle = t >= 129.8 ? typeStr('Welcome', t, 129.8, 131.0) : '';
          const sLabel = t >= 132.2 ? typeStr('Enter your name.', t, 132.2, 134.1) : '';
          const sRes   = t >= 136.0 ? typeStr('userName', t, 136.0, 137.8) : '';
          $('ciTitle').textContent = sTitle ? '"' + sTitle + '"' : '""';
          $('ciLabel').textContent = sLabel ? '"' + sLabel + '"' : '""';
          $('ciRes').textContent = sRes || '(none)';
          $('pvTitle').textContent = sTitle ? '"' + sTitle + '"' : '""';
          $('pvLabel').textContent = sLabel ? '"' + sLabel + '"' : '""';
          $('pvRes').textContent = sRes || '(set variable)';
          if (t >= 129.5 && t < 132.0) $('prTitle').className = 'prop-row hi';
          if (t >= 132.0 && t < 135.2) $('prLabel').className = 'prop-row hi';
          if (t >= 135.2 && t < 140.5) $('prRes').className = 'prop-row hi';
          if (t >= 136.8) {
            $('varEmpty').style.display = 'none';
            $('varRow').style.display = 'table-row';
            if (t >= 136.8 && t < 140.8) $('varRow').className = 'hi';
          }
          if (t < 144.8) $('dropSlot2').style.display = 'block';
        }
        if (t >= 126.8 && t < 128.4) $('dropSlot1').className = 'drop-slot hover';
        if (t >= 143.4 && t < 144.8) $('dropSlot2').className = 'drop-slot hover';

        // Dropped Message Box + animated connector arrow
        const hasMsg = t >= 144.8;
        if (hasMsg) {
          $('seqConnSvg').style.display = 'block';
          const cp = seg(t, 144.8, 145.6);
          $('seqConnLine').setAttribute('stroke-dashoffset', String(lerp(28, 0, cp)));
          $('seqConnHead').setAttribute('opacity', String(seg(t, 145.3, 145.6)));
          $('seqConnLbl').setAttribute('opacity', String(seg(t, 156.8, 157.5)));
          $('cardMsg').style.display = 'block';
          $('cardMsg').className = 'act-card' + (t >= 144.8 ? ' active' : '');
          $('propInput').style.display = 'none';
          $('propMsg').style.display = 'flex';
          $('propTitle').textContent = 'Message Box';
          const exprFull = '"Hello, " + userName + "! Welcome to UiPath automation."';
          const eTxt = t >= 146.5 ? typeStr(exprFull, t, 146.5, 154.2) : '""';
          $('cmText').textContent = eTxt;
          $('pvText').textContent = eTxt;
          if (t >= 146.0 && t < 155.8) $('prText').className = 'prop-row hi';
          if (t >= 155.8 && t < 157.0) $('prCap').className = 'prop-row hi-amber';
        }

        // Animated drag ghosts
        const cPts = [
          [118.2, 850, 400], [123.3, 170, 142], [126.2, 165, 224], [128.3, 910, 390],
          [129.6, 1620, 228], [132.0, 1620, 270], [135.4, 1620, 378], [138.0, 340, 742],
          [140.9, 170, 142], [142.8, 165, 266], [144.7, 910, 465], [146.1, 1620, 228],
          [155.6, 1620, 270], [158.0, 910, 420],
        ];
        const [mx, my] = glidePath(t, cPts);
        showCursor(mx, my, t < 161.4);
        if (t >= 126.3 && t < 128.4) {
          $('dragGhost').style.opacity = '1';
          $('dgIco').textContent = 'In'; $('dgIco').style.background = '#0284c7'; $('dgTxt').textContent = 'Input Dialog';
          $('dragGhost').style.left = mx + 'px'; $('dragGhost').style.top = my + 'px';
        } else if (t >= 142.9 && t < 144.8) {
          $('dragGhost').style.opacity = '1';
          $('dgIco').textContent = 'Mb'; $('dgIco').style.background = '#059669'; $('dgTxt').textContent = 'Message Box';
          $('dragGhost').style.left = mx + 'px'; $('dragGhost').style.top = my + 'px';
        }
        showRipple(t, 128.4, 910, 390) || showRipple(t, 144.8, 910, 465) || showRipple(t, 123.3, 170, 142);
      }
      return;
    }

    // ---------------- SCENE 5: RUN YOUR WORKFLOW (161.90 - 192.21) ----------------
    if (t < 192.21) {
      chap.textContent = 'Scene 5 • Run Your Workflow';
      $('dockLeft').textContent = 'SCENE 5 OF 7 • LIVE NARRATION CAPTIONS';
      $('ideProjName').textContent = 'FirstGreetingAutomation';
      $('ribProj').textContent = 'FirstGreetingAutomation';
      $('dropSlot1').style.display = 'none';
      $('cardInput').style.display = 'block';
      $('ciTitle').textContent = '"Welcome"'; $('ciLabel').textContent = '"Enter your name."'; $('ciRes').textContent = 'userName';
      $('seqConnSvg').style.display = 'block';
      $('seqConnLine').setAttribute('stroke-dashoffset', '0');
      $('seqConnHead').setAttribute('opacity', '1');
      $('seqConnLbl').setAttribute('opacity', '1');
      $('cardMsg').style.display = 'block';
      $('cmText').textContent = '"Hello, " + userName + "! Welcome to UiPath automation."';
      $('varEmpty').style.display = 'none'; $('varRow').style.display = 'table-row';
      $('pvTitle').textContent = '"Welcome"'; $('pvLabel').textContent = '"Enter your name."'; $('pvRes').textContent = 'userName';

      if (t < 168.4) {
        $('ideBanner').textContent = 'Click Run File to Execute Main.xaml';
        const z = Math.min(seg(t, 162.5, 165.4), 1 - seg(t, 167.4, 168.4));
        setCam(lerp(1, 1.35, z), lerp(0.5, 0.14, z), lerp(0.5, 0.10, z));
        if (t >= 166.1) { $('btnRun').className = 'rbtn run'; $('btnRun').textContent = '● Running...'; }
        else if (t >= 164.5) $('btnRun').className = 'rbtn pulse';
        const [mx, my] = glidePath(t, [[162.0, 500, 300],[166.0, 212, 62]]);
        showCursor(mx, my, true);
        showRipple(t, 166.1, 212, 62, '#10b981');
      } else if (t < 176.8) {
        $('btnRun').className = 'rbtn run'; $('btnRun').textContent = '● Running...';
        $('cardInput').className = 'act-card running';
        $('ideBanner').textContent = 'Running Main.xaml — Waiting for User Input';
        const mIn = Math.min(seg(t, 169.1, 169.7), 1 - seg(t, 176.3, 176.8));
        $('modInput').style.opacity = String(mIn);
        $('rtInputVal').textContent = typeStr('Alex', t, 172.0, 174.1);
        const [mx, my] = glidePath(t, [[169.0, 760, 440],[171.8, 860, 405],[175.4, 1118, 492]]);
        showCursor(mx, my, t >= 169.5);
        showRipple(t, 175.5, 1118, 492, '#38bdf8');
      } else if (t < 179.0) {
        // Animated glowing data pill "Alex" flies to Variables pane & Message Box!
        $('btnRun').className = 'rbtn run'; $('btnRun').textContent = '● Running...';
        $('cardInput').className = 'act-card running';
        $('inBadge').textContent = 'OUTPUT: "Alex"'; $('inBadge').style.color = '#34d399';
        $('ciRes').textContent = 'userName = "Alex"';
        $('varVal').textContent = '"Alex" (live)'; $('varRow').className = 'live';
        $('ideBanner').textContent = 'Storing "Alex" in Variable: userName';
        const dp = seg(t, 176.8, 178.7);
        const pill = $('dataPill');
        pill.style.opacity = '1';
        pill.textContent = '"Alex" → userName';
        if (dp < 0.5) {
          const p2 = dp * 2;
          pill.style.left = lerp(920, 420, p2) + 'px';
          pill.style.top = lerp(330, 738, p2) + 'px';
        } else {
          const p2 = (dp - 0.5) * 2;
          pill.style.left = lerp(420, 920, p2) + 'px';
          pill.style.top = lerp(738, 465, p2) + 'px';
        }
      } else {
        $('btnRun').className = 'rbtn run'; $('btnRun').textContent = t < 187 ? '● Running...' : '✓ Finished';
        $('cardMsg').className = 'act-card running';
        $('ciRes').textContent = 'userName = "Alex"';
        $('ideBanner').textContent = 'Message Box Displays Personalized Greeting!';
        const mIn = Math.min(seg(t, 179.0, 179.6), 1 - seg(t, 189.2, 189.9));
        $('modMsg').style.opacity = String(mIn);
        $('tabVars').className = 'btab'; $('tabOut').className = 'btab active';
        $('varTbl').style.display = 'none'; $('outLog').style.display = 'block';
        $('outLog').innerHTML =
          '<div style="color:#94a3b8">[Info] FirstGreetingAutomation execution started</div>' +
          '<div style="color:#38bdf8">[Info] Input Dialog → userName = "Alex"</div>' +
          '<div style="color:#34d399">[Info] Message Box → "Hello, Alex! Welcome to UiPath automation."</div>' +
          (t > 186.5 ? '<div style="color:#10b981">[Info] Execution ended cleanly (0 errors)</div>' : '');
        const [mx, my] = glidePath(t, [[179.5, 960, 460],[185.0, 1140, 495]]);
        showCursor(mx, my, t >= 180.0 && t < 189.2);
        showRipple(t, 189.0, 1140, 495, '#10b981');
      }
      return;
    }

    // ---------------- SCENE 6: QUICK RECAP (192.21 - 223.09) ----------------
    chap.textContent = 'Scene 6 • Quick Recap';
    $('dockLeft').textContent = 'SCENE 6 OF 7 • LIVE NARRATION CAPTIONS';
    $('ideProjName').textContent = 'FirstGreetingAutomation';
    $('ribProj').textContent = 'FirstGreetingAutomation';
    $('dropSlot1').style.display = 'none';
    $('cardInput').style.display = 'block';
    $('ciTitle').textContent = '"Welcome"'; $('ciLabel').textContent = '"Enter your name."'; $('ciRes').textContent = 'userName';
    $('seqConnSvg').style.display = 'block';
    $('seqConnLine').setAttribute('stroke-dashoffset', '0');
    $('seqConnHead').setAttribute('opacity', '1');
    $('seqConnLbl').setAttribute('opacity', '1');
    $('cardMsg').style.display = 'block';
    $('cmText').textContent = '"Hello, " + userName + "! Welcome to UiPath automation."';
    $('varEmpty').style.display = 'none'; $('varRow').style.display = 'table-row'; $('varRow').className = 'hi';
    $('pvTitle').textContent = '"Welcome"'; $('pvLabel').textContent = '"Enter your name."'; $('pvRes').textContent = 'userName';

    if (t < 199.2) {
      $('ideBanner').textContent = 'Recap 1/4 — Activities Are the Building Blocks';
      $('cardInput').className = 'act-card recap'; $('cardMsg').className = 'act-card recap';
      setCam(lerp(1, 1.09, seg(t, 192.5, 198.5)), 0.50, 0.42);
    } else if (t < 204.5) {
      $('ideBanner').textContent = 'Recap 2/4 — Search & Configure Properties';
      const pan = seg(t, 199.2, 204.0);
      setCam(1.14, lerp(0.22, 0.78, pan), 0.34);
    } else if (t < 211.0) {
      $('ideBanner').textContent = 'Recap 3/4 — Sequences Execute In Order';
      $('cardInput').className = (t % 2 < 1) ? 'act-card active' : 'act-card recap';
      $('cardMsg').className = (t % 2 >= 1) ? 'act-card running' : 'act-card recap';
      const pill = $('dataPill');
      const pp = ((t - 204.5) * 0.55) % 1;
      pill.style.opacity = '1'; pill.textContent = 'userName';
      pill.style.left = '918px'; pill.style.top = lerp(315, 455, pp) + 'px';
    } else {
      $('ideBanner').textContent = 'Recap 4/4 — Ready for Variables & Data Types (Ep 3)';
      $('cardInput').className = 'act-card recap'; $('cardMsg').className = 'act-card recap';
      $('recapChips').style.opacity = String(seg(t, 211.0, 212.2));
      setCam(lerp(1.06, 1.0, seg(t, 211.0, 217.0)), 0.5, 0.5);
    }
    return;
  }

  // ==================== SCENE 7: OUTRO & EP 3 END SCREEN (223.09 - 253.64) ====================
  $('sc7').style.opacity = String(seg(t, 223.09, 223.7));
  badge.textContent = 'PROGRAMMATIC_DIAGRAM • OUTRO';
  badge.className = 'prov-badge brand';
  chap.textContent = 'Scene 7 • Outro & Episode 3';
  $('dockLeft').textContent = 'SCENE 7 OF 7 • LIVE NARRATION CAPTIONS';

  const lIn = seg(t, 223.1, 224.2);
  $('s7left').style.opacity = String(lIn);
  $('s7left').style.transform = \`translateX(\${lerp(-36, 0, lIn)}px)\`;
  const cIn = seg(t, 225.4, 226.8);
  $('s7card').style.opacity = String(cIn);
  $('s7card').style.transform = \`translateY(\${lerp(42, 0, cIn)}px)\`;

  // Floating data-type chips for Episode 3 preview
  for (let i = 0; i < 4; i++) {
    const ch = $('s7chip'+i);
    const pop = seg(t, 227.0 + i * 0.45, 227.6 + i * 0.45);
    const bob = Math.sin(t * 2.1 + i * 1.1) * 4;
    ch.style.opacity = String(pop);
    ch.style.transform = \`translateY(\${lerp(14, bob, pop).toFixed(1)}px)\`;
  }

  // Animated cursor clicks Like & Subscribe on narration cue!
  if (t >= 237.2) {
    $('btnLike').style.borderColor = '#38bdf8';
    $('btnLike').style.background = '#1e3a5f';
    $('btnLike').textContent = '👍 Liked';
  } else {
    $('btnLike').style.borderColor = '#334155';
    $('btnLike').style.background = '#182235';
    $('btnLike').textContent = '👍 Like';
  }
  if (t >= 240.0) {
    $('btnSub').style.background = '#1e293b';
    $('btnSub').style.border = '1.5px solid #34d399';
    $('btnSub').style.boxShadow = '0 0 24px rgba(52,211,153,0.32)';
    $('btnSub').textContent = '✓ Subscribed';
  } else {
    $('btnSub').style.background = '#dc2626';
    $('btnSub').style.border = 'none';
    $('btnSub').style.boxShadow = '0 12px 28px rgba(220,38,38,0.35)';
    $('btnSub').textContent = '▶ Subscribe';
  }
  const [mx, my] = glidePath(t, [[234.8, 600, 560],[237.1, 130, 502],[239.9, 315, 502],[244.0, 1260, 420]]);
  showCursor(mx, my, t >= 234.8 && t < 245.5);
  showRipple(t, 237.2, 130, 502, '#38bdf8') || showRipple(t, 240.0, 315, 502, '#34d399');

  // Animated Next-Episode progress bar across the end screen tail
  $('s7nextBar').style.width = (seg(t, 243.0, TOTAL - 0.5) * 100).toFixed(1) + '%';
};
</script>
</body></html>`;
}

// Config input
const cfgPath = process.argv[2];
if (!cfgPath || !fs.existsSync(cfgPath)) {
  console.error('Usage: node uipath_studio_motion.mjs <config.json>');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
const {
  ffmpegBin,
  outputVideoPath,
  heroImagePath,
  backdropImagePath,
  durationSec = 253.64,
  renderFps = 15,
  outFps = 30,
  startSec = 0,
  endSec = null,
  sceneMap = null,
} = cfg;

// Optional sceneMap maps actual narration timeline t_out -> reference choreography timeline t_ref
// so switching voices (e.g. Christopher -> NeerjaExpressive) keeps every action locked to speech!
function mapTimeToChoreo(tOut, totalOut) {
  if (!Array.isArray(sceneMap) || !sceneMap.length) return { tRef: tOut, progress: tOut / Math.max(0.001, totalOut) };
  for (const seg of sceneMap) {
    if (tOut <= seg.outEnd || seg === sceneMap[sceneMap.length - 1]) {
      const u = Math.max(0, Math.min(1, (tOut - seg.outStart) / Math.max(0.001, seg.outEnd - seg.outStart)));
      return {
        tRef: seg.refStart + u * (seg.refEnd - seg.refStart),
        progress: Math.max(0, Math.min(1, tOut / Math.max(0.001, totalOut))),
      };
    }
  }
  return { tRef: tOut, progress: Math.max(0, Math.min(1, tOut / Math.max(0.001, totalOut))) };
}

const tEnd = endSec !== null ? Number(endSec) : Number(durationSec);
const tStart = Number(startSec);
const totalFrames = Math.max(1, Math.round((tEnd - tStart) * renderFps));

const toDataUrl = (p) => `data:image/jpeg;base64,${fs.readFileSync(p).toString('base64')}`;
const html = buildHtml(toDataUrl(heroImagePath), toDataUrl(backdropImagePath));

fs.mkdirSync(path.dirname(outputVideoPath), { recursive: true });
const ff = spawn(ffmpegBin, [
  '-y',
  '-f', 'image2pipe',
  '-vcodec', 'mjpeg',
  '-framerate', String(renderFps),
  '-i', '-',
  '-vf', `fps=${outFps},format=yuv420p`,
  '-c:v', 'libx264',
  '-preset', 'fast',
  '-crf', '20',
  '-r', String(outFps),
  '-pix_fmt', 'yuv420p',
  '-color_range', 'tv',
  '-an',
  outputVideoPath,
], { stdio: ['pipe', 'ignore', 'pipe'] });

let ffErr = '';
ff.stderr.on('data', (d) => { ffErr += d.toString(); if (ffErr.length > 4000) ffErr = ffErr.slice(-4000); });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });

const t0 = Date.now();
for (let i = 0; i < totalFrames; i++) {
  const tOut = tStart + i / renderFps;
  const { tRef, progress } = mapTimeToChoreo(tOut, tEnd);
  await page.evaluate(({ tt, prog, to, te }) => {
    window.setGlobalTime(tt);
    document.getElementById('pfill').style.width = (prog * 100).toFixed(2) + '%';
    const fb = document.getElementById('fadeBlack');
    if (to > te - 0.9) fb.style.opacity = String(Math.max(0, Math.min(1, (to - (te - 0.9)) / 0.9)));
    else if (to < 0.4) fb.style.opacity = String(Math.max(0, Math.min(1, 1 - to / 0.4)));
    else fb.style.opacity = '0';
  }, { tt: tRef, prog: progress, to: tOut, te: tEnd });
  const buf = await page.screenshot({ type: 'jpeg', quality: 88, fullPage: false });
  if (!ff.stdin.write(buf)) {
    await new Promise((res) => ff.stdin.once('drain', res));
  }
  if (i > 0 && i % 300 === 0) {
    const dt = (Date.now() - t0) / 1000;
    console.log(`[motion] frame ${i}/${totalFrames} (t=${tOut.toFixed(1)}s) | ${(i/dt).toFixed(1)} fps`);
  }
}
ff.stdin.end();
await browser.close();
const code = await new Promise((res) => ff.on('close', res));
if (code !== 0) {
  console.error('FFmpeg failed:', ffErr);
  process.exit(code || 1);
}
const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify({ ok: true, frames: totalFrames, renderFps, outFps, elapsedSec: Number(elapsed), outputVideoPath }));
