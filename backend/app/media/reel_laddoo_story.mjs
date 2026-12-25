import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Flagship Storytelling Reel — "Why One Laddoo Vendor Doubled His Profit"
 * - Native 30 fps capture (zero 20->30 frame duplication — silky smooth!)
 * - TRUE WAV RMS audio-amplitude lip-sync (mouth opens on spoken syllables, closes on pauses!)
 * - 2 articulated expressive characters grounded inside real Pixar-style Indian street environments:
 *     1) Raju (Laddoo Vendor): turban, mustache, apron, eyebrows (stressed/happy/surprised), blink, arm acting
 *     2) Otto (UiPath bot): expressive eyes, blink, WAV lip-sync, pointing/celebrating arms
 * - Custom story props: torn paper ledger error -> glowing auto-calc tablet -> coin rain & profit roll-up
 */

function dataUrl(p) {
  if (!p || !fs.existsSync(p)) return '';
  return `data:image/jpeg;base64,${fs.readFileSync(p).toString('base64')}`;
}

function vendorSvg() {
  return `<svg id="raju" viewBox="0 0 280 420" width="275" height="412" style="overflow:visible;filter:drop-shadow(0 24px 36px rgba(0,0,0,0.52));">
    <defs>
      <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3be92"/><stop offset="100%" stop-color="#d99464"/></linearGradient>
      <linearGradient id="kurta" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff8ec"/><stop offset="100%" stop-color="#e7d7bd"/></linearGradient>
      <linearGradient id="turban" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#c2410c"/></linearGradient>
      <linearGradient id="apron" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0f766e"/></linearGradient>
    </defs>
    <!-- Legs -->
    <rect x="92" y="346" width="36" height="58" rx="14" fill="#334155"/><ellipse cx="110" cy="404" rx="22" ry="11" fill="#7c2d12"/>
    <rect x="152" y="346" width="36" height="58" rx="14" fill="#334155"/><ellipse cx="170" cy="404" rx="22" ry="11" fill="#7c2d12"/>
    <!-- Left Arm -->
    <g id="vArmL" transform="translate(76,222)">
      <rect x="-20" y="0" width="36" height="84" rx="18" fill="url(#kurta)" stroke="#d6c2a3" stroke-width="2"/>
      <circle cx="-2" cy="92" r="18" fill="url(#skin)"/>
    </g>
    <!-- Right Arm -->
    <g id="vArmR" transform="translate(204,222)">
      <rect x="-16" y="0" width="36" height="84" rx="18" fill="url(#kurta)" stroke="#d6c2a3" stroke-width="2"/>
      <circle cx="2" cy="92" r="18" fill="url(#skin)"/>
    </g>
    <!-- Torso & Apron -->
    <path d="M74 218 C74 196,206 196,206 218 L198 352 C196 364,84 364,82 352 Z" fill="url(#kurta)" stroke="#d6c2a3" stroke-width="2"/>
    <path d="M98 228 L182 228 L188 344 L92 344 Z" fill="url(#apron)" opacity="0.95"/>
    <rect x="116" y="268" width="48" height="32" rx="8" fill="#0d9488" stroke="#99f6e4" stroke-width="1.5"/>
    <!-- Neck -->
    <rect x="122" y="176" width="36" height="28" rx="10" fill="url(#skin)"/>
    <!-- Head -->
    <g id="vHead" transform="translate(140,118)">
      <!-- Ears -->
      <circle cx="-54" cy="10" r="13" fill="url(#skin)"/>
      <circle cx="54" cy="10" r="13" fill="url(#skin)"/>
      <!-- Face -->
      <rect x="-54" y="-44" width="108" height="114" rx="50" fill="url(#skin)" stroke="#c78356" stroke-width="1.5"/>
      <!-- Warm Turban -->
      <path d="M-64 -26 C-64 -76,64 -76,64 -26 C64 -6,42 -12,0 -18 C-42 -12,-64 -6,-64 -26 Z" fill="url(#turban)"/>
      <path d="M-54 -40 Q0 -58 54 -40" fill="none" stroke="#fed7aa" stroke-width="6" stroke-linecap="round" opacity="0.72"/>
      <!-- Expressive Eyebrows -->
      <line id="vBrowL" x1="-34" y1="-8" x2="-12" y2="-10" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
      <line id="vBrowR" x1="12" y1="-10" x2="34" y2="-8" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
      <!-- Eyes -->
      <g id="vEyes">
        <ellipse cx="-22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="-19" cy="4" r="3" fill="#fff"/>
        <ellipse cx="22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="25" cy="4" r="3" fill="#fff"/>
      </g>
      <!-- Sweat drop (visible only when stressed!) -->
      <path id="vSweat" d="M44 -14 C44 -14,56 4,44 12 C32 4,44 -14,44 -14 Z" fill="#38bdf8" opacity="0"/>
      <!-- Nose -->
      <ellipse cx="0" cy="22" rx="7" ry="6" fill="#d48957"/>
      <!-- Friendly Mustache -->
      <path d="M-28 34 Q-12 24 0 34 Q12 24 28 34 Q12 42 0 36 Q-12 42 -28 34 Z" fill="#1e293b"/>
      <!-- WAV Lip-Synced Mouth -->
      <ellipse id="vMouth" cx="0" cy="46" rx="14" ry="4" fill="#7f1d1d"/>
    </g>
  </svg>`;
}

