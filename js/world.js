/* Dino Land — the play map: scenery, zones and their geometry (world units: 3400 x 720) */
const WORLD = { W: 3400, H: 720, GROUND_TOP: 588, GROUND_BOTTOM: 668, SKY_TOP: 120, SKY_BOTTOM: 330 };

const ZONES = {
  nest: { x1: 140, x2: 470, cx: 300, label: 'Nest', icon: '🥚' },
  tree: { x1: 520, x2: 790, cx: 655, label: 'Big Tree', icon: '🌳' },
  slide: { x1: 840, x2: 1230, cx: 1030, label: 'Slide', icon: '🛝', ladderX: 905, topY: 382 },
  swings: { x1: 1280, x2: 1690, cx: 1480, label: 'Swings', icon: '🎠', pivots: [1405, 1565], pivotY: 330, len: 228 },
  water: { x1: 1740, x2: 2540, cx: 2150, label: 'Water Park', icon: '💦', towerX: 1828, towerTop: 338 },
  tramp: { x1: 2600, x2: 2980, cx: 2790, label: 'Trampoline', icon: '🤸', y: 614 },
  volcano: { x1: 3000, x2: 3400, cx: 3200, label: 'Volcano', icon: '🌋' },
};
const POOL = { x1: 1990, x2: 2490, rim: 598, waterTop: 640, bottom: 706 };

