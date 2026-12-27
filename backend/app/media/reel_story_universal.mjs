import { chromium } from '../../../frontend/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * AUTONOMIA Universal 2D Cartoon Storytelling Reel Engine (9:16 • 1080x1920 • Native 30 fps)
 * - 100% cohesive flat/cel-shaded 2D cartoon environments matching our 2D cartoon characters (NO AI photo mismatch!)
 * - 7 rich cartoon worlds with swaying trees, roads, drifting clouds, warm lights, rain/leaves/steam:
 *     cartoon_street_dusk | cartoon_shop_morning | cartoon_chai_stall | cartoon_bakery_street
 *     cartoon_dorm_night  | cartoon_print_shop   | cartoon_tech_sunrise
 * - Consistent Character Bible (exact same face, hair, glasses/turban, outfit every time a name reappears)
 * - Otto is OPTIONAL (showOtto: true/false per Reel or per scene — never forced everywhere!)
 * - TRUE WAV RMS audio-amplitude lip-sync per frame + blinking, eyebrows & arm acting
 */

function cartoonWorldSvg(world) {
  const sky = {
    cartoon_street_dusk:   ['#312e81', '#7e22ce', '#f97316'],
    cartoon_shop_morning:  ['#38bdf8', '#bae6fd', '#fef3c7'],
    cartoon_chai_stall:    ['#1e1b4b', '#9a3412', '#fb923c'],
    cartoon_bakery_street: ['#60a5fa', '#dbeafe', '#fff7ed'],
    cartoon_dorm_night:    ['#0f172a', '#1e293b', '#334155'],
    cartoon_print_shop:    ['#fef3c7', '#fde68a', '#fed7aa'],
    cartoon_tech_sunrise:  ['#0ea5e9', '#fdba74', '#fef08a'],
  }[world] || ['#312e81', '#7e22ce', '#f97316'];

  const isIndoor = world === 'cartoon_dorm_night' || world === 'cartoon_print_shop' || world === 'cartoon_tech_sunrise';
  const isNight = world === 'cartoon_dorm_night' || world === 'cartoon_street_dusk' || world === 'cartoon_chai_stall';

  const clouds = !isIndoor ? `
    <g class="anim-cloud" opacity="${isNight ? '0.45' : '0.88'}">
      <g transform="translate(140,260)"><ellipse cx="0" cy="0" rx="88" ry="34" fill="#fff"/><ellipse cx="-42" cy="-14" rx="44" ry="28" fill="#fff"/><ellipse cx="38" cy="-12" rx="48" ry="30" fill="#fff"/></g>
      <g transform="translate(820,380)"><ellipse cx="0" cy="0" rx="96" ry="36" fill="#fff"/><ellipse cx="-46" cy="-16" rx="46" ry="28" fill="#fff"/><ellipse cx="42" cy="-10" rx="42" ry="26" fill="#fff"/></g>
    </g>` : '';

  const celestial = world === 'cartoon_dorm_night'
    ? `<circle cx="790" cy="520" r="68" fill="#fef08a"/><circle cx="818" cy="502" r="56" fill="#1e293b"/>`
    : (world === 'cartoon_shop_morning' || world === 'cartoon_bakery_street' || world === 'cartoon_tech_sunrise'
      ? `<circle cx="240" cy="540" r="110" fill="#fde047" opacity="0.45"/><circle cx="240" cy="540" r="74" fill="#fef08a"/>`
      : `<circle cx="540" cy="640" r="120" fill="#fb923c" opacity="0.45"/><circle cx="540" cy="640" r="76" fill="#fed7aa"/>`);

  const trees = `
    <g class="anim-tree-l">
      <rect x="38" y="880" width="44" height="390" rx="14" fill="#78350f"/>
      <circle cx="62" cy="830" r="128" fill="#15803d"/>
      <circle cx="145" cy="870" r="96" fill="#16a34a"/>
      <circle cx="-10" cy="880" r="92" fill="#14532d"/>
      <circle cx="85" cy="790" r="72" fill="#22c55e" opacity="0.65"/>
    </g>
    <g class="anim-tree-r">
      <rect x="980" y="880" width="44" height="390" rx="14" fill="#78350f"/>
      <circle cx="1002" cy="825" r="130" fill="#15803d"/>
      <circle cx="910" cy="875" r="92" fill="#16a34a"/>
      <circle cx="1070" cy="875" r="90" fill="#14532d"/>
      <circle cx="975" cy="785" r="68" fill="#22c55e" opacity="0.65"/>
    </g>`;

  const road = `
    <rect x="0" y="1240" width="1080" height="680" fill="${isNight ? '#1e293b' : '#475569'}"/>
    <rect x="0" y="1220" width="1080" height="34" fill="${isNight ? '#334155' : '#94a3b8'}"/>
    <g class="anim-scooter" opacity="0.72" transform="translate(0, 128)">
      <path d="M-126 1218 C-126 1200,-98 1196,-78 1204 L-66 1204 L-58 1168 L-44 1168 L-52 1212 L-46 1226 L-126 1226 Z" fill="${isNight ? '#0f172a' : '#334155'}"/>
      <rect x="-112" y="1192" width="38" height="10" rx="5" fill="${isNight ? '#1e293b' : '#475569'}"/>
      <circle cx="-112" cy="1229" r="14" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="-62" cy="1229" r="14" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
      <circle cx="-46" cy="1178" r="5" fill="#fde047"/>
    </g>
    <rect x="0" y="1475" width="1080" height="16" fill="#fde047" opacity="0.65"/>
    <path d="M0 1580 H1080" stroke="rgba(255,255,255,0.12)" stroke-width="6" stroke-dasharray="48 40"/>`;

  const stringLights = `
    <path d="M-20 680 Q270 760 540 690 Q810 760 1100 680" fill="none" stroke="#1e293b" stroke-width="5"/>
    ${[60,180,300,420,540,660,780,900,1020].map((x, i) => {
      const y = i % 2 === 0 ? 706 : 728;
      return `<circle class="anim-lamp" cx="${x}" cy="${y}" r="18" fill="#fef08a" opacity="0.38"/><circle cx="${x}" cy="${y}" r="9" fill="#fef08a"/>`;
    }).join('')}`;

  let mid = '';
  if (world === 'cartoon_street_dusk' || world === 'cartoon_shop_morning') {
    const awningA = world === 'cartoon_street_dusk' ? '#ea580c' : '#0284c7';
    const awningB = '#fef3c7';
    mid = `
      <!-- Cartoon distant buildings -->
      <rect x="110" y="720" width="230" height="510" rx="14" fill="${isNight ? '#4c1d95' : '#fed7aa'}"/>
      <rect x="150" y="800" width="60" height="80" rx="8" fill="#fef08a" opacity="0.8"/>
      <rect x="240" y="800" width="60" height="80" rx="8" fill="#fef08a" opacity="0.8"/>
      <!-- Cozy Laddoo Stall -->
      <g transform="translate(560,790)">
        <rect x="0" y="130" width="380" height="310" rx="12" fill="#92400e" stroke="#451a03" stroke-width="6"/>
        <rect x="24" y="158" width="332" height="145" rx="10" fill="#fef3c7" stroke="#b45309" stroke-width="4"/>
        <!-- Trays of golden cartoon laddoos! -->
        ${[80,180,280].map(cx => `
          <rect x="${cx-44}" y="276" width="88" height="14" rx="6" fill="#d97706"/>
          <circle cx="${cx-20}" cy="264" r="14" fill="#f59e0b" stroke="#b45309" stroke-width="2.5"/>
          <circle cx="${cx}" cy="264" r="14" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
          <circle cx="${cx+20}" cy="264" r="14" fill="#f59e0b" stroke="#b45309" stroke-width="2.5"/>
          <circle cx="${cx-10}" cy="244" r="13" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
          <circle cx="${cx+10}" cy="244" r="13" fill="#f59e0b" stroke="#b45309" stroke-width="2.5"/>
          <circle cx="${cx}" cy="226" r="12" fill="#fde047" stroke="#b45309" stroke-width="2.5"/>
        `).join('')}
        <!-- Striped awning -->
        ${Array.from({length: 8}, (_, i) => `<rect x="${-18 + i*52}" y="70" width="52" height="68" rx="14" fill="${i%2===0?awningA:awningB}" stroke="#451a03" stroke-width="3"/>`).join('')}
      </g>
      ${trees}${road}${stringLights}`;
  } else if (world === 'cartoon_chai_stall') {
    mid = `
      <rect x="90" y="760" width="220" height="470" rx="12" fill="#312e81"/>
      <rect x="130" y="830" width="58" height="72" rx="8" fill="#fb923c" opacity="0.75"/>
      <rect x="215" y="830" width="58" height="72" rx="8" fill="#fb923c" opacity="0.75"/>
      <!-- Cartoon Chai Stall -->
      <g transform="translate(540,810)">
        <rect x="0" y="130" width="390" height="290" rx="12" fill="#7c2d12" stroke="#431407" stroke-width="6"/>
        <rect x="26" y="156" width="338" height="120" rx="10" fill="#ffedd5" stroke="#9a3412" stroke-width="4"/>
        <!-- Steaming brass kettle -->
        <ellipse cx="120" cy="240" rx="38" ry="32" fill="#f59e0b" stroke="#92400e" stroke-width="4"/>
        <path d="M158 232 Q196 226 198 206" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>
        <path class="anim-steam" d="M120 198 Q106 168 122 146" fill="none" stroke="#fff" stroke-width="6" opacity="0.78" stroke-linecap="round"/>
        <path class="anim-steam" d="M144 194 Q160 164 144 138" fill="none" stroke="#fff" stroke-width="5.5" opacity="0.64" stroke-linecap="round"/>
        <!-- Cutting chai glasses -->
        ${[220,262,304].map(gx => `<polygon points="${gx-12},228 ${gx+12},228 ${gx+8},268 ${gx-8},268" fill="#fef3c7" stroke="#92400e" stroke-width="3"/><rect x="${gx-9}" y="242" width="18" height="22" fill="#b45309" opacity="0.85"/>`).join('')}
        ${Array.from({length: 8}, (_, i) => `<rect x="${-16 + i*52}" y="70" width="52" height="68" rx="14" fill="${i%2===0?'#b45309':'#fef3c7'}" stroke="#431407" stroke-width="3"/>`).join('')}
      </g>
      ${trees}${road}${stringLights}`;
  } else if (world === 'cartoon_bakery_street') {
    mid = `
      <rect x="80" y="690" width="250" height="540" rx="16" fill="#fecdd3"/>
      <rect x="120" y="770" width="70" height="90" rx="12" fill="#e0f2fe" stroke="#be123c" stroke-width="4"/>
      <rect x="216" y="770" width="70" height="90" rx="12" fill="#e0f2fe" stroke="#be123c" stroke-width="4"/>
      <!-- Charming Bakery Display -->
      <g transform="translate(520,760)">
        <rect x="0" y="130" width="420" height="340" rx="18" fill="#fff1f2" stroke="#be123c" stroke-width="6"/>
        <rect x="28" y="170" width="364" height="170" rx="22" fill="#e0f2fe" stroke="#0284c7" stroke-width="4"/>
        <!-- Cartoon Cakes -->
        ${[105,210,315].map((cx, idx) => `
          <rect x="${cx-40}" y="286" width="80" height="44" rx="10" fill="${idx===0?'#f472b6':idx===1?'#fbbf24':'#a78bfa'}" stroke="#1e293b" stroke-width="3"/>
          <rect x="${cx-32}" y="264" width="64" height="26" rx="8" fill="#ffffff" stroke="#1e293b" stroke-width="3"/>
          <circle cx="${cx}" cy="254" r="9" fill="#ef4444"/>
        `).join('')}
        ${Array.from({length: 8}, (_, i) => `<rect x="${-14 + i*56}" y="72" width="56" height="68" rx="14" fill="${i%2===0?'#e11d48':'#fff1f2'}" stroke="#881337" stroke-width="3"/>`).join('')}
      </g>
      ${trees}${road}`;
  } else if (world === 'cartoon_dorm_night') {
    mid = `
      <!-- Cozy study room wall -->
      <rect x="0" y="0" width="1080" height="1290" fill="#1e293b"/>
      <!-- Tall rainy campus window -->
      <rect x="440" y="420" width="520" height="580" rx="26" fill="#0f172a" stroke="#475569" stroke-width="16"/>
      ${celestial}
      <circle class="anim-twinkle" cx="560" cy="600" r="3.5" fill="#fff"/><circle class="anim-twinkle" cx="630" cy="540" r="3" fill="#fff"/><circle class="anim-twinkle" cx="880" cy="660" r="3.5" fill="#fff"/><circle class="anim-twinkle" cx="510" cy="495" r="2.8" fill="#fef08a"/>
      <!-- Trees outside window -->
      <circle cx="540" cy="940" r="96" fill="#064e3b"/><circle cx="860" cy="950" r="108" fill="#065f46"/>
      <line x1="700" y1="420" x2="700" y2="1000" stroke="#475569" stroke-width="14"/>
      <line x1="440" y1="710" x2="960" y2="710" stroke="#475569" stroke-width="14"/>
      <!-- Bookshelf left -->
      <rect x="64" y="610" width="260" height="340" rx="14" fill="#334155" stroke="#0f172a" stroke-width="6"/>
      ${[670,770,870].map(by => `<rect x="82" y="${by}" width="224" height="12" fill="#0f172a"/>`).join('')}
      ${[96,126,158,200,234].map((bx, i) => `<rect x="${bx}" y="618" width="22" height="52" rx="4" fill="${['#38bdf8','#fb923c','#34d399','#a78bfa','#fbbf24'][i]}"/>`).join('')}
      <!-- Wooden study desk -->
      <rect x="0" y="1220" width="1080" height="700" fill="#451a03"/>
      <rect x="0" y="1200" width="1080" height="36" fill="#78350f"/>
      <!-- Glowing laptop & warm lamp -->
      <rect x="130" y="1020" width="320" height="184" rx="16" fill="#0f172a" stroke="#64748b" stroke-width="8"/>
      <rect class="anim-glow-screen" x="148" y="1038" width="284" height="148" rx="8" fill="#38bdf8" opacity="0.32"/>
      <rect x="810" y="1100" width="84" height="98" rx="16" fill="#f59e0b" stroke="#78350f" stroke-width="5"/>`;
  } else if (world === 'cartoon_print_shop') {
    mid = `
      <rect x="0" y="0" width="1080" height="1260" fill="#fff7ed"/>
      <!-- Glass door showing green trees -->
      <rect x="650" y="540" width="330" height="690" rx="22" fill="#bae6fd" stroke="#78350f" stroke-width="14"/>
      <circle cx="770" cy="860" r="110" fill="#16a34a"/><circle cx="910" cy="910" r="95" fill="#15803d"/>
      <!-- Colorful paper shelves -->
      <rect x="70" y="560" width="490" height="440" rx="18" fill="#fef3c7" stroke="#92400e" stroke-width="8"/>
      ${[660,770,880].map((sy, ri) => `<rect x="92" y="${sy}" width="446" height="14" fill="#92400e"/>${[110,210,310,410].map((px, ci) => `<rect x="${px}" y="${sy-54}" width="76" height="54" rx="6" fill="${['#38bdf8','#fb923c','#34d399','#c084fc'][(ri+ci)%4]}" stroke="#1e293b" stroke-width="3"/>`).join('')}`).join('')}
      <!-- Print counter + cartoon printer -->
      <rect x="0" y="1220" width="1080" height="700" fill="#92400e"/>
      <rect x="0" y="1196" width="1080" height="36" fill="#d97706"/>
      <rect x="330" y="1020" width="340" height="176" rx="20" fill="#e2e8f0" stroke="#334155" stroke-width="8"/>
      <rect x="380" y="1062" width="240" height="24" rx="8" fill="#334155"/>
      <rect x="405" y="1120" width="190" height="60" rx="6" fill="#ffffff" stroke="#94a3b8" stroke-width="3"/>`;
  } else {
    // cartoon_tech_sunrise
    mid = `
      <rect x="0" y="0" width="1080" height="1280" fill="#0f172a"/>
      <rect x="90" y="390" width="900" height="720" rx="28" fill="url(#skyG_${world})" stroke="#334155" stroke-width="18"/>
      ${celestial}
      <!-- Cartoon sunrise skyline -->
      <rect x="160" y="810" width="120" height="295" rx="10" fill="#1e293b" opacity="0.72"/>
      <rect x="300" y="710" width="140" height="395" rx="10" fill="#334155" opacity="0.72"/>
      <rect x="640" y="760" width="150" height="345" rx="10" fill="#1e293b" opacity="0.72"/>
      <rect x="810" y="680" width="130" height="425" rx="10" fill="#334155" opacity="0.72"/>
      <rect x="0" y="1230" width="1080" height="690" fill="#1e293b"/>
      <rect x="0" y="1210" width="1080" height="28" fill="#38bdf8" opacity="0.55"/>
      <!-- Sleek cartoon monitor desk -->
      <rect x="520" y="990" width="380" height="216" rx="18" fill="#020617" stroke="#38bdf8" stroke-width="8"/>`;
  }

  return `<svg viewBox="0 0 1080 1920" width="1080" height="1920" style="width:100%;height:100%;display:block;">
    <defs>
      <linearGradient id="skyG_${world}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${sky[0]}"/>
        <stop offset="56%" stop-color="${sky[1]}"/>
        <stop offset="100%" stop-color="${sky[2]}"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#skyG_${world})"/>
    ${!isIndoor ? celestial : ''}
    ${clouds}
    ${mid}
  </svg>`;
}

