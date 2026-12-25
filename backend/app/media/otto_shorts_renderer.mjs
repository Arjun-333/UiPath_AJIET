import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Vertical Otto Shorts / Reels Renderer (9:16 • 1080x1920)
 * - Built specifically for YouTube Shorts & Instagram Reels (NOT long-form 16:9!)
 * - ONLY Otto on screen explaining catchy, hook-first topics
 * - Expressive animated SVG Otto: talking mouth sync, blinking/happy/wow eyes,
 *   waving/pointing arms, bounce, head tilt & pose changes per beat
 * - Strict Shorts/Reels safe zones (keeps top bar, right buttons & bottom caption rail clear)
 * - Crisp Lucide-style inline SVG icons (zero emojis), bold kinetic typography, zero debug pills
 */

const THEMES = {
  electric_orange: {
    bg: 'radial-gradient(circle at 50% 18%, #1f172a 0%, #0f0d1a 55%, #07060d 100%)',
    orb1: 'rgba(250, 90, 30, 0.34)', orb2: 'rgba(56, 189, 248, 0.24)',
    card: 'rgba(24, 21, 38, 0.90)', cardBorder: '#fa5a1e',
    ink: '#f8fafc', sub: '#cbd5e1', accent: '#fa5a1e', accent2: '#38bdf8',
    pillBg: 'rgba(250, 90, 30, 0.18)', pillText: '#fdba74',
    grid: 'rgba(255,255,255,0.04)',
  },
  cyber_teal: {
    bg: 'radial-gradient(circle at 50% 16%, #0d3b46 0%, #061c24 58%, #030e13 100%)',
    orb1: 'rgba(20, 184, 166, 0.35)', orb2: 'rgba(245, 158, 11, 0.24)',
    card: 'rgba(8, 34, 43, 0.90)', cardBorder: '#2dd4bf',
    ink: '#ecfeff', sub: '#99f6e4', accent: '#14b8a6', accent2: '#f59e0b',
    pillBg: 'rgba(20, 184, 166, 0.20)', pillText: '#5eead4',
    grid: 'rgba(255,255,255,0.04)',
  },
  midnight_violet: {
    bg: 'radial-gradient(circle at 50% 18%, #2e1065 0%, #140f2d 58%, #090714 100%)',
    orb1: 'rgba(139, 92, 246, 0.38)', orb2: 'rgba(251, 191, 36, 0.24)',
    card: 'rgba(26, 20, 52, 0.90)', cardBorder: '#a78bfa',
    ink: '#f8fafc', sub: '#ddd6fe', accent: '#8b5cf6', accent2: '#fbbf24',
    pillBg: 'rgba(139, 92, 246, 0.22)', pillText: '#ddd6fe',
    grid: 'rgba(255,255,255,0.04)',
  },
  clean_pop: {
    bg: 'radial-gradient(circle at 50% 18%, #ffffff 0%, #eaf4ff 55%, #dbeafe 100%)',
    orb1: 'rgba(56, 189, 248, 0.30)', orb2: 'rgba(250, 90, 30, 0.22)',
    card: 'rgba(255, 255, 255, 0.94)', cardBorder: '#0284c7',
    ink: '#0f172a', sub: '#334155', accent: '#0284c7', accent2: '#fa5a1e',
    pillBg: 'rgba(2, 132, 199, 0.12)', pillText: '#0369a1',
    grid: 'rgba(15,23,42,0.045)',
  },
  solar_amber: {
    bg: 'radial-gradient(circle at 50% 16%, #2b1d07 0%, #171005 58%, #0b0803 100%)',
    orb1: 'rgba(245, 158, 11, 0.34)', orb2: 'rgba(250, 90, 30, 0.25)',
    card: 'rgba(36, 24, 9, 0.90)', cardBorder: '#fbbf24',
    ink: '#fffbeb', sub: '#fde68a', accent: '#f59e0b', accent2: '#fa5a1e',
    pillBg: 'rgba(245, 158, 11, 0.20)', pillText: '#fde68a',
    grid: 'rgba(255,255,255,0.04)',
  },
};

