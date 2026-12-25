import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Vertical Otto Shorts / Reels Renderer — v3 Multi-Format Engine (9:16 • 1080x1920)
 * 4 truly distinct Reel/Short templates so consecutive videos never look alike:
 *   - countdown_list : Giant #1/#2/#3 slams + Otto hopping beside live prop widgets
 *   - vs_battle      : Glowing duel header + animated VS badge + side-to-side referee choreography
 *   - myth_buster    : Subtle hazard-stripe energy + slamming TRAP!/FIX! stamp badges
 *   - speedrun_steps : Live ticking stopwatch + vertical connected progress timeline beside Otto
 * Strict YouTube Shorts / Instagram Reels safe zones; zero emojis (SVG vectors only)
 */

const THEMES = {
  electric_orange: {
    bg: 'radial-gradient(circle at 50% 22%, #2a1830 0%, #100d1c 56%, #07050c 100%)',
    bgAlt: 'radial-gradient(circle at 20% 70%, #1a2238 0%, #0d0b18 58%, #06040b 100%)',
    orb1: 'rgba(250, 90, 30, 0.42)', orb2: 'rgba(56, 189, 248, 0.30)',
    card: 'rgba(22, 18, 36, 0.92)', cardBorder: '#fa5a1e',
    ink: '#f8fafc', sub: '#cbd5e1', accent: '#fa5a1e', accent2: '#38bdf8',
    pillBg: 'rgba(250, 90, 30, 0.20)', pillText: '#fdba74',
    grid: 'rgba(255,255,255,0.045)',
  },
  cyber_teal: {
    bg: 'radial-gradient(circle at 50% 18%, #0f4452 0%, #061e27 58%, #030e14 100%)',
    bgAlt: 'radial-gradient(circle at 80% 65%, #163a47 0%, #061922 58%, #030c12 100%)',
    orb1: 'rgba(20, 184, 166, 0.42)', orb2: 'rgba(245, 158, 11, 0.28)',
    card: 'rgba(8, 34, 43, 0.92)', cardBorder: '#2dd4bf',
    ink: '#ecfeff', sub: '#99f6e4', accent: '#14b8a6', accent2: '#f59e0b',
    pillBg: 'rgba(20, 184, 166, 0.22)', pillText: '#5eead4',
    grid: 'rgba(255,255,255,0.045)',
  },
  midnight_violet: {
    bg: 'radial-gradient(circle at 50% 18%, #361478 0%, #160f32 58%, #090616 100%)',
    bgAlt: 'radial-gradient(circle at 22% 68%, #241957 0%, #110c28 58%, #070512 100%)',
    orb1: 'rgba(139, 92, 246, 0.44)', orb2: 'rgba(251, 191, 36, 0.28)',
    card: 'rgba(26, 20, 52, 0.92)', cardBorder: '#a78bfa',
    ink: '#f8fafc', sub: '#ddd6fe', accent: '#8b5cf6', accent2: '#fbbf24',
    pillBg: 'rgba(139, 92, 246, 0.24)', pillText: '#ddd6fe',
    grid: 'rgba(255,255,255,0.045)',
  },
  clean_pop: {
    bg: 'radial-gradient(circle at 50% 18%, #ffffff 0%, #e6f2ff 56%, #d4e8ff 100%)',
    bgAlt: 'radial-gradient(circle at 75% 72%, #fff5eb 0%, #eaf4ff 56%, #d8ebff 100%)',
    orb1: 'rgba(56, 189, 248, 0.34)', orb2: 'rgba(250, 90, 30, 0.24)',
    card: 'rgba(255, 255, 255, 0.95)', cardBorder: '#0284c7',
    ink: '#0f172a', sub: '#334155', accent: '#0284c7', accent2: '#fa5a1e',
    pillBg: 'rgba(2, 132, 199, 0.12)', pillText: '#0369a1',
    grid: 'rgba(15,23,42,0.05)',
  },
  solar_amber: {
    bg: 'radial-gradient(circle at 50% 16%, #332108 0%, #191106 58%, #0b0803 100%)',
    bgAlt: 'radial-gradient(circle at 24% 66%, #2e180c 0%, #160e05 58%, #090602 100%)',
    orb1: 'rgba(245, 158, 11, 0.40)', orb2: 'rgba(250, 90, 30, 0.30)',
    card: 'rgba(36, 24, 9, 0.92)', cardBorder: '#fbbf24',
    ink: '#fffbeb', sub: '#fde68a', accent: '#f59e0b', accent2: '#fa5a1e',
    pillBg: 'rgba(245, 158, 11, 0.22)', pillText: '#fde68a',
    grid: 'rgba(255,255,255,0.045)',
  },
};

