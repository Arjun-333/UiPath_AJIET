import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Cinematic Storytelling Reel Engine (9:16 • 1080x1920)
 * - Uses REAL 9:16 atmospheric illustrated environments with smooth Ken Burns camera motion
 * - Animated story-specific props overlaid naturally inside the scene (NOT generic boxes!)
 * - Expressive Otto reacting inside the environment (subtle, grounded, interactive — never just jumping!)
 * - Supports Part 1 / Part 2 episodic storytelling, natural pacing, soft cinematic vignettes & rain/dust bokeh
 */

function dataUrl(p) {
  if (!p || !fs.existsSync(p)) return '';
  return `data:image/jpeg;base64,${fs.readFileSync(p).toString('base64')}`;
}

function ottoSvg() {
  return `<svg viewBox="0 0 360 440" width="290" height="354" style="overflow:visible;filter:drop-shadow(0 24px 38px rgba(0,0,0,0.58));">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="65%" stop-color="#eef4fb"/><stop offset="100%" stop-color="#cbd8e8"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8a4c"/><stop offset="55%" stop-color="#fa5a1e"/><stop offset="100%" stop-color="#c93808"/></linearGradient>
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
      <g id="eFocus" style="display:none;"><rect x="-42" y="-12" width="28" height="22" rx="8" fill="url(#eg)"/><rect x="14" y="-12" width="28" height="22" rx="8" fill="url(#eg)"/></g>
      <rect id="mouth" x="-16" y="48" width="32" height="10" rx="10" fill="#1e293b"/>
    </g>
  </svg>`;
}