function ottoSvg() {
  return `<svg id="otto" viewBox="0 0 360 440" width="265" height="324" style="overflow:visible;filter:drop-shadow(0 24px 36px rgba(0,0,0,0.52));">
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
      <ellipse id="oMouth" cx="0" cy="52" rx="16" ry="4" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const imgs = {};
  (cfg.scenes || []).forEach(s => {
    if (s.envPath && !imgs[s.envPath]) imgs[s.envPath] = dataUrl(s.envPath);
  });
  const payload = JSON.stringify({
    scenes: cfg.scenes, imgs, totalDur: cfg.totalDur,
    mouthEnv: cfg.mouthEnv || [], renderFps: cfg.renderFps || 30,
  });

  const coinSvg = `<svg width="42" height="42" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fbbf24" stroke="#b45309" stroke-width="3"/><circle cx="20" cy="20" r="12" fill="none" stroke="#fef08a" stroke-width="2"/><text x="20" y="26" text-anchor="middle" font-family="Ubuntu" font-weight="900" font-size="18" fill="#78350f">Rs</text></svg>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: #0a0806; color: #f8fafc; position: relative; }
  #bgWrap { position: absolute; inset: -6%; width: 112%; height: 112%; z-index: 0; overflow: hidden; }
  #bgImg { width: 100%; height: 100%; object-fit: cover; }
  #vignette { position: absolute; inset: 0; z-index: 2; background: linear-gradient(180deg, rgba(10,8,16,0.58) 0%, rgba(10,8,16,0.14) 38%, rgba(10,8,16,0.36) 66%, rgba(8,8,14,0.92) 100%); }
  #flash { position: absolute; inset: 0; background: #fff9e6; opacity: 0; pointer-events: none; z-index: 90; }
  .top-prog { position: absolute; top: 0; left: 0; height: 9px; width: 0%; background: linear-gradient(90deg, #f59e0b, #fa5a1e); z-index: 95; }
  .topbar { position: absolute; top: 56px; left: 50px; right: 50px; display: flex; justify-content: space-between; align-items: center; z-index: 70; }
  .badge { padding: 10px 22px; border-radius: 999px; background: rgba(245,158,11,0.92); color: #1c1003; font-size: 20px; font-weight: 900; letter-spacing: 1.4px; box-shadow: 0 10px 24px rgba(0,0,0,0.40); }
  .handle { padding: 10px 22px; border-radius: 999px; background: rgba(15,23,42,0.72); border: 1.5px solid rgba(255,255,255,0.24); font-size: 20px; font-weight: 800; color: #f8fafc; }

  .slot { position: absolute; left: 54px; right: 54px; z-index: 40; display: flex; flex-direction: column; align-items: center; opacity: 0; }
  .hook-pill { padding: 20px 38px; border-radius: 26px; background: rgba(15,12,8,0.82); border: 3px solid #fbbf24; text-align: center; box-shadow: 0 26px 56px rgba(0,0,0,0.55); }
  .notebook { width: 100%; background: #fef9c3; color: #1e293b; border-radius: 22px; padding: 30px 36px; border: 4px solid #ca8a04; box-shadow: 0 28px 60px rgba(0,0,0,0.58); position: relative; font-family: 'Ubuntu Mono', monospace; }
  .nb-line { font-size: 32px; font-weight: 900; line-height: 1.55; border-bottom: 2px dashed rgba(180,83,9,0.28); padding: 8px 0; }
  .loss-stamp { position: absolute; right: 24px; top: 34px; padding: 10px 26px; border: 5px solid #dc2626; border-radius: 14px; color: #dc2626; font-size: 34px; font-weight: 900; transform: rotate(-10deg); background: rgba(254,226,226,0.92); opacity: 0; }
  .tablet { width: 100%; background: #0f172a; border: 4px solid #22d3ee; border-radius: 28px; padding: 30px 34px; box-shadow: 0 30px 64px rgba(14,165,233,0.34); }
  .tb-head { font-size: 19px; font-weight: 900; color: #22d3ee; letter-spacing: 1.8px; margin-bottom: 16px; }
  .tb-row { display: flex; justify-content: space-between; font-family: 'Ubuntu Mono', monospace; font-size: 34px; font-weight: 900; padding: 14px 18px; border-radius: 16px; background: rgba(34,211,238,0.12); margin-bottom: 12px; }
  .profit-hero { width: 100%; background: rgba(6,44,32,0.88); border: 3.5px solid #34d399; border-radius: 30px; padding: 34px; text-align: center; box-shadow: 0 28px 64px rgba(16,185,129,0.34); }
  .moral-card { width: 100%; background: rgba(12,18,30,0.86); border: 3px solid #fbbf24; border-radius: 30px; padding: 38px 34px; text-align: center; box-shadow: 0 28px 64px rgba(0,0,0,0.58); }

  #rajuDock { position: absolute; left: 52px; top: 1120px; z-index: 48; pointer-events: none; }
  #ottoDock { position: absolute; left: 730px; top: 1185px; z-index: 50; pointer-events: none; }
  #coinLayer { position: absolute; inset: 0; pointer-events: none; z-index: 45; overflow: hidden; }
  .coin { position: absolute; }
  #bokehLayer { position: absolute; inset: 0; pointer-events: none; z-index: 6; overflow: hidden; }
  .bokeh { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,214,120,0.62), transparent 70%); }
  </style></head><body>
    <div id="bgWrap"><img id="bgImg" src="" alt="" /></div>
    <div id="vignette"></div>
    <div id="bokehLayer"></div>
    <div class="top-prog" id="prog"></div>
    <div class="topbar">
      <div class="badge" id="topBadge">REAL STORY</div>
      <div class="handle">@UiPathCommunityAJIET</div>
    </div>

    <div class="slot" id="s0" style="top:250px;">
      <div class="hook-pill">
        <div style="font-size:21px;font-weight:900;color:#fbbf24;letter-spacing:2px;margin-bottom:10px;">SAME STREET • SAME LADDOOS</div>
        <div style="font-size:60px;font-weight:900;line-height:1.05;color:#fff;">Why One Vendor<br/><span style="color:#fb923c;">Doubled His Profit</span></div>
      </div>
    </div>

    <div class="slot" id="s1" style="top:230px;">
      <div class="notebook">
        <div style="font-size:18px;font-weight:900;color:#b45309;letter-spacing:1.6px;margin-bottom:8px;">MANUAL NOTEBOOK</div>
        <div class="nb-line">12 boxes x Rs 15 = <span style="color:#dc2626;">Rs 160?</span></div>
        <div class="nb-line">Rush order +50 = <span style="color:#dc2626;">Forgot!</span></div>
        <div class="nb-line" style="border-bottom:none;">End of day = <span style="color:#dc2626;">-Rs 450</span></div>
        <div class="loss-stamp" id="lossStamp">MISTAKE!</div>
      </div>
    </div>

    <div class="slot" id="s2" style="top:235px;">
      <div class="tablet">
        <div class="tb-head">AUTO BILLING • ZERO MATH ERRORS</div>
        <div class="tb-row"><span>12 x Rs 15</span><span style="color:#34d399;">= Rs 180</span></div>
        <div class="tb-row"><span>50 Boxes</span><span style="color:#34d399;">= Rs 750</span></div>
        <div class="tb-row" style="margin-bottom:0;background:rgba(52,211,153,0.18);"><span>Auto Total</span><span style="color:#6ee7b7;">100% EXACT</span></div>
      </div>
    </div>

    <div class="slot" id="s3" style="top:250px;">
      <div class="profit-hero">
        <div style="font-size:21px;font-weight:900;color:#6ee7b7;letter-spacing:2px;">EVENING PROFIT</div>
        <div id="profitNum" style="font-family:'Ubuntu Mono',monospace;font-size:108px;font-weight:900;color:#34d399;line-height:1.1;margin:8px 0;">Rs 0</div>
        <div style="font-size:28px;font-weight:800;color:#ecfdf5;">Zero mistakes • Faster line • Happy customers</div>
      </div>
    </div>

    <div class="slot" id="s4" style="top:280px;">
      <div class="moral-card">
        <div style="display:inline-block;padding:8px 22px;border-radius:999px;background:#fbbf24;color:#1c1003;font-size:19px;font-weight:900;letter-spacing:1.6px;margin-bottom:18px;">THE LESSON</div>
        <div style="font-size:56px;font-weight:900;line-height:1.08;color:#fff;">Smart Automation<br/><span style="color:#fb923c;">Saves Real Money</span></div>
        <div style="font-size:28px;font-weight:700;color:#cbd5e1;margin-top:18px;">Follow @UiPathCommunityAJIET for more stories</div>
      </div>
    </div>

    <div id="coinLayer">${Array.from({length: 12}, (_, i) => `<div class="coin" id="cn_${i}" style="left:${(i * 86) % 980 + 30}px;top:-60px;">${coinSvg}</div>`).join('')}</div>
    <div id="rajuDock">${vendorSvg()}</div>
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

  $('bokehLayer').innerHTML = Array.from({length: 16}, (_, i) => {
    const s = 14 + (i % 4) * 14;
    return \`<div class="bokeh" id="bk_\${i}" style="width:\${s}px;height:\${s}px;left:\${(i * 73) % 1020}px;top:\${(i * 129) % 1750}px;"></div>\`;
  }).join('');

  let lastSi = -1, lastEnv = '';

  window.setFrame = (t, totalDur) => {
    const fi = Math.min(MENV.length - 1, Math.max(0, Math.round(t * FPS)));
    const amp = MENV.length ? (MENV[fi] || 0) : 0; // REAL WAV amplitude 0..1!

    $('prog').style.width = (clamp(t / Math.max(0.01, totalDur)) * 100).toFixed(2) + '%';
    let si = SC.length - 1;
    for (let i = 0; i < SC.length; i++) {
      if (t <= SC[i].end) { si = i; break; }
    }
    const sc = SC[si];
    const lt = Math.max(0, t - sc.start);
    const dur = Math.max(0.3, sc.end - sc.start);
    const u = clamp(lt / dur);

    if (si !== lastSi) {
      lastSi = si;
      for (let i = 0; i < 5; i++) $('s' + i).style.opacity = (i === si) ? '1' : '0';
      if (sc.envPath !== lastEnv) {
        lastEnv = sc.envPath;
        $('bgImg').src = DATA.imgs[sc.envPath] || '';
      }
      $('topBadge').textContent = (si === 3) ? 'PROFIT JUMP' : (si === 1 ? 'MANUAL MISTAKE' : 'REAL STORY');
    }

    // Smooth native 30fps Ken Burns camera motion
    const z = 1.0 + u * 0.08 + (si % 2) * 0.02;
    const px = (si % 2 === 0 ? -1 : 1) * (u * 26 - 13);
    const py = (si >= 3 ? -1 : 1) * (u * 14 - 7);
    $('bgImg').style.transform = \`scale(\${z.toFixed(4)}) translate(\${px.toFixed(1)}px, \${py.toFixed(1)}px)\`;
    $('flash').style.opacity = (si === 3 && lt < 0.22) ? ((1 - lt / 0.22) * 0.50).toFixed(3) : '0';

    // Warm golden ambient lantern dust bokeh
    for (let i = 0; i < 16; i++) {
      const el = $('bk_' + i);
      const y = 1860 - ((t * (28 + (i % 4) * 14) + i * 110) % 1920);
      el.style.top = y.toFixed(0) + 'px';
      el.style.opacity = (0.30 + Math.sin(t * 2 + i) * 0.22).toFixed(2);
    }

    // Character blinking & breathing + REAL WAV lip-sync!
    const blink = (t % 3.8) > 3.66;
    const breath = Math.sin(t * 2.8) * 3.5;
    const speaking = amp > 0.08;
    const rMouthRy = 3 + amp * 13;
    const oMouthRy = 3 + amp * 11;

    // Speaker turns: Raju speaks during Scenes 0,1,3; Otto explains during Scenes 2,4
    const rajuTalking = (si === 0 || si === 1 || si === 3);
    $('vMouth').setAttribute('ry', (rajuTalking ? rMouthRy : 3.2).toFixed(1));
    $('oMouth').setAttribute('ry', (!rajuTalking ? oMouthRy : 3.2).toFixed(1));

    // Expressive vendor eyebrows, sweat drop & blinking
    const stressed = (si === 1);
    $('vBrowL').setAttribute('y1', stressed ? '-16' : '-10');
    $('vBrowL').setAttribute('y2', stressed ? '-4' : '-12');
    $('vBrowR').setAttribute('y1', stressed ? '-4' : '-12');
    $('vBrowR').setAttribute('y2', stressed ? '-16' : '-10');
    $('vSweat').style.opacity = stressed ? (0.65 + Math.sin(t * 8) * 0.30).toFixed(2) : '0';
    $('vEyes').style.transform = blink ? 'scaleY(0.15)' : 'scaleY(1)';
    $('vEyes').style.transformOrigin = '0px 8px';

    // Head nods synced lightly to speech amplitude
    const nod = (speaking ? amp * 4 : 0);
    $('vHead').setAttribute('transform', \`translate(140,\${(118 + (rajuTalking ? nod : 0)).toFixed(1)}) rotate(\${(Math.sin(t * 2.0) * (stressed ? 5 : 3)).toFixed(1)})\`);
    $('oHead').setAttribute('transform', \`translate(180,\${(126 + (!rajuTalking ? nod : 0)).toFixed(1)}) rotate(\${(Math.sin(t * 2.3) * 3.5).toFixed(1)})\`);
    $('oHappy').style.display = (si >= 2 && !blink) ? 'inline' : 'none';
    $('oOpen').style.display = (si < 2 || blink) ? 'inline' : 'none';

    // Natural grounded acting positions
    $('rajuDock').style.top = (1110 + breath).toFixed(1) + 'px';
    $('ottoDock').style.top = (1175 + breath).toFixed(1) + 'px';

    if (stressed) {
      $('vArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-132 + Math.sin(t * 7) * 8).toFixed(1) + ')');
      $('vArmL').setAttribute('transform', 'translate(76,222) rotate(12)');
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(18)');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(-14)');
      const sp = easeOutBack(clamp((lt - 0.55) / 0.25));
      $('lossStamp').style.opacity = clamp((lt - 0.52) / 0.12).toFixed(2);
      $('lossStamp').style.transform = \`rotate(-10deg) scale(\${(1.5 - 0.5 * sp).toFixed(3)})\`;
    } else if (si === 2) {
      $('vArmR').setAttribute('transform', 'translate(204,222) rotate(-14)');
      $('vArmL').setAttribute('transform', 'translate(76,222) rotate(14)');
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(128)');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(-18)');
    } else if (si === 3) {
      const w = Math.sin(t * 8) * 18;
      $('vArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-135 + w).toFixed(1) + ')');
      $('vArmL').setAttribute('transform', 'translate(76,222) rotate(' + (135 - w).toFixed(1) + ')');
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(' + (128 - w).toFixed(1) + ')');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(' + (-128 + w).toFixed(1) + ')');
      const pf = Math.round(easeOutCubic(clamp(u / 0.72)) * 2800);
      $('profitNum').textContent = 'Rs ' + pf.toLocaleString('en-IN');
    } else {
      const w = Math.sin(t * 6.5) * 14;
      $('vArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-115 + w).toFixed(1) + ')');
      $('vArmL').setAttribute('transform', 'translate(76,222) rotate(12)');
      $('oArmR').setAttribute('transform', 'translate(16,18) rotate(' + (-125 + w).toFixed(1) + ')');
      $('oArmL').setAttribute('transform', 'translate(-16,18) rotate(14)');
    }

    // Golden coin rain on Profit scene!
    for (let i = 0; i < 12; i++) {
      const el = $('cn_' + i);
      if (si === 3) {
        const y = ((t * (380 + (i % 4) * 90) + i * 165) % 2050) - 80;
        const rot = (t * (140 + i * 12)) % 360;
        el.style.top = y.toFixed(0) + 'px';
        el.style.opacity = '0.92';
        el.style.transform = \`rotate(\${rot.toFixed(0)}deg)\`;
      } else {
        el.style.opacity = '0';
      }
    }

    // Smooth card pop-in on scene entry
    const card = $('s' + si);
    if (card) {
      const cp = easeOutBack(clamp(lt / 0.36));
      card.style.transform = \`translateY(\${((1 - easeOutCubic(lt / 0.30)) * 34).toFixed(1)}px) scale(\${(0.92 + cp * 0.08).toFixed(4)})\`;
    }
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
  if (code !== 0) { console.error(`[laddoo shard ${idx}]`, ffErr); process.exit(code || 1); }
}

const shardSize = Math.ceil(totalFrames / workers);
const shardPaths = [];
const tasks = [];
for (let w = 0; w < workers; w++) {
  const s = w * shardSize;
  const e = Math.min(totalFrames, s + shardSize);
  if (s >= e) continue;
  const sp = path.join(outDir, `laddoo_shard_${w}.mp4`);
  shardPaths.push(sp);
  tasks.push(renderShard(w, s, e, sp));
}
await Promise.all(tasks);
const listPath = path.join(outDir, 'laddoo_shards.txt');
fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise((r, j) => cat.on('close', c => (c === 0 ? r() : j(new Error('concat failed')))));
for (const sp of shardPaths) fs.rmSync(sp, { force: true });
fs.rmSync(listPath, { force: true });
await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, renderFps, workers, engine: 'reel_laddoo_30fps_lipsync', outputVideoPath }));
