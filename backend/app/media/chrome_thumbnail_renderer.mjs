import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [, , jobPath] = process.argv;
if (!jobPath) {
  console.error('Usage: node chrome_thumbnail_renderer.mjs <job.json>');
  process.exit(1);
}

const job = JSON.parse(fs.readFileSync(jobPath, 'utf-8'));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function loadDataUrl(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  const ext = path.extname(filePath).toLowerCase().replace('.', '') || 'png';
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const VARIANTS = [
  {
    bg: 'radial-gradient(circle at 78% 48%, rgba(250, 70, 22, 0.34), transparent 52%), linear-gradient(135deg, #050507 0%, #0d0f14 55%, #160c08 100%)',
    accent: '#fa4616',
    accentSoft: 'rgba(250, 70, 22, 0.16)',
    secondary: '#fb923c',
    stripe: 'rgba(250, 70, 22, 0.14)',
  },
  {
    bg: 'radial-gradient(circle at 78% 48%, rgba(250, 70, 22, 0.32), transparent 50%), radial-gradient(circle at 18% 85%, rgba(6, 182, 212, 0.18), transparent 45%), linear-gradient(135deg, #05070b 0%, #0b111c 60%, #140b07 100%)',
    accent: '#fa4616',
    accentSoft: 'rgba(6, 182, 212, 0.15)',
    secondary: '#38bdf8',
    stripe: 'rgba(56, 189, 248, 0.10)',
  },
  {
    bg: 'radial-gradient(circle at 80% 50%, rgba(245, 158, 11, 0.28), transparent 52%), linear-gradient(135deg, #070709 0%, #14100d 55%, #1f0d05 100%)',
    accent: '#fa4616',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    secondary: '#fbbf24',
    stripe: 'rgba(250, 70, 22, 0.18)',
  },
  {
    bg: 'radial-gradient(circle at 78% 50%, rgba(225, 29, 72, 0.28), transparent 50%), radial-gradient(circle at 20% 20%, rgba(250, 70, 22, 0.16), transparent 45%), linear-gradient(135deg, #060609 0%, #110c12 58%, #180a08 100%)',
    accent: '#fa4616',
    accentSoft: 'rgba(244, 63, 94, 0.16)',
    secondary: '#fb7185',
    stripe: 'rgba(244, 63, 94, 0.12)',
  },
];

const variant = VARIANTS[Math.abs(Number(job.variantIndex || 0)) % VARIANTS.length];
const mascotDataUrl = loadDataUrl(job.mascotPath);
const logoDataUrl = loadDataUrl(job.logoPath);

const words = String(job.title || 'UIPATH AUTOMATION!').trim().split(/\s+/);
const splitAt = Math.max(1, Math.ceil(words.length / 2));
const lineMain = escapeHtml(words.slice(0, splitAt).join(' '));
const lineAccent = escapeHtml(words.slice(splitAt).join(' '));
const titleSize = words.length > 5 ? 66 : words.length > 3 ? 76 : 84;

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 720px;
    overflow: hidden;
    font-family: 'Inter', 'Segoe UI', 'Liberation Sans', Arial, sans-serif;
    background: #050507;
    color: #ffffff;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 720px;
    background: ${variant.bg};
    padding: 52px 60px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
  }
  .diagonal-accent {
    position: absolute;
    right: -120px;
    top: -80px;
    width: 520px;
    height: 920px;
    background: linear-gradient(180deg, ${variant.stripe}, transparent);
    transform: rotate(18deg);
    border-left: 2px solid rgba(250, 70, 22, 0.35);
    pointer-events: none;
  }
  .top-bar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 760px;
  }
  .channel-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 10px 18px;
    border-radius: 999px;
    background: rgba(15, 15, 18, 0.85);
    border: 1.5px solid rgba(250, 70, 22, 0.55);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  }
  .channel-logo {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    object-fit: cover;
    border: 1.5px solid #fa4616;
  }
  .channel-name {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: #ffffff;
  }
  .category-badge {
    padding: 10px 18px;
    border-radius: 10px;
    background: ${variant.accent};
    color: #ffffff;
    font-size: 16px;
    font-weight: 900;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    box-shadow: 0 8px 24px rgba(250, 70, 22, 0.35);
  }
  .hero {
    position: relative;
    z-index: 2;
    width: 740px;
    margin-top: 8px;
  }
  .title {
    font-size: ${titleSize}px;
    font-weight: 900;
    line-height: 1.06;
    letter-spacing: -1.5px;
    text-shadow: 0 8px 28px rgba(0, 0, 0, 0.7);
  }
  .title-accent {
    color: ${variant.secondary};
    display: inline;
  }
  .subtitle-box {
    margin-top: 22px;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 12px 20px;
    border-radius: 12px;
    background: rgba(15, 23, 42, 0.82);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-left: 4px solid ${variant.accent};
    font-size: 21px;
    font-weight: 600;
    color: #e2e8f0;
  }
  .bottom-bar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .tag-chip {
    padding: 8px 16px;
    border-radius: 8px;
    background: ${variant.accentSoft};
    border: 1px solid rgba(255, 255, 255, 0.16);
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
    letter-spacing: 0.6px;
  }
  .mascot-stage {
    position: absolute;
    right: 64px;
    top: 140px;
    width: 400px;
    height: 440px;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .mascot-glow {
    position: absolute;
    width: 390px;
    height: 390px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(250, 70, 22, 0.55) 0%, rgba(250, 70, 22, 0.14) 52%, transparent 74%);
    filter: blur(10px);
  }
  .mascot-ring {
    position: absolute;
    width: 372px;
    height: 372px;
    border-radius: 50%;
    border: 2.5px dashed rgba(250, 70, 22, 0.55);
  }
  .mascot-frame {
    position: relative;
    z-index: 3;
    width: 340px;
    height: 340px;
    border-radius: 50%;
    overflow: hidden;
    border: 4px solid #fa4616;
    background: #050507;
    box-shadow: 0 20px 44px rgba(0, 0, 0, 0.75);
  }
  .mascot-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(1.38) translateY(36px);
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-overlay"></div>
    <div class="diagonal-accent"></div>

    <div class="top-bar">
      <div class="channel-pill">
        ${logoDataUrl ? `<img class="channel-logo" src="${logoDataUrl}" alt="UiPath AJIET" />` : ''}
        <span class="channel-name">UiPath Community AJIET</span>
      </div>
      <div class="category-badge">${escapeHtml(job.badge || 'TUTORIAL')}</div>
    </div>

    <div class="hero">
      <h1 class="title">
        ${lineMain}${lineAccent ? ` <span class="title-accent">${lineAccent}</span>` : ''}
      </h1>
      <div class="subtitle-box">${escapeHtml(job.subtitle || 'AI-Powered RPA & Automation')}</div>
    </div>

    <div class="bottom-bar">
      <span class="tag-chip">${escapeHtml(job.tag1 || 'UiPath Studio')}</span>
      <span class="tag-chip">${escapeHtml(job.tag2 || 'AJIET SDC')}</span>
      <span class="tag-chip">${escapeHtml(job.tag3 || '1080p HD')}</span>
    </div>

    <div class="mascot-stage">
      <div class="mascot-glow"></div>
      <div class="mascot-ring"></div>
      <div class="mascot-frame">
        ${mascotDataUrl ? `<img class="mascot-img" src="${mascotDataUrl}" alt="AURI Mascot" />` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;

const chrome = findChrome();
if (!chrome) {
  console.error('Chrome binary not found');
  process.exit(2);
}

const tmpHtml = path.join(path.dirname(job.outputPath), `.thumb_${Date.now()}.html`);
fs.writeFileSync(tmpHtml, html, 'utf-8');
try {
  execFileSync(
    chrome,
    [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--window-size=1280,720',
      `--screenshot=${job.outputPath}`,
      `file://${tmpHtml}`,
    ],
    { stdio: 'pipe' }
  );
} finally {
  if (fs.existsSync(tmpHtml)) fs.unlinkSync(tmpHtml);
}
