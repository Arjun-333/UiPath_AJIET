import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

function loadDataUrl(p, mime = 'image/jpeg') {
  if (!p || !fs.existsSync(p)) return '';
  return `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
}

/**
 * Articulated orange-and-white Otto mascot modeled directly after
 * `frontend/public/assets/branding/auri_mascot_clean.jpg`.
 */
function ottoSvg() {
  return `
  <svg id="otto" viewBox="0 0 360 440" width="430" height="525" style="overflow:visible; filter:drop-shadow(0 24px 36px rgba(15, 23, 42, 0.16));">
    <defs>
      <linearGradient id="whiteShell" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="65%" stop-color="#f3f7fc"/>
        <stop offset="100%" stop-color="#dce7f5"/>
      </linearGradient>
      <linearGradient id="orangeShell" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#ff8347"/>
        <stop offset="55%" stop-color="#fa5a1e"/>
        <stop offset="100%" stop-color="#d93f0b"/>
      </linearGradient>
      <linearGradient id="visorGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1b2638"/>
        <stop offset="55%" stop-color="#0b111c"/>
        <stop offset="100%" stop-color="#05080f"/>
      </linearGradient>
      <linearGradient id="eyeGlow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#cffafe"/>
        <stop offset="100%" stop-color="#38bdf8"/>
      </linearGradient>
    </defs>

    <!-- Legs -->
    <g id="ottoLegL">
      <rect x="132" y="346" width="38" height="58" rx="19" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
      <ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#orangeShell)"/>
    </g>
    <g id="ottoLegR">
      <rect x="190" y="346" width="38" height="58" rx="19" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
      <ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#orangeShell)"/>
    </g>

    <!-- Left arm (screen-left, waves in outro) -->
    <g id="ottoArmL" transform="translate(96, 240)">
      <ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#orangeShell)"/>
      <rect x="-34" y="18" width="36" height="62" rx="18" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
      <rect x="-35" y="64" width="38" height="14" rx="7" fill="url(#orangeShell)"/>
      <circle cx="-16" cy="92" r="19" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
      <ellipse cx="-26" cy="84" rx="6" ry="10" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="1.5" transform="rotate(-25 -26 84)"/>
    </g>

    <!-- Right arm (screen-right, big cheerful wave in intro & outro!) -->
    <g id="ottoArmR" transform="translate(264, 240)">
      <ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#orangeShell)"/>
      <g id="ottoForearmR" transform="translate(16, 18)">
        <rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
        <rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#orangeShell)"/>
        <!-- Friendly rounded hand -->
        <circle cx="0" cy="74" r="20" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2"/>
        <ellipse cx="16" cy="66" rx="6" ry="11" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="1.5" transform="rotate(28 16 66)"/>
        <circle cx="-10" cy="88" r="5" fill="#fff" stroke="#d5e1f0" stroke-width="1.2"/>
        <circle cx="0" cy="91" r="5" fill="#fff" stroke="#d5e1f0" stroke-width="1.2"/>
        <circle cx="10" cy="88" r="5" fill="#fff" stroke="#d5e1f0" stroke-width="1.2"/>
      </g>
    </g>

    <!-- Torso -->
    <g id="ottoBody">
      <path d="M104 226 C104 206, 256 206, 256 226 L248 338 C246 356, 114 356, 112 338 Z"
            fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2.5"/>
      <!-- Orange chest armor panel -->
      <path d="M128 214 L232 214 L216 334 C214 344, 146 344, 144 334 Z" fill="url(#orangeShell)"/>
      <!-- White Ui chest badge -->
      <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#ffffff" stroke-width="4.5"/>
      <text x="180" y="286" text-anchor="middle" font-family="Ubuntu, Liberation Sans, sans-serif" font-weight="800" font-size="30" fill="#ffffff">Ui</text>
      <!-- Subtle neck collar -->
      <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    </g>

    <!-- Head -->
    <g id="ottoHead" transform="translate(180, 126)">
      <!-- Antenna / ears -->
      <path d="M-92 -2 L-112 -74 C-114 -82, -102 -84, -98 -76 L-78 -18 Z" fill="url(#orangeShell)"/>
      <path d="M92 -2 L112 -74 C114 -82, 102 -84, 98 -76 L78 -18 Z" fill="url(#orangeShell)"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#orangeShell)"/>
      <ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#orangeShell)"/>

      <!-- Rounded helmet -->
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#whiteShell)" stroke="#d5e1f0" stroke-width="2.5"/>
      <!-- Orange center racing stripe -->
      <path d="M-26 -77 Q0 -80 26 -77 L20 -36 L-20 -36 Z" fill="url(#orangeShell)"/>

      <!-- Glossy dark visor -->
      <rect x="-66" y="-42" width="132" height="84" rx="30" fill="url(#visorGrad)" stroke="#334155" stroke-width="2"/>
      <!-- Visor highlight reflection -->
      <path d="M-48 -28 Q0 -36 48 -28" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>

      <!-- Happy crescent eyes (^ ^) -->
      <g id="ottoEyes">
        <path d="M-42 6 Q-24 -22 -6 6" fill="none" stroke="url(#eyeGlow)" stroke-width="11" stroke-linecap="round"/>
        <path d="M6 6 Q24 -22 42 6" fill="none" stroke="url(#eyeGlow)" stroke-width="11" stroke-linecap="round"/>
      </g>
      <!-- Soft rosy blush cheeks -->
      <ellipse cx="-44" cy="24" rx="10" ry="5" fill="rgba(251, 146, 60, 0.35)"/>
      <ellipse cx="44" cy="24" rx="10" ry="5" fill="rgba(251, 146, 60, 0.35)"/>

      <!-- Cheerful smile -->
      <path d="M-18 52 Q0 70 18 52 Z" fill="#1e293b"/>
    </g>
  </svg>`;
}

function baseCss() {
  return `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1920px; height: 1080px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background:
      radial-gradient(circle at 22% 20%, rgba(255, 255, 255, 0.98) 0%, rgba(235, 245, 255, 0.85) 45%, rgba(214, 234, 255, 0.92) 100%);
    color: #0f172a;
    position: relative;
  }
  .bg-orb { position: absolute; border-radius: 50%; pointer-events: none; filter: blur(4px); }
  .pill {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 10px 24px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.88);
    border: 1.5px solid rgba(56, 189, 248, 0.45);
    color: #0369a1; font-size: 20px; font-weight: 700; letter-spacing: 1px;
    box-shadow: 0 10px 30px rgba(14, 165, 233, 0.12);
  }
  .dot-orange { width: 10px; height: 10px; border-radius: 50%; background: #fa5a1e; }
  .logo-ring {
    width: 112px; height: 112px; border-radius: 50%;
    padding: 8px; background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 18px 40px rgba(15, 23, 42, 0.12), 0 0 0 2px rgba(56, 189, 248, 0.28);
    overflow: hidden; display: flex; align-items: center; justify-content: center;
  }
  .logo-ring img { width: 100%; height: 100%; object-fit: contain; }
  .fade-white { position: absolute; inset: 0; background: #f8fbff; opacity: 0; pointer-events: none; z-index: 90; }
  `;
}

function buildIntroHtml(logoDataUrl) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${baseCss()}</style></head><body>
    <!-- Soft airy sky-blue & light orange decorative shapes -->
    <div id="orb1" class="bg-orb" style="width:640px; height:640px; left:-140px; top:-160px; background:radial-gradient(circle, rgba(186,230,253,0.65), transparent 70%);"></div>
    <div id="orb2" class="bg-orb" style="width:520px; height:520px; right:-80px; bottom:-120px; background:radial-gradient(circle, rgba(255,215,190,0.58), transparent 70%);"></div>
    <div id="orb3" class="bg-orb" style="width:260px; height:260px; right:280px; top:70px; background:radial-gradient(circle, rgba(186,230,253,0.52), transparent 70%);"></div>

    <!-- Subtle crisp architectural grid dots -->
    <div style="position:absolute; inset:0; background-image:radial-gradient(rgba(14,116,144,0.10) 1.5px, transparent 1.5px); background-size:44px 44px;"></div>

    <!-- Decorative curved accent ring behind Otto -->
    <svg viewBox="0 0 1920 1080" style="position:absolute; inset:0; pointer-events:none;">
      <circle id="halo" cx="560" cy="540" r="290" fill="none" stroke="rgba(250,90,30,0.22)" stroke-width="5" stroke-dasharray="1830" stroke-dashoffset="1830"/>
      <circle id="halo2" cx="560" cy="540" r="340" fill="none" stroke="rgba(56,189,248,0.26)" stroke-width="3" stroke-dasharray="2140" stroke-dashoffset="2140"/>
      <!-- Sparkles around Otto's waving hand -->
      <g id="spark1" transform="translate(825, 315)" opacity="0">
        <path d="M0 -24 L6 -6 L24 0 L6 6 L0 24 L-6 6 L-24 0 L-6 -6 Z" fill="#ff8347"/>
      </g>
      <g id="spark2" transform="translate(880, 415)" opacity="0">
        <path d="M0 -18 L4.5 -4.5 L18 0 L4.5 4.5 L0 18 L-4.5 4.5 L-18 0 L-4.5 -4.5 Z" fill="#38bdf8"/>
      </g>
      <g id="spark3" transform="translate(335, 290)" opacity="0">
        <path d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4 Z" fill="#fb923c"/>
      </g>
    </svg>

    <!-- Contact shadow under Otto -->
    <div id="ottoShadow" style="position:absolute; left:405px; top:846px; width:310px; height:36px; border-radius:50%; background:radial-gradient(ellipse, rgba(15,23,42,0.18), transparent 72%);"></div>

    <!-- Otto Mascot -->
    <div id="ottoWrap" style="position:absolute; left:345px; top:280px; transform-origin:50% 90%;">
      ${ottoSvg()}
    </div>

    <!-- Brand Typography (Right Side) -->
    <div id="brandBlock" style="position:absolute; left:920px; top:300px; width:860px;">
      <div id="logoRow" style="display:flex; align-items:center; gap:24px; margin-bottom:26px;">
        <div class="logo-ring"><img src="${logoDataUrl}" alt="UiPath Community AJIET" /></div>
        <div class="pill"><span class="dot-orange"></span>WELCOME TO OUR CHANNEL</div>
      </div>

      <div id="titleLine" style="font-size:84px; font-weight:800; line-height:1.05; letter-spacing:-1px; color:#0f172a; margin-bottom:16px;">
        UiPath Community<br/><span style="color:#fa5a1e;">AJIET</span>
      </div>

      <div id="accentBar" style="width:0px; height:7px; border-radius:999px; background:linear-gradient(90deg, #fa5a1e 0%, #38bdf8 100%); margin-bottom:26px;"></div>

      <div id="tagline" style="font-size:34px; font-weight:600; color:#334155; letter-spacing:0.6px;">
        Learn <span style="color:#0284c7;">·</span> Automate <span style="color:#fa5a1e;">·</span> Innovate
      </div>
    </div>

    <!-- Subtle low-opacity transparent logo watermark in bottom-right corner -->
    <img id="wmLogo" src="${logoDataUrl}" alt="UiPath Community AJIET Watermark"
         style="position:absolute; right:48px; bottom:38px; width:215px; height:auto; opacity:0; pointer-events:none; z-index:20;" />

    <div id="fadeOverlay" class="fade-white"></div>

    <script>
      const $ = id => document.getElementById(id);
      const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
      const lerp = (a, b, t) => a + (b - a) * clamp(t);
      const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
      const easeBack = t => {
        t = clamp(t);
        const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };
      const seg = (t, a, b) => clamp((t - a) / Math.max(0.001, b - a));

      window.setT = function(t) {
        // Global gentle fade in & dissolve out (10.0s total)
        const fIn = 1 - easeOut(seg(t, 0.0, 0.45));
        const fOut = seg(t, 9.25, 10.0);
        $('fadeOverlay').style.opacity = String(Math.max(fIn, fOut));

        // Ambient floating orbs
        $('orb1').style.transform = \`translate(\${Math.sin(t * 0.7) * 28}px, \${Math.cos(t * 0.6) * 20}px)\`;
        $('orb2').style.transform = \`translate(\${Math.cos(t * 0.6) * -24}px, \${Math.sin(t * 0.5) * -18}px)\`;
        $('orb3').style.transform = \`translate(\${Math.sin(t * 0.9) * 18}px, \${Math.cos(t * 0.8) * 16}px)\`;

        // Halo rings draw around Otto
        $('halo').style.strokeDashoffset = String(lerp(1830, 0, easeOut(seg(t, 0.8, 2.8))));
        $('halo2').style.strokeDashoffset = String(lerp(2140, 0, easeOut(seg(t, 1.2, 3.4))));

        // Otto cheerful hop-in entrance + squash & stretch landing!
        const enterP = seg(t, 0.15, 1.35);
        const enterX = lerp(-460, 0, easeOut(enterP));
        const hopArc = enterP < 1 ? -Math.abs(Math.sin(enterP * Math.PI * 2)) * 90 * (1 - enterP * 0.35) : 0;
        const idleBounce = enterP >= 1 ? -Math.abs(Math.sin((t - 1.35) * 3.8)) * 12 : 0;
        const squash = (t > 1.28 && t < 1.65) ? Math.sin(((t - 1.28) / 0.37) * Math.PI) * 0.08 : 0;

        $('ottoWrap').style.transform = \`translate(\${enterX.toFixed(1)}px, \${(hopArc + idleBounce).toFixed(1)}px) scale(\${(1 + squash).toFixed(3)}, \${(1 - squash).toFixed(3)})\`;
        $('ottoShadow').style.transform = \`translateX(\${enterX.toFixed(1)}px) scale(\${(1 - Math.abs(hopArc + idleBounce) / 260).toFixed(3)})\`;

        // Head cheerful tilt + eye blink
        const tilt = Math.sin(t * 2.4) * 4.5;
        $('ottoHead').setAttribute('transform', \`translate(180, 126) rotate(\${tilt.toFixed(2)})\`);
        const isBlink = (t > 3.6 && t < 3.74) || (t > 6.8 && t < 6.94);
        $('ottoEyes').setAttribute('transform', \`scale(1, \${isBlink ? 0.12 : 1})\`);

        // ENERGETIC CHEERFUL RIGHT-HAND WAVE!
        const waveOn = easeOut(seg(t, 1.15, 1.65));
        const baseShoulder = lerp(-15, -135, waveOn);
        const waveSwing = waveOn * Math.sin(t * 9.8) * 20;
        $('ottoArmR').setAttribute('transform', \`translate(264, 240) rotate(\${baseShoulder.toFixed(1)})\`);
        $('ottoForearmR').setAttribute('transform', \`translate(16, 18) rotate(\${waveSwing.toFixed(1)})\`);
        // Gentle happy left arm sway
        $('ottoArmL').setAttribute('transform', \`translate(96, 240) rotate(\${(Math.sin(t * 3.8) * 6).toFixed(1)})\`);

        // Sparkle bursts near Otto's waving hand
        const sp1 = Math.max(0, Math.sin(t * 4.6)) * seg(t, 1.4, 1.8);
        const sp2 = Math.max(0, Math.sin(t * 4.6 + 1.8)) * seg(t, 1.5, 1.9);
        const sp3 = Math.max(0, Math.sin(t * 3.9 + 0.9)) * seg(t, 1.7, 2.2);
        $('spark1').setAttribute('opacity', sp1.toFixed(2));
        $('spark1').setAttribute('transform', \`translate(815, 315) scale(\${(0.6 + sp1 * 0.5).toFixed(2)}) rotate(\${(t * 45).toFixed(1)})\`);
        $('spark2').setAttribute('opacity', sp2.toFixed(2));
        $('spark2').setAttribute('transform', \`translate(875, 420) scale(\${(0.5 + sp2 * 0.55).toFixed(2)}) rotate(\${(-t * 40).toFixed(1)})\`);
        $('spark3').setAttribute('opacity', sp3.toFixed(2));
        $('spark3').setAttribute('transform', \`translate(325, 290) scale(\${(0.5 + sp3 * 0.5).toFixed(2)}) rotate(\${(t * 36).toFixed(1)})\`);

        // Crisp Brand Text Entrances
        const lp = easeBack(seg(t, 1.4, 2.15));
        $('logoRow').style.opacity = String(seg(t, 1.4, 1.9));
        $('logoRow').style.transform = \`translateY(\${lerp(28, 0, lp).toFixed(1)}px)\`;

        const tp = easeOut(seg(t, 1.85, 2.65));
        $('titleLine').style.opacity = String(tp);
        $('titleLine').style.transform = \`translateX(\${lerp(42, 0, tp).toFixed(1)}px)\`;

        $('accentBar').style.width = (lerp(0, 460, easeOut(seg(t, 2.5, 3.3)))).toFixed(1) + 'px';

        const gp = easeOut(seg(t, 2.9, 3.6));
        $('tagline').style.opacity = String(gp);
        $('tagline').style.transform = \`translateY(\${lerp(22, 0, gp).toFixed(1)}px)\`;

        // Low-opacity watermark fades gently into bottom-right corner
        $('wmLogo').style.opacity = String((easeOut(seg(t, 1.0, 2.2)) * 0.22).toFixed(3));
      };
    </script>
  </body></html>`;
}

function buildOutroHtml(logoDataUrl) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${baseCss()}</style></head><body>
    <div id="orb1" class="bg-orb" style="width:620px; height:620px; right:-120px; top:-160px; background:radial-gradient(circle, rgba(186,230,253,0.68), transparent 70%);"></div>
    <div id="orb2" class="bg-orb" style="width:520px; height:520px; left:-90px; bottom:-120px; background:radial-gradient(circle, rgba(255,215,190,0.60), transparent 70%);"></div>
    <div style="position:absolute; inset:0; background-image:radial-gradient(rgba(14,116,144,0.10) 1.5px, transparent 1.5px); background-size:44px 44px;"></div>

    <!-- Floating celebratory confetti dots -->
    <svg id="confetti" viewBox="0 0 1920 1080" style="position:absolute; inset:0; pointer-events:none;">
      ${Array.from({ length: 18 }, (_, i) => {
        const col = i % 3 === 0 ? '#fa5a1e' : i % 3 === 1 ? '#38bdf8' : '#fbbf24';
        const cx = 140 + (i * 97) % 1640;
        const cy = 120 + (i * 151) % 780;
        return `<circle id="cf${i}" cx="${cx}" cy="${cy}" r="${6 + (i % 4) * 2}" fill="${col}" opacity="0"/>`;
      }).join('')}
      <!-- Cute floating heart above Otto -->
      <g id="heart" transform="translate(380, 270)" opacity="0">
        <path d="M0 16 C-28 -8 -28 -36 0 -22 C28 -36 28 -8 0 16 Z" fill="#fa5a1e"/>
      </g>
    </svg>

    <!-- Contact shadow + Otto (Left) -->
    <div id="ottoShadow" style="position:absolute; left:210px; top:866px; width:300px; height:34px; border-radius:50%; background:radial-gradient(ellipse, rgba(15,23,42,0.17), transparent 72%);"></div>
    <div id="ottoWrap" style="position:absolute; left:155px; top:300px; transform-origin:50% 90%;">
      ${ottoSvg()}
    </div>

    <!-- Top Brand Header -->
    <div id="headBlock" style="position:absolute; left:680px; top:112px; width:1120px;">
      <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px;">
        <div class="logo-ring" style="width:82px; height:82px;"><img src="${logoDataUrl}" alt="UiPath Community AJIET" /></div>
        <div class="pill" style="font-size:18px;"><span class="dot-orange"></span>UiPath Community AJIET</div>
      </div>
      <div style="font-size:74px; font-weight:800; line-height:1.05; color:#0f172a; margin-bottom:10px;">
        Thanks for <span style="color:#fa5a1e;">Watching!</span>
      </div>
      <div style="font-size:28px; font-weight:600; color:#475569;">
        Keep building, keep automating — see you in the next tutorial.
      </div>
    </div>

    <!-- Creative YouTube End-Screen Cards (Right) -->
    <div id="cards" style="position:absolute; left:680px; top:430px; width:1120px; display:grid; grid-template-columns:1.35fr 0.85fr; gap:30px; align-items:stretch;">
      <!-- Watch Next Placeholder Frame -->
      <div id="nextCard" style="background:rgba(255,255,255,0.92); border:2.5px solid #bae6fd; border-radius:24px; padding:26px; box-shadow:0 24px 54px rgba(14,116,144,0.14); display:flex; flex-direction:column; gap:14px;">
        <div style="font-size:15px; font-weight:800; letter-spacing:1.5px; color:#0284c7;">UP NEXT • WATCH MORE</div>
        <div style="flex:1; min-height:240px; border-radius:16px; background:linear-gradient(135deg, #e0f2fe 0%, #fff1e6 100%); border:2px dashed #7dd3fc; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;">
          <div id="playPulse" style="width:78px; height:78px; border-radius:50%; background:#fa5a1e; color:#fff; display:flex; align-items:center; justify-content:center; font-size:32px; box-shadow:0 14px 30px rgba(250,90,30,0.35);">▶</div>
          <div style="font-size:20px; font-weight:700; color:#0f172a;">Next Tutorial Video</div>
        </div>
      </div>

      <!-- Subscribe + Bell Card -->
      <div id="subCard" style="background:rgba(255,255,255,0.94); border:2.5px solid #fed7aa; border-radius:24px; padding:30px; box-shadow:0 24px 54px rgba(250,90,30,0.12); display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:18px;">
        <div style="width:94px; height:94px; border-radius:50%; padding:8px; background:#fff; box-shadow:0 10px 26px rgba(15,23,42,0.10); border:2px solid #bae6fd; overflow:hidden; display:flex; align-items:center; justify-content:center;">
          <img src="${logoDataUrl}" style="width:100%; height:100%; object-fit:contain;" />
        </div>
        <div style="font-size:24px; font-weight:800; color:#0f172a;">Join the Community</div>
        <div id="subBtn" style="padding:14px 34px; border-radius:999px; background:#fa5a1e; color:#fff; font-size:22px; font-weight:800; box-shadow:0 12px 26px rgba(250,90,30,0.35);">
          Subscribe
        </div>
        <div id="bell" style="font-size:18px; font-weight:700; color:#475569;">🔔 Turn on notifications</div>
      </div>
    </div>

    <!-- Bottom tagline pill -->
    <div id="botPill" style="position:absolute; left:680px; top:846px; font-size:22px; font-weight:700; color:#0369a1; letter-spacing:1.2px;">
      UiPath Community AJIET <span style="color:#fa5a1e;">— Learn. Automate. Innovate.</span>
    </div>

    <!-- Cursor + ripple for Subscribe click -->
    <div id="ripple" style="position:absolute; width:74px; height:74px; border-radius:50%; border:4px solid #fa5a1e; opacity:0; transform:translate(-50%,-50%) scale(0.2); z-index:70;"></div>
    <svg id="cursor" viewBox="0 0 28 28" width="38" height="38" style="position:absolute; z-index:75; opacity:0; filter:drop-shadow(0 6px 12px rgba(15,23,42,0.28));">
      <path d="M4 3 L4 23 L9.5 18 L14 26 L17.5 24 L13 16 L20 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
    </svg>

    <div id="fadeOverlay" class="fade-white"></div>

    <script>
      const $ = id => document.getElementById(id);
      const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
      const lerp = (a, b, t) => a + (b - a) * clamp(t);
      const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
      const easeBack = t => {
        t = clamp(t); const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };
      const seg = (t, a, b) => clamp((t - a) / Math.max(0.001, b - a));

      window.setT = function(t) {
        const fIn = 1 - easeOut(seg(t, 0.0, 0.45));
        const fOut = seg(t, 9.2, 10.0);
        $('fadeOverlay').style.opacity = String(Math.max(fIn, fOut));

        $('orb1').style.transform = \`translate(\${Math.sin(t * 0.7) * 24}px, \${Math.cos(t * 0.5) * 18}px)\`;
        $('orb2').style.transform = \`translate(\${Math.cos(t * 0.6) * -20}px, \${Math.sin(t * 0.6) * -16}px)\`;

        // Otto gentle cheerful entrance + happy double wave goodbye
        const op = easeOut(seg(t, 0.1, 1.0));
        const bob = -Math.abs(Math.sin(t * 3.6)) * 10;
        $('ottoWrap').style.transform = \`translate(\${lerp(-220, 0, op).toFixed(1)}px, \${bob.toFixed(1)}px)\`;
        $('ottoShadow').style.transform = \`translateX(\${lerp(-220, 0, op).toFixed(1)}px) scale(\${(1 - Math.abs(bob)/180).toFixed(3)})\`;

        $('ottoHead').setAttribute('transform', \`translate(180, 126) rotate(\${(Math.sin(t * 2.5) * 4).toFixed(1)})\`);
        const isBlink = (t > 2.9 && t < 3.04) || (t > 6.6 && t < 6.74);
        $('ottoEyes').setAttribute('transform', \`scale(1, \${isBlink ? 0.12 : 1})\`);

        // Right arm wave goodbye
        const rWave = easeOut(seg(t, 0.7, 1.2));
        $('ottoArmR').setAttribute('transform', \`translate(264, 240) rotate(\${lerp(-10, -135, rWave).toFixed(1)})\`);
        $('ottoForearmR').setAttribute('transform', \`translate(16, 18) rotate(\${(rWave * Math.sin(t * 9.0) * 18).toFixed(1)})\`);
        // Left arm cheerful half-wave
        $('ottoArmL').setAttribute('transform', \`translate(96, 240) rotate(\${(rWave * (115 + Math.sin(t * 8.2) * 14)).toFixed(1)})\`);

        // Floating heart gently rises above Otto
        const hp = seg(t, 1.3, 6.5);
        const hVis = Math.min(seg(t, 1.3, 1.9), 1 - seg(t, 7.5, 8.6));
        $('heart').setAttribute('opacity', String(hVis));
        $('heart').setAttribute('transform', \`translate(\${(380 + Math.sin(t * 3) * 14).toFixed(1)}, \${lerp(330, 210, hp).toFixed(1)}) scale(\${(0.9 + Math.sin(t * 5) * 0.1).toFixed(2)})\`);

        // Text & end-screen cards animate in
        const hd = easeOut(seg(t, 0.45, 1.2));
        $('headBlock').style.opacity = String(hd);
        $('headBlock').style.transform = \`translateY(\${lerp(28, 0, hd).toFixed(1)}px)\`;

        const nc = easeBack(seg(t, 0.9, 1.65));
        $('nextCard').style.opacity = String(seg(t, 0.9, 1.4));
        $('nextCard').style.transform = \`scale(\${lerp(0.88, 1, nc).toFixed(3)})\`;
        $('playPulse').style.transform = \`scale(\${(1 + Math.sin(t * 4.2) * 0.06).toFixed(3)})\`;

        const sc = easeBack(seg(t, 1.2, 1.95));
        $('subCard').style.opacity = String(seg(t, 1.2, 1.7));
        $('subCard').style.transform = \`scale(\${lerp(0.88, 1, sc).toFixed(3)})\`;

        $('botPill').style.opacity = String(easeOut(seg(t, 1.8, 2.5)));

        // Cursor flies in and clicks dead-center on the Subscribe button at t=4.6s!
        const cVis = t >= 3.2 && t < 6.6;
        $('cursor').style.opacity = cVis ? '1' : '0';
        const cp = easeOut(seg(t, 3.2, 4.45));
        $('cursor').style.left = lerp(1280, 1585, cp) + 'px';
        $('cursor').style.top = lerp(890, 628, cp) + 'px';

        if (t >= 4.55 && t < 5.15) {
          const rp = (t - 4.55) / 0.6;
          $('ripple').style.opacity = String((1 - rp) * 0.9);
          $('ripple').style.left = '1585px';
          $('ripple').style.top = '628px';
          $('ripple').style.transform = \`translate(-50%,-50%) scale(\${0.25 + rp * 1.2})\`;
        } else {
          $('ripple').style.opacity = '0';
        }

        if (t >= 4.6) {
          $('subBtn').textContent = '✓ Subscribed';
          $('subBtn').style.background = '#0284c7';
          $('subBtn').style.boxShadow = '0 12px 28px rgba(2,132,199,0.34)';
          const bellShake = t < 5.6 ? Math.sin(t * 36) * 14 : 0;
          $('bell').style.transform = \`rotate(\${bellShake.toFixed(1)}deg)\`;
          $('bell').style.color = '#0284c7';
          $('bell').textContent = '🔔 Notifications On!';
        } else {
          $('subBtn').textContent = 'Subscribe';
          $('subBtn').style.background = '#fa5a1e';
          $('bell').style.transform = 'none';
          $('bell').style.color = '#475569';
          $('bell').textContent = '🔔 Turn on notifications';
        }

        // Gentle confetti drift + burst at subscribe click!
        for (let i = 0; i < 18; i++) {
          const el = $('cf' + i);
          const on = t >= 4.6 ? 0.65 : seg(t, 1.5 + i * 0.08, 2.2 + i * 0.08) * 0.35;
          el.setAttribute('opacity', on.toFixed(2));
          el.setAttribute('transform', \`translate(\${(Math.sin(t * 1.4 + i) * 18).toFixed(1)}, \${(Math.cos(t * 1.1 + i * 0.7) * 14).toFixed(1)})\`);
        }
      };
    </script>
  </body></html>`;
}

async function renderBumper({ mode, outMp4, ffmpegBin, logoPath, durationSec = 10, fps = 30 }) {
  const mime = path.extname(logoPath || '').toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const logoDataUrl = loadDataUrl(logoPath, mime);
  const html = mode === 'intro' ? buildIntroHtml(logoDataUrl) : buildOutroHtml(logoDataUrl);
  const totalFrames = Math.round(durationSec * fps);

  fs.mkdirSync(path.dirname(outMp4), { recursive: true });
  const ff = spawn(ffmpegBin, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(fps),
    '-i', '-',
    '-vf', `fps=${fps},format=yuv420p`,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-r', String(fps),
    '-pix_fmt', 'yuv420p',
    '-color_range', 'tv',
    '-an',
    outMp4,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let err = '';
  ff.stderr.on('data', d => { err += d.toString(); if (err.length > 3000) err = err.slice(-3000); });

  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    await page.evaluate(tt => window.setT(tt), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92, fullPage: false });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await browser.close();
  const code = await new Promise(r => ff.on('close', r));
  if (code !== 0) throw new Error(`FFmpeg failed for ${mode}: ${err}`);
  return { ok: true, mode, frames: totalFrames, fps, outMp4 };
}

const cfgPath = process.argv[2];
if (!cfgPath || !fs.existsSync(cfgPath)) {
  console.error('Usage: node otto_bumpers.mjs <config.json>');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
const res = await renderBumper(cfg);
console.log(JSON.stringify(res));