function propMarkup(kind) {
  if (kind === 'laddoo_tray') {
    return `<g transform="translate(-26,74)">
      <ellipse cx="0" cy="18" rx="46" ry="12" fill="#f59e0b" stroke="#78350f" stroke-width="3"/>
      <circle cx="-18" cy="6" r="12" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
      <circle cx="0" cy="6" r="12" fill="#f59e0b" stroke="#b45309" stroke-width="2.5"/>
      <circle cx="18" cy="6" r="12" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
      <circle cx="-9" cy="-8" r="11" fill="#fde047" stroke="#b45309" stroke-width="2.5"/>
      <circle cx="9" cy="-8" r="11" fill="#fbbf24" stroke="#b45309" stroke-width="2.5"/>
    </g>`;
  }
  if (kind === 'chai_glass') {
    return `<g transform="translate(-6,72)">
      <polygon points="-14,-10 14,-10 10,22 -10,22" fill="#fef3c7" stroke="#78350f" stroke-width="3"/>
      <rect x="-10" y="0" width="20" height="18" fill="#b45309"/>
      <path d="M-4,-16 Q-10,-28 -2,-36" fill="none" stroke="#fff" stroke-width="3" opacity="0.82" stroke-linecap="round"/>
      <path d="M6,-16 Q12,-28 4,-38" fill="none" stroke="#fff" stroke-width="3" opacity="0.72" stroke-linecap="round"/>
    </g>`;
  }
  if (kind === 'cake_box') {
    return `<g transform="translate(-20,76)">
      <rect x="-28" y="-12" width="56" height="34" rx="6" fill="#fff1f2" stroke="#be123c" stroke-width="3"/>
      <rect x="-6" y="-12" width="12" height="34" fill="#fb7185"/>
      <rect x="-28" y="0" width="56" height="8" fill="#fb7185"/>
    </g>`;
  }
  if (kind === 'paper_stack') {
    return `<g transform="translate(-22,74)">
      <rect x="-24" y="-8" width="48" height="32" rx="4" fill="#f8fafc" stroke="#334155" stroke-width="3" transform="rotate(-6)"/>
      <line x1="-16" y1="0" x2="16" y2="-2" stroke="#94a3b8" stroke-width="2.5"/>
      <line x1="-16" y1="9" x2="14" y2="7" stroke="#94a3b8" stroke-width="2.5"/>
      <line x1="-16" y1="18" x2="8" y2="16" stroke="#ef4444" stroke-width="2.5"/>
    </g>`;
  }
  if (kind === 'laptop') {
    return `<g transform="translate(-24,78)">
      <rect x="-26" y="-20" width="52" height="34" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
      <rect x="-20" y="-14" width="40" height="22" rx="2" fill="#0284c7" opacity="0.55"/>
      <rect x="-32" y="14" width="64" height="7" rx="3" fill="#475569"/>
    </g>`;
  }
  return '';
}

