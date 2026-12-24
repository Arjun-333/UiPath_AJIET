import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';
import { buildArchetypeSvg, isDiagramArchetype } from './diagram_archetypes.mjs';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STYLE_THEMES = {
  autonomia_dark: {
    bg: 'radial-gradient(circle at 82% 18%, rgba(250, 70, 22, 0.10), transparent 45%), #080c14',
    cardBg: 'rgba(15, 23, 42, 0.88)',
    cardBorder: '#243044',
    text: '#f8fafc',
    muted: '#94a3b8',
    accent: '#fa4616',
    accent2: '#38bdf8',
    accent3: '#34d399',
    topbarBg: 'rgba(11, 16, 28, 0.96)',
    dockBg: 'rgba(6, 10, 18, 0.90)',
    codeBg: '#05080f',
    footerBg: '#05080f',
  },
  educational_documentary: {
    bg: 'radial-gradient(circle at 82% 18%, rgba(250, 70, 22, 0.10), transparent 45%), #080c14',
    cardBg: 'rgba(15, 23, 42, 0.90)',
    cardBorder: '#243044',
    text: '#f8fafc',
    muted: '#94a3b8',
    accent: '#fa4616',
    accent2: '#38bdf8',
    accent3: '#10b981',
    topbarBg: 'rgba(11, 16, 28, 0.96)',
    dockBg: 'rgba(6, 10, 18, 0.92)',
    codeBg: '#05080f',
    footerBg: '#05080f',
  },
  obsidian_tech: {
    bg: 'radial-gradient(circle at 82% 18%, rgba(56, 189, 248, 0.10), transparent 45%), #070b13',
    cardBg: 'rgba(15, 23, 42, 0.90)',
    cardBorder: '#243044',
    text: '#f8fafc',
    muted: '#94a3b8',
    accent: '#fa4616',
    accent2: '#38bdf8',
    accent3: '#34d399',
    topbarBg: 'rgba(11, 16, 28, 0.96)',
    dockBg: 'rgba(6, 10, 18, 0.92)',
    codeBg: '#05080f',
    footerBg: '#05080f',
  },
  emerald_enterprise: {
    bg: 'radial-gradient(circle at 78% 18%, rgba(16, 185, 129, 0.14), transparent 46%), #061310',
    cardBg: 'rgba(12, 34, 28, 0.90)',
    cardBorder: '#1f4d3f',
    text: '#f0fdf4',
    muted: '#9ca3af',
    accent: '#eab308',
    accent2: '#34d399',
    accent3: '#10b981',
    topbarBg: 'rgba(6, 22, 18, 0.96)',
    dockBg: 'rgba(4, 15, 12, 0.92)',
    codeBg: '#040f0c',
    footerBg: '#040f0c',
  },
  midnight_indigo: {
    bg: 'radial-gradient(circle at 80% 16%, rgba(129, 140, 248, 0.18), transparent 46%), #0b0e1e',
    cardBg: 'rgba(23, 28, 58, 0.88)',
    cardBorder: '#313a6e',
    text: '#f8fafc',
    muted: '#a5b4fc',
    accent: '#818cf8',
    accent2: '#67e8f9',
    accent3: '#34d399',
    topbarBg: 'rgba(12, 16, 36, 0.96)',
    dockBg: 'rgba(8, 10, 24, 0.92)',
    codeBg: '#080a18',
    footerBg: '#080a18',
  },
  warm_editorial: {
    bg: 'linear-gradient(135deg, #faf5ee 0%, #f1e8da 100%)',
    cardBg: '#fffdf9',
    cardBorder: '#d6c8b4',
    text: '#292524',
    muted: '#57534e',
    accent: '#c2410c',
    accent2: '#0f766e',
    accent3: '#15803d',
    topbarBg: '#292524',
    dockBg: 'rgba(41, 37, 36, 0.94)',
    codeBg: '#1c1917',
    footerBg: '#1c1917',
  },
  cyber_teal_lab: {
    bg: 'radial-gradient(circle at 82% 20%, rgba(20, 184, 166, 0.16), transparent 46%), #041418',
    cardBg: 'rgba(9, 36, 44, 0.90)',
    cardBorder: '#155e75',
    text: '#ecfeff',
    muted: '#67e8f9',
    accent: '#fb7185',
    accent2: '#2dd4bf',
    accent3: '#34d399',
    topbarBg: 'rgba(4, 24, 30, 0.96)',
    dockBg: 'rgba(3, 16, 20, 0.92)',
    codeBg: '#031014',
    footerBg: '#031014',
  },
  clean_studio: {
    bg: 'linear-gradient(135deg, #f8fafc 0%, #eef2f7 100%)',
    cardBg: '#ffffff',
    cardBorder: '#cbd5e1',
    text: '#0f172a',
    muted: '#475569',
    accent: '#ea580c',
    accent2: '#0284c7',
    accent3: '#059669',
    topbarBg: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)',
    dockBg: 'rgba(15, 23, 42, 0.92)',
    codeBg: '#0f172a',
    footerBg: '#0f172a',
  },
  high_contrast_orange: {
    bg: '#000000',
    cardBg: '#0d0d10',
    cardBorder: '#fa4616',
    text: '#ffffff',
    muted: '#d4d4d8',
    accent: '#fa4616',
    accent2: '#fb923c',
    accent3: '#22c55e',
    topbarBg: '#fa4616',
    dockBg: 'rgba(0, 0, 0, 0.94)',
    codeBg: '#09090b',
    footerBg: '#000000',
  },
};

