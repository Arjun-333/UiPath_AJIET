import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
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

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: radial-gradient(circle at 80% 16%, rgba(56, 189, 248, 0.08), transparent 42%), #070b13;
    color: #f8fafc;
    display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0;
    background: rgba(11, 16, 28, 0.98);
    border-bottom: 1px solid #1e293b;
    padding: 0 42px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: #e2e8f0; letter-spacing: 0.2px; }
  .brand-dot { width: 9px; height: 9px; border-radius: 50%; background: #fa4616; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge {
    padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #fbbf24; background: rgba(120, 53, 15, 0.28); border: 1px solid rgba(251, 191, 36, 0.55);
  }
  .prov-badge.diag {
    color: #38bdf8; background: rgba(12, 74, 110, 0.30); border-color: rgba(56, 189, 248, 0.55);
  }
  .prov-badge.brand-tag {
    color: #cbd5e1; background: rgba(30, 41, 59, 0.65); border-color: #334155;
  }
  .chapter-pill {
    padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 600;
    color: #e2e8f0; background: #111827; border: 1px solid #334155;
  }
  .stage { flex: 1; padding: 24px 42px 0; display: flex; flex-direction: column; min-height: 0; }
  .caption-dock {
    height: 152px; flex-shrink: 0;
    margin: 16px 42px 0; padding: 14px 24px;
    border-radius: 14px 14px 0 0;
    background: rgba(6, 10, 18, 0.90);
    border: 1px solid rgba(148, 163, 184, 0.16); border-bottom: none;
    display: flex; align-items: flex-start; justify-content: space-between;
    color: #94a3b8; font-size: 13px; font-weight: 700; letter-spacing: 1px;
  }
  .footer {
    height: 44px; flex-shrink: 0; background: #05080f; color: #64748b;
    padding: 0 42px 8px; display: flex; align-items: center; justify-content: space-between; font-size: 13px;
  }
  .progress-track { width: 64%; height: 5px; background: #1e293b; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, #38bdf8, #fa4616); border-radius: 999px; }
  .mono { font-family: 'Ubuntu Mono', 'DejaVu Sans Mono', monospace; }

  /* IDE Shell */
  .ide {
    flex: 1; display: flex; flex-direction: column;
    background: #0d1321; border: 1px solid #243044; border-radius: 14px;
    overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
  }
  .ide-titlebar {
    height: 40px; background: #0a0f1a; border-bottom: 1px solid #1e293b;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
    font-size: 13px; color: #94a3b8;
  }
  .win-dots { display: flex; gap: 7px; align-items: center; }
  .wd { width: 10px; height: 10px; border-radius: 50%; background: #334155; }
  .ide-ribbon {
    height: 48px; background: #11192a; border-bottom: 1px solid #1e293b;
    padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
  }
  .ribbon-group { display: flex; align-items: center; gap: 8px; }
  .rbtn {
    padding: 6px 13px; border-radius: 7px; font-size: 13px; font-weight: 600;
    color: #cbd5e1; background: #182235; border: 1px solid #2a3954;
  }
  .rbtn.run { background: #065f46; border-color: #10b981; color: #ecfdf5; }
  .rbtn.active { background: #1e3a5f; border-color: #38bdf8; color: #f0f9ff; }
  .ide-body { flex: 1; display: grid; grid-template-columns: 340px 1fr 390px; min-height: 0; }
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
    background: #090e18; border: 1px solid #334155; font-size: 14px; color: #e2e8f0;
    display: flex; align-items: center; justify-content: space-between;
  }
  .search-box.focus { border-color: #38bdf8; box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.22); }
  .tree { padding: 4px 12px 12px; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
  .tree-cat { font-size: 12px; color: #64748b; font-weight: 700; margin-top: 8px; padding-left: 4px; letter-spacing: 0.4px; }
  .tree-item {
    padding: 8px 11px; border-radius: 7px; font-size: 14px; color: #cbd5e1;
    display: flex; align-items: center; gap: 9px; border: 1px solid transparent;
  }
  .tree-item.sel { background: rgba(56, 189, 248, 0.14); border-color: #38bdf8; color: #ffffff; font-weight: 600; }
  .tree-item.hi-amber { background: rgba(250, 70, 22, 0.14); border-color: #fb923c; color: #ffffff; font-weight: 600; }
  .ico {
    width: 22px; height: 22px; border-radius: 5px; display: inline-flex;
    align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; flex-shrink: 0;
  }
  .ico-blue { background: #0284c7; }
  .ico-teal { background: #0d9488; }
  .ico-green { background: #059669; }
  .ico-slate { background: #475569; }
  .ico-amber { background: #d97706; }

  /* Designer canvas */
  .canvas-tabs {
    height: 36px; background: #0e1626; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; gap: 2px; padding: 0 12px;
  }
  .ctab {
    height: 36px; padding: 0 16px; display: flex; align-items: center; font-size: 13px;
    color: #94a3b8; border-bottom: 2px solid transparent;
  }
  .ctab.active { color: #f8fafc; font-weight: 700; border-bottom-color: #38bdf8; background: #090e18; }
  .canvas-area {
    flex: 1; padding: 24px 36px; display: flex; flex-direction: column; align-items: center; justify-content: center;
    background-image: radial-gradient(#1e293b 1px, transparent 1px);
    background-size: 24px 24px;
    position: relative;
  }
  .seq-box {
    width: 680px; background: #10192b; border: 1.5px solid #334155; border-radius: 12px;
    overflow: hidden; box-shadow: 0 18px 40px rgba(0,0,0,0.38);
  }
  .seq-head {
    padding: 10px 18px; background: #162238; border-bottom: 1px solid #293854;
    display: flex; align-items: center; justify-content: space-between;
    font-size: 15px; font-weight: 700; color: #e2e8f0;
  }
  .seq-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
  .act-card {
    background: #0c1322; border: 1.5px solid #2a3954; border-radius: 10px;
    overflow: hidden; transition: all 0.2s;
  }
  .act-card.active { border-color: #38bdf8; box-shadow: 0 0 0 2px rgba(56,189,248,0.22); }
  .act-card.running { border-color: #10b981; box-shadow: 0 0 20px rgba(16,185,129,0.28); }
  .act-card.recap { border-color: #fbbf24; box-shadow: 0 0 0 2px rgba(251,191,36,0.20); }
  .act-head {
    padding: 9px 14px; background: #131e33; border-bottom: 1px solid #21304a;
    display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 700;
  }
  .act-fields { padding: 10px 14px; display: grid; grid-template-columns: 110px 1fr; gap: 6px 10px; font-size: 13px; }
  .af-k { color: #64748b; font-weight: 600; }
  .af-v { color: #e2e8f0; background: #070c16; border: 1px solid #1e293b; border-radius: 5px; padding: 3px 8px; }
  .af-v.var { color: #38bdf8; border-color: rgba(56,189,248,0.45); }
  .af-v.expr { color: #fde68a; border-color: rgba(251,191,36,0.35); }
  .conn-arrow { text-align: center; font-size: 18px; color: #38bdf8; line-height: 1; }
  .drop-slot {
    border: 2px dashed #334155; border-radius: 10px; padding: 18px;
    text-align: center; font-size: 14px; color: #64748b;
  }

  /* Properties Panel */
  .prop-list { padding: 10px 14px; display: flex; flex-direction: column; gap: 7px; overflow: hidden; }
  .prop-sec { font-size: 11px; color: #64748b; font-weight: 700; letter-spacing: 0.9px; text-transform: uppercase; margin-top: 6px; }
  .prop-row {
    display: grid; grid-template-columns: 120px 1fr; gap: 8px; align-items: center;
    padding: 6px 8px; border-radius: 6px; background: #0b1220; border: 1px solid #1b273d; font-size: 13px;
  }
  .prop-row.hi { border-color: #38bdf8; background: rgba(56,189,248,0.11); }
  .prop-row.hi-amber { border-color: #fbbf24; background: rgba(251,191,36,0.10); }
  .pk { color: #94a3b8; font-weight: 600; }
  .pv { color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prop-note {
    margin: 8px 14px 12px; padding: 9px 11px; border-radius: 8px;
    background: rgba(15, 23, 42, 0.9); border: 1px solid #334155; font-size: 12px; color: #94a3b8; line-height: 1.4;
  }

  /* Bottom Variables / Output Drawer */
  .ide-bottom {
    height: 112px; flex-shrink: 0; background: #0b111e; border-top: 1px solid #1e293b;
    display: flex; flex-direction: column;
  }
  .bot-tabs { height: 30px; background: #10192b; border-bottom: 1px solid #1e293b; display: flex; align-items: center; padding: 0 14px; gap: 16px; font-size: 12px; }
  .btab { color: #64748b; font-weight: 700; }
  .btab.active { color: #38bdf8; }
  .var-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .var-table th { text-align: left; padding: 6px 14px; color: #64748b; font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; border-bottom: 1px solid #182338; }
  .var-table td { padding: 8px 14px; color: #e2e8f0; }
  .var-table tr.hi td { background: rgba(56, 189, 248, 0.12); color: #ffffff; font-weight: 600; }

  /* Callout Strip inside IDE */
  .step-banner {
    position: absolute; top: 14px; left: 20px; right: 20px;
    display: flex; align-items: center; justify-content: space-between;
    pointer-events: none;
  }
  .step-pill {
    padding: 7px 14px; border-radius: 999px; font-size: 13px; font-weight: 700;
    background: rgba(15, 23, 42, 0.94); border: 1px solid #38bdf8; color: #e0f2fe;
  }

  /* Runtime popup dialog overlay */
  .dialog-overlay {
    position: absolute; inset: 0; background: rgba(3, 7, 15, 0.56);
    display: flex; align-items: center; justify-content: center;
  }
  .win-dialog {
    width: 520px; background: #162033; border: 1.5px solid #475569; border-radius: 12px;
    box-shadow: 0 28px 70px rgba(0,0,0,0.65); overflow: hidden;
  }
  .win-dialog.msg { border-color: #10b981; width: 590px; }
  .wd-head {
    padding: 12px 18px; background: #0f172a; border-bottom: 1px solid #334155;
    display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 700;
  }
  .wd-body { padding: 24px 24px 18px; display: flex; flex-direction: column; gap: 14px; }
  .wd-label { font-size: 17px; color: #cbd5e1; }
  .wd-input {
    padding: 12px 16px; border-radius: 8px; background: #070c16; border: 2px solid #38bdf8;
    font-size: 22px; font-weight: 700; color: #ffffff;
  }
  .wd-output {
    font-size: 22px; font-weight: 700; color: #ecfdf5; line-height: 1.4;
    padding: 16px 18px; border-radius: 10px; background: rgba(6, 78, 59, 0.35); border: 1px solid #10b981;
  }
  .wd-foot { padding: 0 24px 20px; display: flex; justify-content: flex-end; gap: 10px; }
  .wd-btn {
    padding: 9px 26px; border-radius: 8px; font-size: 15px; font-weight: 700;
    background: #0284c7; color: #fff; border: none;
  }
  .wd-btn.ok { background: #059669; }
`;

function shell({ sceneIndex, totalScenes, chapter, badgeLabel, badgeClass = '', bodyHtml, progressPct }) {
  const pct = typeof progressPct === 'number' ? progressPct : Math.round(((sceneIndex + 1) / Math.max(1, totalScenes)) * 100);
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${BASE_CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
      <div class="top-right">
        <div class="prov-badge ${badgeClass}">${esc(badgeLabel)}</div>
        <div class="chapter-pill">${esc(chapter)}</div>
      </div>
    </div>
    <div class="stage">${bodyHtml}</div>
    <div class="caption-dock">
      <span>SCENE ${sceneIndex + 1} OF ${totalScenes} • LIVE NARRATION CAPTIONS</span>
      <span>EPISODE 2 • UIPATH ACTIVITIES EXPLAINED</span>
    </div>
    <div class="footer">
      <span>UiPath Community AJIET • 1920×1080 • 30 FPS</span>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>
  </body></html>`;
}

function renderEp1Intro(job) {
  const bgStyle = job.bgImageDataUrl
    ? `background-image: linear-gradient(90deg, rgba(7,11,19,0.92) 0%, rgba(7,11,19,0.72) 55%, rgba(7,11,19,0.48) 100%), url('${job.bgImageDataUrl}'); background-size: cover; background-position: center;`
    : `background: radial-gradient(circle at 75% 40%, rgba(56,189,248,0.16), transparent 50%), #0a101d;`;
  const bodyHtml = `
    <div style="flex:1; border-radius:16px; border:1px solid #243044; overflow:hidden; display:grid; grid-template-columns:1.2fr 0.8fr; gap:36px; align-items:center; padding:56px 64px; ${bgStyle}">
      <div>
        <div style="font-size:15px; font-weight:700; letter-spacing:2px; color:#38bdf8; margin-bottom:18px;">UIPATH COMMUNITY AJIET • BEGINNER SERIES • EPISODE 2</div>
        <div style="font-size:66px; font-weight:700; line-height:1.08; color:#ffffff; margin-bottom:22px;">UiPath Activities Explained</div>
        <div style="font-size:30px; font-weight:600; color:#cbd5e1; margin-bottom:32px;">Build Your First Real Interactive Automation</div>
        <div style="display:flex; gap:14px; flex-wrap:wrap;">
          <span style="padding:10px 18px; border-radius:10px; background:rgba(15,23,42,0.88); border:1px solid #334155; font-size:17px; color:#e2e8f0;">Activities Panel</span>
          <span style="padding:10px 18px; border-radius:10px; background:rgba(15,23,42,0.88); border:1px solid #334155; font-size:17px; color:#e2e8f0;">Sequences</span>
          <span style="padding:10px 18px; border-radius:10px; background:rgba(15,23,42,0.88); border:1px solid #334155; font-size:17px; color:#e2e8f0;">Input Dialog &amp; Message Box</span>
        </div>
      </div>
      <div style="background:rgba(11,16,28,0.92); border:1.5px solid #334155; border-radius:16px; padding:28px; box-shadow:0 24px 56px rgba(0,0,0,0.5);">
        <div style="font-size:12px; font-weight:700; letter-spacing:1.4px; color:#fbbf24; margin-bottom:10px;">PREVIOUSLY ON EPISODE 1</div>
        <div style="font-size:26px; font-weight:700; color:#f8fafc; margin-bottom:12px; line-height:1.25;">UiPath &amp; RPA Foundations</div>
        <div style="font-size:17px; color:#94a3b8; line-height:1.5; margin-bottom:18px;">We explored UiPath, Robotic Process Automation, and got familiar with the UiPath Studio interface.</div>
        <div style="display:flex; align-items:center; justify-content:space-between; padding-top:14px; border-top:1px solid #1e293b; font-size:14px; color:#38bdf8; font-weight:700;">
          <span>✓ FOUNDATION READY</span>
          <span>NEXT → EPISODE 2</span>
        </div>
      </div>
    </div>`;
  return shell({
    sceneIndex: job.sceneIndex ?? 0,
    totalScenes: job.totalScenes ?? 7,
    chapter: 'Scene 1 • Introduction',
    badgeLabel: job.bgImageDataUrl ? 'AI_GENERATED_IMAGE • OPENING' : 'PROGRAMMATIC_DIAGRAM',
    badgeClass: 'brand-tag',
    bodyHtml,
  });
}

function renderActivityBlocks(job) {
  const activeIdx = Number(job.activeBlock ?? 0);
  const blocks = [
    { name: 'Messages', desc: 'Message Box, Log Message, Write Line', tag: 'OUTPUT', color: '#059669' },
    { name: 'User Input', desc: 'Input Dialog, Ask & capture responses', tag: 'INTERACT', color: '#0284c7' },
    { name: 'Files & Folders', desc: 'Read Text File, Copy File, Create Folder', tag: 'LOCAL IO', color: '#7c3aed' },
    { name: 'Websites & UI', desc: 'Use Application/Browser, Click, Type Into', tag: 'UI AUTO', color: '#d97706' },
    { name: 'Excel & Tables', desc: 'Read Range, Write Cell, Append Row', tag: 'DATA', color: '#0d9488' },
  ];
  const bgLayer = job.bgImageDataUrl
    ? `<div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(9,14,24,0.88), rgba(9,14,24,0.92)), url('${job.bgImageDataUrl}') center/cover; z-index:0;"></div>`
    : '';
  const bodyHtml = `
    <div class="ide">
      <div class="ide-titlebar">
        <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span><span style="margin-left:10px; color:#e2e8f0; font-weight:700;">UiPath Studio (Conceptual View) — Activities Overview</span></div>
        <span>Modern Design Experience</span>
      </div>
      <div class="ide-body" style="grid-template-columns:360px 1fr;">
        <div class="panel panel-left">
          <div class="panel-head"><span>Activities</span><span>Filter</span></div>
          <div class="search-box"><span>Search activities...</span><span style="color:#64748b">⌘K</span></div>
          <div class="tree">
            <div class="tree-cat">CATEGORIES</div>
            ${blocks.map((b, i) => `
              <div class="tree-item ${i === activeIdx ? 'sel' : ''}">
                <span class="ico" style="background:${b.color}">${b.name[0]}</span>
                <span>${esc(b.name)}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="panel panel-center" style="position:relative; padding:34px 40px; display:flex; flex-direction:column; justify-content:center; gap:22px;">
          ${bgLayer}
          <div style="position:relative; z-index:1;">
            <div style="font-size:14px; font-weight:700; letter-spacing:1.4px; color:#38bdf8; margin-bottom:6px;">BUILDING BLOCKS OF EVERY WORKFLOW</div>
            <div style="font-size:36px; font-weight:700; color:#fff; margin-bottom:24px;">What Are UiPath Activities?</div>
            <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:16px;">
              ${blocks.map((b, i) => `
                <div style="padding:20px 16px; border-radius:14px; background:${i === activeIdx ? 'rgba(15,23,42,0.96)' : 'rgba(15,23,42,0.78)'}; border:2px solid ${i === activeIdx ? b.color : '#243044'}; box-shadow:${i === activeIdx ? '0 0 28px ' + b.color + '44' : 'none'}; transform:${i === activeIdx ? 'translateY(-6px)' : 'none'};">
                  <div style="display:inline-block; padding:3px 9px; border-radius:6px; background:${b.color}; color:#fff; font-size:11px; font-weight:700; letter-spacing:0.6px; margin-bottom:14px;">${b.tag}</div>
                  <div style="font-size:20px; font-weight:700; color:#f8fafc; margin-bottom:8px;">${esc(b.name)}</div>
                  <div style="font-size:14px; color:#94a3b8; line-height:1.45;">${esc(b.desc)}</div>
                </div>`).join('')}
            </div>
            <div style="margin-top:26px; padding:14px 20px; border-radius:10px; background:rgba(15,23,42,0.88); border:1px solid #334155; font-size:16px; color:#cbd5e1;">
              Each <strong style="color:#fff">Activity</strong> performs one clear action — drag, configure properties, and connect them to build real automation.
            </div>
          </div>
        </div>
      </div>
    </div>`;
  return shell({
    sceneIndex: job.sceneIndex ?? 1,
    totalScenes: job.totalScenes ?? 7,
    chapter: 'Scene 2 • What Are Activities?',
    badgeLabel: 'CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING',
    bodyHtml,
  });
}

function renderSequenceDiagram(job) {
  const step = Number(job.activeStep ?? 1);
  const nodes = [
    { k: 'STEP 1', t: 'Input Dialog', s: 'Ask user for their name', v: 'Output → userName' },
    { k: 'STEP 2', t: 'Variable Storage', s: 'Store String in memory', v: 'userName = "Alex"' },
    { k: 'STEP 3', t: 'Message Box', s: 'Build personalized text', v: '"Hello, " + userName + "!"' },
    { k: 'STEP 4', t: 'Dialog Output', s: 'Display greeting & finish', v: 'Execution Complete' },
  ];
  const bodyHtml = `
    <div style="flex:1; background:#0d1424; border:1px solid #243044; border-radius:16px; padding:42px 54px; display:flex; flex-direction:column; justify-content:center; gap:30px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-end;">
        <div>
          <div style="font-size:14px; font-weight:700; letter-spacing:1.4px; color:#38bdf8; margin-bottom:8px;">SEQUENTIAL WORKFLOW EXECUTION</div>
          <div style="font-size:38px; font-weight:700; color:#f8fafc;">How a Sequence Runs Top-to-Bottom</div>
        </div>
        <div style="font-size:14px; color:#94a3b8; background:#11192a; padding:8px 16px; border-radius:8px; border:1px solid #243044;">
          Active Execution: <strong style="color:#10b981;">${esc(nodes[Math.min(3, Math.max(0, step))].t)}</strong>
        </div>
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:14px;">
        ${nodes.map((n, i) => `
          <div style="flex:1; padding:26px 22px; border-radius:14px; background:${i === step ? '#132138' : '#101829'}; border:2px solid ${i < step ? '#10b981' : i === step ? '#38bdf8' : '#243044'}; box-shadow:${i === step ? '0 0 32px rgba(56,189,248,0.22)' : 'none'};">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
              <span style="font-size:12px; font-weight:700; letter-spacing:1px; color:${i < step ? '#34d399' : i === step ? '#38bdf8' : '#64748b'};">${n.k}</span>
              <span style="font-size:13px; color:${i < step ? '#34d399' : i === step ? '#38bdf8' : '#475569'}; font-weight:700;">${i < step ? '✓ DONE' : i === step ? '● RUNNING' : 'WAIT'}</span>
            </div>
            <div style="font-size:24px; font-weight:700; color:#f8fafc; margin-bottom:8px;">${n.t}</div>
            <div style="font-size:16px; color:#94a3b8; margin-bottom:16px;">${n.s}</div>
            <div class="mono" style="font-size:13px; color:#fde68a; background:#070c16; border:1px solid #1e293b; border-radius:7px; padding:8px 10px;">${n.v}</div>
          </div>
          ${i < nodes.length - 1 ? `<div style="font-size:30px; font-weight:700; color:${i < step ? '#10b981' : '#334155'};">➜</div>` : ''}
        `).join('')}
      </div>
      <div style="display:flex; gap:18px; align-items:center; padding:16px 22px; border-radius:10px; background:#090e18; border:1px solid #1e293b; font-size:17px; color:#cbd5e1;">
        <span style="width:10px; height:10px; border-radius:50%; background:#38bdf8;"></span>
        <span>A <strong style="color:#fff">Sequence</strong> executes activities strictly one after another — ideal for simple, linear processes with clear input → store → output flow.</span>
      </div>
    </div>`;
  return shell({
    sceneIndex: job.sceneIndex ?? 2,
    totalScenes: job.totalScenes ?? 7,
    chapter: 'Scene 3 • Understanding Sequences',
    badgeLabel: 'PROGRAMMATIC_DIAGRAM',
    badgeClass: 'diag',
    bodyHtml,
  });
}

function renderStudioStep(job) {
  const s = Number(job.studioStep ?? 1); // 1..9 or 'recap'
  const isRecap = Boolean(job.isRecap);
  const runPhase = job.runPhase || null; // 'input' | 'store' | 'message'

  const stepTitles = {
    1: 'Step 1/9 — Create New Process: FirstGreetingAutomation',
    2: 'Step 2/9 — Locate the Activities Panel',
    3: 'Step 3/9 — Search for Input Dialog',
    4: 'Step 4/9 — Add Input Dialog inside Sequence',
    5: 'Step 5/9 — Set Title & Label Properties',
    6: 'Step 6/9 — Create Output Variable: userName (String)',
    7: 'Step 7/9 — Add Message Box Below Input Dialog',
    8: 'Step 8/9 — Enter Personalized Greeting Expression',
    9: 'Step 9/9 — Completed Interactive Workflow',
  };

  const hasInput = isRecap || Boolean(runPhase) || s >= 4;
  const hasInputProps = isRecap || Boolean(runPhase) || s >= 5;
  const hasVar = isRecap || Boolean(runPhase) || s >= 6;
  const hasMsg = isRecap || Boolean(runPhase) || s >= 7;
  const hasMsgExpr = isRecap || Boolean(runPhase) || s >= 8;
  const searchVal = s === 3 || s === 4 ? 'Input Dialog' : s === 7 ? 'Message Box' : '';

  const showMsgProps = s === 7 || s === 8;
  const propsHtml = showMsgProps
    ? `
      <div class="prop-sec">Common</div>
      <div class="prop-row"><span class="pk">DisplayName</span><span class="pv">Message Box</span></div>
      <div class="prop-sec">Input</div>
      <div class="prop-row ${s === 8 ? 'hi' : ''}"><span class="pk">Text</span><span class="pv mono" style="color:#fde68a">${hasMsgExpr ? '"Hello, " + userName + "! Welcome to UiPath automation."' : '""'}</span></div>
      <div class="prop-row ${s === 8 ? 'hi-amber' : ''}"><span class="pk">Caption</span><span class="pv">"Greeting"</span></div>
      <div class="prop-row"><span class="pk">Buttons</span><span class="pv">Ok</span></div>
      <div class="prop-sec">Output</div>
      <div class="prop-row"><span class="pk">ChosenButton</span><span class="pv" style="color:#64748b">(optional)</span></div>
      <div class="prop-note"><strong style="color:#fbbf24">UiPath Docs note:</strong> Current Message Box uses <strong style="color:#fff">Caption</strong> for the dialog title (older Studio versions labeled it "Title").</div>
    `
    : `
      <div class="prop-sec">Common</div>
      <div class="prop-row"><span class="pk">DisplayName</span><span class="pv">Input Dialog</span></div>
      <div class="prop-sec">Input</div>
      <div class="prop-row ${s === 5 ? 'hi' : ''}"><span class="pk">Title</span><span class="pv">${hasInputProps ? '"Welcome"' : '""'}</span></div>
      <div class="prop-row ${s === 5 ? 'hi' : ''}"><span class="pk">Label</span><span class="pv">${hasInputProps ? '"Enter your name."' : '""'}</span></div>
      <div class="prop-row"><span class="pk">Options</span><span class="pv" style="color:#64748b">(String[])</span></div>
      <div class="prop-row"><span class="pk">IsPassword</span><span class="pv">False</span></div>
      <div class="prop-sec">Output</div>
      <div class="prop-row ${s === 6 ? 'hi' : ''}"><span class="pk">Result</span><span class="pv mono" style="color:#38bdf8">${hasVar ? 'userName' : '(set variable)'}</span></div>
      <div class="prop-note"><strong style="color:#38bdf8">Official Property:</strong> <strong style="color:#fff">Result</strong> captures the user's answer into a variable (<span class="mono">userName</span>).</div>
    `;

  const bannerText = isRecap
    ? 'Quick Recap — Complete Workflow & Variable Flow'
    : runPhase === 'input'
      ? 'Running Main.xaml — Waiting for User Input'
      : runPhase === 'store'
        ? 'Running Main.xaml — Storing "Alex" in userName'
        : runPhase === 'message'
          ? 'Running Main.xaml — Message Box Output Displayed'
          : stepTitles[s] || 'UiPath Studio Conceptual Walkthrough';

  const dialogHtml = runPhase === 'input'
    ? `<div class="dialog-overlay">
         <div class="win-dialog">
           <div class="wd-head"><span>Welcome</span><span style="color:#64748b; font-size:12px">CONCEPTUAL RUNTIME POPUP</span></div>
           <div class="wd-body">
             <div class="wd-label">Enter your name.</div>
             <div class="wd-input">Alex<span style="color:#38bdf8">|</span></div>
           </div>
           <div class="wd-foot"><button class="wd-btn">OK</button></div>
         </div>
       </div>`
    : runPhase === 'message'
      ? `<div class="dialog-overlay">
           <div class="win-dialog msg">
             <div class="wd-head"><span>Greeting</span><span style="color:#34d399; font-size:12px">CONCEPTUAL RUNTIME POPUP</span></div>
             <div class="wd-body">
               <div class="wd-output">Hello, Alex! Welcome to UiPath automation.</div>
             </div>
             <div class="wd-foot"><button class="wd-btn ok">OK</button></div>
           </div>
         </div>`
      : '';

  const bodyHtml = `
    <div class="ide">
      <div class="ide-titlebar">
        <div class="win-dots"><span class="wd"></span><span class="wd"></span><span class="wd"></span>
          <span style="margin-left:12px; color:#e2e8f0; font-weight:700;">UiPath Studio (Conceptual Simulation) — FirstGreetingAutomation</span>
        </div>
        <span>Main.xaml • Windows (VB)</span>
      </div>
      <div class="ide-ribbon">
        <div class="ribbon-group">
          <span class="rbtn ${s === 1 ? 'active' : ''}">Home</span>
          <span class="rbtn ${s >= 2 && !runPhase ? 'active' : ''}">Design</span>
          <span class="rbtn ${runPhase ? 'run' : ''}">${runPhase ? '● Running...' : '▶ Run File'}</span>
          <span class="rbtn">Save</span>
        </div>
        <div class="ribbon-group">
          <span style="font-size:12px; color:#94a3b8;">Project: <strong style="color:#e2e8f0">FirstGreetingAutomation</strong></span>
        </div>
      </div>
      <div class="ide-body">
        <div class="panel panel-left">
          <div class="panel-head"><span>Activities</span><span>Available</span></div>
          <div class="search-box ${s === 2 || s === 3 || s === 7 ? 'focus' : ''}">
            <span>${esc(searchVal || 'Search activities...')}</span>
            <span style="color:#64748b; font-size:12px;">⌕</span>
          </div>
          <div class="tree">
            <div class="tree-cat">SYSTEM › DIALOG</div>
            <div class="tree-item ${s === 3 || s === 4 ? 'sel' : ''}"><span class="ico ico-blue">In</span><span>Input Dialog</span></div>
            <div class="tree-item ${s === 7 ? 'sel' : ''}"><span class="ico ico-green">Mb</span><span>Message Box</span></div>
            <div class="tree-cat">WORKFLOW › CONTROL</div>
            <div class="tree-item"><span class="ico ico-slate">Sq</span><span>Sequence</span></div>
            <div class="tree-item"><span class="ico ico-teal">If</span><span>If</span></div>
            <div class="tree-cat">SYSTEM › FILE</div>
            <div class="tree-item"><span class="ico ico-amber">Tx</span><span>Read Text File</span></div>
          </div>
        </div>
        <div class="panel panel-center">
          <div class="canvas-tabs">
            <div class="ctab active">Main.xaml</div>
            <div class="ctab">project.json</div>
          </div>
          <div class="canvas-area">
            <div class="step-banner"><div class="step-pill">${esc(bannerText)}</div></div>
            <div class="seq-box" style="margin-top:26px;">
              <div class="seq-head"><span>Sequence</span><span style="font-size:12px; color:#64748b;">Main Workflow</span></div>
              <div class="seq-body">
                ${hasInput ? `
                  <div class="act-card ${isRecap ? 'recap' : runPhase === 'input' || runPhase === 'store' ? 'running' : (s === 4 || s === 5 || s === 6) ? 'active' : ''}">
                    <div class="act-head"><span><span class="ico ico-blue" style="margin-right:8px;">In</span>Input Dialog</span><span style="font-size:11px; color:${runPhase === 'store' ? '#34d399' : '#64748b'};">${runPhase === 'store' ? 'OUTPUT: "Alex"' : 'System.Dialog'}</span></div>
                    <div class="act-fields">
                      <span class="af-k">Title</span><span class="af-v">${hasInputProps ? '"Welcome"' : '""'}</span>
                      <span class="af-k">Label</span><span class="af-v">${hasInputProps ? '"Enter your name."' : '""'}</span>
                      <span class="af-k">Result</span><span class="af-v var mono">${hasVar ? (runPhase === 'store' || runPhase === 'message' ? 'userName = "Alex"' : 'userName') : '(none)'}</span>
                    </div>
                  </div>
                ` : `<div class="drop-slot">Drop activity here (Input Dialog)</div>`}
                ${hasInput && hasMsg ? `<div class="conn-arrow">${runPhase === 'store' || isRecap ? '▼ userName' : '▼'}</div>` : ''}
                ${hasMsg ? `
                  <div class="act-card ${isRecap ? 'recap' : runPhase === 'message' ? 'running' : (s === 7 || s === 8 || s === 9) ? 'active' : ''}">
                    <div class="act-head"><span><span class="ico ico-green" style="margin-right:8px;">Mb</span>Message Box</span><span style="font-size:11px; color:#64748b;">Caption: "Greeting"</span></div>
                    <div class="act-fields">
                      <span class="af-k">Text</span><span class="af-v expr mono">${hasMsgExpr ? '"Hello, " + userName + "! Welcome to UiPath automation."' : '""'}</span>
                    </div>
                  </div>
                ` : hasInput ? `<div class="drop-slot">Drop next activity here (Message Box)</div>` : ''}
              </div>
            </div>
            ${dialogHtml}
          </div>
        </div>
        <div class="panel panel-right">
          <div class="panel-head"><span>Properties</span><span>${showMsgProps ? 'Message Box' : 'Input Dialog'}</span></div>
          <div class="prop-list">${propsHtml}</div>
        </div>
      </div>
      <div class="ide-bottom">
        <div class="bot-tabs">
          <span class="btab ${runPhase !== 'message' ? 'active' : ''}">Variables</span>
          <span class="btab">Arguments</span>
          <span class="btab ${runPhase === 'message' ? 'active' : ''}">Output</span>
        </div>
        ${runPhase === 'message'
          ? `<div class="mono" style="padding:12px 18px; font-size:14px; color:#34d399;">[Info] FirstGreetingAutomation execution started · Input Dialog → userName = "Alex" · Message Box displayed: "Hello, Alex! Welcome to UiPath automation." · Execution ended cleanly.</div>`
          : `<table class="var-table"><thead><tr><th>Name</th><th>Variable type</th><th>Scope</th><th>Default / Live Value</th></tr></thead><tbody>
              ${hasVar ? `<tr class="${s === 6 || isRecap || runPhase === 'store' ? 'hi' : ''}"><td class="mono">userName</td><td>String</td><td>Sequence</td><td class="mono">${runPhase === 'store' ? '"Alex" (live)' : '""'}</td></tr>` : `<tr><td colspan="4" style="color:#64748b;">No variables defined yet.</td></tr>`}
            </tbody></table>`}
      </div>
    </div>`;

  return shell({
    sceneIndex: job.sceneIndex ?? (isRecap ? 5 : runPhase ? 4 : 3),
    totalScenes: job.totalScenes ?? 7,
    chapter: job.chapter || (isRecap ? 'Scene 6 • Quick Recap' : runPhase ? 'Scene 5 • Running the Workflow' : 'Scene 4 • Build Our First Automation'),
    badgeLabel: 'CONCEPTUAL UI SIMULATION • NOT A REAL RECORDING',
    bodyHtml,
  });
}

function renderEp3Outro(job) {
  const bodyHtml = `
    <div style="flex:1; background:radial-gradient(circle at 80% 30%, rgba(250,70,22,0.12), transparent 46%), #0b111e; border:1px solid #243044; border-radius:16px; padding:56px 64px; display:grid; grid-template-columns:1.15fr 0.85fr; gap:44px; align-items:center;">
      <div>
        <div style="font-size:15px; font-weight:700; letter-spacing:2px; color:#38bdf8; margin-bottom:16px;">UIPATH COMMUNITY AJIET • LEARN. AUTOMATE. INNOVATE.</div>
        <div style="font-size:56px; font-weight:700; line-height:1.1; color:#ffffff; margin-bottom:20px;">You Built Your First Interactive Automation</div>
        <div style="font-size:23px; color:#94a3b8; line-height:1.5; margin-bottom:34px;">Like this tutorial and subscribe to catch every episode in our beginner-to-advanced UiPath series.</div>
        <div style="display:flex; align-items:center; gap:18px;">
          <div style="padding:14px 32px; border-radius:999px; background:#dc2626; color:#fff; font-size:20px; font-weight:700; box-shadow:0 12px 28px rgba(220,38,38,0.35);">▶ Subscribe</div>
          <div style="padding:14px 26px; border-radius:999px; background:#11192a; border:1px solid #334155; color:#e2e8f0; font-size:18px; font-weight:600;">UiPath Community AJIET</div>
        </div>
      </div>
      <div style="background:#0f172a; border:2px solid #38bdf8; border-radius:18px; padding:34px; box-shadow:0 24px 60px rgba(0,0,0,0.45);">
        <div style="font-size:13px; font-weight:700; letter-spacing:1.6px; color:#fbbf24; margin-bottom:12px;">UP NEXT • END SCREEN</div>
        <div style="font-size:34px; font-weight:700; color:#ffffff; line-height:1.2; margin-bottom:14px;">Episode 3 — Variables and Data Types in UiPath</div>
        <div style="font-size:18px; color:#cbd5e1; line-height:1.5; margin-bottom:26px;">Go deeper into Strings, Integers, Booleans, GenericValue, and scopes inside real automations.</div>
        <div style="padding-top:16px; border-top:1px solid #1e293b; font-size:16px; font-weight:700; color:#38bdf8;">UiPath Community AJIET — Learn. Automate. Innovate.</div>
      </div>
    </div>`;
  return shell({
    sceneIndex: job.sceneIndex ?? 6,
    totalScenes: job.totalScenes ?? 7,
    chapter: 'Scene 7 • Outro & Episode 3',
    badgeLabel: 'PROGRAMMATIC_DIAGRAM • OUTRO',
    badgeClass: 'brand-tag',
    bodyHtml,
    progressPct: 100,
  });
}

function buildHtml(job) {
  if (job.mode === 'ep1_intro') return renderEp1Intro(job);
  if (job.mode === 'activity_blocks') return renderActivityBlocks(job);
  if (job.mode === 'sequence_diagram') return renderSequenceDiagram(job);
  if (job.mode === 'studio_step') return renderStudioStep(job);
  if (job.mode === 'ep3_outro') return renderEp3Outro(job);
  throw new Error(`Unknown uipath_studio_sim mode: ${job.mode}`);
}

const configPath = process.argv[2];
if (!configPath || !fs.existsSync(configPath)) {
  console.error('Usage: node uipath_studio_sim.mjs <config.json>');
  process.exit(1);
}
const payload = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const jobs = payload.jobs || [];

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
for (const job of jobs) {
  if (job.bgImagePath && fs.existsSync(job.bgImagePath)) {
    const ext = path.extname(job.bgImagePath).toLowerCase() === '.png' ? 'png' : 'jpeg';
    const b64 = fs.readFileSync(job.bgImagePath).toString('base64');
    job.bgImageDataUrl = `data:image/${ext};base64,${b64}`;
  }
  fs.mkdirSync(path.dirname(job.outputPath), { recursive: true });
  await page.setContent(buildHtml(job), { waitUntil: 'load' });
  await page.screenshot({ path: job.outputPath, fullPage: false });
}
await browser.close();
console.log(JSON.stringify({ ok: true, rendered: jobs.length }));