function charPropKind(c) {
  const acc = c.accessory || '';
  if (acc === 'turban_mustache') return 'laddoo_tray';
  if (acc === 'apron') return 'chai_glass';
  if (acc === 'baker_cap') return 'cake_box';
  if (acc === 'reading_specs') return 'paper_stack';
  if (acc === 'clipboard' || acc === 'round_specs' || acc === 'glasses' || acc === 'hoodie') return 'laptop';
  return '';
}

function charSvg(c, prefix) {
  const isF = c.gender === 'female';
  const skin = c.skin || '#ebb78e';
  const hair = c.hair || '#1e293b';
  const pri = c.outfit_primary || '#0284c7';
  const acc = c.outfit_accent || '#f8fafc';
  const accessory = c.accessory || '';
  const propKind = charPropKind(c);

  // Distinct visible shoulder-length cartoon hair for female characters!
  const hairBack = isF
    ? `<path d="M-64 -26 C-72 40,-68 98,-46 112 L46 112 C68 98,72 40,64 -26 C56 -68,-56 -68,-64 -26 Z" fill="${hair}" stroke="#0f172a" stroke-width="3"/>`
    : '';
  const headTop = accessory === 'turban_mustache'
    ? `<path d="M-62 -24 C-62 -76,62 -76,62 -24 C62 -6,42 -12,0 -18 C-42 -12,-62 -6,-62 -24 Z" fill="${acc}" stroke="#7c2d12" stroke-width="3"/><path d="M-50 -40 Q0 -56 50 -40" fill="none" stroke="#fed7aa" stroke-width="5" stroke-linecap="round" opacity="0.72"/>`
    : (accessory === 'baker_cap'
      ? `<path d="M-52 -36 C-60 -86,60 -86,52 -36 Z" fill="#ffffff" stroke="#334155" stroke-width="3.5"/><rect x="-48" y="-42" width="96" height="16" rx="6" fill="#f1f5f9" stroke="#334155" stroke-width="2.5"/>`
      : (isF
        ? `<path d="M-58 -8 C-58 -64,58 -64,58 -8 C34 -34,-20 -36,-58 -8 Z" fill="${hair}"/>`
        : `<path d="M-54 -14 C-56 -64,56 -64,54 -14 C44 -34,-44 -34,-54 -14 Z" fill="${hair}"/>`));
  const specs = (accessory === 'glasses' || accessory === 'round_specs' || accessory === 'reading_specs' || accessory === 'specs')
    ? `<circle cx="-22" cy="8" r="15" fill="none" stroke="#0f172a" stroke-width="4"/><circle cx="22" cy="8" r="15" fill="none" stroke="#0f172a" stroke-width="4"/><line x1="-7" y1="8" x2="7" y2="8" stroke="#0f172a" stroke-width="3.5"/>`
    : '';
  const mustache = (accessory === 'turban_mustache' || accessory === 'mustache')
    ? `<path d="M-26 32 Q-11 23 0 32 Q11 23 26 32 Q11 40 0 34 Q-11 40 -26 32 Z" fill="#1e293b"/>`
    : '';
  const apronPanel = (accessory === 'apron' || accessory === 'turban_mustache' || accessory === 'baker_cap')
    ? `<path d="M98 228 L182 228 L188 344 L92 344 Z" fill="${pri}" opacity="0.96" stroke="#0f172a" stroke-width="3"/><rect x="116" y="270" width="48" height="30" rx="8" fill="rgba(255,255,255,0.22)"/>`
    : '';
  const earrings = isF ? `<circle cx="-58" cy="24" r="5.5" fill="#fbbf24" stroke="#78350f" stroke-width="1.5"/><circle cx="58" cy="24" r="5.5" fill="#fbbf24" stroke="#78350f" stroke-width="1.5"/>` : '';

  return `<svg viewBox="0 0 280 420" width="320" height="480" style="overflow:visible;filter:drop-shadow(0 18px 24px rgba(0,0,0,0.40));">
    <g id="${prefix}LegL"><rect x="92" y="346" width="36" height="58" rx="14" fill="#1e293b" stroke="#0f172a" stroke-width="3"/><ellipse cx="110" cy="404" rx="22" ry="11" fill="#7c2d12" stroke="#0f172a" stroke-width="2.5"/></g>
    <g id="${prefix}LegR"><rect x="152" y="346" width="36" height="58" rx="14" fill="#1e293b" stroke="#0f172a" stroke-width="3"/><ellipse cx="170" cy="404" rx="22" ry="11" fill="#7c2d12" stroke="#0f172a" stroke-width="2.5"/></g>
    <g id="${prefix}ArmL" transform="translate(76,222)">
      <rect x="-20" y="0" width="36" height="84" rx="18" fill="${pri}" stroke="#0f172a" stroke-width="3.5"/>
      <circle cx="-2" cy="92" r="18" fill="${skin}" stroke="#0f172a" stroke-width="3"/>
      <g id="${prefix}PropStory">${propMarkup(propKind)}</g>
      <g id="${prefix}PropLedger" opacity="0" transform="translate(-26,70)">
        <rect x="-24" y="-18" width="48" height="44" rx="5" fill="#fef9c3" stroke="#92400e" stroke-width="3"/>
        <line x1="-16" y1="-6" x2="14" y2="-6" stroke="#b45309" stroke-width="3"/>
        <line x1="-16" y1="6" x2="14" y2="6" stroke="#dc2626" stroke-width="3.5"/>
        <line x1="-10" y1="16" x2="12" y2="2" stroke="#dc2626" stroke-width="3.5"/>
      </g>
    </g>
    <g id="${prefix}ArmR" transform="translate(204,222)">
      <rect x="-16" y="0" width="36" height="84" rx="18" fill="${pri}" stroke="#0f172a" stroke-width="3.5"/>
      <circle cx="2" cy="92" r="18" fill="${skin}" stroke="#0f172a" stroke-width="3"/>
    </g>
    <path d="M74 218 C74 196,206 196,206 218 L198 352 C196 364,84 364,82 352 Z" fill="${apronPanel ? acc : pri}" stroke="#0f172a" stroke-width="3.5"/>
    ${apronPanel}
    <rect x="122" y="176" width="36" height="28" rx="10" fill="${skin}" stroke="#0f172a" stroke-width="2.5"/>
    <g id="${prefix}Head" transform="translate(140,118)">
      ${hairBack}
      <circle cx="-54" cy="10" r="13" fill="${skin}" stroke="#0f172a" stroke-width="2.5"/><circle cx="54" cy="10" r="13" fill="${skin}" stroke="#0f172a" stroke-width="2.5"/>
      ${earrings}
      <rect x="-54" y="-44" width="108" height="114" rx="50" fill="${skin}" stroke="#0f172a" stroke-width="3.5"/>
      ${headTop}
      <line id="${prefix}BrowL" x1="-34" y1="-10" x2="-12" y2="-12" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
      <line id="${prefix}BrowR" x1="12" y1="-12" x2="34" y2="-10" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
      <g id="${prefix}Eyes">
        <ellipse cx="-22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="-19" cy="4" r="3" fill="#fff"/>
        <ellipse cx="22" cy="8" rx="8" ry="10" fill="#0f172a"/><circle cx="25" cy="4" r="3" fill="#fff"/>
      </g>
      ${specs}
      <path id="${prefix}Sweat" d="M44 -14 C44 -14,56 4,44 12 C32 4,44 -14,44 -14 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="2" opacity="0"/>
      <ellipse cx="0" cy="22" rx="7" ry="6" fill="rgba(0,0,0,0.14)"/>
      ${mustache}
      <ellipse id="${prefix}Mouth" cx="0" cy="44" rx="13" ry="3.5" fill="#7f1d1d" stroke="#0f172a" stroke-width="2"/>
    </g>
    <rect x="62" y="310" width="156" height="40" rx="20" fill="#0f172a" stroke="rgba(255,255,255,0.65)" stroke-width="2.5"/>
    <text x="140" y="338" text-anchor="middle" font-family="Ubuntu" font-weight="900" font-size="25" fill="#fff">${c.name}</text>
  </svg>`;
}