const LEGACY_MAP = {
  challenge_comparison: 'comparison_matrix',
  studio_ide_walkthrough: 'ecosystem_pipeline',
  workflow_sequence_builder: 'step_timeline',
  variables_data_manager: 'concept_diagram',
  live_execution_console: 'demo_recording_pip',
  deployment_outro: 'key_takeaways_outro',
};

function buildBody(vt, job, t, phase = 0) {
  if (isDiagramArchetype(vt)) {
    const activeIdx = Math.min(3, Number(job.activeStep || 0));
    return `<div class="svg-stage">${buildArchetypeSvg(vt, job, phase, activeIdx)}</div>`;
  }

  const rawPts = (job.points || []).map(p => String(p || '').trim()).filter(Boolean);
  const uniqPts = [...new Set(rawPts)].map(p => escapeHtml(p));
  const pts = uniqPts.length ? uniqPts : [escapeHtml(job.title || 'Core Concept')];
  const safeTopic = escapeHtml(job.topic || 'UiPath Automation');
  const safeTitle = escapeHtml(job.title || safeTopic);
  const safeDesc = escapeHtml(job.visualDescription || '');
  const hubLabel = escapeHtml(job.hubLabel || job.title || safeTopic);
  const step = Math.max(0, Math.min(3, Number(job.activeStep || 0)));

  if (vt === 'title_hook' || vt === 'cinematic_hook') {
    const chips = pts.slice(0, 3);
    return `
      <div class="hero-grid">
        <div class="hero-left">
          <div class="eyebrow">UIPATH COMMUNITY AJIET • TECHNICAL MASTERCLASS</div>
          <div class="hero-title">${safeTitle}</div>
          <div class="hero-sub">${safeDesc || `Deep-dive guide covering ${safeTopic}`}</div>
          <div class="chip-row">
            ${chips.map((c, i) => `<span class="hero-chip ${i === Math.min(step, chips.length - 1) ? 'chip-hi' : ''}">${c}</span>`).join('')}
          </div>
        </div>
        <div class="hero-right card">
          <div class="card-head" style="background:${t.accent}">WHAT YOU WILL LEARN</div>
          <div class="stack">
            ${pts.slice(0, 4).map((pt, i) => `
              <div class="row-item ${i <= step + 1 ? 'row-active' : ''}">
                <span class="num-pill">${i + 1}</span><span>${pt}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;
  }

  if (vt === 'comparison_matrix') {
    const cmp = job.comparison || {};
    const leftTitle = escapeHtml(cmp.leftTitle || 'UNSTRUCTURED / DEFAULT');
    const leftItems = (cmp.leftItems && cmp.leftItems.length ? cmp.leftItems : [
      'Flexible structure with no upfront contract',
      'Missing fields surface late during execution',
      'Harder to align multiple producer workflows',
      'Limited validation feedback before persistence',
    ]).map(x => escapeHtml(x));
    const rightTitle = escapeHtml(cmp.rightTitle || 'STRUCTURED / VALIDATED');
    const rightItems = (cmp.rightItems && cmp.rightItems.length ? cmp.rightItems : pts.slice(0, 4)).map(x => escapeHtml(x));
    return `
      <div class="grid-2">
        <div class="card ${step === 0 ? 'glow-err' : ''}">
          <div class="card-head" style="background:#be123c">${leftTitle}</div>
          <div class="stack">
            ${leftItems.map(item => `<div class="row-item"><span class="dot red"></span><span>${item}</span></div>`).join('')}
          </div>
        </div>
        <div class="card ${step >= 1 ? 'glow-ok' : ''}">
          <div class="card-head" style="background:#059669">${rightTitle}</div>
          <div class="stack">
            ${rightItems.map((pt, i) => `
              <div class="row-item ${step >= 1 && i <= step + 1 ? 'row-active' : ''}">
                <span class="num-pill ok-bg">${i + 1}</span><span>${pt}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;
  }

  if (vt === 'architecture_flow') {
    const defaultLabels = ['STATE 1', 'STATE 2', 'STATE 3', 'STATE 4'];
    const labels = (job.flowLabels && job.flowLabels.length ? job.flowLabels : defaultLabels).map(x => escapeHtml(x));
    const nodes = pts.slice(0, 4).map((desc, i) => ({ label: labels[i] || `STAGE ${i + 1}`, desc }));
    return `
      <div class="card arch-wrap">
        <div class="card-head" style="background:${t.accent2}">SYSTEM ARCHITECTURE — ${safeTitle}</div>
        <div class="arch-row">
          ${nodes.map((n, i) => `
            <div class="arch-node ${i === step || (step >= 2 && i >= nodes.length - 2) ? 'node-hi' : ''}">
              <div class="node-kicker">${n.label}</div>
              <div class="node-body">${n.desc}</div>
            </div>
            ${i < nodes.length - 1 ? `<div class="arch-arrow">➜</div>` : ''}
          `).join('')}
        </div>
        <div class="arch-footer">
          <span class="mono" style="color:${t.accent2}">STAGE ${Math.min(step + 1, nodes.length)}/${nodes.length}:</span>
          <span>${safeDesc || 'Source-grounded architectural overview'}</span>
        </div>
      </div>`;
  }

  if (vt === 'code_or_xml_walkthrough') {
    const rawSnippet = Array.isArray(job.codeSnippet) ? job.codeSnippet : null;
    const codeLines = rawSnippet && rawSnippet.length
      ? rawSnippet.map((ln, i) => {
          const isHi = (step === 0 && i >= 1 && i <= 3) || (step === 1 && i >= 4 && i <= 6) || (step >= 2 && i >= 7);
          return `<div class="${isHi ? 'code-hi' : ''}">${escapeHtml(ln)}</div>`;
        }).join('')
      : `
          <div><span class="ck">{</span></div>
          <div class="${step === 0 ? 'code-hi' : ''}">  <span class="ca">"topic"</span>: <span class="cs">"${safeTopic}"</span>,</div>
          ${pts.slice(0, 3).map((pt, i) => `<div class="${step === i ? 'code-hi' : ''}">  <span class="ca">"step_${i + 1}"</span>: <span class="cs">"${pt}"</span>${i < Math.min(3, pts.length) - 1 ? ',' : ''}</div>`).join('')}
          <div><span class="ck">}</span></div>`;
    const codeHead = escapeHtml(job.codeTitle || 'ACTIVITY PROPERTIES & PAYLOAD SPEC (CONCEPTUAL)');
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-head" style="background:${t.accent}">CONFIGURATION &amp; KEY PROPERTIES</div>
          <div class="stack">
            ${pts.slice(0, 4).map((pt, i) => `
              <div class="row-item ${i === step ? 'row-active' : ''}">
                <span class="num-pill">${i + 1}</span><span>${pt}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head" style="background:#0284c7">${codeHead}</div>
          <div class="code-pane">${codeLines}</div>
        </div>
      </div>`;
  }

  if (vt === 'step_timeline') {
    const tSteps = pts.slice(0, 4);
    return `
      <div class="card" style="padding:36px 40px;">
        <div class="timeline-head">WORKFLOW SEQUENCE — ${safeTitle}</div>
        <div class="timeline-track" style="grid-template-columns: repeat(${tSteps.length}, 1fr);">
          ${tSteps.map((pt, i) => `
            <div class="tl-step ${i <= step + 1 ? 'tl-active' : ''}">
              <div class="tl-circle">${i + 1}</div>
              <div class="tl-label">STAGE ${i + 1}</div>
              <div class="tl-text">${pt}</div>
            </div>
          `).join('')}
        </div>
        <div class="tl-note">${safeDesc || 'Each stage transitions cleanly once validation succeeds.'}</div>
      </div>`;
  }

  if (vt === 'data_metrics_chart') {
    const heights = [38 + step * 10, 56 + step * 8, 72 + step * 6, 86];
    const labels = pts.slice(0, 4);
    return `
      <div class="card chart-wrap">
        <div class="card-head" style="background:#059669">STAGE BREAKDOWN &amp; KEY INDICATORS (CONCEPTUAL SCALE)</div>
        <div class="bars-grid" style="grid-template-columns: repeat(${labels.length}, 1fr);">
          ${labels.map((lbl, i) => `
            <div class="bar-col">
              <div class="bar-track">
                <div class="bar-fill ${i === step ? 'bar-hi' : ''}" style="height:${Math.min(96, heights[i] || 65)}%"></div>
              </div>
              <div class="bar-label">${lbl}</div>
            </div>
          `).join('')}
        </div>
      </div>`;
  }

  if (vt === 'demo_recording_pip') {
    const hasRealDemo = Boolean(job.hasRealDemo);
    const blueprint = Array.isArray(job.demoBlueprint) && job.demoBlueprint.length ? job.demoBlueprint : null;
    return `
      <div class="grid-demo">
        <div class="card">
          <div class="card-head" style="background:${t.accent}">WALKTHROUGH STEPS</div>
          <div class="stack">
            ${pts.slice(0, 4).map((pt, i) => `
              <div class="row-item ${i === step ? 'row-active' : ''}">
                <span class="num-pill">${i + 1}</span><span>${pt}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card demo-slot">
          <div class="card-head" style="background:${hasRealDemo ? '#059669' : '#334155'}">
            ${hasRealDemo ? 'GENUINE RECORDING OVERLAY' : 'GUIDED BLUEPRINT — CONCEPTUAL ILLUSTRATION (RECORDING PENDING)'}
          </div>
          ${hasRealDemo
            ? `<div class="demo-placeholder"><div>Genuine screen recording composited here via FFmpeg PiP</div></div>`
            : blueprint
              ? `<div class="blueprint-grid">
                   ${blueprint.map((b, i) => `
                     <div class="bp-card ${i <= step + 1 ? 'bp-active' : ''}">
                       <div class="bp-kicker">${escapeHtml(b.label || `STEP ${i + 1}`)}</div>
                       <div class="bp-title">${escapeHtml(b.title || '')}</div>
                       <div class="bp-detail">${escapeHtml(b.detail || '')}</div>
                     </div>
                   `).join('')}
                   <div class="bp-disclaimer">Conceptual blueprint only — native UiPath Orchestrator capture pending upload.</div>
                 </div>`
              : `<div class="demo-placeholder">
                   <div class="demo-note-title">Conceptual walkthrough (capture pending)</div>
                   <div class="demo-note-sub">${safeDesc || 'Upload a genuine UiPath Studio or Orchestrator recording to replace this blueprint.'}</div>
                 </div>`}
        </div>
      </div>`;
  }

  if (vt === 'key_takeaways_outro' || vt === 'cinematic_outro') {
    return `
      <div class="outro-wrap">
        <div class="card">
          <div class="card-head" style="background:${t.accent}">KEY TAKEAWAYS</div>
          <div class="stack">
            ${pts.slice(0, 4).map((pt, i) => `
              <div class="row-item ${i <= step + 1 ? 'row-active' : ''}">
                <span class="num-pill ok-bg">✓</span><span>${pt}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="cta-box">
          <div class="cta-kicker">UiPath Community AJIET</div>
          <div class="cta-main">${safeTitle}</div>
          <div class="cta-sub">Like, subscribe, and check the description for the official UiPath documentation links.</div>
        </div>
      </div>`;
  }

  // concept_diagram fallback
  const spokes = pts.slice(0, 4);
  return `
    <div class="card concept-wrap">
      <div class="card-head" style="background:${t.accent2}">CONCEPT MAP — ${safeTitle}</div>
      <div class="concept-grid">
        <div class="concept-hub">${hubLabel}</div>
        <div class="concept-spokes">
          ${spokes.map((pt, i) => `
            <div class="spoke-card ${i === step || (step >= 2 && i >= spokes.length - 2) ? 'node-hi' : ''}">
              <div class="node-kicker">KEY CONCEPT ${i + 1}</div>
              <div class="node-body">${pt}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;
}

function buildSceneHtml(job, phase = 0) {
  const {
    width = 1920,
    height = 1080,
    sceneIndex = 0,
    totalScenes = 6,
    chapter = 'Section 1',
    title = 'Technical Walkthrough',
    visualType = 'concept_diagram',
    visualStyle = 'autonomia_dark',
    illustrationLabel = 'CONCEPTUAL ILLUSTRATION',
  } = job;

  const t = STYLE_THEMES[visualStyle] || STYLE_THEMES.autonomia_dark;
  const vt = LEGACY_MAP[visualType] || visualType || 'concept_diagram';
  const progressPct = Math.round(((sceneIndex + 1) / Math.max(1, totalScenes)) * 100);
  const bodyHtml = buildBody(vt, job, t, phase);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    font-family: 'Ubuntu', 'Liberation Sans', sans-serif;
    background: ${t.bg}; color: ${t.text};
    display: flex; flex-direction: column;
  }
  .topbar {
    height: 64px; background: ${t.topbarBg};
    border-bottom: 1px solid #1e293b;
    padding: 0 48px; display: flex; align-items: center; justify-content: space-between;
    color: #e2e8f0;
  }
  .brand { font-size: 22px; font-weight: 700; letter-spacing: 0.3px; display: flex; align-items: center; gap: 10px; }
  .brand::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: ${t.accent}; display: inline-block; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .badge {
    padding: 5px 13px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.7px;
    color: #cbd5e1; background: rgba(15, 23, 42, 0.85); border: 1px solid #334155;
  }
  .chapter-pill {
    padding: 6px 16px; border-radius: 999px; font-size: 15px; font-weight: 600;
    color: #f8fafc; background: rgba(30, 41, 59, 0.75); border: 1px solid #334155;
  }
  .topic-bar {
    padding: 16px 48px 10px; font-size: 32px; font-weight: 700; color: ${t.accent2};
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .stage { flex: 1; padding: 10px 48px 0; display: flex; flex-direction: column; justify-content: center; gap: 18px; }
  .svg-stage { width: 100%; display: flex; align-items: center; justify-content: center; }
  .svg-stage svg { max-width: 100%; height: auto; }
  .card {
    background: ${t.cardBg}; border: 2px solid ${t.cardBorder}; border-radius: 18px;
    overflow: hidden; box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
  }
  .card-head { padding: 14px 24px; font-size: 18px; font-weight: 700; letter-spacing: 0.8px; color: #fff; }
  .stack { padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
  .row-item {
    display: flex; align-items: center; gap: 14px; font-size: 22px; line-height: 1.35;
    padding: 12px 16px; border-radius: 12px; border: 1px solid ${t.cardBorder};
    background: rgba(128, 128, 128, 0.06);
  }
  .row-active { border-color: ${t.accent3}; background: rgba(16, 185, 129, 0.14); }
  .num-pill {
    min-width: 34px; height: 34px; border-radius: 10px; background: ${t.accent}; color: #fff;
    display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;
  }
  .ok-bg { background: #059669; }
  .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .red { background: #f43f5e; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
  .grid-demo { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 28px; }
  .hero-grid { display: grid; grid-template-columns: 1.25fr 0.95fr; gap: 36px; align-items: center; }
  .eyebrow { font-size: 16px; font-weight: 700; letter-spacing: 1.5px; color: ${t.accent}; margin-bottom: 14px; }
  .hero-title { font-size: 56px; font-weight: 700; line-height: 1.12; margin-bottom: 18px; }
  .hero-sub { font-size: 24px; color: ${t.muted}; line-height: 1.45; margin-bottom: 24px; }
  .chip-row { display: flex; flex-wrap: wrap; gap: 12px; }
  .hero-chip { padding: 10px 16px; border-radius: 12px; border: 1px solid ${t.cardBorder}; font-size: 17px; background: ${t.cardBg}; }
  .chip-hi { border-color: ${t.accent}; color: ${t.accent}; font-weight: 700; }
  .glow-err { border-color: #f43f5e; }
  .glow-ok { border-color: #10b981; }
  .arch-wrap { padding-bottom: 18px; }
  .arch-row { display: flex; align-items: stretch; justify-content: space-between; gap: 14px; padding: 34px 28px 20px; }
  .arch-node { flex: 1; padding: 22px; border-radius: 14px; border: 2px solid ${t.cardBorder}; background: rgba(128,128,128,0.06); }
  .node-hi { border-color: ${t.accent}; box-shadow: 0 0 28px rgba(250, 70, 22, 0.25); }
  .node-kicker { font-size: 13px; font-weight: 700; letter-spacing: 1px; color: ${t.accent}; margin-bottom: 10px; }
  .node-body { font-size: 21px; font-weight: 700; line-height: 1.35; }
  .arch-arrow { align-self: center; font-size: 32px; color: ${t.accent2}; font-weight: 700; }
  .arch-footer { padding: 0 28px; font-size: 19px; color: ${t.muted}; }
  .code-pane { background: ${t.codeBg}; color: #e2e8f0; padding: 22px 24px; font-family: 'Ubuntu Mono', monospace; font-size: 19px; line-height: 1.62; min-height: 360px; white-space: pre-wrap; }
  .code-hi { background: rgba(250, 70, 22, 0.20); border-left: 4px solid ${t.accent}; padding-left: 10px; margin-left: -10px; color: #ffffff; }
  .ck { color: #fb7185; } .ca { color: #38bdf8; } .cs { color: #fbbf24; }
  .blueprint-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; padding: 24px; flex: 1; align-content: center; }
  .bp-card { padding: 20px; border-radius: 14px; border: 2px solid ${t.cardBorder}; background: rgba(15, 23, 42, 0.72); }
  .bp-active { border-color: ${t.accent2}; background: rgba(56, 189, 248, 0.12); }
  .bp-kicker { font-size: 12px; font-weight: 700; letter-spacing: 1px; color: ${t.accent}; margin-bottom: 6px; }
  .bp-title { font-size: 21px; font-weight: 700; color: ${t.text}; margin-bottom: 6px; }
  .bp-detail { font-size: 16px; color: ${t.muted}; line-height: 1.4; }
  .bp-disclaimer { grid-column: 1 / -1; text-align: center; font-size: 15px; color: #fbbf24; padding-top: 4px; font-weight: 700; }
  .timeline-head { font-size: 24px; font-weight: 700; color: ${t.accent}; margin-bottom: 32px; }
  .timeline-track { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; }
  .tl-step { padding: 28px 22px; border-radius: 14px; border: 2px solid ${t.cardBorder}; opacity: 0.72; min-height: 250px; }
  .tl-active { opacity: 1; border-color: ${t.accent3}; background: rgba(16, 185, 129, 0.10); }
  .tl-circle { width: 48px; height: 48px; border-radius: 50%; background: ${t.accent}; color: #fff; font-size: 22px; font-weight: 700; display: flex; align-items: center; justify-content: center; margin-bottom: 14px; }
  .tl-label { font-size: 13px; font-weight: 700; color: ${t.muted}; letter-spacing: 1px; margin-bottom: 8px; }
  .tl-text { font-size: 22px; font-weight: 700; line-height: 1.38; }
  .tl-note { margin-top: 28px; font-size: 20px; color: ${t.muted}; }
  .chart-wrap { padding-bottom: 24px; }
  .bars-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px; padding: 34px 36px 10px; height: 390px; align-items: end; }
  .bar-col { display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; gap: 12px; }
  .bar-track { width: 100%; height: 280px; display: flex; align-items: flex-end; justify-content: center; }
  .bar-fill { width: 62%; border-radius: 12px 12px 4px 4px; background: ${t.accent2}; opacity: 0.72; }
  .bar-hi { background: ${t.accent}; opacity: 1; }
  .bar-label { font-size: 17px; font-weight: 700; text-align: center; line-height: 1.3; }
  .demo-slot { display: flex; flex-direction: column; }
  .demo-placeholder { flex: 1; min-height: 410px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 30px; text-align: center; color: ${t.muted}; }
  .demo-note-title { font-size: 26px; font-weight: 700; color: ${t.text}; margin-bottom: 12px; }
  .demo-note-sub { font-size: 20px; max-width: 680px; line-height: 1.5; }
  .concept-grid { display: grid; grid-template-columns: 0.72fr 1.28fr; gap: 28px; padding: 48px 34px; align-items: center; min-height: 420px; }
  .concept-hub { padding: 48px 28px; border-radius: 22px; background: linear-gradient(135deg, ${t.accent}, #c2410c); color: #fff; font-size: 32px; font-weight: 700; text-align: center; line-height: 1.25; box-shadow: 0 12px 32px rgba(250, 70, 22, 0.25); }
  .concept-spokes { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .spoke-card { padding: 26px 22px; border-radius: 14px; border: 2px solid ${t.cardBorder}; min-height: 145px; display: flex; flex-direction: column; justify-content: center; }
  .outro-wrap { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 28px; align-items: stretch; }
  .cta-box { background: linear-gradient(135deg, ${t.accent}, #9a3412); color: #fff; border-radius: 18px; padding: 36px; display: flex; flex-direction: column; justify-content: center; gap: 14px; }
  .cta-kicker { font-size: 16px; font-weight: 700; letter-spacing: 1.4px; opacity: 0.9; }
  .cta-main { font-size: 36px; font-weight: 700; line-height: 1.18; }
  .cta-sub { font-size: 20px; line-height: 1.45; opacity: 0.92; }
  .caption-dock {
    height: 196px; margin: 12px 48px 0; padding: 16px 26px;
    border-radius: 16px 16px 0 0; background: ${t.dockBg};
    border: 1px solid rgba(148, 163, 184, 0.2); border-bottom: none;
    color: #94a3b8; font-size: 15px; font-weight: 700; letter-spacing: 1px;
  }
  .footer {
    height: 50px; background: ${t.footerBg}; color: #94a3b8;
    padding: 0 48px 10px; display: flex; align-items: center; justify-content: space-between; font-size: 15px;
  }
  .progress-track { width: 65%; height: 6px; background: #1e293b; border-radius: 999px; overflow: hidden; }
  .progress-fill { width: ${progressPct}%; height: 100%; background: linear-gradient(90deg, ${t.accent}, #fbbf24); }
</style>
</head>
<body>
  <div class="topbar">
    <div class="brand">UiPath Community AJIET</div>
    <div class="top-right">
      <div class="badge">${escapeHtml(illustrationLabel)}</div>
      <div class="chapter-pill">${escapeHtml(chapter)}</div>
    </div>
  </div>
  <div class="topic-bar">${escapeHtml(title)}</div>
  <div class="stage">${bodyHtml}</div>
  <div class="caption-dock">SCENE ${sceneIndex + 1} OF ${totalScenes} • LIVE NARRATION CAPTIONS</div>
  <div class="footer">
    <span>UiPath Community AJIET • 1080p HD</span>
    <div class="progress-track"><div class="progress-fill"></div></div>
  </div>
</body>
</html>`;
}

async function runFrames(jobs) {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  for (const job of jobs) {
    if (job.width && job.height) {
      await page.setViewportSize({ width: job.width, height: job.height });
    }
    const phase = typeof job.phase === 'number' ? job.phase : (Number(job.activeStep || 0) * 0.35);
    await page.setContent(buildSceneHtml(job, phase), { waitUntil: 'load' });
    await page.screenshot({ path: job.outputPath, fullPage: false });
  }
  await browser.close();
}

/**
 * Deterministic continuous frame-sequence renderer for smooth SVG/CSS animation loops.
 * Generates `frameCount` frames (PNG) inside `outputDir` with monotonically advancing `phase`
 * and narration-cue `activeStep` progression.
 */
async function runContinuous(cfg) {
  const { job, outputDir, frameCount = 60, fps = 15, imageFormat = 'jpeg' } = cfg;
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const width = job.width || 1920;
  const height = job.height || 1080;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const ext = imageFormat === 'png' ? 'png' : 'jpg';
  const total = Math.max(2, Number(frameCount));
  const cueBreaks = Array.isArray(job.cuePhases) && job.cuePhases.length ? job.cuePhases : [0.0, 0.25, 0.5, 0.75];

  for (let i = 0; i < total; i++) {
    const phase = i / Math.max(1, total - 1);
    let activeStep = 0;
    for (let c = 0; c < cueBreaks.length; c++) {
      if (phase >= cueBreaks[c]) activeStep = c;
    }
    const frameJob = { ...job, activeStep };
    await page.setContent(buildSceneHtml(frameJob, phase), { waitUntil: 'load' });
    const fname = path.join(outputDir, `f_${String(i).padStart(4, '0')}.${ext}`);
    await page.screenshot({
      path: fname,
      type: ext === 'png' ? 'png' : 'jpeg',
      ...(ext === 'jpg' ? { quality: 92 } : {}),
      fullPage: false,
    });
  }
  await browser.close();
  console.log(JSON.stringify({ ok: true, frameCount: total, fps, outputDir }));
}

const configPath = process.argv[2];
if (!configPath || !fs.existsSync(configPath)) {
  console.error('Usage: node chrome_scene_renderer.mjs <config.json>');
  process.exit(1);
}
const payload = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
if (payload.mode === 'continuous') {
  await runContinuous(payload);
} else {
  await runFrames(payload.jobs || []);
}
