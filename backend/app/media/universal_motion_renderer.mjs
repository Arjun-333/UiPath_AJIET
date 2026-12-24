import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Universal Word-Synced Motion Choreography Renderer (v2.0)
 * Consumes ANY JSON spec compiled by `motion_choreographer.py` and streams
 * 1920x1080 frames directly into FFmpeg H.264/yuv420p.
 *
 * Guarantees:
 * - Zero slow-mo card reveals (all cards crisp & visible immediately)
 * - Snappy 0.22s real-time directional slide transitions
 * - Continuous subtle camera drift + floating VFX particles + top live beat bar
 * - Exact word-cue spotlighting synced to TTS word_timings
 */
const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: linear-gradient(135deg, #f8fbff 0%, #eef5fc 55%, #f6f9fe 100%);
    color: #0f172a; display: flex; flex-direction: column;
  }
  .topbar {
    height: 60px; flex-shrink: 0; z-index: 40;
    background: rgba(255,255,255,0.96); border-bottom: 1px solid #d7e3f1;
    padding: 0 42px; display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 11px; font-size: 20px; font-weight: 700; }
  .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: #fa5a1e; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .prov-badge {
    padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #0369a1; background: #e0f2fe; border: 1px solid #7dd3fc;
  }
  .chapter-pill {
    padding: 5px 15px; border-radius: 999px; font-size: 14px; font-weight: 700;
    color: #0f172a; background: #e2ecf7; border: 1px solid #cbd5e1;
  }
  .viewport {
    flex: 1; position: relative; overflow: hidden; margin: 16px 42px 0;
    border-radius: 18px; border: 1.5px solid #d4e1f0; background: #ffffff;
    box-shadow: 0 18px 42px rgba(15,23,42,0.06);
  }
  .beat-bar {
    position: absolute; top: 0; left: 0; height: 4px; width: 0%;
    background: linear-gradient(90deg, #0284c7, #38bdf8, #fa5a1e); z-index: 95;
  }
  .vfx-layer { position: absolute; inset: 0; pointer-events: none; z-index: 2; overflow: hidden; }
  .vfx-dot { position: absolute; width: 7px; height: 7px; border-radius: 50%; background: #0284c7; opacity: 0.16; }
  .vfx-dot.org { background: #fa5a1e; opacity: 0.14; }
  .cam { position: absolute; inset: 0; transform-origin: 0 0; z-index: 4; }
  .stage {
    position: absolute; inset: 0; padding: 48px 64px;
    display: flex; flex-direction: column; justify-content: center; gap: 28px;
  }
  .ep-kicker { font-size: 14px; font-weight: 800; letter-spacing: 1.8px; color: #0284c7; text-transform: uppercase; }
  .sc-title { font-size: 48px; font-weight: 800; color: #0f172a; line-height: 1.1; }
  .grid { display: grid; gap: 22px; width: 100%; }
  .grid.g2 { grid-template-columns: repeat(2, 1fr); }
  .grid.g4 { grid-template-columns: repeat(2, 1fr); }
  .card {
    background: #ffffff; border: 2.5px solid #cbd5e1; border-radius: 20px; padding: 26px 28px;
    box-shadow: 0 10px 24px rgba(15,23,42,0.05); display: flex; flex-direction: column; gap: 10px;
  }
  .card-lbl { font-size: 12px; font-weight: 800; letter-spacing: 1.4px; color: #0284c7; text-transform: uppercase; }
  .card-title { font-size: 24px; font-weight: 800; color: #0f172a; line-height: 1.25; }
  .card-detail { font-size: 17px; color: #475569; line-height: 1.45; }
  .card-prog { height: 5px; width: 0%; border-radius: 999px; background: #0284c7; margin-top: 6px; }
  .caption-dock {
    height: 146px; flex-shrink: 0; z-index: 40; margin: 14px 42px 0;
    border-radius: 14px 14px 0 0; background: rgba(15,23,42,0.94); border: 1px solid #1e293b; border-bottom: none;
  }
  .footer {
    height: 40px; flex-shrink: 0; z-index: 40; background: #0f172a;
    padding: 0 42px 8px; display: flex; align-items: center; justify-content: center;
  }
  .progress-track { width: 100%; height: 5px; background: #334155; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, #0284c7, #fa5a1e); border-radius: 999px; width: 0%; }
`;

function buildHtml(spec) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const dotCount = (spec.motion && spec.motion.vfx_particles) || 14;
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span class="brand-dot" id="bdot"></span>${esc(spec.brand_title)}</div>
      <div class="top-right">
        <div class="prov-badge" id="topBadge">PROGRAMMATIC_DIAGRAM</div>
        <div class="chapter-pill" id="topChapter">Scene 1</div>
      </div>
    </div>
    <div class="viewport">
      <div class="beat-bar" id="beatBar"></div>
      <div class="vfx-layer">
        ${Array.from({ length: dotCount }, (_, i) => `<div class="vfx-dot ${i % 3 === 0 ? 'org' : ''}" id="vd${i}"></div>`).join('')}
      </div>
      <div class="cam" id="cam">
        <div class="stage" id="stage">
          <div class="ep-kicker" id="kicker">${esc(spec.episode_label)}</div>
          <div class="sc-title" id="scTitle"></div>
          <div class="grid g2" id="grid"></div>
        </div>
      </div>
    </div>
    <div class="caption-dock"></div>
    <div class="footer"><div class="progress-track"><div class="progress-fill" id="pfill"></div></div></div>
<script>
const SPEC = ${JSON.stringify(spec)};
const ACCENTS = ['#0284c7', '#fa5a1e', '#7c3aed', '#059669'];
const $ = id => document.getElementById(id);
const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - clamp(t), 3);
const lerp = (a,b,t) => a + (b-a)*clamp(t);
let lastSi = -1;

window.setFrame = (si, tSec, dur, gp) => {
  const sc = SPEC.scenes[si];
  const u = clamp(tSec / Math.max(0.001, dur));
  $('pfill').style.width = (gp * 100).toFixed(2) + '%';
  $('beatBar').style.width = (u * 100).toFixed(2) + '%';
  $('bdot').style.transform = \`scale(\${1 + 0.25*Math.sin(gp*90)})\`;

  const inS = (SPEC.transition && SPEC.transition.in_sec) || 0.22;
  const outS = (SPEC.transition && SPEC.transition.out_sec) || 0.18;
  const inP = clamp(tSec / inS), rem = dur - tSec, outP = rem < outS ? clamp((outS - rem) / outS) : 0;
  $('stage').style.opacity = String(Math.min(inP, 1 - outP));
  $('stage').style.transform = \`translateX(\${lerp(30, 0, ease(inP)) - lerp(0, 22, ease(outP))}px)\`;

  // Continuous camera drift + VFX particles
  const beatPulse = Math.sin(((tSec % 4.0) / 4.0) * Math.PI);
  const camS = 1.0 + 0.022 * Math.sin(tSec * 0.55) + 0.010 * beatPulse;
  const W = 1836, H = 800, cx = 0.5 + 0.012*Math.sin(tSec*0.42), cy = 0.5 + 0.010*Math.cos(tSec*0.38);
  $('cam').style.transform = \`translate(\${Math.min(0,Math.max(W-W*camS,W/2-cx*W*camS)).toFixed(1)}px,\${Math.min(0,Math.max(H-H*camS,H/2-cy*H*camS)).toFixed(1)}px) scale(\${camS.toFixed(4)})\`;
  const dc = (SPEC.motion && SPEC.motion.vfx_particles) || 14;
  for (let i=0;i<dc;i++) {
    const px = ((i*157 + tSec*(28 + (i%4)*11)) % 1920);
    const py = 90 + ((i*93) % 680) + Math.sin(tSec*(1.2+(i%3)*0.4)+i)*24;
    $('vd'+i).style.left = px.toFixed(1)+'px'; $('vd'+i).style.top = py.toFixed(1)+'px';
    $('vd'+i).style.transform = \`scale(\${(0.7+0.5*Math.sin(tSec*2.1+i*0.8)).toFixed(2)})\`;
  }

  if (si !== lastSi) {
    lastSi = si;
    $('topBadge').textContent = sc.badge;
    $('topChapter').textContent = sc.chapter;
    $('scTitle').textContent = sc.title;
    $('grid').className = 'grid ' + (sc.cards.length >= 3 ? 'g4' : 'g2');
    $('grid').innerHTML = sc.cards.map((c, i) => \`
      <div class="card" id="uc\${i}">
        <div class="card-lbl" style="color:\${ACCENTS[i%4]}">\${c.label}</div>
        <div class="card-title">\${c.title}</div>
        \${c.detail ? \`<div class="card-detail">\${c.detail}</div>\` : ''}
        <div class="card-prog" id="up\${i}" style="background:\${ACCENTS[i%4]}"></div>
      </div>\`).join('');
  }
  sc.cards.forEach((c, i) => {
    const hi = tSec >= c.start_sec && tSec < c.end_sec;
    const done = tSec >= c.end_sec;
    const prog = hi ? clamp((tSec - c.start_sec) / Math.max(0.2, c.end_sec - c.start_sec)) : (done ? 1 : 0);
    const el = $('uc'+i);
    el.style.borderColor = hi ? ACCENTS[i%4] : (done ? '#94a3b8' : '#cbd5e1');
    el.style.transform = hi ? 'translateY(-8px) scale(1.025)' : 'none';
    el.style.boxShadow = hi ? \`0 20px 40px \${ACCENTS[i%4]}2b\` : '0 10px 24px rgba(15,23,42,0.05)';
    $('up'+i).style.width = (prog * 100).toFixed(1) + '%';
  });
};
</script></body></html>`;
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf-8'));
const { ffmpegBin, outputVideoPath, choreography } = cfg;
const { scenes, totalDur, renderFps = 20, outFps = 30 } = choreography;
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
await page.setContent(buildHtml(choreography), { waitUntil: 'load' });

for (let i = 0; i < totalFrames; i++) {
  const t = i / renderFps;
  let si = scenes.length - 1;
  for (let k = 0; k < scenes.length; k++) {
    if (t <= scenes[k].end_timestamp) { si = k; break; }
  }
  const sc = scenes[si];
  const tSec = Math.max(0, Math.min(sc.duration, t - sc.start_timestamp));
  await page.evaluate(({ si, tSec, dur, gp }) => window.setFrame(si, tSec, dur, gp),
    { si, tSec, dur: sc.duration, gp: t / Math.max(0.001, totalDur) });
  const buf = await page.screenshot({ type: 'jpeg', quality: 88, fullPage: false });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await browser.close();
const code = await new Promise(r => ff.on('close', r));
if (code !== 0) { console.error(ffErr); process.exit(code || 1); }
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, outputVideoPath }));
