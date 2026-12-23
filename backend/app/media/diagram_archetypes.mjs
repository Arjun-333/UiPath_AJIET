/**
 * Official AUTONOMIA 11 Animated Diagram Archetypes (R01-R11)
 * Data-driven, dark-studio obsidian (#080c14) vector SVG generators with continuous
 * deterministic motion driven by `phase` (0.0 -> 1.0) and `activeIdx` (0..3).
 *
 * Strictly enforces AUTONOMIA_VISUAL_PRODUCTION_STANDARD.md:
 * - Zero static reference JPGs
 * - Zero fabricated KPIs or fake benchmark numbers
 * - Zero watermarks or AI micro-text typos
 * - Disciplined orange (#fa4616) / cyan (#38bdf8) / emerald (#10b981) palette
 */

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function trunc(str, maxLen = 40) {
  const s = String(str || '').trim();
  return s.length <= maxLen ? s : `${s.slice(0, maxLen - 1).trim()}…`;
}

function wrapLines(str, maxChars = 22, maxLines = 2) {
  const words = String(str || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ` ${w}`;
    else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (words.length && lines.length === maxLines) {
    const joined = lines.join(' ');
    if (joined.length < String(str || '').trim().length) {
      lines[maxLines - 1] = trunc(lines[maxLines - 1], maxChars - 1);
    }
  }
  return lines;
}

function ptsOf(job, count = 4) {
  const raw = (job.points || []).map(p => String(p || '').trim()).filter(Boolean);
  const uniq = [...new Set(raw)];
  const defaults = [
    job.title || 'Core Stage',
    'Structured data flow',
    'Validation & routing',
    'Verified outcome',
  ];
  while (uniq.length < count) {
    uniq.push(defaults[uniq.length % defaults.length]);
  }
  return uniq.slice(0, count);
}

function defsBlock() {
  return `
    <defs>
      <linearGradient id="gOrangeCyan" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#fa4616" />
        <stop offset="100%" stop-color="#38bdf8" />
      </linearGradient>
      <linearGradient id="gCyanEmerald" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#38bdf8" />
        <stop offset="100%" stop-color="#10b981" />
      </linearGradient>
      <linearGradient id="gScanBeam" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0" />
        <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.72" />
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="gHubGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fa4616" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#fa4616" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="gCyanGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
      </radialGradient>
      <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="5" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>`;
}

function subtleGrid(W, H) {
  let out = '';
  for (let x = 0; x <= W; x += 64) out += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#1e293b" stroke-opacity="0.35" stroke-width="1"/>`;
  for (let y = 0; y <= H; y += 64) out += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#1e293b" stroke-opacity="0.35" stroke-width="1"/>`;
  return out;
}

function svgCard(x, y, w, h, kicker, text, accent, active, opts = {}) {
  const stroke = active ? accent : '#243044';
  const sw = active ? 3 : 2;
  const fill = active ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.78)';
  const op = active ? 1 : (opts.dimOpacity ?? 0.78);
  const lines = wrapLines(text, opts.maxChars || Math.max(14, Math.floor((w - 44) / 11)), 2);
  const glow = active ? `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="18" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="6" filter="url(#softGlow)"/>` : '';
  return `
    <g opacity="${op}">
      ${glow}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />
      <rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="${accent}" opacity="${active ? 1 : 0.65}" />
      <text x="${x + 24}" y="${y + 42}" font-family="Ubuntu, sans-serif" font-size="14" font-weight="700" letter-spacing="1.2" fill="${accent}">${esc(kicker)}</text>
      ${lines.map((ln, i) => `<text x="${x + 24}" y="${y + 78 + i * 30}" font-family="Ubuntu, sans-serif" font-size="22" font-weight="700" fill="#f8fafc">${esc(ln)}</text>`).join('')}
      ${opts.sub ? `<text x="${x + 24}" y="${y + h - 20}" font-family="Ubuntu, sans-serif" font-size="15" fill="#94a3b8">${esc(trunc(opts.sub, 38))}</text>` : ''}
    </g>`;
}

