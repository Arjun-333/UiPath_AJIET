import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * S01 Flagship Reel — "3 Boring College Tasks You Can Automate in 60 Seconds"
 * Full-screen visual storytelling (NOT a jumping bot on colored gradients!):
 *   Scene 0 (Hook)      : Chaotic storm of messy files/sheets/emails + kinetic edge-to-edge STOP DOING THIS slam
 *   Scene 1 (Task 01)   : Full-width File Explorer window with live robot beam renaming red messy PDFs -> clean green files (0 -> 100)
 *   Scene 2 (Task 02)   : Excel rows -> mini Certificate cards -> sealing envelopes -> launching paper planes (0 -> 50)
 *   Scene 3 (Task 03)   : 3 tilted 3D messy spreadsheets snapping into 1 gleaming Master Report with live auto-sum formulas
 *   Scene 4 (Finale)    : 3-panel completed montage + crisp Otto wave + FOLLOW FOR MORE
 * Otto is integrated naturally as a dynamic corner/stage host interacting with the scenes (never alone jumping!).
 */

function ottoSvg(scale = 1) {
  const w = Math.round(320 * scale), h = Math.round(390 * scale);
  return `<svg viewBox="0 0 360 440" width="${w}" height="${h}" style="overflow:visible;filter:drop-shadow(0 20px 36px rgba(0,0,0,0.45));">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="65%" stop-color="#f3f7fc"/><stop offset="100%" stop-color="#d5e2f2"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8a4c"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#d93f0b"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="100%" stop-color="#05080f"/></linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    </defs>
    <rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <g transform="translate(96,240)"><ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/><g id="armL" transform="translate(-16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <g transform="translate(264,240)"><ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/><g id="armR" transform="translate(16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <path d="M104 226 C104 206,256 206,256 226 L248 338 C246 356,114 356,112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
    <path d="M128 214 L232 214 L216 334 C214 344,146 344,144 334 Z" fill="url(#os)"/>
    <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
    <text x="180" y="286" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="30" fill="#fff">Ui</text>
    <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    <g id="head" transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#os)"/><ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#os)"/>
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#vg)" stroke="#334155" stroke-width="2"/>
      <path d="M-48 -28 Q0 -36 48 -28" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>
      <g id="eHappy"><path d="M-42 6 Q-24 -22 -6 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/><path d="M6 6 Q24 -22 42 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/></g>
      <g id="eWow" style="display:none;"><circle cx="-27" cy="-2" r="16" fill="url(#eg)"/><circle cx="27" cy="-2" r="16" fill="url(#eg)"/><circle cx="-22" cy="-7" r="5" fill="#fff"/><circle cx="32" cy="-7" r="5" fill="#fff"/></g>
      <rect id="mouth" x="-18" y="48" width="36" height="11" rx="12" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const payload = JSON.stringify({ scenes: cfg.scenes, totalDur: cfg.totalDur });
  const fileIcon = (col) => `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  const checkIcon = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
  const planeIcon = `<svg width="38" height="38" viewBox="0 0 24 24" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5" stroke-linejoin="round"><polygon points="22 2 11 13 2 9 22 2"/><polygon points="22 2 15 22 11 13 22 2"/></svg>`;
  const mailIcon = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`;
  const sheetIcon = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`;

  const messyRows = [
    ['final_v2_REAL.pdf', 'CS_Assign_01.pdf', '2.1 MB'],
    ['asdfgh_scan_9.pdf', 'CS_Assign_02.pdf', '1.8 MB'],
    ['doc_copy(4).pdf',   'CS_Assign_03.pdf', '3.4 MB'],
    ['NEW_FINAL!!?.pdf',  'CS_Assign_04.pdf', '1.2 MB'],
    ['unnamed_1023.pdf',  'CS_Assign_05.pdf', '2.7 MB'],
    ['print_this_2.pdf',  'CS_Assign_06.pdf', '0.9 MB'],
  ];

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: #090b12; color: #f8fafc; position: relative; }
  .scene { position: absolute; inset: 0; overflow: hidden; opacity: 0; pointer-events: none; }
  .top-prog { position: absolute; top: 0; left: 0; height: 10px; width: 0%; background: linear-gradient(90deg, #fa5a1e, #38bdf8); z-index: 99; }
  .handle { position: absolute; top: 56px; left: 50%; transform: translateX(-50%); padding: 9px 24px; border-radius: 999px; background: rgba(15,23,42,0.75); border: 1.5px solid rgba(255,255,255,0.22); font-size: 21px; font-weight: 800; color: #e2e8f0; letter-spacing: 0.4px; z-index: 90; }

  /* SCENE 0: CHAOS HOOK */
  #s0 { background: radial-gradient(circle at 50% 42%, #2a120a 0%, #10090d 55%, #07060a 100%); }
  .chaos-item { position: absolute; background: rgba(24,24,38,0.94); border: 2px solid rgba(239,68,68,0.55); border-radius: 18px; padding: 16px 20px; display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 800; color: #fecaca; box-shadow: 0 20px 44px rgba(0,0,0,0.5); }
  .kinetic-big { position: absolute; left: 0; right: 0; text-align: center; font-weight: 900; letter-spacing: -4px; line-height: 0.90; text-transform: uppercase; z-index: 25; }

  /* SCENE 1: FULL-SCREEN FILE EXPLORER */
  #s1 { background: linear-gradient(170deg, #0b1628 0%, #07101f 58%, #040812 100%); }
  .win { position: absolute; left: 48px; right: 48px; top: 220px; background: #0f172a; border: 2.5px solid #334155; border-radius: 26px; overflow: hidden; box-shadow: 0 36px 80px rgba(0,0,0,0.62); }
  .win-bar { height: 68px; background: #1e293b; display: flex; align-items: center; padding: 0 24px; gap: 14px; border-bottom: 1.5px solid #334155; }
  .dot { width: 15px; height: 15px; border-radius: 50%; }
  .win-path { margin-left: 14px; padding: 8px 18px; border-radius: 10px; background: #0f172a; color: #94a3b8; font-family: 'Ubuntu Mono', monospace; font-size: 21px; font-weight: 700; flex: 1; }
  .file-row { height: 112px; display: flex; align-items: center; padding: 0 26px; gap: 18px; border-bottom: 1px solid rgba(148,163,184,0.14); position: relative; overflow: hidden; }
  .fname { font-family: 'Ubuntu Mono', monospace; font-size: 29px; font-weight: 800; }
  .fmeta { margin-left: auto; font-size: 20px; color: #64748b; font-weight: 700; }
  .fbadge { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-left: 14px; flex-shrink: 0; }
  .scan-beam { position: absolute; left: 0; right: 0; height: 6px; background: linear-gradient(90deg, transparent, #22d3ee, #38bdf8, transparent); box-shadow: 0 0 32px #38bdf8, 0 0 12px #fff; z-index: 20; pointer-events: none; }
  .big-pill-counter { position: absolute; right: 54px; top: 114px; padding: 14px 28px; border-radius: 20px; background: linear-gradient(90deg, #0284c7, #10b981); font-family: 'Ubuntu Mono', monospace; font-size: 36px; font-weight: 900; color: #fff; box-shadow: 0 14px 36px rgba(16,185,129,0.35); }
  .step-label { position: absolute; left: 54px; top: 120px; font-size: 30px; font-weight: 900; color: #38bdf8; letter-spacing: 1px; }

  /* SCENE 2: CERTIFICATE ASSEMBLY LINE -> PAPER PLANES */
  #s2 { background: linear-gradient(170deg, #1b1035 0%, #0e0a20 60%, #070511 100%); }
  .cert-card { position: absolute; width: 430px; height: 260px; border-radius: 22px; background: linear-gradient(135deg, #ffffff 0%, #eff6ff 100%); border: 5px solid #f59e0b; padding: 24px; color: #0f172a; box-shadow: 0 24px 60px rgba(0,0,0,0.48); display: flex; flex-direction: column; justify-content: space-between; }
  .excel-strip { position: absolute; left: 48px; right: 48px; top: 240px; background: rgba(15,23,42,0.92); border: 2.5px solid #10b981; border-radius: 20px; overflow: hidden; }
  .ex-row { display: grid; grid-template-columns: 1.4fr 1.6fr 110px; padding: 18px 24px; border-bottom: 1px solid rgba(148,163,184,0.16); font-size: 25px; font-weight: 700; align-items: center; }
  .ex-head { background: rgba(16,185,129,0.20); color: #6ee7b7; font-size: 19px; font-weight: 900; letter-spacing: 1px; }
  .plane { position: absolute; pointer-events: none; z-index: 30; filter: drop-shadow(0 12px 24px rgba(56,189,248,0.45)); }
  .sent-badge { position: absolute; right: 54px; top: 114px; padding: 14px 28px; border-radius: 20px; background: linear-gradient(90deg, #8b5cf6, #ec4899); font-family: 'Ubuntu Mono', monospace; font-size: 36px; font-weight: 900; color: #fff; box-shadow: 0 14px 36px rgba(139,92,246,0.42); }

  /* SCENE 3: 3D SPREADSHEET MERGE */
  #s3 { background: linear-gradient(170deg, #062820 0%, #051612 60%, #030b09 100%); }
  .mini-sheet { position: absolute; width: 320px; height: 220px; border-radius: 18px; background: #0f2922; border: 2.5px solid #34d399; padding: 16px; box-shadow: 0 24px 50px rgba(0,0,0,0.52); }
  .ms-bar { height: 22px; background: rgba(52,211,153,0.28); border-radius: 6px; margin-bottom: 12px; }
  .ms-ln { height: 14px; background: rgba(255,255,255,0.16); border-radius: 5px; margin-bottom: 10px; }
  .master-tbl { position: absolute; left: 48px; right: 48px; top: 530px; background: #0a1f1a; border: 3px solid #10b981; border-radius: 26px; overflow: hidden; box-shadow: 0 36px 80px rgba(16,185,129,0.24); }
  .mt-row { display: grid; grid-template-columns: 1.5fr 1fr 1fr 110px; padding: 24px 28px; font-size: 28px; font-weight: 800; border-bottom: 1px solid rgba(52,211,153,0.18); align-items: center; }
  .mt-head { background: #064e3b; color: #6ee7b7; font-size: 20px; letter-spacing: 1.2px; }
  .mt-total { background: rgba(16,185,129,0.18); color: #34d399; font-size: 32px; }

  /* SCENE 4: MONTAGE FINALE */
  #s4 { background: radial-gradient(circle at 50% 45%, #2b1408 0%, #0e0b16 62%, #06050a 100%); }
  .thumb { position: absolute; width: 300px; height: 220px; border-radius: 22px; border: 3px solid; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; font-size: 24px; font-weight: 900; box-shadow: 0 24px 50px rgba(0,0,0,0.5); }
  .cta-btn { position: absolute; left: 50%; top: 680px; transform: translateX(-50%); padding: 24px 56px; border-radius: 999px; background: linear-gradient(90deg, #fa5a1e, #f59e0b); font-size: 38px; font-weight: 900; color: #fff; box-shadow: 0 20px 56px rgba(250,90,30,0.48); white-space: nowrap; }

  /* Shared Otto corner dock */
  #ottoDock { position: absolute; z-index: 60; pointer-events: none; }
  #cutFlash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 95; }
  </style></head><body>
    <div class="top-prog" id="prog"></div>
    <div class="handle">@UiPathCommunityAJIET</div>

    <!-- SCENE 0: CHAOS STORM HOOK -->
    <div class="scene" id="s0">
      <div id="chaosLayer">
        <div class="chaos-item" id="c0" style="left:60px;top:240px;">${fileIcon('#ef4444')}final_v2_REAL.pdf</div>
        <div class="chaos-item" id="c1" style="right:50px;top:360px;">${mailIcon}214 Unread Mails</div>
        <div class="chaos-item" id="c2" style="left:110px;top:1120px;">${sheetIcon}Copy_of_Marks.xlsx</div>
        <div class="chaos-item" id="c3" style="right:70px;top:1020px;">${fileIcon('#f59e0b')}asdf_scan_99.pdf</div>
        <div class="chaos-item" id="c4" style="left:40px;top:760px;">${fileIcon('#ef4444')}NEW_FINAL!!.pdf</div>
        <div class="chaos-item" id="c5" style="right:45px;top:690px;">${sheetIcon}Attendance_OLD.xlsx</div>
      </div>
      <div class="kinetic-big" id="hk1" style="top:460px;font-size:150px;color:#fff;">STOP</div>
      <div class="kinetic-big" id="hk2" style="top:600px;font-size:138px;color:#fa5a1e;">DOING</div>
      <div class="kinetic-big" id="hk3" style="top:735px;font-size:150px;color:#38bdf8;">THIS</div>
      <div style="position:absolute;left:0;right:0;top:925px;text-align:center;font-size:36px;font-weight:800;color:#e2e8f0;">3 College Tasks Bots Kill in Seconds</div>
    </div>

    <!-- SCENE 1: LIVE FILE RENAMER -->
    <div class="scene" id="s1">
      <div class="step-label">TASK 01 // AUTO RENAME</div>
      <div class="big-pill-counter" id="fileCount">0 / 100</div>
      <div class="win">
        <div class="win-bar">
          <span class="dot" style="background:#ef4444;"></span><span class="dot" style="background:#f59e0b;"></span><span class="dot" style="background:#22c55e;"></span>
          <div class="win-path">/Downloads/Assignments_Messy/</div>
        </div>
        <div id="rowsWrap" style="position:relative;">
          ${messyRows.map((r, i) => `
            <div class="file-row" id="fr_${i}">
              <div id="fi_${i}">${fileIcon('#ef4444')}</div>
              <div>
                <div class="fname" id="fn_${i}" style="color:#f87171;">${r[0]}</div>
                <div style="font-size:17px;color:#64748b;font-weight:700;" id="fs_${i}">Unsorted PDF</div>
              </div>
              <div class="fmeta">${r[2]}</div>
              <div class="fbadge" id="fb_${i}" style="background:rgba(239,68,68,0.22);border:2px solid #ef4444;"></div>
            </div>`).join('')}
          <div class="scan-beam" id="beam" style="top:0px;"></div>
        </div>
      </div>
      <div style="position:absolute;left:60px;right:60px;top:1020px;font-size:32px;font-weight:800;color:#bae6fd;text-align:center;">
        One UiPath Loop &rarr; Every File Cleaned Automatically
      </div>
    </div>

    <!-- SCENE 2: CERTIFICATE ASSEMBLY -> PAPER PLANES -->
    <div class="scene" id="s2">
      <div class="step-label" style="color:#e879f9;">TASK 02 // AUTO MAIL</div>
      <div class="sent-badge" id="sentCount">SENT 0 / 50</div>
      <div class="excel-strip">
        <div class="ex-row ex-head"><span>STUDENT</span><span>EMAIL</span><span>STATUS</span></div>
        <div class="ex-row" id="er_0"><span>Darshan</span><span style="color:#94a3b8;font-size:21px;">darshan@ajiet.edu</span><span id="es_0" style="color:#fbbf24;font-size:20px;">QUEUED</span></div>
        <div class="ex-row" id="er_1"><span>Mallika</span><span style="color:#94a3b8;font-size:21px;">mallika@ajiet.edu</span><span id="es_1" style="color:#fbbf24;font-size:20px;">QUEUED</span></div>
        <div class="ex-row" id="er_2"><span>Shrinithi</span><span style="color:#94a3b8;font-size:21px;">shrinithi@ajiet.edu</span><span id="es_2" style="color:#fbbf24;font-size:20px;">QUEUED</span></div>
        <div class="ex-row" id="er_3"><span>Vaishnavi</span><span style="color:#94a3b8;font-size:21px;">vaishnavi@ajiet.edu</span><span id="es_3" style="color:#fbbf24;font-size:20px;">QUEUED</span></div>
      </div>
      <!-- Animated Certificate Hero -->
      <div class="cert-card" id="certCard" style="left:325px;top:670px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:16px;font-weight:900;color:#d97706;letter-spacing:1.5px;">CERTIFICATE</span>
          <span style="font-size:15px;font-weight:800;color:#0284c7;">AJIET RPA</span>
        </div>
        <div style="text-align:center;">
          <div style="font-size:16px;color:#64748b;font-weight:700;">Awarded to</div>
          <div id="certName" style="font-size:40px;font-weight:900;color:#0f172a;">Darshan</div>
        </div>
        <div style="height:8px;border-radius:999px;background:linear-gradient(90deg,#fa5a1e,#0284c7);"></div>
      </div>
      <!-- Flying paper planes -->
      <div class="plane" id="pl_0" style="left:480px;top:760px;">${planeIcon}</div>
      <div class="plane" id="pl_1" style="left:480px;top:760px;">${planeIcon}</div>
      <div class="plane" id="pl_2" style="left:480px;top:760px;">${planeIcon}</div>
    </div>

    <!-- SCENE 3: 3D SPREADSHEET MERGE -->
    <div class="scene" id="s3">
      <div class="step-label" style="color:#34d399;">TASK 03 // EXCEL MERGE</div>
      <div class="mini-sheet" id="ms0" style="left:40px;top:210px;"><div class="ms-bar"></div><div class="ms-ln"></div><div class="ms-ln" style="width:75%;"></div><div class="ms-ln" style="width:88%;"></div><div style="font-size:18px;font-weight:900;color:#6ee7b7;margin-top:14px;">DAY_01.xlsx</div></div>
      <div class="mini-sheet" id="ms1" style="left:380px;top:170px;"><div class="ms-bar" style="background:rgba(56,189,248,0.34);"></div><div class="ms-ln"></div><div class="ms-ln" style="width:82%;"></div><div class="ms-ln" style="width:65%;"></div><div style="font-size:18px;font-weight:900;color:#7dd3fc;margin-top:14px;">DAY_02.xlsx</div></div>
      <div class="mini-sheet" id="ms2" style="left:720px;top:210px;"><div class="ms-bar" style="background:rgba(245,158,11,0.34);"></div><div class="ms-ln"></div><div class="ms-ln" style="width:70%;"></div><div class="ms-ln" style="width:90%;"></div><div style="font-size:18px;font-weight:900;color:#fde68a;margin-top:14px;">DAY_03.xlsx</div></div>

      <div class="master-tbl" id="masterTbl">
        <div class="mt-row mt-head"><span>STUDENT</span><span>CS LAB</span><span>RPA</span><span>RESULT</span></div>
        <div class="mt-row" id="mr0"><span>Pratham</span><span id="m0a">0</span><span id="m0b">0</span><span style="color:#34d399;">PASS</span></div>
        <div class="mt-row" id="mr1"><span>Srijana</span><span id="m1a">0</span><span id="m1b">0</span><span style="color:#34d399;">PASS</span></div>
        <div class="mt-row" id="mr2"><span>Vaibhav</span><span id="m2a">0</span><span id="m2b">0</span><span style="color:#34d399;">PASS</span></div>
        <div class="mt-row mt-total"><span>AVG SCORE</span><span id="avgA">0%</span><span id="avgB">0%</span><span>0 ERR</span></div>
      </div>
    </div>

    <!-- SCENE 4: MONTAGE FINALE -->
    <div class="scene" id="s4">
      <div style="position:absolute;left:0;right:0;top:170px;text-align:center;font-size:74px;font-weight:900;line-height:1.05;color:#fff;">
        Which One Do You<br/><span style="color:#fa5a1e;">Automate First?</span>
      </div>
      <div class="thumb" id="th0" style="left:58px;top:410px;background:#0f172a;border-color:#38bdf8;">${fileIcon('#38bdf8')}<span>Auto Rename</span></div>
      <div class="thumb" id="th1" style="left:390px;top:410px;background:#1b1035;border-color:#e879f9;">${mailIcon}<span>Auto Mail</span></div>
      <div class="thumb" id="th2" style="left:722px;top:410px;background:#062820;border-color:#34d399;">${sheetIcon}<span>Excel Merge</span></div>
      <div class="cta-btn" id="ctaBtn">Follow @UiPathCommunityAJIET</div>
    </div>

    <!-- Otto naturally docked per scene -->
    <div id="ottoDock">${ottoSvg(0.95)}</div>
    <div id="cutFlash"></div>

  <script>
  const DATA = ${payload};
  const SC = DATA.scenes;
  const MESSY = ${JSON.stringify(messyRows)};
  const NAMES = ['Darshan', 'Mallika', 'Shrinithi', 'Vaishnavi'];
  const CHECK_HTML = ${JSON.stringify(checkIcon)};
  const FILE_GREEN = ${JSON.stringify(fileIcon('#34d399'))};
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };

  let lastSi = -1;

  window.setFrame = (t, totalDur) => {
    $('prog').style.width = (clamp(t / Math.max(0.01, totalDur)) * 100).toFixed(2) + '%';
    let si = SC.length - 1;
    for (let i = 0; i < SC.length; i++) {
      if (t <= SC[i].end) { si = i; break; }
    }
    const sc = SC[si];
    const localT = Math.max(0, t - sc.start);
    const dur = Math.max(0.3, sc.end - sc.start);
    const u = clamp(localT / dur);

    if (si !== lastSi) {
      lastSi = si;
      for (let i = 0; i < 5; i++) $('s' + i).style.opacity = (i === si) ? '1' : '0';
    }
    $('cutFlash').style.opacity = (si > 0 && localT < 0.14) ? ((1 - localT / 0.14) * 0.30).toFixed(3) : '0';

    // Shared Otto expression & talking mouth
    const bob = Math.sin(t * 4.5) * 10;
    const mh = 7 + Math.abs(Math.sin(t * 14)) * 12;
    $('mouth').setAttribute('height', mh.toFixed(1));
    $('mouth').setAttribute('y', (54 - mh / 2).toFixed(1));
    $('head').setAttribute('transform', 'translate(180,126) rotate(' + (Math.sin(t * 3.2) * 5).toFixed(1) + ')');
    $('eHappy').style.display = (si === 0) ? 'none' : 'inline';
    $('eWow').style.display = (si === 0) ? 'inline' : 'none';

    const od = $('ottoDock');
    if (si === 0) {
      // Otto pops up bottom-center clearing the chaos storm
      od.style.left = '385px'; od.style.top = (1090 + bob).toFixed(1) + 'px'; od.style.transform = 'scale(0.95)';
      $('armR').setAttribute('transform', 'translate(16,18) rotate(' + (-130 + Math.sin(t * 9) * 20).toFixed(1) + ')');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(' + (125 - Math.sin(t * 9) * 20).toFixed(1) + ')');
      // Kinetic slam titles + tumbling chaos items
      ['hk1','hk2','hk3'].forEach((id, idx) => {
        const p = easeOutBack(clamp((localT - idx * 0.14) / 0.32));
        $(id).style.opacity = clamp((localT - idx * 0.14) / 0.12).toFixed(2);
        $(id).style.transform = 'scale(' + (1.5 - 0.5 * p).toFixed(3) + ')';
      });
      for (let i = 0; i < 6; i++) {
        const el = $('c' + i);
        const rot = (i % 2 === 0 ? 1 : -1) * (8 + Math.sin(t * 2 + i) * 7);
        const dy = Math.sin(t * 1.8 + i * 1.1) * 24;
        const dx = Math.cos(t * 1.4 + i) * 18;
        el.style.transform = \`translate(\${dx.toFixed(1)}px, \${dy.toFixed(1)}px) rotate(\${rot.toFixed(1)}deg)\`;
      }
    } else if (si === 1) {
      // Live File Renamer — Otto peeks excitedly bottom-left pointing UP at Explorer!
      od.style.left = '42px'; od.style.top = (1115 + bob).toFixed(1) + 'px'; od.style.transform = 'scale(0.84)';
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-145)');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(12)');
      const scanP = clamp((u - 0.06) / 0.80);
      $('beam').style.top = (scanP * 672).toFixed(1) + 'px';
      $('fileCount').textContent = Math.round(scanP * 100) + ' / 100';
      for (let i = 0; i < 6; i++) {
        const thresh = (i + 0.45) / 6;
        const done = scanP >= thresh;
        $('fn_' + i).textContent = done ? MESSY[i][1] : MESSY[i][0];
        $('fn_' + i).style.color = done ? '#34d399' : '#f87171';
        $('fs_' + i).textContent = done ? 'Renamed cleanly' : 'Unsorted PDF';
        $('fs_' + i).style.color = done ? '#6ee7b7' : '#64748b';
        $('fr_' + i).style.background = done ? 'rgba(16,185,129,0.10)' : 'transparent';
        $('fb_' + i).style.background = done ? '#16a34a' : 'rgba(239,68,68,0.22)';
        $('fb_' + i).style.borderColor = done ? '#22c55e' : '#ef4444';
        $('fb_' + i).innerHTML = done ? CHECK_HTML : '';
        if (done) $('fi_' + i).innerHTML = FILE_GREEN;
      }
    } else if (si === 2) {
      // Certificate Assembly Line -> Paper Planes launching!
      od.style.left = '710px'; od.style.top = (1095 + bob).toFixed(1) + 'px'; od.style.transform = 'scale(0.84)';
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(138)');
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-14)');
      const sent = Math.round(clamp(u / 0.90) * 50);
      $('sentCount').textContent = 'SENT ' + sent + ' / 50';
      const activeIdx = Math.min(3, Math.floor(u * 4.2));
      $('certName').textContent = NAMES[activeIdx];
      const certSlide = Math.sin(u * Math.PI * 8) * 18;
      $('certCard').style.transform = \`translateX(\${(-140 + certSlide).toFixed(1)}px) rotate(\${(Math.sin(t * 2) * 3).toFixed(1)}deg)\`;
      for (let i = 0; i < 4; i++) {
        const ok = u >= (i + 0.6) / 4.2;
        $('es_' + i).textContent = ok ? 'SENT' : (i === activeIdx ? 'SENDING...' : 'QUEUED');
        $('es_' + i).style.color = ok ? '#34d399' : (i === activeIdx ? '#38bdf8' : '#fbbf24');
      }
      for (let i = 0; i < 3; i++) {
        const pp = (u * 2.4 + i * 0.33) % 1;
        const x = 350 + pp * 620;
        const y = 780 - Math.pow(pp, 1.3) * 560;
        $('pl_' + i).style.left = x.toFixed(1) + 'px';
        $('pl_' + i).style.top = y.toFixed(1) + 'px';
        $('pl_' + i).style.opacity = (pp > 0.05 && pp < 0.92 ? 1 - pp * 0.5 : 0).toFixed(2);
        $('pl_' + i).style.transform = \`scale(\${(0.75 + pp * 0.45).toFixed(2)}) rotate(\${(-12 + pp * 10).toFixed(1)}deg)\`;
      }
    } else if (si === 3) {
      // 3 Tilted Spreadsheets snapping into 1 gleaming Master Report
      od.style.left = '390px'; od.style.top = (1135 + bob).toFixed(1) + 'px'; od.style.transform = 'scale(0.80)';
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-120)');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(120)');
      const mergeP = easeOutCubic(clamp(u / 0.52));
      $('ms0').style.transform = \`translate(\${(mergeP * 320).toFixed(1)}px, \${(mergeP * 260).toFixed(1)}px) rotate(\${(-12 * (1 - mergeP)).toFixed(1)}deg) scale(\${(1 - mergeP * 0.35).toFixed(3)})\`;
      $('ms0').style.opacity = (1 - mergeP * 0.85).toFixed(2);
      $('ms1').style.transform = \`translateY(\${(mergeP * 290).toFixed(1)}px) scale(\${(1 - mergeP * 0.35).toFixed(3)})\`;
      $('ms1').style.opacity = (1 - mergeP * 0.85).toFixed(2);
      $('ms2').style.transform = \`translate(\${(-mergeP * 320).toFixed(1)}px, \${(mergeP * 260).toFixed(1)}px) rotate(\${(12 * (1 - mergeP)).toFixed(1)}deg) scale(\${(1 - mergeP * 0.35).toFixed(3)})\`;
      $('ms2').style.opacity = (1 - mergeP * 0.85).toFixed(2);
      const tblP = easeOutBack(clamp((u - 0.12) / 0.45));
      $('masterTbl').style.transform = \`scale(\${(0.88 + tblP * 0.12).toFixed(4)})\`;
      const cnt = clamp((u - 0.25) / 0.60);
      $('m0a').textContent = Math.round(cnt * 85); $('m0b').textContent = Math.round(cnt * 91);
      $('m1a').textContent = Math.round(cnt * 92); $('m1b').textContent = Math.round(cnt * 96);
      $('m2a').textContent = Math.round(cnt * 79); $('m2b').textContent = Math.round(cnt * 88);
      $('avgA').textContent = Math.round(cnt * 85) + '%'; $('avgB').textContent = Math.round(cnt * 92) + '%';
    } else {
      // Finale montage + Otto celebrating!
      od.style.left = '385px'; od.style.top = (920 + bob).toFixed(1) + 'px'; od.style.transform = 'scale(0.95)';
      const w = Math.sin(t * 9) * 20;
      $('armR').setAttribute('transform', 'translate(16,18) rotate(' + (-138 + w).toFixed(1) + ')');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(' + (138 - w).toFixed(1) + ')');
      ['th0','th1','th2'].forEach((id, idx) => {
        const p = easeOutBack(clamp((localT - idx * 0.12) / 0.35));
        $(id).style.transform = \`scale(\${(0.75 + p * 0.25).toFixed(3)}) translateY(\${(Math.sin(t * 3 + idx) * 8).toFixed(1)}px)\`;
      });
      const pulse = 1 + Math.sin(t * 5) * 0.04;
      $('ctaBtn').style.transform = \`translateX(-50%) scale(\${pulse.toFixed(3)})\`;
    }
  };
  </script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, totalDur, renderFps = 20, outFps = 30 } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));
const workers = Math.max(1, Math.min(3, cfg.workers || 3));
const html = buildHtml(cfg);
const outDir = path.dirname(outputVideoPath);
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

async function renderShard(idx, startFrame, endFrame, shardPath) {
  const ff = spawn(ffmpegBin, [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(renderFps), '-i', '-',
    '-vf', `fps=${outFps},format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-r', String(outFps),
    '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-an', shardPath,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', d => { ffErr += d.toString(); if (ffErr.length > 2000) ffErr = ffErr.slice(-2000); });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  for (let i = startFrame; i < endFrame; i++) {
    const t = i / renderFps;
    await page.evaluate(({ t, totalDur }) => window.setFrame(t, totalDur), { t, totalDur });
    const buf = await page.screenshot({ type: 'jpeg', quality: 90, fullPage: false });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await page.close();
  const code = await new Promise(r => ff.on('close', r));
  if (code !== 0) { console.error(`[s01 shard ${idx}]`, ffErr); process.exit(code || 1); }
}

const shardSize = Math.ceil(totalFrames / workers);
const shardPaths = [];
const tasks = [];
for (let w = 0; w < workers; w++) {
  const s = w * shardSize;
  const e = Math.min(totalFrames, s + shardSize);
  if (s >= e) continue;
  const sp = path.join(outDir, `s01_shard_${w}.mp4`);
  shardPaths.push(sp);
  tasks.push(renderShard(w, s, e, sp));
}
await Promise.all(tasks);
const listPath = path.join(outDir, 's01_shards.txt');
fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise((r, j) => cat.on('close', c => (c === 0 ? r() : j(new Error('concat failed')))));
for (const sp of shardPaths) fs.rmSync(sp, { force: true });
fs.rmSync(listPath, { force: true });
await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, workers, engine: 'reel_s01_storytelling', outputVideoPath }));
