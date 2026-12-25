import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Universal Cinematic Storytelling Reel Engine (9:16 • 1080x1920 • Native 30 fps)
 * - Consistent Character Bible rendering (exact same face/hair/outfit/accessory whenever a name reappears!)
 * - TRUE WAV RMS audio-amplitude lip-sync per frame (mouth opens on spoken syllables, closes on pauses)
 * - Real Pixar-style 9:16 environments with Ken Burns camera motion, rain/bokeh/coins/panic overlays
 * - Rich story prop cards: hook | ledger_error | alert_row | auto_fix | counter_win | checklist_save | cliffhanger | moral
 */

function dataUrl(p) {
  if (!p || !fs.existsSync(p)) return '';
  return `data:image/jpeg;base64,${fs.readFileSync(p).toString('base64')}`;
}

function charSvg(c, prefix) {
  const isF = c.gender === 'female';
  const skin = c.skin || '#ebb78e';
  const hair = c.hair || '#1e293b';
  const pri = c.outfit_primary || '#0284c7';
  const acc = c.outfit_accent || '#f8fafc';
  const accessory = c.accessory || '';

  const hairBack = isF
    ? `<ellipse cx="0" cy="4" rx="62" ry="64" fill="${hair}"/>`
    : '';
  const headTop = accessory === 'turban_mustache'
    ? `<path d="M-62 -24 C-62 -76,62 -76,62 -24 C62 -6,42 -12,0 -18 C-42 -12,-62 -6,-62 -24 Z" fill="${acc}"/><path d="M-50 -40 Q0 -56 50 -40" fill="none" stroke="#fed7aa" stroke-width="5" stroke-linecap="round" opacity="0.72"/>`
    : (accessory === 'baker_cap'
      ? `<path d="M-50 -36 C-56 -82,56 -82,50 -36 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/><rect x="-46" y="-42" width="92" height="16" rx="6" fill="#f1f5f9"/>`
      : `<path d="M-54 -14 C-56 -64,56 -64,54 -14 C44 -34,-44 -34,-54 -14 Z" fill="${hair}"/>`);
  const specs = (accessory === 'glasses' || accessory === 'round_specs' || accessory === 'reading_specs' || accessory === 'specs')
    ? `<circle cx="-22" cy="8" r="15" fill="none" stroke="#0f172a" stroke-width="3.5"/><circle cx="22" cy="8" r="15" fill="none" stroke="#0f172a" stroke-width="3.5"/><line x1="-7" y1="8" x2="7" y2="8" stroke="#0f172a" stroke-width="3"/>`
    : '';
  const mustache = (accessory === 'turban_mustache' || accessory === 'mustache')
    ? `<path d="M-26 32 Q-11 23 0 32 Q11 23 26 32 Q11 40 0 34 Q-11 40 -26 32 Z" fill="#1e293b"/>`
    : '';
  const apronPanel = (accessory === 'apron' || accessory === 'turban_mustache' || accessory === 'baker_cap')
    ? `<path d="M98 228 L182 228 L188 344 L92 344 Z" fill="${pri}" opacity="0.96"/><rect x="116" y="270" width="48" height="30" rx="8" fill="rgba(255,255,255,0.22)"/>`
    : '';

  return `<svg viewBox="0 0 280 420" width="265" height="398" style="overflow:visible;filter:drop-shadow(0 22px 34px rgba(0,0,0,0.52));">
    <rect x="92" y="346" width="36" height="58" rx="14" fill="#1e293b"/><ellipse cx="110" cy="404" rx="22" ry="11" fill="#7c2d12"/>
    <rect x="152" y="346" width="36" height="58" rx="14" fill="#1e293b"/><ellipse cx="170" cy="404" rx="22" ry="11" fill="#7c2d12"/>
    <g id="${prefix}ArmL" transform="translate(76,222)">
      <rect x="-20" y="0" width="36" height="84" rx="18" fill="${pri}" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      <circle cx="-2" cy="92" r="18" fill="${skin}"/>
    </g>
    <g id="${prefix}ArmR" transform="translate(204,222)">
      <rect x="-16" y="0" width="36" height="84" rx="18" fill="${pri}" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      <circle cx="2" cy="92" r="18" fill="${skin}"/>
    </g>
    <path d="M74 218 C74 196,206 196,206 218 L198 352 C196 364,84 364,82 352 Z" fill="${apronPanel ? acc : pri}" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
    ${apronPanel}
    <rect x="122" y="176" width="36" height="28" rx="10" fill="${skin}"/>
    <g id="${prefix}Head" transform="translate(140,118)">
      ${hairBack}
      <circle cx="-54" cy="10" r="13" fill="${skin}"/><circle cx="54" cy="10" r="13" fill="${skin}"/>
      <rect x="-54" y="-44" width="108" height="114" rx="50" fill="${skin}" stroke="rgba(0,0,0,0.16)" stroke-width="1.5"/>
      ${headTop}
      <line id="${prefix}BrowL" x1="-34" y1="-10" x2="-12" y2="-12" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
      <line id="${prefix}BrowR" x1="12" y1="-12" x2="34" y2="-10" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
      <g id="${prefix}Eyes">
        <ellipse cx="-22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="-19" cy="4" r="3" fill="#fff"/>
        <ellipse cx="22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="25" cy="4" r="3" fill="#fff"/>
      </g>
      ${specs}
      <path id="${prefix}Sweat" d="M44 -14 C44 -14,56 4,44 12 C32 4,44 -14,44 -14 Z" fill="#38bdf8" opacity="0"/>
      <ellipse cx="0" cy="22" rx="7" ry="6" fill="rgba(0,0,0,0.12)"/>
      ${mustache}
      <ellipse id="${prefix}Mouth" cx="0" cy="44" rx="13" ry="3.5" fill="#7f1d1d"/>
    </g>
    <rect x="86" y="318" width="108" height="28" rx="14" fill="rgba(15,23,42,0.82)"/>
    <text x="140" y="338" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="17" fill="#fff">${c.name}</text>
  </svg>`;
}