function packetOnPath(pathD, t, color = '#fbbf24', r = 7) {
  return `<circle r="${r}" fill="${color}" filter="url(#softGlow)"><animateMotion dur="0.01s" begin="0s" fill="freeze" path="${pathD}" keyPoints="${t.toFixed(3)};${t.toFixed(3)}" keyTimes="0;1" calcMode="linear"/></circle>`;
}

function pointOnQuad(p0, p1, p2, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

function movingDot(x, y, color = '#fbbf24', r = 7) {
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + 4}" fill="${color}" opacity="0.28"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${color}" />`;
}

// -----------------------------------------------------------------------------
// R01: architecture_loop (Continuous 4-quadrant enterprise loop)
// -----------------------------------------------------------------------------
function renderR01Loop(job, phase, activeIdx) {
  const W = 1824, H = 640, cx = W / 2, cy = H / 2;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 4) ? job.flowLabels : ['01 DISCOVER', '02 ANALYZE', '03 EXECUTE', '04 MONITOR'];
  const colors = ['#fa4616', '#38bdf8', '#10b981', '#fbbf24'];
  const hub = trunc(job.hubLabel || job.title || 'Core Loop', 22);
  const dash = (-phase * 220).toFixed(1);
  const ringR = 175;
  const ang = phase * Math.PI * 2;
  const dot1 = { x: cx + Math.cos(ang) * ringR, y: cy + Math.sin(ang) * ringR };
  const dot2 = { x: cx + Math.cos(ang + Math.PI) * ringR, y: cy + Math.sin(ang + Math.PI) * ringR };
  const coords = [
    { x: 110, y: 58 },
    { x: W - 530, y: 58 },
    { x: W - 530, y: H - 208 },
    { x: 110, y: H - 208 },
  ];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="${cx}" cy="${cy}" r="240" fill="url(#gHubGlow)"/>
    <circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="#243044" stroke-width="10"/>
    <circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="url(#gOrangeCyan)" stroke-width="4" stroke-dasharray="28 24" stroke-dashoffset="${dash}"/>
    ${coords.map((c, i) => `<line x1="${c.x + (i === 0 || i === 3 ? 420 : 0)}" y1="${c.y + 75}" x2="${cx}" y2="${cy}" stroke="${activeIdx === i ? colors[i] : '#334155'}" stroke-width="${activeIdx === i ? 3 : 2}" stroke-dasharray="8 8" stroke-dashoffset="${dash}"/>`).join('')}
    <circle cx="${cx}" cy="${cy}" r="96" fill="#0f172a" stroke="#fa4616" stroke-width="4" filter="url(#softGlow)"/>
    <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" letter-spacing="1.4" fill="#fb923c">CONTINUOUS LOOP</text>
    <text x="${cx}" y="${cy + 20}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="22" font-weight="700" fill="#ffffff">${esc(hub)}</text>
    ${movingDot(dot1.x, dot1.y, '#fa4616', 8)}
    ${movingDot(dot2.x, dot2.y, '#38bdf8', 7)}
    ${coords.map((c, i) => svgCard(c.x, c.y, 420, 150, labels[i], pts[i], colors[i], activeIdx === i)).join('')}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R02: branching_router_flow (Trigger -> Diamond Router -> 3 Parallel Outputs)
// -----------------------------------------------------------------------------
function renderR02BranchingRouter(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 4) ? job.flowLabels : ['TRIGGER EVENT', 'ROUTE A (PRIMARY)', 'ROUTE B (RETRY / ALT)', 'ROUTE C (MONITOR)'];
  const colors = ['#fa4616', '#10b981', '#fbbf24', '#38bdf8'];
  const dash = (-phase * 180).toFixed(1);
  const rx = 740, ry = 320;
  const tIn = (phase * 1.4) % 1;
  const inPt = { x: 470 + (rx - 135 - 470) * tIn, y: 320 };
  const branches = [
    { y: 120, p1: { x: 1020, y: 270 }, p2: { x: 1230, y: 120 }, col: '#10b981', tag: 'MATCH / VALID' },
    { y: 320, p1: { x: 1050, y: 320 }, p2: { x: 1230, y: 320 }, col: '#fbbf24', tag: 'RETRY / DEFER' },
    { y: 520, p1: { x: 1020, y: 370 }, p2: { x: 1230, y: 520 }, col: '#38bdf8', tag: 'LOG / NOTIFY' },
  ];
  const activeBranch = Math.min(2, Math.max(0, activeIdx - 1));
  const outT = (phase * 1.4) % 1;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="${rx}" cy="${ry}" r="185" fill="url(#gCyanGlow)"/>
    <line x1="470" y1="320" x2="${rx - 125}" y2="320" stroke="#334155" stroke-width="10" stroke-linecap="round"/>
    <line x1="470" y1="320" x2="${rx - 125}" y2="320" stroke="#fa4616" stroke-width="4" stroke-dasharray="18 14" stroke-dashoffset="${dash}"/>
    ${branches.map((b, i) => {
      const p0 = { x: rx + 125, y: ry };
      const d = `M ${p0.x} ${p0.y} Q ${b.p1.x} ${b.p1.y} ${b.p2.x} ${b.p2.y}`;
      const isAct = activeIdx === i + 1;
      const dot = pointOnQuad(p0, b.p1, b.p2, outT);
      return `<path d="${d}" fill="none" stroke="${isAct ? b.col : '#1e293b'}" stroke-width="10" stroke-linecap="round" opacity="${isAct ? 0.35 : 0.7}"/>
              <path d="${d}" fill="none" stroke="${b.col}" stroke-width="${isAct ? 4 : 2}" stroke-dasharray="16 12" stroke-dashoffset="${dash}" opacity="${isAct ? 1 : 0.38}"/>
              <text x="${b.p1.x - 10}" y="${b.p2.y - 14}" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" fill="${b.col}" opacity="${isAct ? 1 : 0.5}">${b.tag}</text>
              ${isAct ? movingDot(dot.x, dot.y, b.col, 8) : ''}`;
    }).join('')}
    ${movingDot(inPt.x, inPt.y, '#fa4616', 8)}
    ${svgCard(70, 235, 400, 170, labels[0], pts[0], colors[0], activeIdx === 0)}
    <g>
      <polygon points="${rx},${ry - 120} ${rx + 128},${ry} ${rx},${ry + 120} ${rx - 128},${ry}" fill="#0f172a" stroke="#38bdf8" stroke-width="4" filter="url(#softGlow)"/>
      <text x="${rx}" y="${ry - 10}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="14" font-weight="700" letter-spacing="1.4" fill="#38bdf8">DECISION ROUTER</text>
      <text x="${rx}" y="${ry + 22}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="22" font-weight="700" fill="#ffffff">IF / ELSE</text>
    </g>
    ${branches.map((b, i) => svgCard(1230, b.y - 72, 510, 144, labels[i + 1], pts[i + 1], b.col, activeIdx === i + 1 || (activeIdx === 0 && i === activeBranch))).join('')}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R03: document_scan_pipeline (Document -> Optical Beam -> Extracted Fields -> Target)
// -----------------------------------------------------------------------------
function renderR03DocumentScan(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const dash = (-phase * 180).toFixed(1);
  const scanY = 160 + (Math.sin(phase * Math.PI * 2) * 0.5 + 0.5) * 310;
  const fields = [pts[1], pts[2], pts[3]];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <text x="275" y="76" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="15" font-weight="700" letter-spacing="1.4" fill="#fa4616">1. INPUT DOCUMENT</text>
    <text x="900" y="76" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="15" font-weight="700" letter-spacing="1.4" fill="#38bdf8">2. STRUCTURED EXTRACTION</text>
    <text x="1520" y="76" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="15" font-weight="700" letter-spacing="1.4" fill="#10b981">3. TARGET WORKFLOW</text>
    <!-- Document silhouette -->
    <g>
      <rect x="115" y="135" width="320" height="390" rx="18" fill="#0f172a" stroke="${activeIdx === 0 ? '#fa4616' : '#334155'}" stroke-width="3"/>
      <rect x="150" y="175" width="140" height="18" rx="6" fill="#334155"/>
      <rect x="150" y="215" width="250" height="14" rx="5" fill="#1e293b"/>
      <rect x="150" y="265" width="250" height="58" rx="8" fill="#0b1322" stroke="${activeIdx >= 1 ? '#38bdf8' : '#1e293b'}" stroke-width="2"/>
      <rect x="150" y="345" width="250" height="58" rx="8" fill="#0b1322" stroke="${activeIdx >= 2 ? '#10b981' : '#1e293b'}" stroke-width="2"/>
      <rect x="150" y="425" width="190" height="44" rx="8" fill="#0b1322" stroke="#334155" stroke-width="2"/>
      <!-- Animated cyan optical scanner beam -->
      <rect x="95" y="${(scanY - 26).toFixed(1)}" width="360" height="52" fill="url(#gScanBeam)"/>
      <line x1="95" y1="${scanY.toFixed(1)}" x2="455" y2="${scanY.toFixed(1)}" stroke="#38bdf8" stroke-width="3" filter="url(#softGlow)"/>
    </g>
    <text x="275" y="572" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="20" font-weight="700" fill="#e2e8f0">${esc(trunc(pts[0], 30))}</text>
    <!-- Connectors doc -> extracted fields -->
    ${fields.map((_, i) => {
      const sy = 210 + i * 110;
      return `<path d="M 435 ${290 + i * 65} Q 540 ${sy} 635 ${sy}" fill="none" stroke="${activeIdx >= i ? '#38bdf8' : '#334155'}" stroke-width="3" stroke-dasharray="12 10" stroke-dashoffset="${dash}"/>
              <line x1="1165" y1="${sy}" x2="1310" y2="330" stroke="${activeIdx >= 2 ? '#10b981' : '#334155'}" stroke-width="3" stroke-dasharray="12 10" stroke-dashoffset="${dash}"/>`;
    }).join('')}
    ${fields.map((f, i) => svgCard(635, 148 + i * 118, 530, 102, `EXTRACTED FIELD ${i + 1}`, f, i === 2 ? '#10b981' : '#38bdf8', activeIdx === i + 1 || activeIdx === 3, { maxChars: 36 })).join('')}
    ${svgCard(1310, 210, 440, 240, 'DOWNSTREAM TARGET', job.hubLabel || 'Queue / ERP Entry', '#10b981', activeIdx >= 2, { sub: 'Validated structured payload only' })}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R04: ecosystem_pipeline (UiPath Studio -> Orchestrator Cloud -> Robots)
// -----------------------------------------------------------------------------
function renderR04Ecosystem(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 3) ? job.flowLabels : ['1. DESIGN (STUDIO)', '2. MANAGE (ORCHESTRATOR)', '3. EXECUTE (ROBOTS)'];
  const dash = (-phase * 200).toFixed(1);
  const p1 = { x: 560 + ((phase * 1.5) % 1) * 120, y: 315 };
  const p2 = { x: 1150 + ((phase * 1.5) % 1) * 120, y: 315 };
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="912" cy="315" r="220" fill="url(#gHubGlow)"/>
    <!-- Glowing conduit pipes -->
    <rect x="545" y="305" width="140" height="20" rx="10" fill="#1e293b"/>
    <line x1="550" y1="315" x2="680" y2="315" stroke="url(#gOrangeCyan)" stroke-width="5" stroke-dasharray="20 14" stroke-dashoffset="${dash}"/>
    <text x="615" y="286" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" fill="#fb923c">PUBLISH</text>
    <rect x="1135" y="305" width="140" height="20" rx="10" fill="#1e293b"/>
    <line x1="1140" y1="315" x2="1270" y2="315" stroke="url(#gCyanEmerald)" stroke-width="5" stroke-dasharray="20 14" stroke-dashoffset="${dash}"/>
    <text x="1205" y="286" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" fill="#38bdf8">DISPATCH</text>
    ${movingDot(p1.x, p1.y, '#fa4616', 9)}
    ${movingDot(p2.x, p2.y, '#10b981', 9)}
    <!-- 3 platform pillar cards -->
    ${svgCard(95, 165, 455, 300, labels[0], pts[0], '#fa4616', activeIdx === 0, { sub: 'Build workflows & activities' })}
    ${svgCard(685, 125, 455, 380, labels[1], pts[1], '#38bdf8', activeIdx === 1, { sub: pts[3] || 'Queues, triggers & governance' })}
    ${svgCard(1275, 165, 455, 300, labels[2], pts[2], '#10b981', activeIdx >= 2, { sub: 'Attended & unattended execution' })}
    <!-- Bottom integration note -->
    <rect x="460" y="546" width="904" height="54" rx="27" fill="#0f172a" stroke="#243044" stroke-width="2"/>
    <text x="912" y="580" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="18" font-weight="700" fill="#e2e8f0">Decoupled design, centralized orchestration, and scalable robot execution</text>
  </svg>`;
}