const World = (() => {
  const W = WORLD.W, H = WORLD.H;
  const INK = '#3b2f2f';
  let slidePath, wslidePath, swingEls = [];

  const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 Q-8 -90 6 -170" fill="none" stroke="#8d5a3b" stroke-width="16" stroke-linecap="round"/>
    <path d="M0 0 Q-8 -90 6 -170" fill="none" stroke="#a9744f" stroke-width="8" stroke-dasharray="6 10" stroke-linecap="round"/>
    <g class="sway" style="transform-origin:6px -170px">
      <path d="M6 -170 Q-50 -200 -95 -150 Q-50 -180 6 -165Z M6 -170 Q60 -205 105 -150 Q55 -178 6 -165Z M6 -172 Q-20 -235 -70 -240 Q-25 -215 4 -168Z M6 -172 Q40 -235 85 -232 Q40 -212 8 -168Z M6 -170 Q10 -230 0 -250 Q20 -220 10 -168Z" fill="#40c057" stroke="#2b8a3e" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="0" cy="-160" r="9" fill="#a9744f"/><circle cx="14" cy="-158" r="9" fill="#8d5a3b"/></g></g>`;
  const bush = (x, y, s = 1, c = '#51cf66') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-50 0 Q-60 -30 -30 -36 Q-20 -60 6 -52 Q30 -66 42 -40 Q66 -36 56 0Z" fill="${c}" stroke="#2f9e44" stroke-width="3"/></g>`;
  const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0 V-14" stroke="#2f9e44" stroke-width="3"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${Math.cos(a * Math.PI / 180) * 6}" cy="${-18 + Math.sin(a * Math.PI / 180) * 6}" r="5" fill="${c}"/>`).join('')}<circle cx="0" cy="-18" r="4" fill="#ffd43b"/></g>`;
  const fern = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" class="sway-slow">${[-50, -25, 0, 25, 50].map((a) => `<path d="M0 0 Q${a * 0.6} -40 ${a * 1.4} -70" fill="none" stroke="#37b24d" stroke-width="7" stroke-linecap="round"/>`).join('')}</g>`;
  const sign = (x, y, icon, text) => `<g transform="translate(${x} ${y})"><rect x="-6" y="0" width="12" height="70" fill="#a9744f" stroke="${INK}" stroke-width="3"/>
    <rect x="-${text.length * 9 + 30}" y="-44" width="${text.length * 18 + 60}" height="48" rx="12" fill="#ffe8cc" stroke="${INK}" stroke-width="4"/>
    <text x="0" y="-12" text-anchor="middle" font-size="26" font-family="Baloo 2, Fredoka, Comic Sans MS, sans-serif" font-weight="800" fill="#7c4a1e">${icon} ${text}</text></g>`;

  function background() {
    const flowers = [];
    const cols = ['#ff6b6b', '#f783ac', '#ffffff', '#cc5de8', '#ff922b'];
    for (let i = 0; i < 70; i++) {
      const x = 40 + ((i * 487) % (W - 80));
      if (x > POOL.x1 - 30 && x < POOL.x2 + 30) continue;
      flowers.push(flower(x, 600 + ((i * 53) % 100), cols[i % cols.length]));
    }
    return `<svg class="layer" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74c0fc"/><stop offset=".55" stop-color="#bde4ff"/><stop offset="1" stop-color="#fff4d6"/></linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94d82d"/><stop offset="1" stop-color="#5cb82a"/></linearGradient>
        <linearGradient id="lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd43b"/><stop offset="1" stop-color="#fa5252"/></linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <g opacity=".55" fill="none" stroke-width="22">
        ${['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].map((c, i) => `<path d="M1900 560 A ${420 - i * 22} ${360 - i * 22} 0 0 1 ${2740 - i * 44} 560" stroke="${c}"/>`).join('')}
      </g>
      <path d="M0 470 L180 380 L330 450 L520 360 L700 440 L900 370 L1100 450 L1300 380 L1500 440 L1700 360 L1900 450 L2100 390 L2300 450 L2500 370 L2700 440 L2900 390 L3100 470 L3400 420 L3400 560 L0 560 Z" fill="#b8c7f0" opacity=".8"/>
      <path d="M3030 560 L3165 262 Q3200 244 3238 262 L3380 560 Z" fill="#8d5a3b" stroke="${INK}" stroke-width="4" stroke-linejoin="round" data-hot="volcano" class="hot"/>
      <path d="M3165 262 Q3200 282 3238 262 L3226 310 Q3214 296 3204 322 Q3192 296 3178 312 Z" fill="url(#lava)" stroke="${INK}" stroke-width="3" data-hot="volcano" class="hot lava-glow"/>
      <path d="M3120 380 L3150 395 M3260 380 L3240 400 M3100 470 L3135 480 M3290 470 L3260 485" stroke="#6b4226" stroke-width="5" stroke-linecap="round"/>
      <path d="M0 540 Q200 470 420 520 Q640 560 860 500 Q1080 450 1300 520 Q1520 570 1740 500 Q1960 450 2180 510 Q2400 560 2620 500 Q2840 450 3060 520 Q3240 560 3400 510 L3400 600 L0 600 Z" fill="#8ce99a" stroke="#69db7c" stroke-width="4"/>
      <rect y="566" width="${W}" height="${H - 566}" fill="url(#grass)"/>
      <path d="M0 650 C 400 610, 800 690, 1200 640 S 1800 620, 1980 650 M2500 650 C 2700 680, 3000 620, 3400 650" fill="none" stroke="#ffe8a3" stroke-width="44" stroke-linecap="round" opacity=".75"/>
      ${palm(70, 580, 1.1)}${palm(1250, 575, 0.9)}${palm(1712, 578, 1)}${palm(2575, 576, 0.95)}${palm(2990, 580, 1.1)}
      ${bush(470, 590)}${bush(820, 592, 0.8, '#69db7c')}${bush(1700, 594, 0.7)}${bush(2560, 594, 0.8, '#69db7c')}${bush(3350, 590)}
      ${fern(500, 596, 0.8)}${fern(1260, 600, 0.7)}${fern(2975, 600, 0.8)}
      ${flowers.join('')}
    </svg>`;
  }

  function zones() {
    const sl = ZONES.slide, sw = ZONES.swings, wt = ZONES.water, tr = ZONES.tramp;
    const ladder = (x, top, bottom) => `<path d="M${x - 16} ${bottom} V${top} M${x + 16} ${bottom} V${top}" stroke="#e8590c" stroke-width="7" stroke-linecap="round"/>
      ${Array.from({ length: Math.floor((bottom - top) / 30) }, (_, i) => `<path d="M${x - 16} ${bottom - 18 - i * 30} H${x + 16}" stroke="#ffa94d" stroke-width="6" stroke-linecap="round"/>`).join('')}`;
    return `<svg class="layer" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      ${sign(220, 500, '🥚', 'Nest')}${sign(560, 500, '🌳', 'Big Tree')}${sign(1100, 500, '🛝', 'Slide')}${sign(1480, 500, '🎠', 'Swings')}
      ${sign(2330, 500, '💦', 'Water Park')}${sign(2700, 500, '🤸', 'Trampoline')}

      <!-- nest -->
      <ellipse cx="300" cy="628" rx="120" ry="34" fill="#a9744f" stroke="${INK}" stroke-width="4"/>
      <path d="M190 620 Q300 660 410 620 M200 632 Q300 670 400 632 M215 612 Q300 640 385 612" stroke="#7c4a1e" stroke-width="5" fill="none"/>
      ${[[255, '#ff8787'], [300, '#74c0fc'], [345, '#ffd43b']].map(([x, c]) => `<g class="nest-egg" style="transform-origin:${x}px 610px"><ellipse cx="${x}" cy="592" rx="20" ry="26" fill="#fff8e7" stroke="${INK}" stroke-width="3"/><circle cx="${x - 6}" cy="586" r="5" fill="${c}"/><circle cx="${x + 7}" cy="600" r="6" fill="${c}"/></g>`).join('')}
      <path d="M180 626 Q300 680 420 626 Q412 660 300 666 Q188 660 180 626Z" fill="#8d5a3b" stroke="${INK}" stroke-width="4"/>

      <!-- big tree -->
      <path d="M630 610 Q640 470 620 380 L690 380 Q670 470 685 610 Z" fill="#a9744f" stroke="${INK}" stroke-width="4"/>
      <path d="M640 600 Q600 610 590 624 M675 600 Q710 610 722 624" stroke="${INK}" stroke-width="4" fill="#a9744f"/>
      <g class="hot tree-crown" data-hot="tree" style="transform-origin:655px 400px">
        <circle cx="655" cy="300" r="120" fill="#40c057" stroke="#2b8a3e" stroke-width="5"/>
        <circle cx="560" cy="360" r="80" fill="#51cf66" stroke="#2b8a3e" stroke-width="5"/>
        <circle cx="755" cy="355" r="85" fill="#51cf66" stroke="#2b8a3e" stroke-width="5"/>
        <circle cx="655" cy="390" r="70" fill="#69db7c" stroke="#2b8a3e" stroke-width="5"/>
        ${[[600, 280], [700, 250], [640, 350], [730, 380], [580, 390], [690, 320]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#ff6b6b" stroke="${INK}" stroke-width="2"/>`).join('')}
      </g>

      <!-- slide -->
      <rect x="${sl.ladderX - 26}" y="${sl.topY - 6}" width="70" height="14" rx="6" fill="#fab005" stroke="${INK}" stroke-width="4"/>
      <path d="M${sl.ladderX + 40} ${sl.topY} V614" stroke="#e8590c" stroke-width="7"/>
      ${ladder(sl.ladderX, sl.topY, 616)}
      <path d="M${sl.ladderX + 38} ${sl.topY + 6} C 1030 ${sl.topY + 6}, 1070 610, 1196 616" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>
      <path id="slide-path" d="M${sl.ladderX + 38} ${sl.topY + 6} C 1030 ${sl.topY + 6}, 1070 610, 1196 616" fill="none" stroke="#ff6b6b" stroke-width="26" stroke-linecap="round"/>
      <path d="M${sl.ladderX + 38} ${sl.topY} C 1030 ${sl.topY}, 1070 604, 1196 610" fill="none" stroke="#ffc9c9" stroke-width="6" stroke-linecap="round"/>

      <!-- swing frame -->
      <path d="M1300 612 L1330 ${sw.pivotY - 8} L1360 612 M1600 612 L1630 ${sw.pivotY - 8} L1660 612" stroke="#4263eb" stroke-width="12" stroke-linecap="round" fill="none"/>
      <path d="M1318 ${sw.pivotY - 6} H1642" stroke="#364fc7" stroke-width="16" stroke-linecap="round"/>

      <!-- water slide tower -->
      <rect x="${wt.towerX - 40}" y="${wt.towerTop}" width="80" height="${612 - wt.towerTop}" fill="none" stroke="#1971c2" stroke-width="8"/>
      ${ladder(wt.towerX, wt.towerTop, 612)}
      <rect x="${wt.towerX - 50}" y="${wt.towerTop - 10}" width="100" height="16" rx="6" fill="#339af0" stroke="${INK}" stroke-width="4"/>
      <path d="M${wt.towerX - 46} ${wt.towerTop - 10} Q${wt.towerX} ${wt.towerTop - 70} ${wt.towerX + 46} ${wt.towerTop - 10} Z" fill="#ff922b" stroke="${INK}" stroke-width="4"/>
      <path d="M${wt.towerX + 40} ${wt.towerTop + 4} C 1990 340, 1880 470, 1950 520 S 2020 610, 2050 664" fill="none" stroke="${INK}" stroke-width="40" stroke-linecap="round"/>
      <path id="wslide-path" d="M${wt.towerX + 40} ${wt.towerTop + 4} C 1990 340, 1880 470, 1950 520 S 2020 610, 2050 664" fill="none" stroke="#ffd43b" stroke-width="32" stroke-linecap="round"/>
      <path d="M${wt.towerX + 40} ${wt.towerTop - 2} C 1990 334, 1880 464, 1950 514 S 2020 604, 2050 658" fill="none" stroke="#fff3bf" stroke-width="6" stroke-linecap="round" opacity=".9"/>

      <!-- pool -->
      <rect x="${POOL.x1 - 8}" y="${POOL.rim - 6}" width="${POOL.x2 - POOL.x1 + 16}" height="${POOL.bottom - POOL.rim + 14}" rx="34" fill="#f1f3f5" stroke="${INK}" stroke-width="4"/>
      <rect x="${POOL.x1}" y="${POOL.rim + 4}" width="${POOL.x2 - POOL.x1}" height="${POOL.bottom - POOL.rim - 4}" rx="28" fill="#4dabf7"/>
      <path d="M${POOL.x1 + 20} ${POOL.rim + 22} H${POOL.x2 - 20}" stroke="#a5d8ff" stroke-width="5" stroke-dasharray="20 18" class="wave-line"/>
      <g class="fountain" transform="translate(2370 ${POOL.rim + 30})">
        <path d="M-12 0 H12 L8 -30 H-8 Z" fill="#ced4da" stroke="${INK}" stroke-width="3"/>
        <g class="jet"><path d="M0 -30 Q-30 -120 -70 -30 M0 -30 Q30 -120 70 -30 M0 -30 V-120" fill="none" stroke="#a5d8ff" stroke-width="8" stroke-linecap="round" opacity=".85"/></g>
      </g>

      <!-- trampoline -->
      <path d="M${tr.cx - 80} ${tr.y + 6} L${tr.cx - 90} ${tr.y + 50} M${tr.cx + 80} ${tr.y + 6} L${tr.cx + 90} ${tr.y + 50} M${tr.cx} ${tr.y + 22} V${tr.y + 54}" stroke="#495057" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="${tr.cx}" cy="${tr.y}" rx="112" ry="26" fill="#e64980" stroke="${INK}" stroke-width="4"/>
      <ellipse class="tramp-mat" cx="${tr.cx}" cy="${tr.y}" rx="90" ry="17" fill="#343a40" style="transform-origin:${tr.cx}px ${tr.y}px"/>
    </svg>`;
  }

  function swingEl(px, i) {
    const len = ZONES.swings.len;
    return `<div class="swing" id="swing${i}" style="left:${px - 50}px;top:${ZONES.swings.pivotY}px;height:${len + 16}px">
      <svg viewBox="0 0 100 ${len + 16}" width="100" height="${len + 16}"><path d="M22 0 V${len} M78 0 V${len}" stroke="#868e96" stroke-width="4"/>
      <rect x="8" y="${len - 4}" width="84" height="14" rx="6" fill="#fcc419" stroke="${INK}" stroke-width="4"/></svg></div>`;
  }

  const cloudSvg = `<svg viewBox="0 0 200 100" width="200" height="100"><path d="M30 80 Q0 80 8 58 Q14 38 44 44 Q52 14 90 18 Q122 10 136 38 Q170 28 182 54 Q200 80 168 82 Z" fill="#fff" stroke="#d0ebff" stroke-width="4"/></svg>`;
  const butterflySvg = (c) => `<svg viewBox="0 0 40 30" width="40" height="30"><g class="bwing"><ellipse cx="12" cy="11" rx="10" ry="9" fill="${c}"/><ellipse cx="28" cy="11" rx="10" ry="9" fill="${c}"/><ellipse cx="13" cy="22" rx="7" ry="6" fill="${c}"/><ellipse cx="27" cy="22" rx="7" ry="6" fill="${c}"/></g><rect x="18.5" y="6" width="3" height="20" rx="1.5" fill="${INK}"/></svg>`;

  function build(worldEl) {
    let html = background();
    html += `<div class="clouds">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<div class="cloud hot" data-hot="cloud" style="top:${40 + (i % 3) * 70}px;animation-duration:${150 + i * 25}s;animation-delay:-${i * 37}s;transform-origin:center">${cloudSvg}</div>`).join('')}</div>`;
    html += `<div class="smoke-wrap" style="left:3170px;top:200px">${[0, 1, 2].map((i) => `<span class="smoke" style="animation-delay:${i * 1.3}s"></span>`).join('')}</div>`;
    html += zones();
    html += ZONES.swings.pivots.map(swingEl).join('');
    html += `<div class="water-front hot" data-hot="pool" style="left:${POOL.x1}px;top:${POOL.waterTop}px;width:${POOL.x2 - POOL.x1}px;height:${POOL.bottom - POOL.waterTop}px"><div class="wave"></div></div>`;
    html += `<div class="ring" style="left:2160px;top:${POOL.waterTop - 14}px"></div><div class="duck" style="left:2290px;top:${POOL.waterTop - 30}px">🦆</div>`;
    html += ['#ff922b', '#f783ac', '#74c0fc', '#ffd43b', '#b197fc'].map((c, i) => `<div class="butterfly hot" data-hot="butterfly" style="left:${300 + i * 640}px;top:${470 + (i % 2) * 50}px;animation-delay:-${i * 2}s">${butterflySvg(c)}</div>`).join('');
    html += `<div id="dinos"></div><div id="foods"></div><div id="fx"></div>`;
    html += `<svg class="layer front" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${Array.from({ length: 40 }, (_, i) => {
      const x = 20 + i * 86 + (i % 3) * 12;
      if (x > POOL.x1 - 20 && x < POOL.x2 + 20) return '';
      return `<path d="M${x} 722 Q${x - 6} 700 ${x - 14} 690 M${x} 722 Q${x + 2} 696 ${x + 4} 684 M${x} 722 Q${x + 8} 700 ${x + 18} 694" stroke="#2f9e44" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }).join('')}</svg>`;
    worldEl.innerHTML = html;
    slidePath = worldEl.querySelector('#slide-path');
    wslidePath = worldEl.querySelector('#wslide-path');
    swingEls = ZONES.swings.pivots.map((_, i) => worldEl.querySelector('#swing' + i));
  }

  function pathPoint(which, t) {
    const p = which === 'water' ? wslidePath : slidePath;
    const L = p.getTotalLength();
    const a = p.getPointAtLength(Math.max(0, Math.min(1, t)) * L);
    const b = p.getPointAtLength(Math.max(0, Math.min(1, t + 0.02)) * L);
    return { x: a.x, y: a.y, angle: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  function setSwing(i, angleRad) { if (swingEls[i]) swingEls[i].style.transform = `rotate(${(-angleRad * 180) / Math.PI}deg)`; }

  function zoneAt(x, y) {
    if (x >= POOL.x1 && x <= POOL.x2 && y >= POOL.rim - 10) return 'pool';
    for (const [k, z] of Object.entries(ZONES)) if (x >= z.x1 && x <= z.x2) return k;
    return null;
  }

  return { build, pathPoint, setSwing, zoneAt };
})();