function buildHtml(cfg) {
  const imgs = {};
  (cfg.scenes || []).forEach(s => {
    if (s.envPath && !imgs[s.envPath]) imgs[s.envPath] = dataUrl(s.envPath);
  });
  const payload = JSON.stringify({ scenes: cfg.scenes, imgs, totalDur: cfg.totalDur });

  const mailSvg = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.4"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`;
  const fileSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  const checkSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`;
  const boltSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: #07090f; color: #f8fafc; position: relative; }
  #bgWrap { position: absolute; inset: -6%; width: 112%; height: 112%; z-index: 0; overflow: hidden; }
  #bgImg { width: 100%; height: 100%; object-fit: cover; }
  #vignette { position: absolute; inset: 0; z-index: 2; background: linear-gradient(180deg, rgba(6,9,18,0.62) 0%, rgba(6,9,18,0.22) 40%, rgba(6,9,18,0.44) 68%, rgba(6,9,18,0.92) 100%); }
  #moodTint { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0; }
  #rainLayer { position: absolute; inset: 0; z-index: 5; pointer-events: none; overflow: hidden; }
  .rain-drop { position: absolute; width: 2px; height: 54px; background: linear-gradient(180deg, transparent, rgba(186,230,253,0.42)); }
  .bokeh { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,214,153,0.55), transparent 70%); pointer-events: none; z-index: 5; }
  .top-prog { position: absolute; top: 0; left: 0; height: 9px; width: 0%; background: linear-gradient(90deg, #fa5a1e, #fbbf24); z-index: 95; }
  .topbar { position: absolute; top: 58px; left: 52px; right: 52px; display: flex; align-items: center; justify-content: space-between; z-index: 70; }
  .part-badge { padding: 10px 22px; border-radius: 999px; background: rgba(250,90,30,0.92); color: #fff; font-size: 20px; font-weight: 900; letter-spacing: 1.8px; box-shadow: 0 10px 28px rgba(250,90,30,0.40); }
  .handle { padding: 10px 22px; border-radius: 999px; background: rgba(15,23,42,0.72); border: 1.5px solid rgba(255,255,255,0.22); font-size: 20px; font-weight: 800; color: #f1f5f9; }

  .overlay-slot { position: absolute; left: 56px; right: 56px; z-index: 40; display: flex; flex-direction: column; align-items: center; }
  .clock-hero { font-family: 'Ubuntu Mono', monospace; font-size: 138px; font-weight: 900; letter-spacing: -4px; color: #ffffff; text-shadow: 0 10px 44px rgba(250,90,30,0.55), 0 4px 18px rgba(0,0,0,0.75); line-height: 1; }
  .story-sub { margin-top: 18px; font-size: 38px; font-weight: 800; color: #fef3c7; text-align: center; text-shadow: 0 4px 20px rgba(0,0,0,0.85); }

  .email-toast { width: 100%; background: rgba(15,23,42,0.90); border: 2px solid #ef4444; border-radius: 24px; padding: 24px 28px; box-shadow: 0 28px 60px rgba(0,0,0,0.62); display: flex; align-items: center; gap: 18px; }
  .file-chaos { width: 100%; margin-top: 22px; display: flex; flex-direction: column; gap: 12px; }
  .fc-row { background: rgba(24,18,28,0.88); border: 1.5px solid rgba(248,113,113,0.45); border-radius: 16px; padding: 16px 22px; display: flex; align-items: center; gap: 14px; font-family: 'Ubuntu Mono', monospace; font-size: 25px; font-weight: 800; color: #fecaca; box-shadow: 0 14px 32px rgba(0,0,0,0.45); }

  .rescue-card { width: 100%; background: rgba(8,18,34,0.88); border: 2.5px solid #38bdf8; border-radius: 28px; padding: 30px; box-shadow: 0 30px 64px rgba(0,0,0,0.58); display: flex; flex-direction: column; gap: 18px; }
  .rc-step { display: flex; align-items: center; gap: 16px; padding: 18px 22px; border-radius: 18px; background: rgba(56,189,248,0.12); border: 1.5px solid rgba(56,189,248,0.35); font-size: 28px; font-weight: 800; color: #f8fafc; }
  .cliff-box { width: 100%; text-align: center; background: rgba(9,13,24,0.84); border: 3px solid #fbbf24; border-radius: 32px; padding: 40px 34px; box-shadow: 0 30px 70px rgba(0,0,0,0.62); }
  #ottoDock { position: absolute; z-index: 50; pointer-events: none; }
  #flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 90; }
  </style></head><body>
    <div id="bgWrap"><img id="bgImg" src="" alt="" /></div>
    <div id="vignette"></div>
    <div id="moodTint"></div>
    <div id="rainLayer"></div>
    <div id="bokehLayer"></div>
    <div class="top-prog" id="prog"></div>
    <div class="topbar">
      <div class="part-badge" id="partBadge">PART 1</div>
      <div class="handle">@UiPathCommunityAJIET</div>
    </div>

    <div class="overlay-slot" id="slot0" style="top:290px;opacity:0;">
      <div class="clock-hero">11:58 PM</div>
      <div class="story-sub">One email away from midnight panic</div>
    </div>

    <div class="overlay-slot" id="slot1" style="top:210px;opacity:0;">
      <div class="email-toast">
        ${mailSvg}
        <div>
          <div style="font-size:17px;font-weight:900;color:#f87171;letter-spacing:1.4px;">URGENT • PROFESSOR</div>
          <div style="font-size:27px;font-weight:800;color:#fff;">Need 100 Renamed PDFs by 12:00</div>
        </div>
      </div>
      <div class="file-chaos">
        <div class="fc-row" id="fcr0">${fileSvg}<span>final_final_REAL_v2.pdf</span></div>
        <div class="fc-row" id="fcr1">${fileSvg}<span>asdfgh_scan_999.pdf</span></div>
        <div class="fc-row" id="fcr2">${fileSvg}<span>PRINT_THIS_ONE(4).pdf</span></div>
      </div>
    </div>

    <div class="overlay-slot" id="slot2" style="top:280px;opacity:0;">
      <div style="font-size:24px;font-weight:900;color:#f87171;letter-spacing:3px;margin-bottom:10px;">TIME LEFT</div>
      <div class="clock-hero" id="cdClock" style="color:#fca5a5;">01:42</div>
      <div class="story-sub">Time to open UiPath Studio</div>
    </div>

    <div class="overlay-slot" id="slot3" style="top:230px;opacity:0;">
      <div class="rescue-card">
        <div style="font-size:19px;font-weight:900;color:#38bdf8;letter-spacing:1.8px;">3-STEP RESCUE BOT</div>
        <div class="rc-step" id="rs0">${boltSvg}<span>1. Grab All 100 Messy Files</span></div>
        <div class="rc-step" id="rs1">${checkSvg}<span>2. Rename Cleanly in 2 Sec</span></div>
        <div class="rc-step" id="rs2">${checkSvg}<span>3. Auto-Send Before Midnight</span></div>
      </div>
    </div>

    <div class="overlay-slot" id="slot4" style="top:310px;opacity:0;">
      <div class="cliff-box">
        <div style="display:inline-block;padding:8px 22px;border-radius:999px;background:#fbbf24;color:#0f172a;font-size:20px;font-weight:900;letter-spacing:1.6px;margin-bottom:18px;">TO BE CONTINUED</div>
        <div style="font-size:66px;font-weight:900;line-height:1.05;color:#fff;">Wait for <span style="color:#fbbf24;">Part 2</span></div>
        <div style="font-size:30px;font-weight:700;color:#e2e8f0;margin-top:16px;">One typo almost wiped the whole folder!</div>
      </div>
    </div>

    <div id="ottoDock">${ottoSvg()}</div>
    <div id="flash"></div>

  <script>
  const DATA = ${payload};
  const SC = DATA.scenes;
  const $ = id => document.getElementById(id);
  const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x));
  const easeOutCubic = x => 1 - Math.pow(1 - clamp(x), 3);
  const easeOutBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c+1)*Math.pow(x-1,3) + c*Math.pow(x-1,2); };

  // Seed rain drops & golden sunrise bokeh particles
  $('rainLayer').innerHTML = Array.from({length: 26}, (_, i) =>
    \`<div class="rain-drop" id="rd_\${i}" style="left:\${(i * 43) % 1080}px;top:\${(i * 97) % 1920}px;"></div>\`
  ).join('');
  $('bokehLayer').innerHTML = Array.from({length: 14}, (_, i) => {
    const s = 16 + (i % 4) * 14;
    return \`<div class="bokeh" id="bk_\${i}" style="width:\${s}px;height:\${s}px;left:\${(i * 89) % 1040}px;top:\${(i * 141) % 1800}px;opacity:0;"></div>\`;
  }).join('');

  let lastSi = -1;
  let lastEnv = '';

  window.setFrame = (t, totalDur) => {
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
      for (let i = 0; i < 5; i++) $('slot' + i).style.opacity = (i === si) ? '1' : '0';
      if (sc.envPath !== lastEnv) {
        lastEnv = sc.envPath;
        $('bgImg').src = DATA.imgs[sc.envPath] || '';
      }
      $('partBadge').textContent = (si === 4) ? 'PART 2 NEXT' : 'PART 1 • STORY';
    }

    // Smooth cinematic Ken Burns pan/zoom on real environment!
    const z = 1.0 + u * 0.08 + (si % 2) * 0.02;
    const px = (si % 2 === 0 ? -1 : 1) * (u * 26 - 13);
    const py = (si >= 3 ? -1 : 1) * (u * 18 - 9);
    $('bgImg').style.transform = \`scale(\${z.toFixed(4)}) translate(\${px.toFixed(1)}px, \${py.toFixed(1)}px)\`;

    // Rain on night scenes (0-2), golden floating bokeh on sunrise scenes (3-4)
    const isNight = si <= 2;
    $('rainLayer').style.opacity = isNight ? '1' : '0';
    if (isNight) {
      for (let i = 0; i < 26; i++) {
        const y = ((t * (720 + (i % 5) * 140) + i * 113) % 2000) - 80;
        $('rd_' + i).style.top = y.toFixed(0) + 'px';
      }
    }
    for (let i = 0; i < 14; i++) {
      const el = $('bk_' + i);
      el.style.opacity = isNight ? '0' : (0.35 + Math.sin(t * 2 + i) * 0.25).toFixed(2);
      if (!isNight) {
        const y = 1860 - ((t * (38 + (i % 4) * 16) + i * 140) % 1920);
        el.style.top = y.toFixed(0) + 'px';
      }
    }

    // Subtle panic red pulse on Scene 2
    $('moodTint').style.background = 'radial-gradient(circle, transparent 40%, rgba(239,68,68,0.42) 100%)';
    $('moodTint').style.opacity = (si === 2) ? (0.45 + Math.sin(t * 7) * 0.25).toFixed(2) : '0';
    $('flash').style.opacity = (si === 3 && lt < 0.24) ? ((1 - lt / 0.24) * 0.55).toFixed(3) : '0';

    // Gentle grounded Otto acting (NOT jumping!)
    const breath = Math.sin(t * 2.6) * 4;
    const mh = 6 + Math.abs(Math.sin(t * 11.5)) * 10;
    $('mouth').setAttribute('height', mh.toFixed(1));
    $('mouth').setAttribute('y', (53 - mh / 2).toFixed(1));
    $('head').setAttribute('transform', 'translate(180,126) rotate(' + (Math.sin(t * 1.9) * 3.5).toFixed(1) + ')');
    $('eHappy').style.display = (si >= 3) ? 'inline' : 'none';
    $('eWow').style.display = (si === 1 || si === 2) ? 'inline' : 'none';
    $('eFocus').style.display = (si === 0) ? 'inline' : 'none';

    const od = $('ottoDock');
    if (si === 0) {
      od.style.left = '690px'; od.style.top = (1185 + breath).toFixed(1) + 'px';
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-22)');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(14)');
      $('slot0').style.transform = \`scale(\${(0.92 + easeOutBack(clamp(lt / 0.45)) * 0.08).toFixed(3)})\`;
    } else if (si === 1) {
      od.style.left = '58px'; od.style.top = (1175 + breath).toFixed(1) + 'px';
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-132)');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(118)');
      for (let i = 0; i < 3; i++) {
        const p = easeOutCubic(clamp((lt - 0.3 - i * 0.25) / 0.35));
        $('fcr' + i).style.opacity = p.toFixed(2);
        $('fcr' + i).style.transform = \`translateX(\${((1 - p) * -70).toFixed(1)}px)\`;
      }
    } else if (si === 2) {
      od.style.left = '395px'; od.style.top = (1175 + breath).toFixed(1) + 'px';
      const secLeft = Math.max(0, 102 - Math.floor(lt));
      const mm = String(Math.floor(secLeft / 60)).padStart(2, '0');
      const ss = String(secLeft % 60).padStart(2, '0');
      $('cdClock').textContent = mm + ':' + ss;
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-108)');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(22)');
    } else if (si === 3) {
      od.style.left = '710px'; od.style.top = (1180 + breath).toFixed(1) + 'px';
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(134)');
      $('armR').setAttribute('transform', 'translate(16,18) rotate(-18)');
      for (let i = 0; i < 3; i++) {
        const p = easeOutCubic(clamp((u - i * 0.22) / 0.20));
        $('rs' + i).style.opacity = p.toFixed(2);
        $('rs' + i).style.transform = \`translateX(\${((1 - p) * 40).toFixed(1)}px)\`;
      }
    } else {
      od.style.left = '395px'; od.style.top = (1150 + breath).toFixed(1) + 'px';
      const w = Math.sin(t * 7.5) * 16;
      $('armR').setAttribute('transform', 'translate(16,18) rotate(' + (-132 + w).toFixed(1) + ')');
      $('armL').setAttribute('transform', 'translate(-16,18) rotate(16)');
      $('slot4').style.transform = \`scale(\${(0.94 + easeOutBack(clamp(lt / 0.42)) * 0.06).toFixed(3)})\`;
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
  if (code !== 0) { console.error(`[story shard ${idx}]`, ffErr); process.exit(code || 1); }
}

const shardSize = Math.ceil(totalFrames / workers);
const shardPaths = [];
const tasks = [];
for (let w = 0; w < workers; w++) {
  const s = w * shardSize;
  const e = Math.min(totalFrames, s + shardSize);
  if (s >= e) continue;
  const sp = path.join(outDir, `story_shard_${w}.mp4`);
  shardPaths.push(sp);
  tasks.push(renderShard(w, s, e, sp));
}
await Promise.all(tasks);
const listPath = path.join(outDir, 'story_shards.txt');
fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise((r, j) => cat.on('close', c => (c === 0 ? r() : j(new Error('concat failed')))));
for (const sp of shardPaths) fs.rmSync(sp, { force: true });
fs.rmSync(listPath, { force: true });
await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, workers, engine: 'reel_story_env_v1', outputVideoPath }));
