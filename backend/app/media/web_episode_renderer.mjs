import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Dynamic Multi-Beat Web Renderer (v2_dynamic_beats)
 * High-energy, word-synced YouTube tutorial engine:
 * - Breaks every scene into 4.5-7.5s word-synced beats (never static slabs!)
 * - Rotates 6 distinct living motion templates so no 2 adjacent beats match:
 *     hero_env | kinetic_callout | typing_terminal | flow_pipeline | split_compare | checklist_tick
 * - Smooth easeOutBack / zoom-punch / slide transitions on every beat
 * - Live character-by-character typing, moving cursor + click ripple burst
 * - Animated SVG flow connectors with glowing data packets traveling in real time
 * - Active Otto mascot alternating sides with cheerful wave & celebration sparkles
 * - Dead-center balanced default layout; honest provenance badges
 */

const THEMES = {
  obsidian_tech: {
    light: false,
    bg: 'radial-gradient(circle at 18% 12%, #111827 0%, #070b13 55%, #04070d 100%)',
    bar: 'rgba(10,15,26,0.94)', barBorder: '#1e293b', brand: '#38bdf8', dot: '#fa4616',
    vp: 'rgba(11,17,30,0.94)', vpBorder: '#1e293b', ink: '#f8fafc', sub: '#cbd5e1',
    accent: '#38bdf8', accent2: '#fa4616', ok: '#22c55e', tagBg: 'rgba(56,189,248,0.16)', tagText: '#7dd3fc',
    cardBg: 'rgba(15,23,42,0.90)', cardBorder: '#334155', codeBg: 'rgba(5,9,17,0.96)',
    dock: 'rgba(7,11,19,0.96)', dockBorder: '#0284c7', footer: '#070b13', track: '#1e293b',
  },
  clean_studio: {
    light: true,
    bg: 'linear-gradient(135deg, #f8fbff 0%, #eef5fc 55%, #f9fbfd 100%)',
    bar: 'rgba(255,255,255,0.95)', barBorder: '#cbd5e1', brand: '#0369a1', dot: '#0284c7',
    vp: '#ffffff', vpBorder: '#cbd5e1', ink: '#0f172a', sub: '#334155',
    accent: '#0284c7', accent2: '#f59e0b', ok: '#16a34a', tagBg: '#e0f2fe', tagText: '#075985',
    cardBg: 'rgba(255,255,255,0.95)', cardBorder: '#cbd5e1', codeBg: 'rgba(15,23,42,0.96)',
    dock: 'rgba(15,23,42,0.96)', dockBorder: '#0284c7', footer: '#0f172a', track: '#1e293b',
  },
  emerald_enterprise: {
    light: false,
    bg: 'radial-gradient(circle at 18% 12%, #0f2922 0%, #061310 55%, #040c0a 100%)',
    bar: 'rgba(6,19,16,0.94)', barBorder: '#065f46', brand: '#34d399', dot: '#eab308',
    vp: 'rgba(8,26,21,0.94)', vpBorder: '#065f46', ink: '#ecfdf5', sub: '#a7f3d0',
    accent: '#10b981', accent2: '#eab308', ok: '#34d399', tagBg: 'rgba(16,185,129,0.18)', tagText: '#6ee7b7',
    cardBg: 'rgba(10,34,28,0.90)', cardBorder: '#059669', codeBg: 'rgba(4,12,10,0.96)',
    dock: 'rgba(6,19,16,0.96)', dockBorder: '#10b981', footer: '#061310', track: '#064e3b',
  },
  midnight_indigo: {
    light: false,
    bg: 'radial-gradient(circle at 20% 10%, #1e1b4b 0%, #0f172a 55%, #090d16 100%)',
    bar: 'rgba(15,23,42,0.94)', barBorder: '#4c1d95', brand: '#c4b5fd', dot: '#fbbf24',
    vp: 'rgba(15,23,42,0.94)', vpBorder: '#4c1d95', ink: '#f8fafc', sub: '#ddd6fe',
    accent: '#8b5cf6', accent2: '#fbbf24', ok: '#34d399', tagBg: 'rgba(139,92,246,0.20)', tagText: '#ddd6fe',
    cardBg: 'rgba(24,24,48,0.90)', cardBorder: '#6d28d9', codeBg: 'rgba(9,13,22,0.96)',
    dock: 'rgba(9,13,22,0.96)', dockBorder: '#5b21b6', footer: '#090d16', track: '#2e1065',
  },
  warm_editorial: {
    light: true,
    bg: 'linear-gradient(135deg, #fbf7ef 0%, #f4ede0 60%, #faf6ee 100%)',
    bar: 'rgba(255,253,248,0.96)', barBorder: '#e2d8c5', brand: '#14532d', dot: '#ea580c',
    vp: '#fffdf8', vpBorder: '#dfd4bf', ink: '#1f2937', sub: '#4b5563',
    accent: '#15803d', accent2: '#ea580c', ok: '#16a34a', tagBg: '#dcfce7', tagText: '#14532d',
    cardBg: 'rgba(255,255,255,0.96)', cardBorder: '#d6cbb5', codeBg: '#142a1e',
    dock: 'rgba(20,42,30,0.96)', dockBorder: '#15803d', footer: '#142a1e', track: '#294d38',
  },
  cyber_teal_lab: {
    light: false,
    bg: 'radial-gradient(circle at 20% 10%, #0d3b46 0%, #071e26 52%, #05131a 100%)',
    bar: 'rgba(7,30,38,0.94)', barBorder: '#164e63', brand: '#99f6e4', dot: '#f59e0b',
    vp: 'rgba(8,34,43,0.94)', vpBorder: '#155e75', ink: '#ecfeff', sub: '#ccfbf1',
    accent: '#14b8a6', accent2: '#f59e0b', ok: '#34d399', tagBg: 'rgba(20,184,166,0.18)', tagText: '#99f6e4',
    cardBg: 'rgba(12,46,56,0.90)', cardBorder: '#0f766e', codeBg: 'rgba(4,15,21,0.96)',
    dock: 'rgba(5,19,26,0.96)', dockBorder: '#115e59', footer: '#05131a', track: '#134e4a',
  },
};

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function imgDataUrl(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  const ext = path.extname(filePath).toLowerCase() === '.png' ? 'png' : 'jpeg';
  return `data:image/${ext};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function ottoMiniSvg() {
  return `<svg viewBox="0 0 360 440" width="188" height="230" style="overflow:visible;filter:drop-shadow(0 16px 28px rgba(15,23,42,0.30));flex-shrink:0;">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#dce7f5"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8347"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#d93f0b"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="100%" stop-color="#05080f"/></linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    </defs>
    <rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <g transform="translate(96,240)"><ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/><rect x="-34" y="18" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><circle cx="-16" cy="92" r="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g>
    <g id="ottoWaveArm" transform="translate(264,240)"><ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/><g transform="translate(16,18) rotate(-125)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <path d="M104 226 C104 206,256 206,256 226 L248 338 C246 356,114 356,112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
    <path d="M128 214 L232 214 L216 334 C214 344,146 344,144 334 Z" fill="url(#os)"/>
    <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
    <text x="180" y="286" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="30" fill="#fff">Ui</text>
    <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    <g id="ottoHead" transform="translate(180,126)">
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

function buildHtml(cfg) {
  const th = THEMES[cfg.vibeId] || THEMES.obsidian_tech;
  const otto = ottoMiniSvg();
  // Preload unique env images once in a JS map so DOM stays lightweight
  const imgMap = {};
  (cfg.beats || []).forEach((b) => {
    if (b.envImagePath && !imgMap[b.envImagePath] && fs.existsSync(b.envImagePath)) {
      imgMap[b.envImagePath] = imgDataUrl(b.envImagePath);
    }
  });
  const payload = JSON.stringify({
    title: cfg.title || 'UiPath Tutorial',
    epBadge: cfg.episodeBadge || 'UIPATH TUTORIAL',
    th,
    beats: cfg.beats || [],
    imgMap,
    contentScale: Math.max(0.95, Math.min(1.16, Number((cfg.tuning && cfg.tuning.contentScale) || 1.0))),
  });

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1920px; height: 1080px; overflow: hidden; font-family: 'Ubuntu','Liberation Sans',sans-serif; background: ${th.bg}; color: ${th.ink}; display: flex; flex-direction: column; }
  .topbar { height: 60px; flex-shrink: 0; z-index: 40; background: ${th.bar}; border-bottom: 1.5px solid ${th.barBorder}; padding: 0 42px; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; color: ${th.brand}; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: ${th.dot}; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge { padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px; color: ${th.tagText}; background: ${th.tagBg}; border: 1px solid ${th.accent}; }
  .prov-badge.env { color: ${th.light ? '#0f766e' : '#99f6e4'}; background: ${th.light ? '#ccfbf1' : 'rgba(6,182,212,0.20)'}; border-color: ${th.light ? '#14b8a6' : '#22d3ee'}; }
  .prov-badge.sim { color: ${th.light ? '#92400e' : '#fde68a'}; background: ${th.light ? '#fef3c7' : 'rgba(245,158,11,0.18)'}; border-color: ${th.light ? '#f59e0b' : '#f59e0b'}; }
  .chapter-pill { padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700; color: ${th.ink}; background: ${th.tagBg}; border: 1px solid ${th.cardBorder}; }
  .viewport { flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0; border-radius: 18px; border: 1.5px solid ${th.vpBorder}; background: ${th.vp}; box-shadow: 0 18px 42px rgba(0,0,0,0.18); }
  .ambient-grid { position: absolute; inset: 0; background-image: linear-gradient(${th.light ? 'rgba(15,23,42,0.035)' : 'rgba(255,255,255,0.035)'} 1px, transparent 1px), linear-gradient(90deg, ${th.light ? 'rgba(15,23,42,0.035)' : 'rgba(255,255,255,0.035)'} 1px, transparent 1px); background-size: 56px 56px; z-index: 1; pointer-events: none; }
  .beat-bar { position: absolute; top: 0; left: 0; height: 5px; width: 0%; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); z-index: 95; }
  .env-bg { position: absolute; inset: -6%; width: 112%; height: 112%; object-fit: cover; z-index: 0; will-change: transform, opacity; opacity: 0; }
  .env-scrim { position: absolute; inset: 0; z-index: 2; opacity: 0; }
  .canvas { position: absolute; inset: 0; z-index: 10; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 40px 72px; text-align: center; will-change: transform, opacity; }
  .tag { display: inline-block; padding: 6px 18px; border-radius: 999px; background: ${th.tagBg}; border: 1.5px solid ${th.accent}; color: ${th.tagText}; font-size: 13px; font-weight: 900; letter-spacing: 1.4px; margin-bottom: 16px; }
  .big-title { font-size: 62px; font-weight: 800; line-height: 1.08; margin-bottom: 18px; max-width: 1220px; }
  .h2 { font-size: 46px; font-weight: 800; line-height: 1.14; margin-bottom: 20px; max-width: 1180px; }
  .card { background: ${th.cardBg}; border: 2px solid ${th.cardBorder}; border-radius: 20px; padding: 28px 34px; box-shadow: 0 18px 36px rgba(0,0,0,0.16); }
  .term { width: 1020px; background: ${th.codeBg}; border: 2.5px solid ${th.accent}; border-radius: 18px; overflow: hidden; box-shadow: 0 22px 46px rgba(0,0,0,0.30); text-align: left; }
  .term-head { height: 42px; background: rgba(255,255,255,0.06); padding: 0 18px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.10); }
  .term-dots span { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 7px; }
  .term-body { padding: 26px 30px; font-family: 'Ubuntu Mono',monospace; font-size: 26px; font-weight: 700; color: #e2e8f0; min-height: 150px; line-height: 1.5; position: relative; }
  .run-btn { display: inline-block; padding: 10px 24px; border-radius: 10px; background: ${th.accent2}; color: #fff; font-family: 'Ubuntu',sans-serif; font-size: 17px; font-weight: 800; position: relative; }
  .cursor-svg { position: absolute; width: 34px; height: 34px; z-index: 40; filter: drop-shadow(0 6px 10px rgba(0,0,0,0.45)); pointer-events: none; }
  .ripple { position: absolute; border-radius: 50%; border: 3px solid ${th.accent2}; pointer-events: none; }
  .caption-dock { height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0; border-radius: 14px 14px 0 0; background: ${th.dock}; border: 1px solid ${th.dockBorder}; border-bottom: none; }
  .footer { height: 40px; flex-shrink: 0; z-index: 40; background: ${th.footer}; padding: 0 42px 8px; display: flex; align-items: center; justify-content: center; }
  .progress-track { width: 100%; height: 5px; background: ${th.track}; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); border-radius: 999px; width: 0%; }
  .otto-dock { position: absolute; bottom: 20px; display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 60; opacity: 0; will-change: transform, opacity; pointer-events: none; }
  .bubble { background: ${th.light ? '#ffffff' : '#0f172a'}; border: 2.5px solid ${th.accent2}; border-radius: 18px; padding: 13px 20px; max-width: 280px; font-size: 16px; font-weight: 700; color: ${th.ink}; text-align: center; box-shadow: 0 14px 28px rgba(0,0,0,0.22); }
  .sparkle { position: absolute; border-radius: 50%; pointer-events: none; z-index: 55; }
  .flow-wrap { display: flex; align-items: center; gap: 0; position: relative; max-width: 1220px; }
  .flow-node { padding: 22px 26px; border-radius: 16px; background: ${th.cardBg}; border: 2.5px solid ${th.accent}; min-width: 220px; box-shadow: 0 12px 26px rgba(0,0,0,0.16); }
  .flow-link { width: 92px; height: 6px; background: rgba(148,163,184,0.28); position: relative; overflow: visible; }
  .flow-packet { position: absolute; top: -6px; width: 18px; height: 18px; border-radius: 50%; background: ${th.accent2}; box-shadow: 0 0 18px ${th.accent2}; }
  .split-wrap { display: grid; grid-template-columns: 1fr 84px 1fr; gap: 18px; align-items: center; width: 100%; max-width: 1180px; }
  .vs-badge { width: 68px; height: 68px; border-radius: 50%; background: ${th.accent2}; color: #fff; font-weight: 900; font-size: 22px; display: flex; align-items: center; justify-content: center; box-shadow: 0 12px 26px rgba(0,0,0,0.25); }
  .check-row { display: flex; align-items: center; gap: 16px; padding: 18px 26px; border-radius: 14px; background: ${th.cardBg}; border: 2px solid ${th.cardBorder}; font-size: 22px; font-weight: 700; width: 100%; max-width: 980px; text-align: left; }
  .check-dot { width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 19px; font-weight: 900; }
  </style></head><body>
  <div class="topbar">
    <div class="brand"><span class="brand-dot"></span>UiPath Community AJIET</div>
  </div>
  <div class="viewport">
    <img class="env-bg" id="envBgA" src="" alt="" />
    <img class="env-bg" id="envBgB" src="" alt="" />
    <div class="env-scrim" id="envScrim"></div>
    <div class="ambient-grid" id="ambGrid"></div>
    <div class="beat-bar" id="beatBar"></div>
    <div class="canvas" id="stageCanvas"></div>
    <div class="otto-dock" id="ottoDock"><div class="bubble" id="ottoBubble"></div>${otto}</div>
    <div id="sparkleLayer"></div>
  </div>
  <div class="caption-dock"></div>
  <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>

  <script>
  const DATA = ${payload};
  const TH = DATA.th;
  const BEATS = DATA.beats;
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
  const smoothstep = x => { x = clamp(x); return x*x*(3-2*x); };
  const escHtml = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  let lastBeatIdx = -1;
  let lastEnvKey = '';
  let activeBgSlot = 'A';
  let envFadeStart = -99;
  let envInit = false;

  const CURSOR_SVG = '<svg class="cursor-svg" viewBox="0 0 28 28"><path d="M4 2 L24 14 L14 16 L11 26 Z" fill="#fff" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/></svg>';

  const ico = (name, size = 18, color = 'currentColor') => {
    const p = {
      spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" stroke-linejoin="round"/>',
      play: '<polygon points="6 4 20 12 6 20 6 4" fill="' + color + '" stroke="' + color + '" stroke-linejoin="round"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
      layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
      zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke-linejoin="round"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    };
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;">' + (p[name] || p.check) + '</svg>';
  };

  const clipWords = (s, maxLen = 60) => {
    const t = String(s || '').trim();
    if (t.length <= maxLen) return t;
    const cut = t.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[.,;:!?—–-]+$/, '');
    return (cut || t.slice(0, maxLen)) + '...';
  };

  const highlightCode = (code, lang) => {
    const s = escHtml(code || '');
    if (lang === 'SQL') {
      return s.replace(
        /('[^']*')|\\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|AND|OR|ORDER BY|GROUP BY|JOIN|ON|AS|CREATE|TABLE)\\b|\\b(\\d+)\\b/gi,
        (m, strLit, kw, num) => {
          if (strLit) return '<span style="color:#34d399;">' + strLit + '</span>';
          if (kw) return '<span style="color:#38bdf8;font-weight:900;">' + kw + '</span>';
          if (num) return '<span style="color:#c4b5fd;">' + num + '</span>';
          return m;
        }
      );
    }
    if (lang === 'SELECTOR') {
      return s.replace(
        /(&quot;[^&]*&quot;|'[^']*')|(&lt;\\/?[a-zA-Z0-9_-]+)|(\\b[a-zA-Z0-9_-]+)(=)/g,
        (m, strLit, tag, attr, eq) => {
          if (strLit) return '<span style="color:#34d399;">' + strLit + '</span>';
          if (tag) return '<span style="color:#38bdf8;font-weight:900;">' + tag + '</span>';
          if (attr) return '<span style="color:#fbbf24;">' + attr + '</span>' + eq;
          return m;
        }
      );
    }
    return s.replace(
      /("[^"]*"|'[^']*'|&quot;[^&]*&quot;)|(\\.\\w+\\(\\)|\\brow\\()|\\b(\\d+)\\b/g,
      (m, strLit, call, num) => {
        if (strLit) return '<span style="color:#34d399;">' + strLit + '</span>';
        if (call) return '<span style="color:#38bdf8;font-weight:800;">' + call + '</span>';
        if (num) return '<span style="color:#c4b5fd;">' + num + '</span>';
        return m;
      }
    );
  };

  function renderBeatMarkup(b) {
    const fg = b.envImagePath ? '#f8fafc' : TH.ink;
    const subFg = b.envImagePath ? '#e2e8f0' : TH.sub;
    const tagTxt = escHtml(b.tag || 'KEY CONCEPT');
    const title = escHtml(b.headline || b.title || '');
    const items = b.items || [];

    if (b.kind === 'hero_env') {
      const chips = (b.keywords && b.keywords.length ? b.keywords : items).slice(0, 4);
      return \`<div style="display:grid;grid-template-columns:1.12fr 0.88fr;gap:48px;align-items:center;text-align:left;width:100%;max-width:1420px;">
        <div id="anim_left">
          <span class="tag">\${escHtml(DATA.epBadge)}</span>
          <div class="big-title" style="color:\${b.envImagePath && TH.light ? '#0f172a' : fg};">\${escHtml(DATA.title)}</div>
          <div style="font-size:23px;color:\${b.envImagePath && TH.light ? '#334155' : subFg};margin-bottom:24px;">\${escHtml(clipWords(b.body || '', 120))}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">\${chips.map(it => \`<span class="prov-badge" style="font-size:14px;padding:7px 16px;">\${escHtml(clipWords(it, 26))}</span>\`).join('')}</div>
        </div>
        <div id="anim_right" class="card" style="padding:26px;border-color:\${TH.accent};">
          <div style="display:flex;align-items:center;gap:8px;font-weight:900;color:\${TH.accent};margin-bottom:14px;font-size:16px;letter-spacing:1px;">\${ico('spark', 18, TH.accent)}<span>HIGHLIGHTS</span></div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:19px;line-height:1.5;font-weight:600;">\${(b.highlights && b.highlights.length ? b.highlights : items).slice(0,3).map(it => \`<div style="display:flex;align-items:flex-start;gap:10px;"><span style="width:7px;height:7px;border-radius:50%;background:\${TH.accent};margin-top:10px;flex-shrink:0;"></span><span>\${escHtml(clipWords(it, 70))}</span></div>\`).join('')}</div>
        </div>
      </div>\`;
    }

    if (b.kind === 'kinetic_callout') {
      return \`<div id="anim_pop" style="max-width:1200px;">
        <div class="big-title" style="color:\${fg};font-size:66px;text-shadow:\${b.envImagePath?'0 6px 24px rgba(0,0,0,0.45)':'none'};">\${title}</div>
        <div id="anim_bar" style="height:8px;width:0%;max-width:460px;margin:0 auto 24px;border-radius:999px;background:linear-gradient(90deg,\${TH.accent},\${TH.accent2});"></div>
        <div style="font-size:26px;font-weight:600;color:\${subFg};max-width:960px;margin:0 auto;line-height:1.45;">\${escHtml(b.body || '')}</div>
      </div>\`;
    }

    if (b.kind === 'code_block') {
      const lang = escHtml(b.codeLang || 'CODE');
      const codeHtml = highlightCode(b.codeLine || b.body || '', b.codeLang || 'EXPRESSION');
      return \`<div style="display:flex;flex-direction:column;align-items:center;width:100%;">
        <div class="h2" style="color:\${fg};">\${title}</div>
        <div class="term" id="codeCard" style="width:1120px;border-color:\${TH.accent};">
          <div class="term-head">
            <div class="term-dots"><span style="background:#ef4444;"></span><span style="background:#f59e0b;"></span><span style="background:#22c55e;"></span></div>
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="padding:3px 12px;border-radius:999px;background:\${TH.tagBg};border:1px solid \${TH.accent};color:\${TH.accent};font-family:'Ubuntu Mono',monospace;font-size:12px;font-weight:900;letter-spacing:1px;">\${lang}</span>
              \${ico('terminal', 14, '#94a3b8')}
            </div>
          </div>
          <div class="term-body" style="min-height:132px;display:flex;align-items:center;justify-content:center;font-size:32px;padding:34px 38px;">
            <div id="codeReveal" style="width:100%;text-align:left;overflow-wrap:anywhere;opacity:0;">\${codeHtml}</div>
          </div>
        </div>
        <div style="margin-top:24px;font-size:23px;font-weight:600;color:\${subFg};max-width:980px;line-height:1.45;">\${escHtml(clipWords(b.body || '', 130))}</div>
      </div>\`;
    }

    if (b.kind === 'typing_terminal') {
      return \`<div style="display:flex;flex-direction:column;align-items:center;">
        <div class="h2" style="color:\${fg};">\${title}</div>
        <div class="term" id="termBox">
          <div class="term-head">
            <div class="term-dots"><span style="background:#ef4444;"></span><span style="background:#f59e0b;"></span><span style="background:#22c55e;"></span></div>
            <div style="display:flex;align-items:center;gap:7px;font-family:'Ubuntu Mono',monospace;font-size:13px;color:#94a3b8;">\${ico('terminal', 14, '#94a3b8')}<span>UiPath Studio &bull; Simulated Action</span></div>
          </div>
          <div class="term-body">
            <div id="typedText"></div>
            <div style="margin-top:26px;display:flex;align-items:center;gap:18px;position:relative;">
              <span class="run-btn" id="runBtn" style="display:inline-flex;align-items:center;gap:8px;">\${ico('play', 14, '#ffffff')}<span>Run Step</span></span>
              <span id="runStatus" style="display:inline-flex;align-items:center;gap:7px;font-size:18px;color:#6ee7b7;font-weight:700;opacity:0;">\${ico('check', 18, '#6ee7b7')}<span>Executed cleanly</span></span>
              <div id="clickRipple" class="ripple" style="width:20px;height:20px;left:58px;top:12px;opacity:0;"></div>
              <div id="cursorWrap" style="position:absolute;left:320px;top:60px;">\${CURSOR_SVG}</div>
            </div>
          </div>
        </div>
      </div>\`;
    }

    if (b.kind === 'flow_pipeline') {
      const nodes = (items.length >= 3 ? items : [b.headline || 'Input', 'Process', 'Output']).slice(0, 4);
      const nodeIcons = ['layers', 'zap', 'shield', 'check'];
      const html = nodes.map((nd, idx) => \`
        <div class="flow-node" id="fn_\${idx}" style="opacity:0;display:flex;flex-direction:column;align-items:center;gap:8px;">
          <div style="width:42px;height:42px;border-radius:12px;background:\${TH.tagBg};border:1.5px solid \${TH.accent};display:flex;align-items:center;justify-content:center;">\${ico(nodeIcons[idx % 4], 20, TH.accent)}</div>
          <div style="font-size:11px;font-weight:900;color:\${TH.accent};letter-spacing:1.2px;">STEP \${idx+1}</div>
          <div style="font-size:20px;font-weight:800;color:\${TH.ink};">\${escHtml(clipWords(nd, 28))}</div>
        </div>
        \${idx < nodes.length - 1 ? \`<div class="flow-link"><div class="flow-packet" id="fp_\${idx}" style="left:0px;"></div></div>\` : ''}\`).join('');
      return \`<div style="display:flex;flex-direction:column;align-items:center;">
        <div class="h2" style="color:\${fg};">\${title}</div>
        <div class="flow-wrap">\${html}</div>
        <div style="margin-top:26px;font-size:22px;color:\${subFg};font-weight:600;max-width:960px;">\${escHtml(b.body || '')}</div>
      </div>\`;
    }

    if (b.kind === 'split_compare') {
      const left = items[0] || 'Manual Approach';
      const right = items[1] || 'Automated UiPath Flow';
      return \`<div style="display:flex;flex-direction:column;align-items:center;width:100%;">
        <div class="h2" style="color:\${fg};">\${title}</div>
        <div class="split-wrap">
          <div class="card" id="sp_l" style="border-color:#94a3b8;padding:34px;opacity:0;">
            <div style="font-size:13px;font-weight:900;color:#94a3b8;letter-spacing:1.2px;margin-bottom:10px;">PART A</div>
            <div style="font-size:25px;font-weight:800;line-height:1.35;">\${escHtml(left)}</div>
          </div>
          <div class="vs-badge" id="sp_vs" style="margin:0 auto;opacity:0;">VS</div>
          <div class="card" id="sp_r" style="border-color:\${TH.accent};padding:34px;opacity:0;">
            <div style="display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:900;color:\${TH.accent};letter-spacing:1.2px;margin-bottom:10px;"><span>RECOMMENDED</span>\${ico('check', 15, TH.accent)}</div>
            <div style="font-size:25px;font-weight:800;line-height:1.35;">\${escHtml(right)}</div>
          </div>
        </div>
      </div>\`;
    }

    // checklist_tick (default energetic progress list)
    const rows = (items.length ? items : [b.body || b.headline || 'Complete workflow']).slice(0, 4);
    return \`<div style="display:flex;flex-direction:column;align-items:center;width:100%;gap:14px;">
      <div class="h2" style="color:\${fg};margin-bottom:8px;">\${title}</div>
      \${rows.map((r, i) => \`
        <div class="check-row" id="ck_\${i}" style="opacity:0;">
          <div class="check-dot" id="ckd_\${i}" style="background:\${TH.tagBg};color:\${TH.ok};border:2px solid \${TH.ok};">\${ico('check', 18, TH.ok)}</div>
          <span>\${escHtml(clipWords(r, 86))}</span>
        </div>\`).join('')}
    </div>\`;
  }

  function updateSparkles(on, tSec) {
    const layer = $('sparkleLayer');
    if (!on) { layer.innerHTML = ''; return; }
    let html = '';
    const cols = [TH.accent, TH.accent2, '#22c55e', '#facc15'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + tSec * 1.4;
      const rad = 110 + Math.sin(tSec * 3.5 + i) * 35;
      const x = 920 + Math.cos(ang) * rad * 3.2;
      const y = 390 + Math.sin(ang) * rad * 1.6;
      const s = 6 + (i % 3) * 4;
      html += \`<div class="sparkle" style="left:\${x.toFixed(0)}px;top:\${y.toFixed(0)}px;width:\${s}px;height:\${s}px;background:\${cols[i%4]};opacity:0.75;"></div>\`;
    }
    layer.innerHTML = html;
  }

  window.setFrame = (tGlobal, totalDur) => {
    let bi = BEATS.length - 1;
    for (let i = 0; i < BEATS.length; i++) {
      if (tGlobal <= BEATS[i].end) { bi = i; break; }
    }
    const b = BEATS[bi];
    const tBeat = Math.max(0, tGlobal - b.start);
    const dur = Math.max(0.2, b.end - b.start);
    const u = clamp(tBeat / dur);
    const gp = clamp(tGlobal / Math.max(0.001, totalDur));

    $('pfill').style.width = (gp * 100).toFixed(2) + '%';
    $('beatBar').style.width = (u * 100).toFixed(2) + '%';

    // Swap DOM cleanly only on beat change + double-buffered environment crossfade
    if (bi !== lastBeatIdx) {
      lastBeatIdx = bi;
      $('stageCanvas').innerHTML = renderBeatMarkup(b);

      const envKey = b.envImagePath || '';
      if (envKey !== lastEnvKey) {
        lastEnvKey = envKey;
        const src = DATA.imgMap[envKey] || '';
        const nextSlot = activeBgSlot === 'A' ? 'B' : 'A';
        const nextEl = $('envBg' + nextSlot);
        if (src) nextEl.src = src;
        nextEl.dataset.hasSrc = src ? '1' : '0';
        envFadeStart = envInit ? tGlobal : -99;
        activeBgSlot = nextSlot;
        const isHeroLight = b.kind === 'hero_env' && TH.light;
        $('envScrim').style.opacity = src ? '1' : '0';
        $('envScrim').style.background = isHeroLight
          ? 'linear-gradient(120deg, rgba(248,251,255,0.88) 0%, rgba(248,251,255,0.70) 56%, rgba(248,251,255,0.42) 100%)'
          : 'linear-gradient(135deg, rgba(7,12,24,0.72) 0%, rgba(7,12,24,0.82) 100%)';
      }
      envInit = true;
      $('ottoBubble').innerHTML = escHtml(b.ottoTip || '');
    }

    // Smooth 0.48s crossfade + Ken Burns parallax across double-buffered env layers
    const curEl = $('envBg' + activeBgSlot);
    const oldEl = $('envBg' + (activeBgSlot === 'A' ? 'B' : 'A'));
    const fadeP = envFadeStart < -10 ? 1 : easeOutCubic(clamp((tGlobal - envFadeStart) / 0.48));
    curEl.style.opacity = curEl.dataset.hasSrc === '1' ? fadeP.toFixed(3) : '0';
    oldEl.style.opacity = oldEl.dataset.hasSrc === '1' ? (1 - fadeP).toFixed(3) : '0';
    const dir = bi % 2 === 0 ? 1 : -1;
    const bgTf = \`scale(\${(1.03 + u * 0.08).toFixed(4)}) translate(\${(dir * (u * 26 - 13)).toFixed(1)}px, \${(-dir * (u * 12 - 6)).toFixed(1)}px)\`;
    if (curEl.dataset.hasSrc === '1') curEl.style.transform = bgTf;
    if (oldEl.dataset.hasSrc === '1' && fadeP < 1) oldEl.style.transform = \`scale(\${(1.10).toFixed(4)})\`;
    $('ambGrid').style.transform = \`translate(\${((tGlobal * 8) % 56).toFixed(1)}px, \${((tGlobal * 4) % 56).toFixed(1)}px)\`;

    // Smooth beat entrance transition + subtle documentary camera push & mid-beat settle
    const ent = easeOutCubic(clamp(tBeat / 0.42));
    const exit = 1 - smoothstep(clamp((u - 0.92) / 0.08)) * 0.15;
    const hasOtto = Boolean(b.ottoTip);
    const ottoSide = b.ottoSide || (bi % 2 === 0 ? 'right' : 'left');
    let shiftX = 0;
    let ottoP = 0;
    if (hasOtto) {
      ottoP = clamp(Math.min(smoothstep((u - 0.10) / 0.10), 1 - smoothstep((u - 0.84) / 0.10)));
      shiftX = (ottoSide === 'right' ? -165 : 165) * ottoP;
    }
    const baseScale = DATA.contentScale || 1.0;
    const cutKick = bi > 0 ? Math.exp(-tBeat * 7.5) * 0.022 : 0;
    const microPush = (b.kind === 'code_block' || b.kind === 'typing_terminal') ? (u * 0.010) : (u * 0.022);
    const scVal = (0.95 + ent * 0.05 + cutKick + microPush - ottoP * 0.08) * baseScale;
    const slideY = (1 - ent) * 28 - (u * 6);
    $('stageCanvas').style.opacity = (ent * exit).toFixed(3);
    $('stageCanvas').style.transform = \`translate(\${shiftX.toFixed(1)}px, \${slideY.toFixed(1)}px) scale(\${scVal.toFixed(4)})\`;

    // Active Otto positioning + cheerful wave + bob
    const od = $('ottoDock');
    if (hasOtto) {
      od.style.left = ottoSide === 'left' ? '38px' : 'auto';
      od.style.right = ottoSide === 'right' ? '38px' : 'auto';
      const slideOff = (ottoSide === 'right' ? 140 : -140) * (1 - ottoP);
      const bob = Math.sin(tGlobal * 4.5) * 6;
      od.style.opacity = ottoP.toFixed(3);
      od.style.transform = \`translate(\${slideOff.toFixed(1)}px, \${bob.toFixed(1)}px)\`;
      const arm = $('ottoWaveArm');
      if (arm) arm.setAttribute('transform', \`translate(264,240) rotate(\${(Math.sin(tGlobal * 6.5) * 14).toFixed(1)})\`);
      const hd = $('ottoHead');
      if (hd) hd.setAttribute('transform', \`translate(180,126) rotate(\${(Math.sin(tGlobal * 3.0) * 4).toFixed(1)})\`);
    } else {
      od.style.opacity = '0';
    }

    // Per-archetype LIVE frame-accurate animations
    if (b.kind === 'hero_env') {
      const al = $('anim_left'), ar = $('anim_right');
      if (al) al.style.transform = \`translateX(\${(-45 * (1 - easeOutCubic(tBeat / 0.55))).toFixed(1)}px)\`;
      if (ar) ar.style.transform = \`translateX(\${(45 * (1 - easeOutCubic(tBeat / 0.65))).toFixed(1)}px)\`;
    } else if (b.kind === 'code_block') {
      const cr = $('codeReveal');
      if (cr) {
        const rp = easeOutCubic(clamp((tBeat - 0.12) / 0.45));
        cr.style.opacity = rp.toFixed(3);
        cr.style.transform = \`translateY(\${((1 - rp) * 18).toFixed(1)}px)\`;
      }
      const cc = $('codeCard');
      if (cc) {
        const pop = easeOutBack(clamp(tBeat / 0.42));
        cc.style.transform = \`scale(\${(0.95 + pop * 0.05).toFixed(4)})\`;
      }
    } else if (b.kind === 'kinetic_callout') {
      const ab = $('anim_bar');
      if (ab) ab.style.width = (easeOutCubic(clamp((tBeat - 0.15) / 0.65)) * 100).toFixed(1) + '%';
    } else if (b.kind === 'typing_terminal') {
      const full = b.codeLine || b.body || 'LogMessage("Automation complete!")';
      const typedN = Math.floor(clamp((tBeat - 0.2) / Math.max(1.2, dur * 0.45)) * full.length);
      const caret = Math.floor(tGlobal * 2.5) % 2 === 0 ? '<span style="display:inline-block;width:12px;height:24px;background:' + TH.accent + ';vertical-align:middle;margin-left:3px;border-radius:2px;"></span>' : '';
      const tt = $('typedText');
      if (tt) tt.innerHTML = escHtml('> ' + full.slice(0, typedN)) + caret;
      const cp = easeOutCubic(clamp((u - 0.48) / 0.18));
      const cw = $('cursorWrap');
      if (cw) { cw.style.left = (310 - cp * 240).toFixed(1) + 'px'; cw.style.top = (62 - cp * 42).toFixed(1) + 'px'; }
      const rp = clamp((u - 0.66) / 0.16);
      const rip = $('clickRipple');
      if (rip) {
        const s = 1 + rp * 3.4;
        rip.style.opacity = u >= 0.66 && u <= 0.84 ? (1 - rp).toFixed(2) : '0';
        rip.style.transform = \`scale(\${s.toFixed(2)})\`;
      }
      const btn = $('runBtn');
      if (btn) btn.style.transform = u >= 0.66 && u <= 0.72 ? 'scale(0.92)' : 'scale(1)';
      const st = $('runStatus');
      if (st) st.style.opacity = u >= 0.70 ? easeOutCubic((u - 0.70) / 0.10).toFixed(2) : '0';
    } else if (b.kind === 'flow_pipeline') {
      const nNodes = Math.min(4, Math.max(3, (b.items || []).length));
      for (let i = 0; i < nNodes; i++) {
        const el = $('fn_' + i);
        if (el) {
          const np = easeOutBack(clamp((tBeat - i * 0.35) / 0.45));
          el.style.opacity = clamp((tBeat - i * 0.35) / 0.25).toFixed(2);
          el.style.transform = \`scale(\${(0.7 + np * 0.3).toFixed(3)})\`;
        }
        const pk = $('fp_' + i);
        if (pk) {
          const pos = ((tGlobal * 1.45 + i * 0.33) % 1) * 74;
          pk.style.left = pos.toFixed(1) + 'px';
        }
      }
    } else if (b.kind === 'split_compare') {
      const lp = easeOutCubic(clamp(tBeat / 0.50));
      const rp = easeOutCubic(clamp((tBeat - 0.25) / 0.50));
      const vp = easeOutBack(clamp((tBeat - 0.18) / 0.40));
      const l = $('sp_l'), r = $('sp_r'), v = $('sp_vs');
      if (l) { l.style.opacity = lp.toFixed(2); l.style.transform = \`translateX(\${(-60*(1-lp)).toFixed(1)}px)\`; }
      if (r) { r.style.opacity = rp.toFixed(2); r.style.transform = \`translateX(\${(60*(1-rp)).toFixed(1)}px)\`; }
      if (v) { v.style.opacity = clamp(vp).toFixed(2); v.style.transform = \`scale(\${vp.toFixed(3)})\`; }
    } else {
      const rows = Math.min(4, Math.max(1, (b.items || []).length));
      for (let i = 0; i < rows; i++) {
        const el = $('ck_' + i);
        if (el) {
          const rp = easeOutCubic(clamp((u - (i / (rows + 0.8)) * 0.72) / 0.14));
          el.style.opacity = rp.toFixed(2);
          el.style.transform = \`translateX(\${(-48 * (1 - rp)).toFixed(1)}px)\`;
        }
      }
    }

    updateSparkles(Boolean(b.celebrate), tGlobal);
  };
  </script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, totalDur, renderFps = 20, outFps = 30 } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));
const workers = Math.max(1, Math.min(4, cfg.workers || (totalFrames > 600 ? 3 : 1)));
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
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-r', String(outFps),
    '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-an', shardPath,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', d => { ffErr += d.toString(); if (ffErr.length > 2000) ffErr = ffErr.slice(-2000); });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  for (let i = startFrame; i < endFrame; i++) {
    const t = i / renderFps;
    await page.evaluate(({ t, totalDur }) => window.setFrame(t, totalDur), { t, totalDur });
    const buf = await page.screenshot({ type: 'jpeg', quality: 88, fullPage: false });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await page.close();
  const code = await new Promise(r => ff.on('close', r));
  if (code !== 0) { console.error(`[shard ${idx}]`, ffErr); process.exit(code || 1); }
}

if (workers === 1) {
  await renderShard(0, 0, totalFrames, outputVideoPath);
} else {
  const shardSize = Math.ceil(totalFrames / workers);
  const shardPaths = [];
  const tasks = [];
  for (let w = 0; w < workers; w++) {
    const s = w * shardSize;
    const e = Math.min(totalFrames, s + shardSize);
    if (s >= e) continue;
    const sp = path.join(outDir, `shard_${w}.mp4`);
    shardPaths.push(sp);
    tasks.push(renderShard(w, s, e, sp));
  }
  await Promise.all(tasks);
  const listPath = path.join(outDir, 'shards.txt');
  fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
  const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
  let catErr = '';
  cat.stderr.on('data', d => { catErr += d.toString(); if (catErr.length > 2000) catErr = catErr.slice(-2000); });
  const cCode = await new Promise(r => cat.on('close', r));
  for (const sp of shardPaths) fs.rmSync(sp, { force: true });
  fs.rmSync(listPath, { force: true });
  if (cCode !== 0) { console.error(catErr); process.exit(cCode || 1); }
}

await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, workers, beats: (cfg.beats || []).length, engine: 'v5_critic_tuned', outputVideoPath }));