// -----------------------------------------------------------------------------
// R05: agent_hub_spoke (Central Reasoning Engine + 4 Tool Nodes)
// -----------------------------------------------------------------------------
function renderR05AgentHubSpoke(job, phase, activeIdx) {
  const W = 1824, H = 640, cx = W / 2, cy = H / 2;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 4) ? job.flowLabels : ['TOOL / BROWSER', 'CODE / EXECUTION', 'MEMORY / DB', 'API / WEBHOOK'];
  const colors = ['#38bdf8', '#10b981', '#fbbf24', '#fa4616'];
  const dash = (-phase * 200).toFixed(1);
  const coords = [
    { x: 100, y: 78 },
    { x: W - 520, y: 78 },
    { x: 100, y: H - 228 },
    { x: W - 520, y: H - 228 },
  ];
  const hub = trunc(job.hubLabel || 'Reasoning Core', 20);
  const rot = (phase * 360).toFixed(1);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="${cx}" cy="${cy}" r="210" fill="url(#gHubGlow)"/>
    ${coords.map((c, i) => {
      const sx = c.x + (i % 2 === 0 ? 420 : 0);
      const sy = c.y + 75;
      const isAct = activeIdx === i;
      return `<line x1="${sx}" y1="${sy}" x2="${cx}" y2="${cy}" stroke="${isAct ? colors[i] : '#334155'}" stroke-width="${isAct ? 5 : 3}" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>`;
    }).join('')}
    <g transform="rotate(${rot} ${cx} ${cy})">
      <circle cx="${cx}" cy="${cy}" r="134" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="24 18" opacity="0.75"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="108" fill="#0f172a" stroke="#fa4616" stroke-width="4" filter="url(#softGlow)"/>
    <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" letter-spacing="1.4" fill="#fb923c">AI AGENT CORE</text>
    <text x="${cx}" y="${cy + 20}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="22" font-weight="700" fill="#ffffff">${esc(hub)}</text>
    ${coords.map((c, i) => svgCard(c.x, c.y, 420, 150, labels[i], pts[i], colors[i], activeIdx === i)).join('')}
    <!-- Lifecycle status pills -->
    <g transform="translate(${cx - 210}, ${H - 66})">
      ${['1. PLAN', '2. EXECUTE', '3. VERIFY'].map((st, i) => {
        const hi = activeIdx % 3 === i;
        return `<rect x="${i * 146}" y="0" width="132" height="38" rx="19" fill="${hi ? '#fa4616' : '#0f172a'}" stroke="${hi ? '#fa4616' : '#334155'}" stroke-width="2"/>
                <text x="${i * 146 + 66}" y="25" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="13" font-weight="700" fill="#fff">${st}</text>`;
      }).join('')}
    </g>
  </svg>`;
}

// -----------------------------------------------------------------------------
// R06: dark_rag_flow (Query + Vector Retrieval -> LLM Augmentation -> Verified Answer)
// -----------------------------------------------------------------------------
function renderR06RagFlow(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const dash = (-phase * 200).toFixed(1);
  const t = (phase * 1.4) % 1;
  const qPt = { x: 480 + (820 - 480) * t, y: 170 + (295 - 170) * t };
  const rPt = { x: 480 + (820 - 480) * t, y: 465 + (345 - 465) * t };
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="980" cy="320" r="200" fill="url(#gCyanGlow)"/>
    <path d="M 480 170 Q 650 170 820 295" fill="none" stroke="#fa4616" stroke-width="5" stroke-dasharray="16 12" stroke-dashoffset="${dash}"/>
    <path d="M 480 465 Q 650 465 820 345" fill="none" stroke="#38bdf8" stroke-width="5" stroke-dasharray="16 12" stroke-dashoffset="${dash}"/>
    <line x1="1190" y1="320" x2="1335" y2="320" stroke="#10b981" stroke-width="5" stroke-dasharray="16 12" stroke-dashoffset="${dash}"/>
    ${movingDot(qPt.x, qPt.y, '#fa4616', 8)}
    ${movingDot(rPt.x, rPt.y, '#38bdf8', 8)}
    ${svgCard(80, 95, 400, 155, '1. INPUT / QUERY', pts[0], '#fa4616', activeIdx === 0)}
    ${svgCard(80, 385, 400, 165, '2. RETRIEVAL / EVIDENCE', pts[1], '#38bdf8', activeIdx === 1)}
    ${svgCard(820, 210, 370, 220, '3. GROUNDED SYNTHESIS', pts[2], '#a855f7', activeIdx === 2, { sub: 'Merges query + verified context' })}
    ${svgCard(1335, 210, 415, 220, '4. CITED OUTPUT', pts[3], '#10b981', activeIdx >= 3, { sub: 'Source-traceable verification' })}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R07: layered_stack_explainer (Token chips -> 3 stacked isometric layers -> Output)
// -----------------------------------------------------------------------------
function renderR07LayeredStack(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const spread = 16 + Math.sin(phase * Math.PI * 2) * 14;
  const dash = (-phase * 160).toFixed(1);
  const fl = Array.isArray(job.flowLabels) && job.flowLabels.length >= 3 ? job.flowLabels : null;
  const shortLbl = (s, fallback) => String(s || fallback).replace(/^Layer\s*\d+\s*:\s*/i, '').slice(0, 20).toUpperCase();
  const layers = [
    { y: 185 - spread, col: '#38bdf8', lbl: fl ? shortLbl(fl[2], 'LAYER 3') : `LAYER 3 • ${shortLbl(pts[2], 'CONTEXT')}` },
    { y: 295, col: '#a855f7', lbl: fl ? shortLbl(fl[1], 'LAYER 2') : `LAYER 2 • ${shortLbl(pts[1], 'POLICY')}` },
    { y: 405 + spread, col: '#fa4616', lbl: fl ? shortLbl(fl[0], 'LAYER 1') : `LAYER 1 • ${shortLbl(pts[0], 'BASE')}` },
  ];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <line x1="470" y1="315" x2="660" y2="315" stroke="#fa4616" stroke-width="4" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>
    <line x1="1160" y1="315" x2="1340" y2="315" stroke="#10b981" stroke-width="4" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>
    ${svgCard(80, 195, 390, 240, '1. INPUT TOKENS', pts[0], '#fa4616', activeIdx === 0)}
    <!-- Isometric stacked translucent planes -->
    ${layers.reverse().map((ly, i) => `
      <g opacity="${activeIdx === 1 || activeIdx === 2 ? 1 : 0.85}">
        <polygon points="910,${ly.y - 68} 1155,${ly.y} 910,${ly.y + 68} 665,${ly.y}" fill="#0f172a" fill-opacity="0.90" stroke="${ly.col}" stroke-width="3"/>
        <text x="910" y="${ly.y + 6}" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="16" font-weight="700" fill="${ly.col}">${ly.lbl}</text>
      </g>`).join('')}
    ${svgCard(1340, 195, 405, 240, '3. STRUCTURED OUTPUT', pts[3] || pts[2], '#10b981', activeIdx >= 2, { sub: pts[1] })}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R08: feedback_pipeline (4-stage linear pipeline + bottom orange return arc)
// -----------------------------------------------------------------------------
function renderR08FeedbackPipeline(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 4) ? job.flowLabels : ['STAGE 1', 'STAGE 2', 'STAGE 3', 'STAGE 4'];
  const colors = ['#fa4616', '#38bdf8', '#10b981', '#fbbf24'];
  const dash = (-phase * 220).toFixed(1);
  const xs = [60, 495, 930, 1365];
  const fbT = phase;
  const fbPt = pointOnQuad({ x: 1560, y: 405 }, { x: 912, y: 610 }, { x: 260, y: 405 }, fbT);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    ${xs.slice(0, 3).map((x, i) => `<line x1="${x + 395}" y1="285" x2="${xs[i + 1]}" y2="285" stroke="${colors[i]}" stroke-width="5" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>`).join('')}
    <!-- Explicit feedback / retry arc -->
    <path d="M 1560 405 Q 912 610 260 405" fill="none" stroke="#fa4616" stroke-width="4" stroke-dasharray="18 14" stroke-dashoffset="${dash}" opacity="0.9"/>
    <rect x="705" y="502" width="414" height="44" rx="22" fill="#0f172a" stroke="#fa4616" stroke-width="2"/>
    <text x="912" y="530" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="15" font-weight="700" fill="#fb923c">← FEEDBACK / RETRY / REPAIR LOOP</text>
    ${movingDot(fbPt.x, fbPt.y, '#fa4616', 8)}
    ${xs.map((x, i) => svgCard(x, 165, 395, 240, labels[i], pts[i], colors[i], activeIdx === i)).join('')}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R09: ui_extraction_conceptual (Doc highlight boxes -> IF/ELSE -> Target app)
// -----------------------------------------------------------------------------
function renderR09UiExtraction(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const dash = (-phase * 180).toFixed(1);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <rect x="75" y="130" width="465" height="390" rx="16" fill="#0f172a" stroke="#334155" stroke-width="3"/>
    <text x="105" y="172" font-family="Ubuntu, sans-serif" font-size="14" font-weight="700" letter-spacing="1.2" fill="#38bdf8">SOURCE UI / DOCUMENT (CONCEPTUAL)</text>
    ${[0, 1, 2].map(i => `<rect x="105" y="${205 + i * 92}" width="405" height="64" rx="10" fill="#05080f" stroke="${activeIdx === i ? '#10b981' : '#243044'}" stroke-width="${activeIdx === i ? 3 : 2}"/>
      <text x="125" y="${244 + i * 92}" font-family="Ubuntu Mono, monospace" font-size="18" fill="#e2e8f0">${esc(trunc(pts[i], 30))}</text>`).join('')}
    <line x1="540" y1="325" x2="725" y2="325" stroke="#38bdf8" stroke-width="5" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>
    ${svgCard(725, 190, 380, 270, 'VALIDATION ENGINE', pts[1], '#fa4616', activeIdx === 1, { sub: 'IF valid -> route | ELSE -> review' })}
    <line x1="1105" y1="275" x2="1285" y2="230" stroke="#10b981" stroke-width="5" stroke-dasharray="14 10" stroke-dashoffset="${dash}"/>
    <line x1="1105" y1="375" x2="1285" y2="420" stroke="#f43f5e" stroke-width="4" stroke-dasharray="12 10" stroke-dashoffset="${dash}"/>
    ${svgCard(1285, 130, 460, 175, 'VALIDATED TARGET', pts[2], '#10b981', activeIdx >= 2)}
    ${svgCard(1285, 345, 460, 175, 'EXCEPTION / REVIEW', pts[3], '#f43f5e', activeIdx === 3)}
  </svg>`;
}