function ottoSvg() {
  return `<svg viewBox="0 0 360 440" width="290" height="354" style="overflow:visible;filter:drop-shadow(0 18px 26px rgba(0,0,0,0.42));">
    <defs>
      <linearGradient id="ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#dbeafe"/></linearGradient>
      <linearGradient id="os" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#ff8a4c"/><stop offset="100%" stop-color="#ea580c"/></linearGradient>
      <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2638"/><stop offset="100%" stop-color="#05080f"/></linearGradient>
      <linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    </defs>
    <g id="oLegL"><rect x="132" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/><ellipse cx="151" cy="404" rx="26" ry="13" fill="url(#os)" stroke="#0f172a" stroke-width="3"/></g>
    <g id="oLegR"><rect x="190" y="346" width="38" height="58" rx="19" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/><ellipse cx="209" cy="404" rx="26" ry="13" fill="url(#os)" stroke="#0f172a" stroke-width="3"/></g>
    <g transform="translate(96,240)"><ellipse cx="-14" cy="10" rx="22" ry="20" fill="url(#os)" stroke="#0f172a" stroke-width="3"/><g id="oArmL" transform="translate(-16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)" stroke="#0f172a" stroke-width="2.5"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/><g id="oTablet" opacity="0" transform="translate(-10,68)"><rect x="-22" y="-14" width="44" height="32" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/><line x1="-14" y1="-2" x2="12" y2="-2" stroke="#34d399" stroke-width="3"/><line x1="-14" y1="7" x2="6" y2="7" stroke="#38bdf8" stroke-width="3"/></g></g></g>
    <g transform="translate(264,240)"><ellipse cx="14" cy="10" rx="22" ry="20" fill="url(#os)" stroke="#0f172a" stroke-width="3"/><g id="oArmR" transform="translate(16,18)"><rect x="-18" y="0" width="36" height="62" rx="18" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/><rect x="-19" y="46" width="38" height="14" rx="7" fill="url(#os)" stroke="#0f172a" stroke-width="2.5"/><circle cx="0" cy="74" r="20" fill="url(#ws)" stroke="#0f172a" stroke-width="3.5"/></g></g>
    <path d="M104 226 C104 206,256 206,256 226 L248 338 C246 356,114 356,112 338 Z" fill="url(#ws)" stroke="#0f172a" stroke-width="4"/>
    <path d="M128 214 L232 214 L216 334 C214 344,146 344,144 334 Z" fill="url(#os)" stroke="#0f172a" stroke-width="3"/>
    <rect x="155" y="250" width="50" height="50" rx="10" fill="none" stroke="#fff" stroke-width="4.5"/>
    <text x="180" y="286" text-anchor="middle" font-family="Ubuntu" font-weight="800" font-size="30" fill="#fff">Ui</text>
    <rect x="148" y="200" width="64" height="18" rx="9" fill="#1e293b"/>
    <g id="oHead" transform="translate(180,126)">
      <path d="M-92 -2 L-112 -74 C-114 -82,-102 -84,-98 -76 L-78 -18 Z" fill="url(#os)" stroke="#0f172a" stroke-width="3"/>
      <path d="M92 -2 L112 -74 C114 -82,102 -84,98 -76 L78 -18 Z" fill="url(#os)" stroke="#0f172a" stroke-width="3"/>
      <ellipse cx="-92" cy="8" rx="14" ry="30" fill="url(#os)" stroke="#0f172a" stroke-width="3"/><ellipse cx="92" cy="8" rx="14" ry="30" fill="url(#os)" stroke="#0f172a" stroke-width="3"/>
      <rect x="-88" y="-78" width="176" height="154" rx="68" fill="url(#ws)" stroke="#0f172a" stroke-width="4"/>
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
  const c0 = cfg.characters?.[0] || { name: 'Kiran', gender: 'male', outfit_primary: '#b45309', outfit_accent: '#fde68a', accessory: 'apron' };
  const c1 = cfg.characters?.[1] || null;
  const worldNames = [...new Set((cfg.scenes || []).map(s => s.world || 'cartoon_street_dusk'))];
  const worldHtml = worldNames.map(w => `<div class="world-layer" id="wl_${w}">${cartoonWorldSvg(w)}</div>`).join('');
  const payload = JSON.stringify({
    scenes: cfg.scenes || [], totalDur: cfg.totalDur,
    mouthEnv: cfg.mouthEnv || [], renderFps: cfg.renderFps || 30,
    badge: cfg.badge || 'REAL STORY',
    hasSecond: Boolean(c1),
    showOttoGlobal: cfg.showOtto !== false,
    worlds: worldNames,
  });

  const coinSvg = `<svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fbbf24" stroke="#78350f" stroke-width="3"/><text x="20" y="26" text-anchor="middle" font-family="Ubuntu" font-weight="900" font-size="16" fill="#78350f">Rs</text></svg>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: 'Ubuntu', 'Liberation Sans', sans-serif; background: #0f172a; color: #f8fafc; position: relative; }
  #bgWrap { position: absolute; inset: -12%; width: 124%; height: 124%; z-index: 0; overflow: hidden; transform-origin: 50% 62%; will-change: transform; }
  .world-layer { position: absolute; inset: 0; opacity: 0; }
  #charStage { position: absolute; inset: 0; z-index: 48; pointer-events: none; transform-origin: 540px 1200px; will-change: transform; }
  #vignette { position: absolute; inset: 0; z-index: 2; background: linear-gradient(180deg, rgba(10,8,20,0.40) 0%, rgba(10,8,20,0.06) 35%, rgba(10,8,20,0.18) 72%, rgba(8,8,16,0.72) 100%); }
  #moodTint { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0; }
  #rainLayer, #confettiLayer, #coinLayer, #bokehLayer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  #rainLayer { z-index: 6; } #bokehLayer { z-index: 5; } #coinLayer, #confettiLayer { z-index: 32; }
  #speedLines { position: absolute; inset: 0; z-index: 8; pointer-events: none; opacity: 0; }
  #shockRing { position: absolute; left: 540px; top: 430px; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; border: 8px solid #ef4444; z-index: 38; pointer-events: none; opacity: 0; transform: scale(0.3); }
  .bokeh { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(254,240,138,0.58) 0%, rgba(254,240,138,0.0) 72%); pointer-events: none; }
  .rain-drop { position: absolute; width: 3px; height: 52px; border-radius: 99px; background: linear-gradient(180deg, transparent, rgba(224,242,254,0.68)); }
  .coin, .conf { position: absolute; }
  #cardSlot { position: absolute; left: 52px; right: 52px; top: 265px; z-index: 40; display: flex; flex-direction: column; align-items: center; }
  #cardShimmer { position: absolute; top: 0; left: 0; right: 0; height: 7px; border-radius: 28px 28px 0 0; z-index: 42; pointer-events: none; opacity: 0; }

  .sc-card { width: 100%; border-radius: 28px; padding: 30px 32px; border: 4.5px solid #0f172a; box-shadow: 0 12px 0 rgba(15,23,42,0.35), 0 24px 48px rgba(0,0,0,0.42); position: relative; }
  .sc-dark { background: #0f172a; border-color: #38bdf8; }
  .sc-hook { background: rgba(15,23,42,0.92); border-color: #fbbf24; text-align: center; }
  .sc-note { background: #fef9c3; color: #0f172a; border-color: #92400e; font-family: 'Ubuntu Mono', monospace; }
  .sc-alert { background: #450a0a; border-color: #ef4444; }
  .sc-win { background: #064e3b; border-color: #34d399; text-align: center; }
  .sc-cliff { background: #1e1b4b; border-color: #fbbf24; text-align: center; }
  .kicker { font-size: 19px; font-weight: 900; letter-spacing: 1.8px; text-transform: uppercase; margin-bottom: 12px; }
  .title-big { font-size: 54px; font-weight: 900; line-height: 1.07; }
  .line-row { font-size: 28px; font-weight: 800; padding: 14px 18px; border-radius: 14px; background: rgba(148,163,184,0.16); margin-top: 12px; display: flex; justify-content: space-between; gap: 12px; }
  .stamp { position: absolute; right: 20px; top: 14px; padding: 6px 18px; border: 4px solid #dc2626; border-radius: 12px; color: #dc2626; font-size: 24px; font-weight: 900; transform: rotate(-6deg); background: #fee2e2; }
  #flash { position: absolute; inset: 0; background: #fff9e6; opacity: 0; pointer-events: none; z-index: 90; }
  .top-prog { position: absolute; top: 0; left: 0; height: 10px; width: 0%; background: linear-gradient(90deg, #fa5a1e, #fbbf24); z-index: 95; }
  .topbar { position: absolute; top: 56px; left: 48px; right: 48px; display: flex; justify-content: flex-end; align-items: center; z-index: 70; }
  .handle { padding: 10px 22px; border-radius: 999px; background: #0f172a; border: 2.5px solid rgba(255,255,255,0.45); font-size: 20px; font-weight: 800; color: #fff; }

  #c0Dock { position: absolute; top: 960px; z-index: 48; pointer-events: none; transform-origin: 160px 260px; }
  #c1Dock { position: absolute; top: 968px; z-index: 47; pointer-events: none; transform-origin: 160px 260px; }
  #ottoDock { position: absolute; top: 1055px; z-index: 50; pointer-events: none; transform-origin: 145px 200px; }
  </style></head><body>
    <div id="bgWrap">${worldHtml}</div>
    <div id="vignette"></div>
    <div id="moodTint"></div>
    <div id="bokehLayer">${Array.from({length: 16}, (_, i) => {
      const sz = 24 + (i % 4) * 18;
      return `<div class="bokeh" id="bk_${i}" style="left:${(i * 71) % 1020 + 20}px;top:${(i * 137) % 1850}px;width:${sz}px;height:${sz}px;"></div>`;
    }).join('')}</div>
    <svg id="speedLines" viewBox="0 0 1080 1920" width="1080" height="1920">${Array.from({length: 22}, (_, i) => {
      const ang = (i / 22) * Math.PI * 2;
      const x1 = (540 + Math.cos(ang) * 420).toFixed(1);
      const y1 = (900 + Math.sin(ang) * 520).toFixed(1);
      const x2 = (540 + Math.cos(ang) * 1250).toFixed(1);
      const y2 = (900 + Math.sin(ang) * 1450).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fde047" stroke-width="${i % 3 === 0 ? 7 : 3.5}" stroke-linecap="round"/>`;
    }).join('')}</svg>
    <div id="shockRing"></div>
    <div id="rainLayer"></div>
    <div id="confettiLayer"></div>
    <div class="top-prog" id="prog"></div>
    <div class="topbar">
      <div class="handle">@UiPathCommunityAJIET</div>
    </div>
    <div id="cardSlot"></div>
    <div id="coinLayer">${Array.from({length: 12}, (_, i) => `<div class="coin" id="cn_${i}" style="left:${(i * 86) % 980 + 30}px;top:-60px;">${coinSvg}</div>`).join('')}</div>
    <div id="charStage">
      <div id="c0Dock">${charSvg(c0, 'a')}</div>
      ${c1 ? `<div id="c1Dock">${charSvg(c1, 'b')}</div>` : ''}
      <div id="ottoDock">${ottoSvg()}</div>
      <div id="comicPop" style="position:absolute;z-index:62;pointer-events:none;opacity:0;transform-origin:center center;"></div>
    </div>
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

  $('rainLayer').innerHTML = Array.from({length: 26}, (_, i) => \`<div class="rain-drop" id="rd_\${i}" style="left:\${(i*43)%1080}px;top:\${(i*97)%1920}px;"></div>\`).join('');
  const confCols = ['#fa5a1e','#fbbf24','#38bdf8','#34d399','#e879f9'];
  $('confettiLayer').innerHTML = Array.from({length: 22}, (_, i) => \`<div class="conf" id="cf_\${i}" style="left:\${(i*53)%1040+20}px;top:-30px;width:14px;height:20px;border-radius:4px;background:\${confCols[i%5]};opacity:0;"></div>\`).join('');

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
        ? \`<div class="line-row" style="background:rgba(180,83,9,0.12);"><span>\${esc(l)}</span></div>\`
        : \`<div class="line-row" style="background:rgba(180,83,9,0.12);"><span>\${esc(l[0])}</span><span style="color:#dc2626;">\${esc(l[1])}</span></div>\`
      ).join('');
      return \`<div class="sc-card sc-note"><div class="kicker" style="color:#b45309;">\${esc(s.kicker)}</div>\${errLines}<div class="stamp" id="stPop">\${esc(s.stamp || 'ERROR!')}</div></div>\`;
    }
    if (s.cardType === 'alert_row') {
      return \`<div class="sc-card sc-alert"><div class="kicker" style="color:#f87171;">\${esc(s.kicker)}</div><div class="title-big" style="font-size:46px;color:#fecaca;">\${esc(s.headline)}</div>\${lines}<div class="stamp" id="stPop">\${esc(s.stamp || 'CRASH!')}</div></div>\`;
    }
    if (s.cardType === 'counter_win') {
      return \`<div class="sc-card sc-win"><div class="kicker" style="color:#6ee7b7;">\${esc(s.kicker)}</div><div id="winNum" style="font-family:'Ubuntu Mono',monospace;font-size:96px;font-weight:900;color:#34d399;line-height:1.1;margin:8px 0;">\${esc(s.prefix||'')}0\${esc(s.suffix||'')}</div><div style="font-size:28px;font-weight:800;color:#ecfdf5;">\${esc(s.sub||'')}</div></div>\`;
    }
    if (s.cardType === 'cliffhanger' || s.cardType === 'moral') {
      return \`<div class="sc-card sc-cliff"><div style="display:inline-block;padding:8px 22px;border-radius:999px;background:#fbbf24;color:#1c1003;font-size:19px;font-weight:900;letter-spacing:1.6px;margin-bottom:16px;">\${esc(s.kicker)}</div><div class="title-big">\${esc(s.headline)}</div><div style="font-size:28px;font-weight:700;color:#cbd5e1;margin-top:14px;">\${esc(s.sub||'')}</div></div>\`;
    }
    return \`<div class="sc-card sc-dark"><div class="kicker" style="color:#38bdf8;">\${esc(s.kicker)}</div><div class="title-big" style="font-size:46px;">\${esc(s.headline||'')}</div>\${lines}</div>\`;
  }

  let lastSi = -1;
  let prevWorld = DATA.worlds[0];
  let currWorld = DATA.worlds[0];
  let camInit = false;
  let camZoomSmooth = 1.0;
  let camXSmooth = 0.0;
  let camYSmooth = 0.0;
  let camRotSmooth = 0.0;
  let spkFocusA = 1.0, spkFocusB = 0.0, spkFocusO = 0.0;

  const easeInOutCubic = x => { x = clamp(x); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; };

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
    const showOtto = (s.showOtto != null) ? Boolean(s.showOtto) : DATA.showOttoGlobal;

    if (si !== lastSi) {
      prevWorld = (lastSi === -1) ? (s.world || DATA.worlds[0]) : currWorld;
      currWorld = s.world || DATA.worlds[0];
      lastSi = si;
      $('cardSlot').innerHTML = renderCard(s);
    }

    // Smooth 0.42s world crossfade instead of hard cuts
    const fadeU = clamp(lt / 0.42);
    DATA.worlds.forEach(w => {
      const el = $('wl_' + w);
      if (!el) return;
      if (w === currWorld && w === prevWorld) {
        el.style.opacity = '1';
      } else if (w === currWorld) {
        el.style.opacity = easeOutCubic(fadeU).toFixed(3);
      } else if (w === prevWorld) {
        el.style.opacity = (1 - easeOutCubic(fadeU)).toFixed(3);
      } else {
        el.style.opacity = '0';
      }
    });
    $('flash').style.opacity = (s.flash && lt < 0.22) ? ((1 - lt / 0.22) * 0.45).toFixed(3) : '0';

    // Gentle FX (rain | panic | coins | confetti)
    const fx = s.fx || 'none';
    $('rainLayer').style.opacity = fx === 'rain' ? '1' : '0';
    if (fx === 'rain') {
      for (let i = 0; i < 26; i++) $('rd_' + i).style.top = (((t * (740 + (i%5)*130) + i*113) % 2000) - 80).toFixed(0) + 'px';
    }
    $('moodTint').style.background = 'radial-gradient(circle, transparent 44%, rgba(239,68,68,0.34) 100%)';
    $('moodTint').style.opacity = fx === 'panic' ? (0.45 + Math.sin(t * 7) * 0.22).toFixed(2) : '0';
    for (let i = 0; i < 12; i++) {
      const el = $('cn_' + i);
      if (fx === 'coins') {
        el.style.top = (((t * (380 + (i%4)*90) + i*165) % 2050) - 80).toFixed(0) + 'px';
        el.style.opacity = '0.94';
        el.style.transform = \`rotate(\${((t*(140+i*12))%360).toFixed(0)}deg)\`;
      } else el.style.opacity = '0';
    }
    for (let i = 0; i < 22; i++) {
      const el = $('cf_' + i);
      if (fx === 'confetti') {
        el.style.top = (((t * (320 + (i%5)*70) + i*120) % 2050) - 60).toFixed(0) + 'px';
        el.style.opacity = '0.88';
        el.style.transform = \`rotate(\${((t*(180+i*18))%360).toFixed(0)}deg)\`;
      } else el.style.opacity = '0';
    }

    const wn = $('winNum');
    if (wn && s.targetNum != null) {
      const v = Math.round(easeOutCubic(clamp(u / 0.72)) * Number(s.targetNum));
      wn.textContent = (s.prefix || '') + v.toLocaleString('en-IN') + (s.suffix || '');
    }
    const st = $('stPop');
    if (st) {
      const sp = easeOutBack(clamp((lt - 0.35) / 0.24));
      st.style.opacity = clamp((lt - 0.32) / 0.12).toFixed(2);
      st.style.transform = \`rotate(-6deg) scale(\${(1.5 - 0.5*sp).toFixed(3)})\`;
    }

    // Attention FX: floating golden bokeh motes, radial speedlines & stamp shockwave ring!
    for (let i = 0; i < 16; i++) {
      const bk = $('bk_' + i);
      if (bk) {
        const by = 1980 - (((t * (28 + (i % 5) * 14) + i * 160) % 2100));
        const bx = ((i * 71) % 1020 + 20) + Math.sin(t * (0.9 + (i % 3) * 0.4) + i) * 24;
        bk.style.top = by.toFixed(0) + 'px';
        bk.style.left = bx.toFixed(0) + 'px';
        bk.style.opacity = (fx === 'rain' ? 0.12 : (0.28 + 0.18 * Math.sin(t * 2.1 + i))).toFixed(2);
      }
    }
    const sl = $('speedLines');
    const isBurstBeat = (s.cardType === 'hook' && lt < 1.55)
      || ((s.cardType === 'ledger_error' || s.cardType === 'alert_row') && lt >= 0.30 && lt < 1.35)
      || (s.cardType === 'counter_win' && lt < 1.4);
    if (sl) {
      const burstAlpha = isBurstBeat
        ? (s.cardType === 'hook' ? (1 - lt / 1.55) * 0.34 : (s.cardType === 'counter_win' ? (1 - lt / 1.4) * 0.32 : Math.exp(-(lt - 0.30) * 2.8) * 0.42))
        : 0;
      sl.style.opacity = clamp(burstAlpha, 0, 0.5).toFixed(3);
      sl.style.transform = \`scale(\${(1.0 + Math.sin(t * 14) * 0.03).toFixed(3)})\`;
      const slCol = (s.cardType === 'ledger_error' || s.cardType === 'alert_row') ? '#f87171' : '#fde047';
      if (sl.dataset.col !== slCol) {
        sl.dataset.col = slCol;
        sl.querySelectorAll('line').forEach(ln => ln.setAttribute('stroke', slCol));
      }
    }
    const sr = $('shockRing');
    if (sr) {
      if ((s.cardType === 'ledger_error' || s.cardType === 'alert_row') && lt >= 0.33 && lt < 0.92) {
        const spu = clamp((lt - 0.33) / 0.59);
        sr.style.opacity = ((1 - spu) * 0.78).toFixed(3);
        sr.style.transform = \`scale(\${(0.35 + easeOutCubic(spu) * 8.2).toFixed(2)})\`;
        sr.style.borderColor = '#ef4444';
      } else if (s.cardType === 'counter_win' && lt >= 0.05 && lt < 0.72) {
        const spu = clamp((lt - 0.05) / 0.67);
        sr.style.opacity = ((1 - spu) * 0.65).toFixed(3);
        sr.style.transform = \`scale(\${(0.4 + easeOutCubic(spu) * 8.6).toFixed(2)})\`;
        sr.style.borderColor = '#34d399';
      } else {
        sr.style.opacity = '0';
      }
    }
    // Subtle card glow pulse on key attention beats
    const cardEl = $('cardSlot').querySelector('.sc-card');
    if (cardEl && (s.cardType === 'hook' || s.cardType === 'alert_row' || s.cardType === 'counter_win')) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.6);
      const glowRgb = s.cardType === 'alert_row' ? '239,68,68' : (s.cardType === 'counter_win' ? '52,211,153' : '251,191,36');
      cardEl.style.boxShadow = \`0 12px 0 rgba(15,23,42,0.35), 0 0 \${(26 + pulse * 26).toFixed(0)}px rgba(\${glowRgb},\${(0.28 + pulse * 0.30).toFixed(2)}), 0 24px 48px rgba(0,0,0,0.42)\`;
    }

    const spk = s.speaker || 'a';
    const stressed = Boolean(s.stressed);
    const cheer = Boolean(s.cheer);

    // Dynamic walking / pacing / stepping choreography per scene!
    const walkIn = easeOutCubic(clamp(lt / 0.85));
    const pacing = stressed ? Math.sin(t * 2.6) * 42 : Math.sin(t * 1.15 + si) * 22;
    const stride = (walkIn < 0.98 || stressed) ? Math.sin(t * 11) * 14 : Math.sin(t * 5) * 4;
    const hopStep = (walkIn < 0.98 ? Math.abs(Math.sin(t * 11)) * -10 : 0);

    let x0 = 380, x1 = 585, xo = 655;
    if (DATA.hasSecond && showOtto) {
      x0 = 26 + pacing * 0.42;
      x1 = 368 - pacing * 0.32;
      xo = 735 + (1 - walkIn) * 220 + (si === 2 ? -25 * Math.sin(u * Math.PI) : 0);
    } else if (DATA.hasSecond && !showOtto) {
      x0 = (si % 2 === 0 ? 155 : 210) + pacing * 0.55;
      x1 = (si % 2 === 0 ? 595 : 540) - pacing * 0.55;
    } else if (!DATA.hasSecond && showOtto) {
      x0 = (si === 0 ? 105 - (1 - walkIn) * 140 : 120) + pacing * 0.6;
      xo = (si === 2 ? 610 + (1 - walkIn) * 190 : 655) - pacing * 0.38;
    } else {
      x0 = (si % 2 === 0 ? 355 : 410) + pacing * 1.2 + (si === 0 ? (1 - walkIn) * -180 : 0);
    }
    $('c0Dock').style.left = x0.toFixed(1) + 'px';
    if (DATA.hasSecond) $('c1Dock').style.left = x1.toFixed(1) + 'px';
    $('ottoDock').style.left = xo.toFixed(1) + 'px';
    $('ottoDock').style.opacity = showOtto ? '1' : '0';

    // === 2D CINEMATIC CAMERA RIG ===
    // Track active speaker center so zooms ALWAYS lock onto who is talking
    const focusX = (spk === 'otto' && showOtto) ? (xo + 145)
      : (spk === 'b' && DATA.hasSecond) ? (x1 + 160)
      : (x0 + 160);
    const multiCast = DATA.hasSecond || showOtto;
    const trackStrength = multiCast ? 0.44 : 0.24;
    const panLimit = 135;

    const midBeat = (dur > 5.5 && u >= 0.52) ? easeOutCubic(clamp((u - 0.52) / 0.14)) : 0;
    const midSign = (si % 2 === 0 ? 1 : -1);
    let shotZoom = 1.0, shotLift = 0, shotRot = 0, trackMult = 1.0;
    const ct = s.cardType || '';
    const punchU = easeOutCubic(clamp(lt / 0.55));
    if (s.shot === 'wide' || ct === 'moral') {
      shotZoom = 1.11 - easeInOutCubic(u) * 0.13; // pull back to show whole cast + CTA
      shotLift = -6;
      shotRot = 0;
      trackMult = 0.25;
    } else if (ct === 'hook') {
      shotZoom = 0.94 + easeOutCubic(u) * 0.15 + midBeat * 0.05; // establishing push-in + mid-beat shift
      shotLift = -14 * u - midBeat * 10;
      shotRot = (1 - easeOutCubic(clamp(lt / 1.2))) * -0.9 + midBeat * 0.55 * midSign;
      trackMult = 0.55 + midBeat * 0.25;
    } else if (ct === 'alert_row' || ct === 'ledger_error' || stressed) {
      shotZoom = 1.07 + punchU * 0.13 + u * 0.05 + midBeat * 0.04; // dramatic close-up push-in on stress beat
      shotLift = -38 - midBeat * 6;
      shotRot = -1.35 + Math.sin(t * 2.2) * 0.4 + midBeat * 0.9;
      trackMult = 1.15;
    } else if (ct === 'cliffhanger') {
      shotZoom = 1.02 + easeInOutCubic(u) * 0.24; // tense creeping dolly-in
      shotLift = -34 * u;
      shotRot = u * 1.4;
      trackMult = 1.0;
    } else if (ct === 'counter_win') {
      shotZoom = 1.21 - easeOutCubic(clamp(lt / 1.1)) * 0.18 + midBeat * 0.04; // hero pull-back reveal!
      shotLift = -22 * (1 - easeOutCubic(clamp(lt / 1.1)));
      shotRot = midBeat * -0.45;
      trackMult = 0.35;
    } else {
      // auto_fix / dialogue beat: snappy push toward active speaker
      shotZoom = 1.10 + punchU * 0.08 + Math.sin(u * Math.PI) * 0.03 + midBeat * 0.04;
      shotLift = -24;
      shotRot = (spk === 'otto' ? 0.65 : (spk === 'b' ? 0.55 : -0.45)) * (1 - midBeat * 0.5);
      trackMult = 1.05;
    }

    // Handheld shake on panic beats + decaying stamp hit kick at lt ~ 0.35s
    const stampHit = (ct === 'alert_row' || ct === 'ledger_error') && lt >= 0.33 && lt < 0.72
      ? Math.exp(-(lt - 0.33) * 9.5) * 14 : 0;
    const panicJitter = (fx === 'panic' || stressed) ? 4.2 : 0;
    const shakeX = (Math.sin(t * 51.3) * 0.6 + Math.sin(t * 89.7) * 0.4) * (stampHit + panicJitter);
    const shakeY = (Math.cos(t * 63.1) * 0.6 + Math.sin(t * 47.9) * 0.4) * (stampHit + panicJitter);
    const shakeRot = Math.sin(t * 43.0) * (stampHit * 0.09);

    // Subtle cut whip-zoom kick on scene change
    const cutKick = si > 0 ? Math.exp(-lt * 8.5) * 0.055 : 0;
    const targetCamX = Math.max(-panLimit, Math.min(panLimit, (540 - focusX) * trackStrength * trackMult));
    const targetCamY = shotLift;
    const targetCamZoom = shotZoom + cutKick;
    const targetCamRot = shotRot;

    // Smooth camera damping (snaps cleanly on first frame of any render shard!)
    const isSnap = !camInit;
    camInit = true;
    const damp = isSnap ? 1.0 : 0.14;
    const fDamp = isSnap ? 1.0 : 0.16;
    camZoomSmooth += (targetCamZoom - camZoomSmooth) * damp;
    camXSmooth += (targetCamX - camXSmooth) * damp;
    camYSmooth += (targetCamY - camYSmooth) * damp;
    camRotSmooth += (targetCamRot - camRotSmooth) * damp;

    // Apply parallax depth: bg moves at 0.55x, charStage moves at 1.0x!
    const bgScale = Math.max(1.04, 1.04 + (camZoomSmooth - 1.0) * 0.62);
    const bgX = camXSmooth * 0.52 + shakeX * 0.45 + (si % 2 === 0 ? -1 : 1) * (u * 16 - 8);
    const bgY = camYSmooth * 0.42 + shakeY * 0.45;
    const bgDim = clamp((camZoomSmooth - 1.12) / 0.22) * 0.18;
    $('bgWrap').style.transform = \`translate(\${bgX.toFixed(1)}px, \${bgY.toFixed(1)}px) scale(\${bgScale.toFixed(4)}) rotate(\${(camRotSmooth * 0.45 + shakeRot * 0.5).toFixed(2)}deg)\`;
    $('bgWrap').style.filter = \`brightness(\${(1 - bgDim).toFixed(3)}) saturate(\${(1 - bgDim * 0.45).toFixed(3)})\`;

    $('charStage').style.transform = \`translate(\${(camXSmooth + shakeX).toFixed(1)}px, \${(camYSmooth + shakeY).toFixed(1)}px) scale(\${camZoomSmooth.toFixed(4)}) rotate(\${(camRotSmooth + shakeRot).toFixed(2)}deg)\`;

    // Living SVG world animations (clouds, swaying trees, kettle steam, twinkling stars, road scooter!)
    document.querySelectorAll('.anim-cloud').forEach(el => {
      el.setAttribute('transform', \`translate(\${(((t * 14) % 280) - 90).toFixed(1)}, 0)\`);
    });
    document.querySelectorAll('.anim-tree-l').forEach(el => {
      el.setAttribute('transform', \`rotate(\${(Math.sin(t * 1.35) * 1.6).toFixed(2)}, 60, 1240)\`);
    });
    document.querySelectorAll('.anim-tree-r').forEach(el => {
      el.setAttribute('transform', \`rotate(\${(Math.sin(t * 1.25 + 1.1) * 1.6).toFixed(2)}, 1002, 1240)\`);
    });
    document.querySelectorAll('.anim-steam').forEach((el, idx) => {
      const sy = -((t * 22 + idx * 14) % 34);
      el.setAttribute('transform', \`translate(\${(Math.sin(t * 3 + idx) * 4).toFixed(1)}, \${sy.toFixed(1)})\`);
      el.setAttribute('opacity', (0.8 - Math.abs(sy) / 48).toFixed(2));
    });
    document.querySelectorAll('.anim-twinkle').forEach((el, idx) => {
      el.setAttribute('opacity', (0.35 + 0.65 * Math.abs(Math.sin(t * (2.2 + idx * 0.45) + idx))).toFixed(2));
    });
    document.querySelectorAll('.anim-lamp').forEach((el, idx) => {
      el.setAttribute('opacity', (0.28 + 0.16 * Math.sin(t * 3.1 + idx * 0.9)).toFixed(2));
    });
    document.querySelectorAll('.anim-glow-screen').forEach(el => {
      el.setAttribute('opacity', (0.24 + 0.14 * Math.sin(t * 4.2)).toFixed(2));
    });
    document.querySelectorAll('.anim-scooter').forEach(el => {
      el.setAttribute('transform', \`translate(\${(((t * 115) % 1380) - 40).toFixed(1)}, 128)\`);
    });

    // Vector comic reaction pop next to active speaker's head (ZERO emojis!)
    const cpEl = $('comicPop');
    const popMode = (ct === 'alert_row' || ct === 'ledger_error' || stressed) ? 'stress'
      : (ct === 'cliffhanger') ? 'question'
      : (ct === 'auto_fix') ? 'idea'
      : ((ct === 'counter_win' || cheer) ? 'win' : 'none');
    if (popMode !== 'none') {
      const px0 = (spk === 'otto' && showOtto) ? (xo + 238) : (spk === 'b' && DATA.hasSecond) ? (x1 + 258) : (x0 + 258);
      const py0 = (spk === 'otto' && showOtto) ? 972 : 930;
      const popIn = easeOutBack(clamp((lt - 0.18) / 0.25));
      const bob = Math.sin(t * 6.5) * 6;
      const svgPop = popMode === 'stress'
        ? \`<svg width="74" height="74" viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="#ef4444" stroke="#0f172a" stroke-width="5"/><rect x="34" y="18" width="12" height="28" rx="6" fill="#fff"/><circle cx="40" cy="56" r="6.5" fill="#fff"/></svg>\`
        : (popMode === 'idea'
          ? \`<svg width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="36" r="22" fill="#fde047" stroke="#92400e" stroke-width="4.5"/><rect x="31" y="56" width="18" height="12" rx="4" fill="#94a3b8" stroke="#0f172a" stroke-width="3"/><line x1="40" y1="6" x2="40" y2="12" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/><line x1="12" y1="36" x2="18" y2="36" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/><line x1="62" y1="36" x2="68" y2="36" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/><line x1="18" y1="16" x2="23" y2="21" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/><line x1="62" y1="16" x2="57" y2="21" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/></svg>\`
          : (popMode === 'question'
            ? \`<svg width="74" height="74" viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="#fbbf24" stroke="#0f172a" stroke-width="5"/><text x="40" y="56" text-anchor="middle" font-family="Ubuntu" font-weight="900" font-size="48" fill="#0f172a">?</text></svg>\`
            : \`<svg width="80" height="80" viewBox="0 0 80 80"><path d="M40 8 L47 33 L72 40 L47 47 L40 72 L33 47 L8 40 L33 33 Z" fill="#fde047" stroke="#b45309" stroke-width="3.5"/><path d="M62 10 L65 20 L75 23 L65 26 L62 36 L59 26 L49 23 L59 20 Z" fill="#38bdf8"/></svg>\`));
      if (cpEl.dataset.mode !== popMode) { cpEl.innerHTML = svgPop; cpEl.dataset.mode = popMode; }
      cpEl.style.left = px0.toFixed(1) + 'px';
      cpEl.style.top = (py0 + bob).toFixed(1) + 'px';
      cpEl.style.opacity = clamp((lt - 0.14) / 0.12).toFixed(2);
      cpEl.style.transform = \`scale(\${(0.35 + popIn * 0.72).toFixed(3)}) rotate(\${(Math.sin(t * 5) * 6).toFixed(1)}deg)\`;
    } else {
      cpEl.style.opacity = '0';
    }

    // Card gets subtle entrance + 0.3x panic micro-shake so text always stays sharp & readable
    const cs = $('cardSlot');
    const cp = easeOutBack(clamp(lt / 0.32));
    cs.style.transform = \`translate(\${(shakeX * 0.32).toFixed(1)}px, \${(((1 - easeOutCubic(lt / 0.28)) * 28) + shakeY * 0.25).toFixed(1)}px) scale(\${(0.92 + cp * 0.08).toFixed(4)})\`;

    // TRUE WAV Lip-Sync + Expressive Brows/Blink/Arms + Walking Leg Stride + Speaker Focus!
    const blink = (t % 3.8) > 3.66;
    const breath = Math.sin(t * 2.8) * 3.5 + hopStep;
    const aActive = spk === 'a' || (!showOtto && spk === 'otto');
    const bActive = DATA.hasSecond && spk === 'b';
    const oActive = showOtto && spk === 'otto';
    spkFocusA += ((aActive ? 1 : 0) - spkFocusA) * fDamp;
    spkFocusB += ((bActive ? 1 : 0) - spkFocusB) * fDamp;
    spkFocusO += ((oActive ? 1 : 0) - spkFocusO) * fDamp;

    const applyFocus = (dockId, foc, baseZ) => {
      const el = $(dockId);
      if (!el) return;
      if (!multiCast) {
        el.style.transform = 'scale(1)';
        el.style.filter = 'none';
        el.style.zIndex = String(baseZ);
        return;
      }
      const sc = 0.93 + foc * 0.13;
      const br = 0.84 + foc * 0.21;
      el.style.transform = \`scale(\${sc.toFixed(3)})\`;
      el.style.filter = \`brightness(\${br.toFixed(3)})\`;
      el.style.zIndex = String(baseZ + Math.round(foc * 6));
    };

    const applyChar = (p, talking, dockId) => {
      const m = $(p + 'Mouth');
      if (!m) return;
      m.setAttribute('ry', (talking ? (3 + amp * 13) : 3.2).toFixed(1));
      const legL = $(p + 'LegL'), legR = $(p + 'LegR');
      if (legL && legR) {
        legL.setAttribute('transform', \`translate(110,346) rotate(\${stride.toFixed(1)}) translate(-110,-346)\`);
        legR.setAttribute('transform', \`translate(170,346) rotate(\${(-stride).toFixed(1)}) translate(-170,-346)\`);
      }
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
      const hasProp = Boolean($(p + 'PropStory')?.innerHTML?.trim());
      if (cheer) {
        $(p + 'ArmR').setAttribute('transform', 'translate(204,222) rotate(' + (-132 + w).toFixed(1) + ')');
        $(p + 'ArmL').setAttribute('transform', hasProp ? 'translate(76,222) rotate(8)' : ('translate(76,222) rotate(' + (132 - w).toFixed(1) + ')'));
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
      const pStory = $(p + 'PropStory'), pLedger = $(p + 'PropLedger');
      if (pStory && pLedger) {
        const showLedger = (p === 'a' && (ct === 'ledger_error' || ct === 'alert_row'));
        pLedger.setAttribute('opacity', showLedger ? '1' : '0');
        pStory.setAttribute('opacity', showLedger ? '0' : '1');
      }
      $(dockId).style.top = (960 + breath).toFixed(1) + 'px';
    };

    applyChar('a', aActive, 'c0Dock');
    applyFocus('c0Dock', spkFocusA, 48);
    if (DATA.hasSecond) {
      applyChar('b', bActive, 'c1Dock');
      applyFocus('c1Dock', spkFocusB, 47);
    }
    applyFocus('ottoDock', spkFocusO, 50);

    if (showOtto) {
      const oLegL = $('oLegL'), oLegR = $('oLegR');
      if (oLegL && oLegR) {
        oLegL.setAttribute('transform', \`translate(151,346) rotate(\${(-stride).toFixed(1)}) translate(-151,-346)\`);
        oLegR.setAttribute('transform', \`translate(209,346) rotate(\${stride.toFixed(1)}) translate(-209,-346)\`);
      }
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
      const ot = $('oTablet');
      if (ot) ot.setAttribute('opacity', (spk === 'otto' && (ct === 'auto_fix' || ct === 'moral')) ? '1' : '0');
      $('ottoDock').style.top = (1055 + breath).toFixed(1) + 'px';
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
  if (code !== 0) { console.error(`[cartoon shard ${idx}]`, ffErr); process.exit(code || 1); }
}

const shardSize = Math.ceil(totalFrames / workers);
const shardPaths = [];
const tasks = [];
for (let w = 0; w < workers; w++) {
  const s = w * shardSize;
  const e = Math.min(totalFrames, s + shardSize);
  if (s >= e) continue;
  const sp = path.join(outDir, `c_shard_${w}.mp4`);
  shardPaths.push(sp);
  tasks.push(renderShard(w, s, e, sp));
}
await Promise.all(tasks);
const listPath = path.join(outDir, 'c_shards.txt');
fs.writeFileSync(listPath, shardPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'\n`).join(''));
const cat = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputVideoPath], { stdio: ['ignore', 'ignore', 'pipe'] });
await new Promise((r, j) => cat.on('close', c => (c === 0 ? r() : j(new Error('concat failed')))));
for (const sp of shardPaths) fs.rmSync(sp, { force: true });
fs.rmSync(listPath, { force: true });
await browser.close();
console.log(JSON.stringify({ ok: true, frames: totalFrames, totalDur, renderFps, workers, engine: 'reel_cartoon_world_v2', outputVideoPath }));