const ico = (name, size = 28, color = 'currentColor') => {
  const p = {
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>',
    bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/>',
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" stroke-linejoin="round"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">${p[name] || p.spark}</svg>`;
};

function ottoHeroSvg() {
  return `<svg id="otto" viewBox="0 0 360 440" width="460" height="562" style="overflow:visible;filter:drop-shadow(0 28px 46px rgba(0,0,0,0.40));">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#f3f7fc"/><stop offset="100%" stop-color="#dce7f5"/>
      </linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#ff8347"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#d93f0b"/>
      </linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1b2638"/><stop offset="55%" stop-color="#0b111c"/><stop offset="100%" stop-color="#05080f"/>
      </linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/>
      </linearGradient>
    </defs>
    <g id="legL"><rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/></g>
    <g id="legR"><rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/></g>
    <g id="armL" transform="translate(96,240)">
      <ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/>
      <g id="forearmL" transform="translate(-16,18)">
        <rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/>
        <circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
      </g>
    </g>
    <g id="armR" transform="translate(264,240)">
      <ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/>
      <g id="forearmR" transform="translate(16,18)">
        <rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/>
        <circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <ellipse cx="16" cy="66" rx="6" ry="11" fill="url(#ws)" stroke="#d5e1f0" stroke-width="1.5" transform="rotate(28 16 66)"/>
      </g>
    </g>
    <g id="torso">
      <path d="M104 226 C104 206, 256 206, 256 226 L248 338 C246 356, 114 356, 112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M128 214 L232 214 L216 334 C214 344, 146 344, 144 334 Z" fill="url(#os)"/>
      <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
      <text x="180" y="286" text-anchor="middle" font-family="Ubuntu, Liberation Sans, sans-serif" font-weight="800" font-size="30" fill="#fff">Ui</text>
      <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    </g>
    <g id="head" transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#os)"/>
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#vg)" stroke="#334155" stroke-width="2"/>
      <path d="M-48 -28 Q0 -36 48 -28" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>
      <g id="eyesHappy">
        <path d="M-42 6 Q-24 -22 -6 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/>
        <path d="M6 6 Q24 -22 42 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/>
      </g>
      <g id="eyesOpen" style="display:none;">
        <rect x="-40" y="-18" width="26" height="32" rx="12" fill="url(#eg)"/>
        <rect x="14" y="-18" width="26" height="32" rx="12" fill="url(#eg)"/>
        <circle cx="-22" cy="-10" r="5" fill="#fff"/>
        <circle cx="32" cy="-10" r="5" fill="#fff"/>
      </g>
      <g id="eyesWow" style="display:none;">
        <circle cx="-27" cy="-2" r="16" fill="url(#eg)"/>
        <circle cx="27" cy="-2" r="16" fill="url(#eg)"/>
        <circle cx="-22" cy="-7" r="5" fill="#fff"/>
        <circle cx="32" cy="-7" r="5" fill="#fff"/>
      </g>
      <ellipse cx="-44" cy="24" rx="10" ry="5" fill="rgba(251,146,60,0.38)"/>
      <ellipse cx="44" cy="24" rx="10" ry="5" fill="rgba(251,146,60,0.38)"/>
      <rect id="mouth" x="-18" y="48" width="36" height="12" rx="14" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const th = THEMES[cfg.theme] || THEMES.electric_orange;
  const payload = JSON.stringify({
    handle: cfg.handle || '@UiPathCommunityAJIET',
    format: cfg.format || 'countdown_list',
    th,
    beats: cfg.beats || [],
    iconSvgs: {
      zap: ico('zap', 30, th.accent),
      clock: ico('clock', 30, th.accent),
      check: ico('check', 30, th.accent2),
      alert: ico('alert', 30, th.accent),
      file: ico('file', 30, th.accent),
      mail: ico('mail', 30, th.accent2),
      bot: ico('bot', 30, th.accent),
      spark: ico('spark', 30, th.accent2),
      shield: ico('shield', 30, th.accent),
    },
  });

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: ${th.bg}; color: ${th.ink}; position: relative; }
  #sceneBg { position: absolute; inset: 0; transition: none; z-index: 0; }
  #ambientShapes { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
  #rays { position: absolute; left: 50%; top: 1050px; width: 1300px; height: 1300px; transform: translate(-50%,-50%); z-index: 3; pointer-events: none; opacity: 0; }
  .orb { position: absolute; border-radius: 50%; filter: blur(22px); pointer-events: none; z-index: 1; }
  .grid { position: absolute; inset: -64px; background-image: linear-gradient(${th.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${th.grid} 1.5px, transparent 1.5px); background-size: 64px 64px; pointer-events: none; z-index: 1; }
  .top-progress { position: absolute; top: 0; left: 0; height: 12px; width: 0%; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); z-index: 90; }
  .brand-pill { position: absolute; top: 72px; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 12px; padding: 12px 28px; border-radius: 999px; background: ${th.pillBg}; border: 2px solid ${th.accent}; color: ${th.pillText}; font-size: 24px; font-weight: 800; z-index: 60; }
  .brand-dot { width: 12px; height: 12px; border-radius: 50%; background: ${th.accent}; }

  #stageCard { position: absolute; left: 60px; right: 60px; top: 184px; z-index: 40; display: flex; flex-direction: column; align-items: center; text-align: center; }
  .callout-card { width: 100%; background: ${th.card}; border: 3px solid ${th.cardBorder}; border-radius: 34px; padding: 34px 38px; box-shadow: 0 26px 56px rgba(0,0,0,0.34); display: flex; flex-direction: column; align-items: center; gap: 16px; }
  .kicker { display: inline-flex; align-items: center; gap: 10px; padding: 8px 22px; border-radius: 999px; background: ${th.pillBg}; color: ${th.pillText}; font-size: 21px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; }
  .hook-title { font-size: 62px; font-weight: 900; line-height: 1.07; letter-spacing: -1px; color: ${th.ink}; max-width: 900px; }
  .sub-line { font-size: 30px; font-weight: 700; line-height: 1.3; color: ${th.sub}; max-width: 820px; }
  .stat-pill { display: inline-flex; align-items: center; padding: 13px 30px; border-radius: 20px; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); color: #fff; font-size: 28px; font-weight: 900; box-shadow: 0 14px 28px rgba(0,0,0,0.28); }

  /* Floating dynamic topic prop panel (switches left/right opposite Otto!) */
  #propPanel { position: absolute; top: 760px; width: 455px; z-index: 35; opacity: 0; }
  .prop-card { background: ${th.card}; border: 2.5px solid ${th.accent2}; border-radius: 28px; padding: 24px 24px; box-shadow: 0 22px 46px rgba(0,0,0,0.36); display: flex; flex-direction: column; gap: 14px; }
  .prop-row { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 16px; background: rgba(148,163,184,0.12); border: 1.5px solid rgba(148,163,184,0.26); font-size: 21px; font-weight: 800; color: ${th.ink}; }
  .prop-badge { margin-left: auto; padding: 4px 12px; border-radius: 999px; font-size: 16px; font-weight: 900; color: #fff; background: #16a34a; }
  .prop-tag { font-size: 15px; font-weight: 900; letter-spacing: 1.3px; color: ${th.accent2}; text-transform: uppercase; }
  .mini-bar { height: 12px; border-radius: 999px; background: rgba(148,163,184,0.22); overflow: hidden; }
  .mini-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); }

  /* Giant background pulse ring for stat slam / hook */
  #shockRing { position: absolute; left: 540px; top: 1060px; width: 120px; height: 120px; border-radius: 50%; border: 6px solid ${th.accent}; transform: translate(-50%,-50%) scale(0); opacity: 0; pointer-events: none; z-index: 8; }

  /* Otto stage */
  #ottoStage { position: absolute; left: 540px; top: 775px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; z-index: 30; }
  .otto-shadow { width: 310px; height: 38px; border-radius: 50%; background: radial-gradient(ellipse, rgba(0,0,0,0.45), transparent 72%); margin-top: -22px; }

  /* Voice-reactive equalizer flanking Otto */
  #eqRow { position: absolute; top: 1320px; left: 50%; transform: translateX(-50%); display: flex; align-items: flex-end; gap: 10px; height: 48px; z-index: 28; }
  .eq-bar { width: 10px; border-radius: 999px; background: linear-gradient(180deg, ${th.accent2}, ${th.accent}); height: 12px; }

  /* Format-specific overlays (v3_formats) */
  #hazardBar { position: absolute; left: 0; right: 0; top: 146px; height: 14px; background: repeating-linear-gradient(-45deg, #ef4444 0px, #ef4444 22px, #0f172a 22px, #0f172a 44px); opacity: 0; z-index: 55; }
  #stopwatch { position: absolute; top: 72px; right: 56px; padding: 10px 22px; border-radius: 999px; background: rgba(15,23,42,0.88); border: 2px solid ${th.accent2}; color: ${th.accent2}; font-family: 'Ubuntu Mono', monospace; font-size: 26px; font-weight: 900; z-index: 65; display: none; }
  #bigCounter { position: absolute; top: 530px; left: 50%; transform: translateX(-50%); font-size: 168px; font-weight: 900; letter-spacing: -4px; color: ${th.accent}; text-shadow: 0 18px 40px rgba(0,0,0,0.42); opacity: 0; z-index: 12; pointer-events: none; line-height: 1; }
  .stamp-badge { display: inline-flex; align-items: center; gap: 8px; padding: 8px 22px; border-radius: 12px; font-size: 24px; font-weight: 900; letter-spacing: 2px; border: 3px solid currentColor; transform: rotate(-4deg); }
  .vs-arena { display: grid; grid-template-columns: 1fr 78px 1fr; gap: 14px; align-items: stretch; width: 100%; }
  .vs-box { border-radius: 26px; padding: 26px 20px; background: ${th.card}; border: 3px solid ${th.cardBorder}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 18px 40px rgba(0,0,0,0.32); }
  .vs-orb { width: 72px; height: 72px; border-radius: 50%; background: linear-gradient(135deg, ${th.accent}, ${th.accent2}); color: #fff; font-size: 26px; font-weight: 900; display: flex; align-items: center; justify-content: center; margin: auto; box-shadow: 0 10px 26px rgba(0,0,0,0.35); }
  .tl-item { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 16px; background: rgba(148,163,184,0.12); border: 1.5px solid rgba(148,163,184,0.28); font-size: 21px; font-weight: 800; color: ${th.ink}; position: relative; }
  .tl-dot { width: 32px; height: 32px; border-radius: 50%; background: ${th.accent}; color: #fff; font-size: 16px; font-weight: 900; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .tl-dot.done { background: #16a34a; }
  #confettiLayer { position: absolute; inset: 0; pointer-events: none; z-index: 50; }
  .confetti { position: absolute; border-radius: 4px; }
  .chip { position: absolute; border-radius: 14px; border: 2px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.05); }
  #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 85; }
  </style></head><body>
    <div id="sceneBg" style="background:${th.bg};"></div>
    <div class="orb" id="orb1" style="width:760px;height:760px;left:-180px;top:60px;background:radial-gradient(circle, ${th.orb1}, transparent 70%);"></div>
    <div class="orb" id="orb2" style="width:680px;height:680px;right:-160px;bottom:220px;background:radial-gradient(circle, ${th.orb2}, transparent 70%);"></div>
    <div class="grid" id="gridBg"></div>
    <div id="ambientShapes"></div>
    <svg id="rays" viewBox="-500 -500 1000 1000">
      ${Array.from({length: 12}, (_, i) => `<polygon points="0,0 -26,-520 26,-520" transform="rotate(${i*30})" fill="${i%2===0 ? th.accent : th.accent2}" opacity="0.16"/>`).join('')}
    </svg>
    <div id="shockRing"></div>
    <div class="top-progress" id="prog"></div>
    <div id="hazardBar"></div>
    <div id="stopwatch">00.0s</div>
    <div id="bigCounter"></div>
    <div class="brand-pill"><span class="brand-dot"></span>${cfg.handle || '@UiPathCommunityAJIET'}</div>
    <div id="stageCard"></div>
    <div id="propPanel"></div>
    <div id="ottoStage">
      <div id="ottoWrap">${ottoHeroSvg()}</div>
      <div class="otto-shadow" id="ottoShadow"></div>
    </div>
    <div id="eqRow">${Array.from({length: 9}, (_, i) => `<div class="eq-bar" id="eq_${i}"></div>`).join('')}</div>
    <div id="confettiLayer"></div>
    <div id="flash"></div>

  <script>
  const DATA = ${payload};
  const BEATS = DATA.beats;
  const TH = DATA.th;
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  // Seed 14 drifting geometric background chips once
  const ambHtml = [];
  for (let i = 0; i < 14; i++) {
    const s = 26 + (i % 4) * 20;
    const x = (i * 193) % 980;
    const y = (i * 271) % 1650;
    ambHtml.push(\`<div class="chip" id="ch_\${i}" style="left:\${x}px;top:\${y}px;width:\${s}px;height:\${s}px;border-color:\${i%2===0?TH.accent:TH.accent2};opacity:0.18;"></div>\`);
  }
  $('ambientShapes').innerHTML = ambHtml.join('');

  // Assign distinct rotating layouts so EVERY beat feels like a fresh scene cut!
  function getLayout(bi, total, b) {
    if (bi === 0) return 'center_hero';
    if (bi === total - 1 || b.pose === 'excited') return 'finale_celebrate';
    return (bi % 2 === 1) ? 'split_left' : 'split_right';
  }

  const FMT = DATA.format || 'countdown_list';
  if (FMT === 'speedrun_steps') $('stopwatch').style.display = 'inline-block';
  if (FMT === 'myth_buster') $('hazardBar').style.opacity = '0.92';

  function buildPropHtml(b, bi) {
    if (FMT === 'speedrun_steps') {
      const steps = ['Detect Input', 'Extract Data', 'Export Clean'];
      return \`<div class="prop-card" style="border-color:\${TH.accent};">
        <div class="prop-tag">SPEEDRUN TIMELINE</div>
        \${steps.map((st, idx) => {
          const active = idx < Math.max(1, bi);
          return \`<div class="tl-item" id="pr_\${idx}"><div class="tl-dot \${active ? 'done' : ''}">\${idx+1}</div><span>\${st}</span></div>\`;
        }).join('')}
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    if (FMT === 'myth_buster') {
      return \`<div class="prop-card" style="border-color:#ef4444;">
        <div class="prop-tag" style="color:#f87171;">CRASH DETECTOR</div>
        <div class="prop-row" id="pr_0">\${DATA.iconSvgs.alert}<span>Risk Spotted</span><span class="prop-badge" id="pb_0" style="background:#ef4444;">FAIL</span></div>
        <div class="prop-row" id="pr_1">\${DATA.iconSvgs.shield}<span>Apply Guard</span><span class="prop-badge" id="pb_1">FIX</span></div>
        <div class="prop-row" id="pr_2">\${DATA.iconSvgs.check}<span>Stable Run</span><span class="prop-badge" id="pb_2">SAFE</span></div>
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    if (FMT === 'vs_battle') {
      return \`<div class="prop-card" style="border-color:\${TH.accent2};">
        <div class="prop-tag">SCOREBOARD</div>
        <div class="prop-row" id="pr_0">\${DATA.iconSvgs.zap}<span>Speed</span><span class="prop-badge" id="pb_0">\${bi===1?'BOT':'TIE'}</span></div>
        <div class="prop-row" id="pr_1">\${DATA.iconSvgs.spark}<span>Flexibility</span><span class="prop-badge" id="pb_1" style="background:#0284c7;">\${bi>=2?'AI':'WAIT'}</span></div>
        <div class="prop-row" id="pr_2">\${DATA.iconSvgs.shield}<span>Best Move</span><span class="prop-badge" id="pb_2">BOTH</span></div>
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    const ic = b.icon || 'spark';
    if (ic === 'file') {
      return \`<div class="prop-card">
        <div class="prop-tag">AUTO RENAME LIVE</div>
        <div class="prop-row" id="pr_0">\${DATA.iconSvgs.file}<span>Report_01.pdf</span><span class="prop-badge" id="pb_0">DONE</span></div>
        <div class="prop-row" id="pr_1">\${DATA.iconSvgs.file}<span>Report_02.pdf</span><span class="prop-badge" id="pb_1">DONE</span></div>
        <div class="prop-row" id="pr_2">\${DATA.iconSvgs.file}<span>Report_03.pdf</span><span class="prop-badge" id="pb_2">DONE</span></div>
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    if (ic === 'clock' || ic === 'mail') {
      return \`<div class="prop-card">
        <div class="prop-tag">AUTO SEND QUEUE</div>
        <div class="prop-row" id="pr_0">\${DATA.iconSvgs.mail}<span>Cert #01 Sent</span><span class="prop-badge" id="pb_0">OK</span></div>
        <div class="prop-row" id="pr_1">\${DATA.iconSvgs.mail}<span>Cert #02 Sent</span><span class="prop-badge" id="pb_1">OK</span></div>
        <div class="prop-row" id="pr_2">\${DATA.iconSvgs.mail}<span>Cert #03 Sent</span><span class="prop-badge" id="pb_2">OK</span></div>
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    if (ic === 'alert' || ic === 'shield') {
      return \`<div class="prop-card">
        <div class="prop-tag">GUARDRAIL CHECK</div>
        <div class="prop-row" id="pr_0">\${DATA.iconSvgs.shield}<span>Verify Input</span><span class="prop-badge" id="pb_0">PASS</span></div>
        <div class="prop-row" id="pr_1">\${DATA.iconSvgs.check}<span>Handle Errors</span><span class="prop-badge" id="pb_1">SAFE</span></div>
        <div class="prop-row" id="pr_2">\${DATA.iconSvgs.zap}<span>Log & Resume</span><span class="prop-badge" id="pb_2">LIVE</span></div>
        <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
      </div>\`;
    }
    return \`<div class="prop-card">
      <div class="prop-tag">BOT IN ACTION</div>
      <div class="prop-row" id="pr_0">\${DATA.iconSvgs.zap}<span>Read Excel</span><span class="prop-badge" id="pb_0">FAST</span></div>
      <div class="prop-row" id="pr_1">\${DATA.iconSvgs.bot}<span>Merge Rows</span><span class="prop-badge" id="pb_1">ZERO ERR</span></div>
      <div class="prop-row" id="pr_2">\${DATA.iconSvgs.check}<span>Export Report</span><span class="prop-badge" id="pb_2">READY</span></div>
      <div class="mini-bar"><div class="mini-bar-fill" id="propProg" style="width:10%;"></div></div>
    </div>\`;
  }

  function renderBeatCard(b, bi) {
    const iconHtml = DATA.iconSvgs[b.icon] || DATA.iconSvgs.spark;
    if (FMT === 'vs_battle' && bi === 0) {
      return \`<div class="vs-arena" id="cardPop">
        <div class="vs-box" style="border-color:#0284c7;">\${DATA.iconSvgs.zap}<div style="font-size:38px;font-weight:900;color:\${TH.ink};">RPA BOT</div><div style="font-size:21px;font-weight:700;color:\${TH.sub};">Exact Rules</div></div>
        <div class="vs-orb">VS</div>
        <div class="vs-box" style="border-color:#fa5a1e;">\${DATA.iconSvgs.spark}<div style="font-size:38px;font-weight:900;color:\${TH.ink};">AI AGENT</div><div style="font-size:21px;font-weight:700;color:\${TH.sub};">Smart Steps</div></div>
      </div>
      <div class="callout-card" style="margin-top:16px;padding:24px 30px;"><div class="hook-title" style="font-size:48px;">\${esc(b.headline || '')}</div><div class="sub-line">\${esc(b.sub || '')}</div></div>\`;
    }
    if (FMT === 'myth_buster') {
      const isTrap = bi > 0 && bi < BEATS.length - 1;
      const stamp = isTrap
        ? \`<div class="stamp-badge" style="color:#ef4444;background:rgba(239,68,68,0.12);">TRAP #\${bi}</div>\`
        : (bi === BEATS.length - 1 ? \`<div class="stamp-badge" style="color:#22c55e;background:rgba(34,197,94,0.12);transform:rotate(2deg);">FIXED</div>\` : \`<div class="kicker">\${iconHtml}<span>\${esc(b.kicker || '')}</span></div>\`);
      const stat = b.stat ? \`<div class="stat-pill" id="statPop">\${esc(b.stat)}</div>\` : '';
      const sub = b.sub ? \`<div class="sub-line">\${esc(b.sub)}</div>\` : '';
      return \`<div class="callout-card" id="cardPop" style="border-color:\${isTrap ? '#ef4444' : TH.cardBorder};">\${stamp}<div class="hook-title">\${esc(b.headline || '')}</div>\${sub}\${stat}</div>\`;
    }
    const kicker = b.kicker ? \`<div class="kicker">\${iconHtml}<span>\${esc(b.kicker)}</span></div>\` : '';
    const stat = b.stat ? \`<div class="stat-pill" id="statPop">\${esc(b.stat)}</div>\` : '';
    const sub = b.sub ? \`<div class="sub-line">\${esc(b.sub)}</div>\` : '';
    return \`<div class="callout-card" id="cardPop">\${kicker}<div class="hook-title">\${esc(b.headline || '')}</div>\${sub}\${stat}</div>\`;
  }

  function setEyes(mode) {
    $('eyesHappy').style.display = mode === 'happy' ? 'inline' : 'none';
    $('eyesOpen').style.display = mode === 'open' ? 'inline' : 'none';
    $('eyesWow').style.display = mode === 'wow' ? 'inline' : 'none';
  }

  let lastBeat = -1;
  let lastLayout = 'center_hero';

  window.setFrame = (tGlobal, totalDur) => {
    let bi = BEATS.length - 1;
    for (let i = 0; i < BEATS.length; i++) {
      if (tGlobal <= BEATS[i].end) { bi = i; break; }
    }
    const b = BEATS[bi];
    const layout = getLayout(bi, BEATS.length, b);
    const tBeat = Math.max(0, tGlobal - b.start);
    const dur = Math.max(0.2, b.end - b.start);
    const u = clamp(tBeat / dur);
    const gp = clamp(tGlobal / Math.max(0.01, totalDur));

    $('prog').style.width = (gp * 100).toFixed(2) + '%';
    $('gridBg').style.transform = \`translate(\${((tGlobal * 18) % 64).toFixed(1)}px, \${((tGlobal * 22) % 64).toFixed(1)}px)\`;
    $('orb1').style.transform = \`translate(\${(Math.sin(tGlobal * 0.9) * 58).toFixed(1)}px, \${(Math.cos(tGlobal * 0.7) * 48).toFixed(1)}px)\`;
    $('orb2').style.transform = \`translate(\${(Math.cos(tGlobal * 1.0) * 52).toFixed(1)}px, \${(Math.sin(tGlobal * 0.8) * 60).toFixed(1)}px)\`;

    // Ambient drifting geometric chips everywhere
    for (let i = 0; i < 14; i++) {
      const el = $('ch_' + i);
      if (el) {
        const dy = ((tGlobal * (24 + (i % 4) * 14) + i * 90) % 1850) - 90;
        const rot = tGlobal * (i % 2 === 0 ? 28 : -24) + i * 15;
        el.style.top = (1760 - dy).toFixed(1) + 'px';
        el.style.transform = \`rotate(\${rot.toFixed(1)}deg)\`;
      }
    }

    if (bi !== lastBeat) {
      lastBeat = bi;
      lastLayout = layout;
      $('sceneBg').style.background = (bi % 2 === 0) ? TH.bg : TH.bgAlt;
      $('stageCard').innerHTML = renderBeatCard(b, bi);
      $('propPanel').innerHTML = (layout === 'split_left' || layout === 'split_right') ? buildPropHtml(b, bi) : '';
      if (FMT === 'countdown_list' && bi > 0 && bi < BEATS.length - 1) {
        $('bigCounter').textContent = '#0' + bi;
        $('bigCounter').style.opacity = '0.20';
      } else {
        $('bigCounter').style.opacity = '0';
      }
    }
    if (FMT === 'speedrun_steps') {
      $('stopwatch').textContent = tGlobal.toFixed(1).padStart(4, '0') + 's';
    }
    if (FMT === 'myth_buster') {
      $('hazardBar').style.backgroundPosition = (tGlobal * 60).toFixed(1) + 'px 0px';
    }

    // Crisp camera cut flash on scene change (ultra-brief 0.14s)
    $('flash').style.opacity = (bi > 0 && tBeat < 0.14) ? ((1 - tBeat / 0.14) * 0.22).toFixed(3) : '0';

    // Shockwave pulse ring on hook & scene transitions
    const ring = $('shockRing');
    const rp = clamp(tBeat / 0.72);
    ring.style.opacity = rp < 1 ? ((1 - rp) * 0.55).toFixed(3) : '0';
    ring.style.transform = \`translate(-50%,-50%) scale(\${(0.6 + rp * 8.5).toFixed(3)})\`;

    // Rotating starburst rays behind Otto on hero & finale beats!
    const rays = $('rays');
    const showRays = layout === 'center_hero' || layout === 'finale_celebrate';
    rays.style.opacity = showRays ? '0.95' : '0.18';
    rays.style.transform = \`translate(-50%,-50%) rotate(\${(tGlobal * 16).toFixed(1)}deg) scale(\${(1 + Math.sin(tGlobal * 2.5) * 0.06).toFixed(3)})\`;

    // Card whip-zoom entrance
    const cp = easeOutBack(clamp(tBeat / 0.34));
    const card = $('cardPop');
    if (card) {
      const dir = bi % 2 === 0 ? -1 : 1;
      card.style.opacity = clamp(tBeat / 0.14).toFixed(3);
      card.style.transform = \`translateX(\${((1 - easeOutCubic(tBeat / 0.26)) * 80 * dir).toFixed(1)}px) scale(\${(0.86 + cp * 0.14).toFixed(4)})\`;
    }
    const sp = $('statPop');
    if (sp) {
      const sPop = easeOutBack(clamp((tBeat - 0.24) / 0.34));
      sp.style.opacity = clamp((tBeat - 0.22) / 0.16).toFixed(3);
      sp.style.transform = \`scale(\${(0.72 + sPop * 0.28).toFixed(4)})\`;
    }

    // Otto DYNAMICALLY moves left / center / right across scenes!
    let targetX = 540;
    let ottoScale = 1.02;
    if (layout === 'split_left') { targetX = 290; ottoScale = 0.88; }
    else if (layout === 'split_right') { targetX = 790; ottoScale = 0.88; }
    const bounceY = Math.abs(Math.sin(tGlobal * 4.5)) * -20;
    const hopIn = (1 - easeOutCubic(tBeat / 0.30)) * 55;
    $('ottoStage').style.left = targetX + 'px';
    $('ottoWrap').style.transform = \`translateY(\${(bounceY + hopIn).toFixed(1)}px) scale(\${ottoScale})\`;
    $('ottoShadow').style.transform = \`scaleX(\${(ottoScale * (1 + bounceY / 180)).toFixed(3)})\`;

    // Animate floating prop widget opposite Otto!
    const pp = $('propPanel');
    if (layout === 'split_left' || layout === 'split_right') {
      pp.style.left = layout === 'split_left' ? '560px' : '64px';
      const slide = (1 - easeOutCubic(clamp((tBeat - 0.08) / 0.34))) * (layout === 'split_left' ? 120 : -120);
      pp.style.opacity = easeOutCubic(clamp((tBeat - 0.06) / 0.22)).toFixed(3);
      pp.style.transform = \`translateX(\${slide.toFixed(1)}px) translateY(\${(Math.sin(tGlobal * 2.4) * 8).toFixed(1)}px)\`;
      for (let i = 0; i < 3; i++) {
        const pr = $('pr_' + i), pb = $('pb_' + i);
        if (pr) {
          const rp2 = easeOutCubic(clamp((u - 0.08 - i * 0.18) / 0.16));
          pr.style.opacity = rp2.toFixed(2);
          pr.style.transform = \`translateX(\${((1 - rp2) * 34).toFixed(1)}px)\`;
        }
        if (pb) {
          const bp = easeOutBack(clamp((u - 0.22 - i * 0.18) / 0.14));
          pb.style.transform = \`scale(\${bp.toFixed(2)})\`;
        }
      }
      const pfill = $('propProg');
      if (pfill) pfill.style.width = (clamp(u * 1.15) * 100).toFixed(1) + '%';
    } else {
      pp.style.opacity = '0';
    }

    // Equalizer pulse bars
    for (let i = 0; i < 9; i++) {
      const bar = $('eq_' + i);
      if (bar) {
        const h = 10 + Math.abs(Math.sin(tGlobal * 10.5 + i * 0.72)) * 34;
        bar.style.height = h.toFixed(1) + 'px';
      }
    }

    // Eyes, head tilt, smile & arms
    const pose = b.pose || 'wave';
    const blink = (tGlobal % 3.6) > 3.46;
    if (pose === 'wow' && !blink) setEyes('wow');
    else if (pose === 'think' || blink) setEyes('open');
    else setEyes('happy');

    const tilt = Math.sin(tGlobal * 3.4) * (pose === 'excited' ? 8 : 5);
    $('head').setAttribute('transform', \`translate(180,126) rotate(\${tilt.toFixed(1)})\`);
    const mouthH = 7 + Math.abs(Math.sin(tGlobal * 14.5)) * 11;
    $('mouth').setAttribute('height', mouthH.toFixed(1));
    $('mouth').setAttribute('y', (54 - mouthH / 2).toFixed(1));

    if (pose === 'excited' || layout === 'finale_celebrate') {
      const w = Math.sin(tGlobal * 8.6) * 18;
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-135 + w).toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(135 - w).toFixed(1)})\`);
    } else if (layout === 'split_left') {
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-108 + Math.sin(tGlobal * 6) * 10).toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(18 + Math.sin(tGlobal * 3) * 8).toFixed(1)})\`);
    } else if (layout === 'split_right') {
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(108 + Math.sin(tGlobal * 6) * 10).toFixed(1)})\`);
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-18 + Math.sin(tGlobal * 3) * 8).toFixed(1)})\`);
    } else {
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-128 + Math.sin(tGlobal * 8.2) * 18).toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(Math.sin(tGlobal * 3.5) * 10).toFixed(1)})\`);
    }

    // Confetti shower on hook & finale beats!
    const cl = $('confettiLayer');
    if (layout === 'finale_celebrate' || layout === 'center_hero') {
      const cols = [TH.accent, TH.accent2, '#facc15', '#34d399', '#e879f9'];
      let ch = '';
      for (let i = 0; i < 20; i++) {
        const x = ((i * 83 + Math.sin(tGlobal * 2 + i) * 45) % 1040) + 20;
        const y = ((tGlobal * (170 + (i % 5) * 35) + i * 110) % 1480) + 80;
        const rot = (tGlobal * 180 + i * 40) % 360;
        ch += \`<div class="confetti" style="left:\${x.toFixed(0)}px;top:\${y.toFixed(0)}px;width:12px;height:18px;background:\${cols[i%5]};transform:rotate(\${rot.toFixed(0)}deg);opacity:0.82;"></div>\`;
      }
      cl.innerHTML = ch;
    } else {
      cl.innerHTML = '';
    }
  };
  </script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, totalDur, renderFps = 20, outFps = 30 } = cfg;
const totalFrames = Math.max(1, Math.round(totalDur * renderFps));
const workers = Math.max(1, Math.min(3, cfg.workers || (totalFrames > 360 ? 3 : 1)));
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
  if (code !== 0) { console.error(`[short shard ${idx}]`, ffErr); process.exit(code || 1); }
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
    const sp = path.join(outDir, `short_shard_${w}.mp4`);
    shardPaths.push(sp);
    tasks.push(renderShard(w, s, e, sp));
  }
  await Promise.all(tasks);
  const listPath = path.join(outDir, 'short_shards.txt');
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
console.log(JSON.stringify({ ok: true, width: 1080, height: 1920, frames: totalFrames, totalDur, workers, format: cfg.format || 'countdown_list', beats: (cfg.beats || []).length, engine: 'otto_shorts_v3_formats', outputVideoPath }));