// -----------------------------------------------------------------------------
// R10: orchestrator_fanout_tree (Central Control Deck -> Bot A/B/C -> Targets)
// -----------------------------------------------------------------------------
function renderR10FanoutTree(job, phase, activeIdx) {
  const W = 1824, H = 640, cx = W / 2;
  const pts = ptsOf(job, 4);
  const dash = (-phase * 200).toFixed(1);
  const bots = [
    { x: 145, lbl: 'WORKER A', desc: pts[1], col: '#38bdf8' },
    { x: 692, lbl: 'WORKER B', desc: pts[2], col: '#10b981' },
    { x: 1239, lbl: 'WORKER C', desc: pts[3], col: '#fbbf24' },
  ];
  const t = (phase * 1.5) % 1;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    <circle cx="${cx}" cy="135" r="210" fill="url(#gHubGlow)"/>
    ${bots.map((b, i) => {
      const bx = b.x + 220;
      const p0 = { x: cx, y: 215 }, p1 = { x: bx, y: 255 }, p2 = { x: bx, y: 365 };
      const dot = pointOnQuad(p0, p1, p2, (t + i * 0.25) % 1);
      return `<path d="M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}" fill="none" stroke="${activeIdx === i + 1 || activeIdx === 0 ? b.col : '#334155'}" stroke-width="5" stroke-dasharray="16 12" stroke-dashoffset="${dash}"/>
              ${movingDot(dot.x, dot.y, b.col, 7)}
              <line x1="${bx}" y1="515" x2="${bx}" y2="555" stroke="${b.col}" stroke-width="4"/>`;
    }).join('')}
    ${svgCard(cx - 330, 55, 660, 160, 'CENTRAL CONTROL DECK', job.hubLabel || pts[0], '#fa4616', activeIdx === 0, { sub: 'Queues, triggers & workload dispatch' })}
    ${bots.map((b, i) => svgCard(b.x, 365, 440, 150, b.lbl, b.desc, b.col, activeIdx === i + 1)).join('')}
    <rect x="145" y="555" width="1534" height="48" rx="14" fill="#0f172a" stroke="#243044" stroke-width="2"/>
    <text x="${cx}" y="586" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="18" font-weight="700" fill="#94a3b8">Add more consumer robots without modifying producer workflows</text>
  </svg>`;
}

// -----------------------------------------------------------------------------
// R11: three_pillar_mechanics (3 numbered vertical columns + shared bottom bus)
// -----------------------------------------------------------------------------
function renderR11ThreePillars(job, phase, activeIdx) {
  const W = 1824, H = 640;
  const pts = ptsOf(job, 4);
  const labels = (job.flowLabels && job.flowLabels.length >= 3) ? job.flowLabels : ['PILLAR 1', 'PILLAR 2', 'PILLAR 3'];
  const colors = ['#fa4616', '#38bdf8', '#10b981'];
  const dash = (-phase * 180).toFixed(1);
  const xs = [90, 662, 1234];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    ${defsBlock()}${subtleGrid(W, H)}
    ${xs.map((x, i) => {
      const cx = x + 250;
      return `<line x1="${cx}" y1="430" x2="${cx}" y2="510" stroke="${activeIdx === i ? colors[i] : '#334155'}" stroke-width="5" stroke-dasharray="10 8" stroke-dashoffset="${dash}"/>`;
    }).join('')}
    ${xs.map((x, i) => svgCard(x, 85, 500, 345, `0${i + 1} • ${labels[i]}`, pts[i], colors[i], activeIdx === i, { sub: 'Core capability stage' })).join('')}
    <rect x="90" y="510" width="1644" height="72" rx="18" fill="#0f172a" stroke="#fa4616" stroke-width="3"/>
    <text x="912" y="553" text-anchor="middle" font-family="Ubuntu, sans-serif" font-size="22" font-weight="700" fill="#f8fafc">${esc(trunc(pts[3] || job.title || 'Shared Automation Engine', 64))}</text>
  </svg>`;
}

export const ARCHETYPE_RENDERERS = {
  architecture_loop: renderR01Loop,
  branching_router_flow: renderR02BranchingRouter,
  document_scan_pipeline: renderR03DocumentScan,
  ecosystem_pipeline: renderR04Ecosystem,
  agent_hub_spoke: renderR05AgentHubSpoke,
  dark_rag_flow: renderR06RagFlow,
  layered_stack_explainer: renderR07LayeredStack,
  feedback_pipeline: renderR08FeedbackPipeline,
  ui_extraction_conceptual: renderR09UiExtraction,
  orchestrator_fanout_tree: renderR10FanoutTree,
  three_pillar_mechanics: renderR11ThreePillars,
};

export function isDiagramArchetype(vt) {
  return Boolean(ARCHETYPE_RENDERERS[vt]);
}

export function buildArchetypeSvg(vt, job, phase = 0, activeIdx = 0) {
  const fn = ARCHETYPE_RENDERERS[vt];
  return fn ? fn(job, phase, activeIdx) : '';
}