function ottoSvg() {
  return `<svg viewBox="0 0 360 440" width="250" height="306" style="overflow:visible;filter:drop-shadow(0 22px 34px rgba(0,0,0,0.52));">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="65%" stop-color="#eef4fb"/><stop offset="100%" stop-color="#cbd8e8"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8a4c"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#c93808"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="100%" stop-color="#05080f"/></linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    </defs>
    <rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)"/>
    <g transform="translate(96,240)"><ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)"/><g id="oArmL" transform="translate(-16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <g transform="translate(264,240)"><ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)"/><g id="oArmR" transform="translate(16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2"/></g></g>
    <path d="M104 226 C104 206,256 206,256 226 L248 338 C246 356,114 356,112 338 Z" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
    <path d="M128 214 L232 214 L216 334 C214 344,146 344,144 334 Z" fill="url(#os)"/>
    <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
    <text x="180" y="286" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="30" fill="#fff">Ui</text>
    <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    <g id="oHead" transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#os)"/><ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#os)"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#d5e1f0" stroke-width="2.5"/>
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#os)"/>
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#vg)" stroke="#334155" stroke-width="2"/>
      <path d="M-48 -28 Q0 -36 48 -28" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>
      <g id="oHappy"><path d="M-42 6 Q-24 -22 -6 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/><path d="M6 6 Q24 -22 42 6" fill="none" stroke="url(#eg)" stroke-width="11" stroke-linecap="round"/></g>
      <g id="oOpen" style="display:none;"><rect x="-40" y="-18" width="26" height="32" rx="12" fill="url(#eg)"/><rect x="14" y="-18" width="26" height="32" rx="12" fill="url(#eg)"/><circle cx="-22" cy="-10" r="5" fill="#fff"/><circle cx="32" cy="-10" r="5" fill="#fff"/></g>
      <ellipse id="oMouth" cx="0" cy="52" rx="16" ry="3.5" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const imgs = {};
  (cfg.scenes || []).forEach(s => { if (s.envPath && !imgs[s.envPath]) imgs[s.envPath] = dataUrl(s.envPath); });
  const c0 = cfg.characters?.[0] || { name: 'Kiran', gender: 'male', outfit_primary: '#b45309', outfit_accent: '#fde68a', accessory: 'apron' };
  const c1 = cfg.characters?.[1] || null;
  const payload = JSON.stringify({
    scenes: cfg.scenes || [], imgs, totalDur: cfg.totalDur,
    mouthEnv: cfg.mouthEnv || [], renderFps: cfg.renderFps || 30,
    badge: cfg.badge || 'REAL STORY',
    hasSecond: Boolean(c1),
  });

  const coinSvg = `<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fbbf24" stroke="#b45309" stroke-width="3"/><text x="20" y="26" text-anchor="middle" font-family="Ubuntu" font-weight="900" font-size="16" fill="#78350f">Rs</text></svg>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: #09080c; color: #f8fafc; position: relative; }
  #bgWrap { position: absolute; inset: -6%; width: 112%; height: 112%; z-index: 0; overflow: hidden; }
  #bgImg { width: 100%; height: 100%; object-fit: cover; }
  #vignette { position: absolute; inset: 0; z-index: 2; background: linear-gradient(180deg, rgba(10,8,18,0.62) 0%, rgba(10,8,18,0.16) 38%, rgba(10,8,18,0.38) 66%, rgba(8,8,14,0.92) 100%); }
  #moodTint { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0; }
  #rainLayer, #bokehLayer, #coinLayer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  #rainLayer, #bokehLayer { z-index: 6; } #coinLayer { z-index: 44; }
  .rain-drop { position: absolute; width: 2px; height: 54px; background: linear-gradient(180deg, transparent, rgba(186,230,253,0.45)); }
  .bokeh { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,214,130,0.60), transparent 70%); }
  .coin { position: absolute; }
  #flash { position: absolute; inset: 0; background: #fff8e7; opacity: 0; pointer-events: none; z-index: 90; }
  .top-prog { position: absolute; top: 0; left: 0; height: 9px; width: 0%; background: linear-gradient(90deg, #fa5a1e, #fbbf24); z-index: 95; }
  .topbar { position: absolute; top: 56px; left: 50px; right: 50px; display: flex; justify-content: space-between; align-items: center; z-index: 70; }
  .badge { padding: 10px 22px; border-radius: 999px; background: rgba(250,90,30,0.94); color: #fff; font-size: 20px; font-weight: 900; letter-spacing: 1.5px; box-shadow: 0 10px 24px rgba(0,0,0,0.4); }
  .handle { padding: 10px 22px; border-radius: 999px; background: rgba(15,23,42,0.74); border: 1.5px solid rgba(255,255,255,0.24); font-size: 20px; font-weight: 800; color: #f8fafc; }
  #cardSlot { position: absolute; left: 54px; right: 54px; top: 210px; z-index: 40; display: flex; flex-direction: column; align-items: center; }

  .sc-card { width: 100%; border-radius: 28px; padding: 32px 34px; box-shadow: 0 28px 64px rgba(0,0,0,0.58); position: relative; }
  .sc-dark { background: rgba(11,16,28,0.88); border: 3px solid #38bdf8; }
  .sc-hook { background: rgba(14,10,8,0.84); border: 3px solid #fbbf24; text-align: center; }
  .sc-note { background: #fef9c3; color: #1e293b; border: 4px solid #ca8a04; font-family: 'Ubuntu Mono', monospace; }
  .sc-alert { background: rgba(34,12,18,0.92); border: 3px solid #ef4444; }
  .sc-win { background: rgba(6,42,30,0.90); border: 3.5px solid #34d399; text-align: center; }
  .sc-cliff { background: rgba(12,14,28,0.90); border: 3px solid #fbbf24; text-align: center; }
  .kicker { font-size: 19px; font-weight: 900; letter-spacing: 1.8px; text-transform: uppercase; margin-bottom: 12px; }
  .title-big { font-size: 56px; font-weight: 900; line-height: 1.07; }
  .line-row { font-size: 29px; font-weight: 800; padding: 14px 18px; border-radius: 14px; background: rgba(148,163,184,0.14); margin-top: 12px; display: flex; justify-content: space-between; gap: 12px; }
  .stamp { position: absolute; right: 20px; top: 14px; padding: 6px 18px; border: 4px solid #dc2626; border-radius: 12px; color: #dc2626; font-size: 24px; font-weight: 900; transform: rotate(-6deg); background: rgba(254,226,226,0.96); }

  #c0Dock { position: absolute; left: 52px; top: 1125px; z-index: 48; pointer-events: none; }
  #c1Dock { position: absolute; left: 390px; top: 1135px; z-index: 47; pointer-events: none; }
  #ottoDock { position: absolute; left: 745px; top: 1190px; z-index: 50; pointer-events: none; }
  </style></head><body>
    <div id="bgWrap"><img id="bgImg" src="" alt="" /></div>
    <div id="vignette"></div>
    <div id="moodTint"></div>
    <div id="rainLayer"></div>
    <div id="bokehLayer"></div>
    <div class="top-prog" id="prog"></div>
    <div class="topbar">
      <div class="badge" id="topBadge">${cfg.badge || 'REAL STORY'}</div>
      <div class="handle">@UiPathCommunityAJIET</div>
    </div>
    <div id="cardSlot"></div>
    <div id="coinLayer">${Array.from({length: 12}, (_, i) => `<div class="coin" id="cn_${i}" style="left:${(i * 86) % 980 + 30}px;top:-60px;">${coinSvg}</div>`).join('')}</div>
    <div id="c0Dock">${charSvg(c0, 'a')}</div>
    ${c1 ? `<div id="c1Dock">${charSvg(c1, 'b')}</div>` : ''}
    <div id="ottoDock">${ottoSvg()}</div>
    <div id="flash"></div>

  <script>
  const DATA = ${payload};
  const SC = DATA.scenes;
  const MENV = DATA.mouthEnv;
  const FPS = DATA.renderFps || 30;
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };
  const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  $('rainLayer').innerHTML = Array.from({length: 24}, (_, i) => \`<div class="rain-drop" id="rd_\${i}" style="left:\${(i*47)%1080}px;top:\${(i*97)%1920}px;"></div>\`).join('');
  $('bokehLayer').innerHTML = Array.from({length: 15}, (_, i) => {
    const s = 14 + (i % 4) * 14;
    return \`<div class="bokeh" id="bk_\${i}" style="width:\${s}px;height:\${s}px;left:\${(i*73)%1020}px;top:\${(i*129)%1750}px;"></div>\`;
  }).join('');

  function renderCard(s) {
    const lines = (s.lines || []).map(l => {
      if (typeof l === 'string') return \`<div class="line-row"><span>\${esc(l)}</span></div>\`;
      return \`<div class="line-row"><span>\${esc(l[0])}</span><span style="color:\${esc(l[2] || '#34d399')};">\${esc(l[1])}</span></div>\`;
    }).join('');
    if (s.cardType === 'hook') {
      return \`<div class="sc-card sc-hook"><div class="kicker" style="color:#fbbf24;">\${esc(s.kicker)}</div><div class="title-big">\${esc(s.headline)}</div><div style="font-size:28px;font-weight:700;color:#fde68a;margin-top:14px;">\${esc(s.sub||'')}</div></div>\`;
    }
    if (s.cardType === 'ledger_error') {
      const errLines = (s.lines || []).map(l => typeof l === 'string'
        ? \`<div class="line-row" style="background:rgba(180,83,9,0.10);"><span>\${esc(l)}</span></div>\`
        : \`<div class="line-row" style="background:rgba(180,83,9,0.10);"><span>\${esc(l[0])}</span><span style="color:#dc2626;">\${esc(l[1])}</span></div>\`
      ).join('');
      return \`<div class="sc-card sc-note"><div class="kicker" style="color:#b45309;">\${esc(s.kicker)}</div>\${errLines}<div class="stamp" id="stPop">\${esc(s.stamp || 'ERROR!')}</div></div>\`;
    }
    if (s.cardType === 'alert_row') {
      return \`<div class="sc-card sc-alert"><div class="kicker" style="color:#f87171;">\${esc(s.kicker)}</div><div class="title-big" style="font-size:48px;color:#fecaca;">\${esc(s.headline)}</div>\${lines}<div class="stamp" id="stPop">\${esc(s.stamp || 'CRASH!')}</div></div>\`;
    }
    if (s.cardType === 'counter_win') {
      return \`<div class="sc-card sc-win"><div class="kicker" style="color:#6ee7b7;">\${esc(s.kicker)}</div><div id="winNum" style="font-family:'Ubuntu Mono',monospace;font-size:96px;font-weight:900;color:#34d399;line-height:1.1;margin:8px 0;">\${esc(s.prefix||'')}0\${esc(s.suffix||'')}</div><div style="font-size:28px;font-weight:800;color:#ecfdf5;">\${esc(s.sub||'')}</div></div>\`;
    }
    if (s.cardType === 'cliffhanger' || s.cardType === 'moral') {
      return \`<div class="sc-card sc-cliff"><div style="display:inline-block;padding:8px 22px;border-radius:999px;background:#fbbf24;color:#1c1003;font-size:19px;font-weight:900;letter-spacing:1.6px;margin-bottom:16px;">\${esc(s.kicker)}</div><div class="title-big">\${esc(s.headline)}</div><div style="font-size:28px;font-weight:700;color:#cbd5e1;margin-top:14px;">\${esc(s.sub||'')}</div></div>\`;
    }
    return \`<div class="sc-card sc-dark"><div class="kicker" style="color:#38bdf8;">\${esc(s.kicker)}</div><div class="title-big" style="font-size:46px;">\${esc(s.headline||'')}</div>\${lines}</div>\`;
  }

  let lastSi = -1, lastEnv = '';

  window.setFrame = (t, totalDur) => {
    const fi = Math.min(MENV.length - 1, Math.max(0, Math.round(t * FPS)));
    const amp = MENV.length ? (MENV[fi] || 0) : 0;

    $('prog').style.width = (clamp(t / Math.max(0.01, totalDur)) * 100).toFixed(2) + '%';
    let si = SC.length - 1;
    for (let i = 0; i < SC.length; i++) { if (t <= SC[i].end) { si = i; break; } }
    const s = SC[si];
    const lt = Math.max(0, t - s.start);
    const dur = Math.max(0.3, s.end - s.start);
    const u = clamp(lt / dur);

    if (si !== lastSi) {
      lastSi = si;
      $('cardSlot').innerHTML = renderCard(s);
      if (s.envPath !== lastEnv) { lastEnv = s.envPath; $('bgImg').src = DATA.imgs[s.envPath] || ''; }
      $('topBadge').textContent = s.topBadge || DATA.badge;
    }

    // Smooth native 30fps Ken Burns camera motion
    const z = 1.0 + u * 0.08 + (si % 2) * 0.02;
    const px = (si % 2 === 0 ? -1 : 1) * (u * 24 - 12);
    $('bgImg').style.transform = \`scale(\${z.toFixed(4)}) translate(\${px.toFixed(1)}px, 0px)\`;
    $('flash').style.opacity = (s.flash && lt < 0.22) ? ((1 - lt / 0.22) * 0.48).toFixed(3) : '0';

    // Atmosphere overlays
    const fx = s.fx || 'bokeh';
    $('rainLayer').style.opacity = fx === 'rain' ? '1' : '0';
    if (fx === 'rain') {
      for (let i = 0; i < 24; i++) $('rd_' + i).style.top = (((t * (720 + (i%5)*140) + i*113) % 2000) - 80).toFixed(0) + 'px';
    }
    for (let i = 0; i < 15; i++) {
      const el = $('bk_' + i);
      el.style.opacity = fx === 'rain' ? '0' : (0.28 + Math.sin(t * 2 + i) * 0.20).toFixed(2);
      if (fx !== 'rain') el.style.top = (1860 - ((t * (28 + (i%4)*14) + i*120) % 1920)).toFixed(0) + 'px';
    }
    $('moodTint').style.background = 'radial-gradient(circle, transparent 42%, rgba(239,68,68,0.40) 100%)';
    $('moodTint').style.opacity = fx === 'panic' ? (0.45 + Math.sin(t * 7) * 0.25).toFixed(2) : '0';
    for (let i = 0; i < 12; i++) {
      const el = $('cn_' + i);
      if (fx === 'coins') {
        el.style.top = (((t * (380 + (i%4)*90) + i*165) % 2050) - 80).toFixed(0) + 'px';
        el.style.opacity = '0.92';
        el.style.transform = \`rotate(\${((t*(140+i*12))%360).toFixed(0)}deg)\`;
      } else el.style.opacity = '0';
    }

    // Animated counter win
    const wn = $('winNum');
    if (wn && s.targetNum != null) {
      const v = Math.round(easeOutCubic(clamp(u / 0.72)) * Number(s.targetNum));
      wn.textContent = (s.prefix || '') + v.toLocaleString('en-IN') + (s.suffix || '');
    }
    const st = $('stPop');
    if (st) {
      const sp = easeOutBack(clamp((lt - 0.38) / 0.24));
      st.style.opacity = clamp((lt - 0.35) / 0.12).toFixed(2);
      st.style.transform = \`rotate(-10deg) scale(\${(1.5 - 0.5*sp).toFixed(3)})\`;
    }
    const cs = $('cardSlot');
    const cp = easeOutBack(clamp(lt / 0.34));
    cs.style.transform = \`translateY(\${((1 - easeOutCubic(lt / 0.28)) * 32).toFixed(1)}px) scale(\${(0.92 + cp * 0.08).toFixed(4)})\`;

    // TRUE WAV Lip-Sync + Expressive Brows/Blink/Arms for Cast + Otto
    const blink = (t % 3.8) > 3.66;
    const breath = Math.sin(t * 2.8) * 3.5;
    const spk = s.speaker || 'a';
    const stressed = Boolean(s.stressed);
    const cheer = Boolean(s.cheer);

    const applyChar = (p, talking, xBase) => {
      const m = $(p + 'Mouth');
      if (!m) return;
      m.setAttribute('ry', (talking ? (3 + amp * 13) : 3.2).toFixed(1));
      $(p + 'BrowL').setAttribute('y1', stressed ? '-16' : '-10');
      $(p + 'BrowL').setAttribute('y2', stressed ? '-4' : '-12');
      $(p + 'BrowR').setAttribute('y1', stressed ? '-4' : '-12');
      $(p + 'BrowR').setAttribute('y2', stressed ? '-16' : '-10');
      $(p + 'Sweat').style.opacity = stressed ? (0.65 + Math.sin(t * 8) * 0.3).toFixed(2) : '0';
      $(p + 'Eyes').style.transform = blink ? 'scaleY(0.15)' : 'scaleY(1)';
      $(p + 'Eyes').style.transformOrigin = '0px 8px';
      const nod = talking && amp > 0.08 ? amp * 4 : 0;
      $(p + 'Head').setAttribute('transform', \`translate(140,\${(118 + nod).toFixed(1)}) rotate(\${(Math.sin(t * 2.1) * (stressed ? 5 : 3)).toFixed(1)})\`);
      const w = Math.sin(t * 7.5) * 16;
      if (cheer) {
        $(p + 'ArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-132 + w).toFixed(1) + ')');
        $(p + 'ArmL').setAttribute('transform', 'translate(76,222) rotate(' + (132 - w).toFixed(1) + ')');
      } else if (stressed) {
        $(p + 'ArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-125 + Math.sin(t * 7) * 8).toFixed(1) + ')');
        $(p + 'ArmL').setAttribute('transform', 'translate(76,222) rotate(12)');
      } else if (talking) {
        $(p + 'ArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-112 + w * 0.7).toFixed(1) + ')');
        $(p + 'ArmL').setAttribute('transform', 'translate(76,222) rotate(14)');
      } else {
        $(p + 'ArmR').setAttribute('transform', 'translate(204,222) rotate(-14)');
        $(p + 'ArmL').setAttribute('transform', 'translate(76,222) rotate(14)');
      }
      $(xBase + 'Dock').style.top = (1125 + breath).toFixed(1) + 'px';
    };

    applyChar('a', spk === 'a', 'c0');
    if (DATA.hasSecond) applyChar('b', spk === 'b', 'c1');

    $('oMouth').setAttribute('ry', (spk === 'otto' ? (3 + amp * 11) : 3.2).toFixed(1));
    $('oHappy').style.display = (!stressed && !blink) ? 'inline' : 'none';
    $('oOpen').style.display = (stressed || blink) ? 'inline' : 'none';
    $('oHead').setAttribute('transform', \`translate(180,\${(126 + (spk === 'otto' ? amp * 4 : 0)).toFixed(1)}) rotate(\${(Math.sin(t * 2.4) * 3.5).toFixed(1)})\`);
    const ow = Math.sin(t * 8) * 16;
    if (cheer) {
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(' + (128 - ow).toFixed(1) + ')');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(' + (-128 + ow).toFixed(1) + ')');
    } else if (spk === 'otto') {
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(' + (124 + ow * 0.5).toFixed(1) + ')');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(-16)');
    } else {
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(16)');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(-16)');
    }
    $('ottoDock').style.top = (1190 + breath).toFixed(1) + 'px';
  };
  </script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, totalDur, renderFps = 30, outFps = 30 } = cfg;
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
  if (code !== 0) { console.error(`[univ shard ${idx}]`, ffErr); process.exit(code || 1); }
}

const shardSize = Math.ceil(totalFrames / workers);
const shardPaths = [];
const tasks = [];
for (let w = 0; w < workers; w++) {
  const s = w * shardSize;
  const e = Math.min(totalFrames, s + shardSize);
  if (s >= e) continue;
  const sp = path.join(outDir, `u_shard_${w}.mp4`);
  shardPaths.push(sp);
  tasks.push(renderShard(w, s, e, sp));
}
await Promise.all(tasks);
const listPath = path.join(outDir, 'u_shards.txt');
fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise((r, j) => cat.on('close', c => (c === 0 ? r() : j(new Error('concat failed')))));
for (const sp of shardPaths) fs.rmSync(sp, { force: true });
fs.rmSync(listPath, { force: true });
await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, renderFps, workers, engine: 'reel_story_universal_v1', outputVideoPath }));