const ico = (name, size = 30, color = 'currentColor') => {
  const p = {
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/>',
    spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" stroke-linejoin="round"/>',
    arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">${p[name] || p.spark}</svg>`;
};

function ottoHeroSvg() {
  return `<svg id="otto" viewBox="0 0 360 440" width="520" height="635" style="overflow:visible;filter:drop-shadow(0 30px 50px rgba(0,0,0,0.38));">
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

    <!-- Legs -->
    <g id="legL"><rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/></g>
    <g id="legR"><rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/></g>

    <!-- Screen-left arm -->
    <g id="armL" transform="translate(96,240)">
      <ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/>
      <g id="forearmL" transform="translate(-16,18)">
        <rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/>
        <circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
      </g>
    </g>

    <!-- Screen-right arm (expressive wave / point) -->
    <g id="armR" transform="translate(264,240)">
      <ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/>
      <g id="forearmR" transform="translate(16,18)">
        <rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/>
        <circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/>
        <ellipse cx="16" cy="66" rx="6" ry="11" fill="url(#ws)" stroke="#d5e1f0" stroke-width="1.5" transform="rotate(28 16 66)"/>
      </g>
    </g>

    <!-- Torso -->
    <g id="torso">
      <path d="M104 226 C104 206, 256 206, 256 226 L248 338 C246 356, 114 356, 112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M128 214 L232 214 L216 334 C214 344, 146 344, 144 334 Z" fill="url(#os)"/>
      <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
      <text x="180" y="286" text-anchor="middle" font-family="Ubuntu, Liberation Sans, sans-serif" font-weight="800" font-size="30" fill="#fff">Ui</text>
      <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    </g>

    <!-- Head -->
    <g id="head" transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#os)"/>
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#vg)" stroke="#334155" stroke-width="2"/>
      <path d="M-48 -28 Q0 -36 48 -28" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>

      <!-- Eye expression groups -->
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

      <!-- Animated talking mouth (cute smiling pill) -->
      <rect id="mouth" x="-18" y="48" width="36" height="12" rx="14" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const th = THEMES[cfg.theme] || THEMES.electric_orange;
  const payload = JSON.stringify({
    hook: cfg.hook || '',
    handle: cfg.handle || '@UiPathCommunityAJIET',
    th,
    beats: cfg.beats || [],
    iconSvgs: {
      zap: ico('zap', 34, th.accent),
      clock: ico('clock', 34, th.accent),
      check: ico('check', 34, th.accent2),
      alert: ico('alert', 34, th.accent),
      file: ico('file', 34, th.accent),
      bot: ico('bot', 34, th.accent),
      spark: ico('spark', 34, th.accent2),
      shield: ico('shield', 34, th.accent),
    },
  });

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1080px; height: 1920px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: ${th.bg}; color: ${th.ink}; position: relative;
  }
  .orb { position: absolute; border-radius: 50%; filter: blur(18px); pointer-events: none; }
  .grid { position: absolute; inset: 0; background-image: linear-gradient(${th.grid} 1px, transparent 1px), linear-gradient(90deg, ${th.grid} 1px, transparent 1px); background-size: 64px 64px; pointer-events: none; }
  .top-progress { position: absolute; top: 0; left: 0; height: 10px; width: 0%; background: linear-gradient(90deg, ${th.accent}, ${th.accent2}); z-index: 80; }
  .brand-pill {
    position: absolute; top: 76px; left: 50%; transform: translateX(-50%);
    display: inline-flex; align-items: center; gap: 12px;
    padding: 12px 28px; border-radius: 999px;
    background: ${th.pillBg}; border: 2px solid ${th.accent};
    color: ${th.pillText}; font-size: 24px; font-weight: 800; letter-spacing: 0.4px; z-index: 40;
  }
  .brand-dot { width: 12px; height: 12px; border-radius: 50%; background: ${th.accent}; }
  .stage-card {
    position: absolute; left: 64px; right: 64px; top: 196px; min-height: 460px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; gap: 22px; z-index: 30;
  }
  .callout-card {
    width: 100%; background: ${th.card}; border: 3px solid ${th.cardBorder};
    border-radius: 34px; padding: 38px 40px;
    box-shadow: 0 26px 60px rgba(0,0,0,0.34);
    display: flex; flex-direction: column; align-items: center; gap: 18px;
  }
  .kicker {
    display: inline-flex; align-items: center; gap: 12px;
    padding: 9px 22px; border-radius: 999px;
    background: ${th.pillBg}; color: ${th.pillText};
    font-size: 22px; font-weight: 900; letter-spacing: 1.4px; text-transform: uppercase;
  }
  .hook-title {
    font-size: 66px; font-weight: 900; line-height: 1.06; letter-spacing: -1px;
    color: ${th.ink}; max-width: 920px;
  }
  .sub-line {
    font-size: 32px; font-weight: 700; line-height: 1.32; color: ${th.sub}; max-width: 840px;
  }
  .stat-pill {
    display: inline-flex; align-items: center; gap: 12px;
    padding: 14px 30px; border-radius: 20px;
    background: linear-gradient(90deg, ${th.accent}, ${th.accent2});
    color: #fff; font-size: 30px; font-weight: 900;
    box-shadow: 0 14px 30px rgba(0,0,0,0.28);
  }
  .otto-stage {
    position: absolute; left: 50%; top: 775px; transform: translateX(-50%);
    display: flex; flex-direction: column; align-items: center; z-index: 25;
  }
  .otto-shadow {
    width: 340px; height: 42px; border-radius: 50%;
    background: radial-gradient(ellipse, rgba(0,0,0,0.42), transparent 72%);
    margin-top: -28px;
  }
  .sparkle { position: absolute; border-radius: 50%; z-index: 20; pointer-events: none; }
  </style></head><body>
    <div class="orb" id="orb1" style="width:760px;height:760px;left:-180px;top:60px;background:radial-gradient(circle, ${th.orb1}, transparent 70%);"></div>
    <div class="orb" id="orb2" style="width:680px;height:680px;right:-160px;bottom:220px;background:radial-gradient(circle, ${th.orb2}, transparent 70%);"></div>
    <div class="grid" id="gridBg"></div>
    <div class="top-progress" id="prog"></div>
    <div class="brand-pill"><span class="brand-dot"></span>${cfg.handle || '@UiPathCommunityAJIET'}</div>
    <div class="stage-card" id="stageCard"></div>
    <div class="otto-stage" id="ottoStage">
      <div id="ottoWrap">${ottoHeroSvg()}</div>
      <div class="otto-shadow" id="ottoShadow"></div>
    </div>
    <div id="sparkles"></div>

  <script>
  const DATA = ${payload};
  const BEATS = DATA.beats;
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  let lastBeat = -1;

  function renderBeat(b) {
    const iconHtml = DATA.iconSvgs[b.icon] || DATA.iconSvgs.spark;
    const kicker = b.kicker ? \`<div class="kicker">\${iconHtml}<span>\${esc(b.kicker)}</span></div>\` : '';
    const stat = b.stat ? \`<div class="stat-pill" id="statPop">\${esc(b.stat)}</div>\` : '';
    const sub = b.sub ? \`<div class="sub-line">\${esc(b.sub)}</div>\` : '';
    return \`<div class="callout-card" id="cardPop">
      \${kicker}
      <div class="hook-title">\${esc(b.headline || '')}</div>
      \${sub}
      \${stat}
    </div>\`;
  }

  function setEyes(mode) {
    $('eyesHappy').style.display = mode === 'happy' ? 'inline' : 'none';
    $('eyesOpen').style.display = mode === 'open' ? 'inline' : 'none';
    $('eyesWow').style.display = mode === 'wow' ? 'inline' : 'none';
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
    const gp = clamp(tGlobal / Math.max(0.01, totalDur));

    $('prog').style.width = (gp * 100).toFixed(2) + '%';
    $('gridBg').style.transform = \`translate(\${((tGlobal * 10) % 64).toFixed(1)}px, \${((tGlobal * 14) % 64).toFixed(1)}px)\`;
    $('orb1').style.transform = \`translate(\${(Math.sin(tGlobal * 0.7) * 40).toFixed(1)}px, \${(Math.cos(tGlobal * 0.6) * 35).toFixed(1)}px)\`;
    $('orb2').style.transform = \`translate(\${(Math.cos(tGlobal * 0.8) * 36).toFixed(1)}px, \${(Math.sin(tGlobal * 0.5) * 45).toFixed(1)}px)\`;

    if (bi !== lastBeat) {
      lastBeat = bi;
      $('stageCard').innerHTML = renderBeat(b);
    }

    // Punchy card pop-in on every beat
    const cp = easeOutBack(clamp(tBeat / 0.36));
    const card = $('cardPop');
    if (card) {
      card.style.opacity = clamp(tBeat / 0.16).toFixed(3);
      card.style.transform = \`translateY(\${((1 - easeOutCubic(tBeat / 0.28)) * 34).toFixed(1)}px) scale(\${(0.88 + cp * 0.12).toFixed(4)})\`;
    }
    const sp = $('statPop');
    if (sp) {
      const sPop = easeOutBack(clamp((tBeat - 0.28) / 0.36));
      sp.style.opacity = clamp((tBeat - 0.25) / 0.18).toFixed(3);
      sp.style.transform = \`scale(\${(0.75 + sPop * 0.25).toFixed(4)})\`;
    }

    // ONLY Otto centerpiece performance (talking bounce, blinking, pose shift)
    const pose = b.pose || 'wave';
    const sideShift = (bi % 2 === 0 ? -1 : 1) * 18 * Math.sin(u * Math.PI);
    const bounceY = Math.abs(Math.sin(tGlobal * 4.2)) * -18;
    const scalePop = 0.96 + easeOutCubic(clamp(tBeat / 0.25)) * 0.04;
    $('ottoWrap').style.transform = \`translate(\${sideShift.toFixed(1)}px, \${bounceY.toFixed(1)}px) scale(\${scalePop.toFixed(4)})\`;
    $('ottoShadow').style.transform = \`scaleX(\${(1 + bounceY / 180).toFixed(3)})\`;

    // Head tilt + eye blink / pose expression
    const blink = (tGlobal % 3.6) > 3.46;
    if (pose === 'wow' && !blink) setEyes('wow');
    else if (pose === 'think' || blink) setEyes('open');
    else setEyes('happy');

    const tilt = Math.sin(tGlobal * 3.1) * (pose === 'excited' ? 7 : 4);
    $('head').setAttribute('transform', \`translate(180,126) rotate(\${tilt.toFixed(1)})\`);

    // Talking mouth sync oscillation while active
    const mouthH = 7 + Math.abs(Math.sin(tGlobal * 14.5)) * 11;
    $('mouth').setAttribute('height', mouthH.toFixed(1));
    $('mouth').setAttribute('y', (54 - mouthH / 2).toFixed(1));

    // Pose-driven arms
    if (pose === 'wave' || pose === 'excited') {
      const wave = -128 + Math.sin(tGlobal * 8.2) * 18;
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${wave.toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(pose === 'excited' ? 120 + Math.sin(tGlobal * 8.2) * 16 : Math.sin(tGlobal * 3.5) * 10).toFixed(1)})\`);
    } else if (pose === 'point') {
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-148 + Math.sin(tGlobal * 5) * 6).toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(12)\`);
    } else {
      $('forearmR').setAttribute('transform', \`translate(16,18) rotate(\${(-96 + Math.sin(tGlobal * 4) * 8).toFixed(1)})\`);
      $('forearmL').setAttribute('transform', \`translate(-16,18) rotate(\${(18 + Math.cos(tGlobal * 4) * 6).toFixed(1)})\`);
    }

    // Subtle celebration sparkles on hook & final CTA beats
    const sl = $('sparkles');
    if (pose === 'excited' || bi === 0 || bi === BEATS.length - 1) {
      let sh = '';
      const cols = [DATA.th.accent, DATA.th.accent2, '#facc15', '#34d399'];
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + tGlobal * 1.1;
        const rx = 340 + Math.sin(tGlobal * 2.8 + i) * 40;
        const ry = 220 + Math.cos(tGlobal * 2.5 + i) * 32;
        const x = 540 + Math.cos(ang) * rx;
        const y = 1040 + Math.sin(ang) * ry;
        const sz = 10 + (i % 3) * 5;
        sh += \`<div class="sparkle" style="left:\${x.toFixed(0)}px;top:\${y.toFixed(0)}px;width:\${sz}px;height:\${sz}px;background:\${cols[i%4]};opacity:0.70;"></div>\`;
      }
      sl.innerHTML = sh;
    } else {
      sl.innerHTML = '';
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
console.log(JSON.stringify({ ok: true, width: 1080, height: 1920, frames: totalFrames, totalDur, workers, beats: (cfg.beats || []).length, engine: 'otto_shorts_v1', outputVideoPath }));
