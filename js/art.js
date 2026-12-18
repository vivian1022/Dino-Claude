/* Dino Land — original cartoon dinosaur SVGs (viewBox 0 0 200 160, facing right, feet at y≈152) */
const Art = (() => {
  const INK = '#3b2f2f';
  const OL = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const IVORY = '#fff8e7';

  const eye = (cx, cy, r = 9) => `<g class="eye">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" ${OL}/>
    <circle cx="${cx + r * 0.25}" cy="${cy + r * 0.05}" r="${r * 0.56}" fill="#222"/>
    <circle cx="${cx + r * 0.45}" cy="${cy - r * 0.3}" r="${r * 0.2}" fill="#fff"/></g>`;
  const blush = (cx, cy, rx = 7) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.55}" fill="#ff8fab" opacity=".6"/>`;
  const mouth = (happy, sad) => `<path class="m-happy" d="${happy}" fill="none" ${OL}/><path class="m-sad" d="${sad}" fill="none" ${OL}/>`;
  const dots = (pts, fill, op = 0.45) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`).join('');
  // A simple leg: rounded column with a foot
  const leg = (cls, x, top, w, fill, h = 152 - top) =>
    `<g class="leg ${cls}"><path d="M${x} ${top} h${w} v${h - 8} q0 6 5 6 v2 h-${w + 9} q-1-6 4-8 z" fill="${fill}" ${OL}/></g>`;
  const wrap = (inner) => `<svg viewBox="0 0 200 160" overflow="visible" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  function trex([c1, c2, c3]) {
    return wrap(`
      <path class="tail" d="M80 92 Q42 86 6 60 Q20 90 44 102 Q62 112 84 116 Z" fill="${c1}" ${OL}/>
      ${leg('leg2', 86, 110, 18, c3)}
      <path d="M70 100 Q72 64 112 62 Q142 60 148 86 Q150 114 128 124 Q96 134 78 120 Q68 112 70 100 Z" fill="${c1}" ${OL}/>
      <ellipse cx="124" cy="104" rx="17" ry="15" fill="${c2}"/>
      ${dots([[92, 78, 6], [108, 72, 4], [84, 94, 4], [100, 90, 3]], c3)}
      <g class="leg leg1"><ellipse cx="112" cy="112" rx="15" ry="13" fill="${c1}" ${OL}/>${''}
        <path d="M104 116 h18 v28 q0 6 5 6 v2 h-27 q-1-6 4-8 z" fill="${c1}" ${OL}/></g>
      <path d="M136 98 Q148 100 150 110" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M136 98 Q148 100 150 110" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>
      <path d="M128 68 Q124 34 156 30 Q186 27 194 50 Q198 66 186 74 Q176 80 160 80 L142 82 Q130 80 128 68 Z" fill="${c1}" ${OL}/>
      <path d="M160 74 l3 6 l3 -5 M170 75 l3 6 l3 -6 M180 72 l2 6 l3 -6" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      ${mouth('M150 68 Q170 78 190 64', 'M154 76 Q170 66 188 74')}
      ${dots([[146, 40, 4], [138, 52, 3]], c3)}
      <circle cx="188" cy="48" r="2.2" fill="${INK}"/>
      ${blush(172, 62)}
      ${eye(158, 48, 10)}`);
  }

  function tri([c1, c2, c3]) {
    return wrap(`
      <path class="tail" d="M52 96 Q26 100 6 120 Q30 120 54 112 Z" fill="${c1}" ${OL}/>
      ${leg('leg2', 54, 112, 18, c3)}${leg('leg1', 124, 112, 18, c3)}
      <ellipse cx="98" cy="102" rx="56" ry="34" fill="${c1}" ${OL}/>
      <path d="M62 118 Q98 140 136 118 Q118 132 98 133 Q76 132 62 118 Z" fill="${c2}"/>
      ${dots([[72, 86, 6], [92, 76, 5], [112, 82, 6], [80, 102, 4]], c3)}
      ${leg('leg1', 68, 114, 18, c1)}${leg('leg2', 136, 114, 18, c1)}
      <path d="M126 88 Q118 46 150 38 Q180 34 184 62 Q172 86 150 98 Z" fill="${c3}" ${OL}/>
      ${dots([[136, 52, 4], [150, 44, 4], [166, 44, 4], [178, 54, 4]], c2, 0.9)}
      <path d="M140 86 Q146 66 166 68 Q190 72 194 92 Q194 106 182 108 L160 110 Q142 106 140 86 Z" fill="${c1}" ${OL}/>
      <path d="M186 88 Q200 92 197 104 Q190 110 182 106 Z" fill="${c2}" ${OL}/>
      <path d="M156 72 Q162 46 178 30 Q172 54 166 74 Z" fill="${IVORY}" ${OL}/>
      <path d="M168 74 Q178 52 196 42 Q188 62 178 78 Z" fill="${IVORY}" ${OL}/>
      <path d="M182 84 Q188 74 196 70 Q194 82 190 90 Z" fill="${IVORY}" ${OL}/>
      ${mouth('M168 100 Q178 105 187 99', 'M168 104 Q178 98 187 104')}
      ${blush(172, 94, 6)}
      ${eye(160, 84, 8)}`);
  }

  function stego([c1, c2, c3]) {
    const plate = (x, y, s) => `<path d="M${x - 10 * s} ${y + 18 * s} L${x - 9 * s} ${y} L${x} ${y - 16 * s} L${x + 9 * s} ${y} L${x + 10 * s} ${y + 18 * s} Z" fill="${c3}" ${OL}/>`;
    return wrap(`
      <g class="tail"><path d="M54 106 Q28 104 8 88 Q20 114 52 122 Z" fill="${c1}" ${OL}/>
        <path d="M14 92 L2 74 L22 90 Z M26 98 L18 78 L32 96 Z" fill="${IVORY}" ${OL}/></g>
      ${plate(60, 70, 0.9)}${plate(82, 56, 1.1)}${plate(106, 50, 1.25)}${plate(130, 56, 1.1)}${plate(150, 70, 0.9)}
      ${leg('leg2', 56, 112, 18, c3)}${leg('leg1', 132, 112, 17, c3)}
      <path d="M44 112 Q52 64 104 60 Q150 60 166 100 Q160 126 110 128 Q60 130 44 112 Z" fill="${c1}" ${OL}/>
      <path d="M60 122 Q104 138 150 120 Q130 130 104 130 Q76 130 60 122 Z" fill="${c2}"/>
      ${dots([[80, 84, 5], [100, 78, 6], [122, 84, 5], [90, 100, 4], [114, 104, 4]], c2, 0.8)}
      ${leg('leg1', 70, 116, 18, c1)}${leg('leg2', 146, 116, 16, c1)}
      <path d="M158 104 Q166 88 184 92 Q198 98 195 112 Q188 122 172 120 Q160 116 158 104 Z" fill="${c1}" ${OL}/>
      ${mouth('M180 112 Q187 115 193 110', 'M180 115 Q187 110 193 115')}
      ${blush(182, 106, 5)}
      ${eye(178, 100, 7)}`);
  }

  function brachio([c1, c2, c3]) {
    return wrap(`
      <path class="tail" d="M50 104 Q24 104 2 124 Q30 122 54 116 Z" fill="${c1}" ${OL}/>
      ${leg('leg2', 46, 110, 18, c3)}${leg('leg1', 114, 100, 18, c3)}
      <path d="M38 112 Q42 78 84 74 Q122 70 142 88 Q152 108 134 120 Q92 130 52 126 Q38 122 38 112 Z" fill="${c1}" ${OL}/>
      <path d="M58 122 Q96 132 132 118 Q112 128 92 128 Q70 128 58 122 Z" fill="${c2}"/>
      ${leg('leg1', 62, 112, 18, c1)}${leg('leg2', 128, 104, 18, c1)}
      <path d="M116 92 Q128 62 146 36 Q154 22 166 26 Q172 36 162 46 Q146 70 140 100 Z" fill="${c1}" ${OL}/>
      <path d="M150 26 Q152 8 172 8 Q192 10 194 24 Q192 36 174 36 Q156 38 150 26 Z" fill="${c1}" ${OL}/>
      <path d="M160 10 Q164 -2 178 6" fill="${c1}" ${OL}/>
      ${dots([[70, 88, 6], [92, 82, 5], [112, 86, 5], [136, 62, 4], [146, 46, 3], [82, 102, 4]], c3)}
      ${mouth('M176 28 Q184 32 191 26', 'M176 31 Q184 26 191 31')}
      ${blush(180, 22, 5)}
      ${eye(168, 20, 7)}`);
  }

  // shared pterosaur builder
  function ptero([c1, c2, c3], long) {
    const head = long
      ? `<path d="M108 92 Q122 70 140 56" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
         <path d="M108 92 Q122 70 140 56" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/>
         <path d="M140 42 Q132 28 150 30 Q148 38 150 44 Z" fill="${c3}" ${OL}/>
         <path d="M150 46 L198 66 L150 60 Z" fill="#ffd43b" ${OL}/>
         <circle cx="144" cy="52" r="12" fill="${c1}" ${OL}/>
         ${mouth('M156 57 Q170 61 184 61', 'M156 60 Q170 56 184 62')}
         ${eye(145, 49, 6)}`
      : `<path d="M126 80 Q108 60 90 54 Q108 74 124 86 Z" fill="${c3}" ${OL}/>
         <path d="M148 78 L198 88 L148 94 Z" fill="#ffd43b" ${OL}/>
         <path d="M122 86 Q126 68 144 70 Q156 74 154 90 Q146 100 130 98 Q122 94 122 86 Z" fill="${c1}" ${OL}/>
         ${mouth('M154 89 Q170 92 186 89', 'M154 92 Q170 87 186 92')}
         ${blush(136, 92, 5)}
         ${eye(140, 82, 7)}`;
    const bx = long ? 92 : 104;
    return wrap(`
      <path class="wing wing-far" d="M${bx - 6} 92 Q${bx - 30} 50 ${bx - 70} 18 Q${bx - 54} 58 ${bx - 34} 100 Z" fill="${c3}" ${OL}/>
      <path d="M${bx - 22} 98 L${bx - 34} 110 M${bx - 16} 100 L${bx - 26} 114" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="${bx}" cy="94" rx="27" ry="14" fill="${c1}" ${OL}/>
      <ellipse cx="${bx + 4}" cy="100" rx="16" ry="6" fill="${c2}"/>
      <path class="wing wing-near" d="M${bx + 8} 90 Q${bx - 2} 40 ${bx - 40} 4 Q${bx - 34} 44 ${bx - 52} 70 Q${bx - 26} 86 ${bx - 14} 104 Z" fill="${c1}" ${OL}/>
      <path class="wing wing-near" d="M${bx - 2} 84 Q${bx - 14} 50 ${bx - 34} 26 M${bx - 10} 92 Q${bx - 28} 72 ${bx - 42} 64" fill="none" stroke="${c2}" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      ${head}`);
  }

  function anky([c1, c2, c3]) {
    const bumps = [[56, 96], [74, 84], [96, 78], [118, 78], [140, 86], [156, 100], [66, 108], [88, 98], [110, 96], [132, 100], [150, 112]];
    return wrap(`
      <g class="tail"><path d="M46 106 Q28 108 20 104 L20 114 Q32 120 48 118 Z" fill="${c1}" ${OL}/>
        <ellipse cx="16" cy="109" rx="14" ry="11" fill="${c3}" ${OL}/></g>
      ${leg('leg2', 54, 118, 18, c3)}${leg('leg1', 128, 118, 18, c3)}
      <path d="M36 120 Q40 72 100 68 Q156 68 170 116 Q168 128 150 128 L52 128 Q36 128 36 120 Z" fill="${c1}" ${OL}/>
      ${bumps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c3}" ${OL.replace('3"', '2"')}/>`).join('')}
      <path d="M44 122 l-10 8 l14 -2 Z M70 126 l-6 10 l12 -6 Z M100 127 l-2 10 l8 -8 Z M130 126 l2 10 l6 -10 Z M156 120 l8 8 l-2 -12 Z" fill="${IVORY}" ${OL}/>
      ${leg('leg1', 68, 120, 18, c1)}${leg('leg2', 142, 120, 18, c1)}
      <path d="M156 108 Q160 90 178 92 Q196 96 196 110 Q194 122 178 122 Q160 122 156 108 Z" fill="${c1}" ${OL}/>
      <path d="M162 96 l-8 -8 l12 3 Z M172 92 l-2 -10 l8 8 Z" fill="${IVORY}" ${OL}/>
      ${mouth('M180 115 Q187 118 193 113', 'M180 118 Q187 113 193 118')}
      ${blush(182, 110, 5)}
      ${eye(176, 104, 7)}`);
  }

  function raptor([c1, c2, c3]) {
    return wrap(`
      <g class="tail"><path d="M82 96 Q44 92 12 82 Q32 102 82 110 Z" fill="${c1}" ${OL}/>
        <path d="M14 82 Q2 76 8 66 Q18 76 26 86 Z" fill="${c3}" ${OL}/></g>
      <g class="leg leg2"><path d="M98 108 L94 128 L102 144 L92 152 L116 152 L110 144 L106 126 Z" fill="${c3}" ${OL}/></g>
      <path d="M78 102 Q80 80 108 78 Q134 76 138 96 Q136 116 112 118 Q84 120 78 102 Z" fill="${c1}" ${OL}/>
      <ellipse cx="118" cy="104" rx="13" ry="9" fill="${c2}"/>
      ${dots([[94, 88, 4], [108, 84, 3], [88, 100, 3]], c3)}
      <g class="leg leg1"><path d="M110 108 L106 128 L114 144 L104 152 L128 152 L122 144 L118 126 Z" fill="${c1}" ${OL}/>
        <path d="M124 150 q6 -8 10 -2" fill="none" ${OL}/></g>
      <path d="M126 98 Q142 104 144 118 Q132 114 122 106 Z" fill="${c3}" ${OL}/>
      <path d="M140 58 Q130 42 142 38 Q146 48 152 54 Z" fill="${c3}" ${OL}/>
      <path d="M128 84 Q126 58 150 54 Q172 50 190 62 Q196 70 186 74 Q168 80 152 80 Q138 88 128 84 Z" fill="${c1}" ${OL}/>
      <path d="M164 74 l2 5 l2 -4 M174 72 l2 5 l2 -5" fill="#fff" stroke="${INK}" stroke-width="1.4"/>
      ${mouth('M158 72 Q174 78 188 68', 'M160 76 Q174 68 188 74')}
      ${blush(166, 66, 5)}
      ${eye(154, 64, 7)}`);
  }

  function spino([c1, c2, c3]) {
    return wrap(`
      <path d="M72 92 Q74 38 104 28 Q134 22 142 84 Z" fill="${c3}" ${OL}/>
      <path d="M84 90 L88 46 M100 88 L104 32 M116 86 L118 34 M130 86 L132 54" stroke="${c2}" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <path class="tail" d="M68 100 Q36 98 6 76 Q22 108 72 116 Z" fill="${c1}" ${OL}/>
      ${leg('leg2', 86, 112, 17, c3)}
      <path d="M66 100 Q70 76 104 74 Q138 72 148 94 Q150 116 128 124 Q98 130 80 120 Q66 112 66 100 Z" fill="${c1}" ${OL}/>
      <ellipse cx="122" cy="106" rx="17" ry="13" fill="${c2}"/>
      <g class="leg leg1"><ellipse cx="110" cy="114" rx="13" ry="11" fill="${c1}" ${OL}/>
        <path d="M102 118 h17 v26 q0 6 5 6 v2 h-26 q-1-6 4-8 z" fill="${c1}" ${OL}/></g>
      <path d="M136 98 Q150 100 154 112" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      <path d="M136 98 Q150 100 154 112" fill="none" stroke="${c1}" stroke-width="5" stroke-linecap="round"/>
      <path d="M132 84 Q132 62 154 62 Q166 62 172 70 L196 76 Q199 84 190 87 L160 90 Q138 94 132 84 Z" fill="${c1}" ${OL}/>
      ${mouth('M162 84 Q178 88 192 82', 'M162 87 Q178 82 192 86')}
      <circle cx="192" cy="78" r="2" fill="${INK}"/>
      ${blush(164, 78, 5)}
      ${eye(152, 72, 8)}`);
  }

  function para([c1, c2, c3]) {
    return wrap(`
      <path class="tail" d="M72 98 Q40 94 8 86 Q26 108 74 114 Z" fill="${c1}" ${OL}/>
      ${leg('leg2', 84, 112, 17, c3)}
      <path d="M68 102 Q70 78 104 76 Q136 74 144 96 Q146 118 124 124 Q96 130 80 120 Q68 112 68 102 Z" fill="${c1}" ${OL}/>
      <ellipse cx="120" cy="108" rx="16" ry="12" fill="${c2}"/>
      ${dots([[84, 88, 5], [100, 82, 4], [92, 102, 4]], c3)}
      ${leg('leg1', 100, 114, 18, c1)}
      <path d="M134 100 Q146 104 146 116" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M134 100 Q146 104 146 116" fill="none" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>
      <path d="M150 58 Q128 30 96 24 Q92 32 100 34 Q128 40 144 66 Z" fill="${c3}" ${OL}/>
      <path d="M124 88 Q128 60 150 54 Q170 50 178 64 L174 84 Q146 96 124 88 Z" fill="${c1}" ${OL}/>
      <path d="M174 64 L196 72 Q199 82 188 85 L172 84 Z" fill="${c2}" ${OL}/>
      ${mouth('M164 80 Q176 84 190 80', 'M164 83 Q176 78 190 83')}
      ${blush(162, 76, 5)}
      ${eye(156, 66, 8)}`);
  }

  const BUILDERS = {
    trex, tri, stego, brachio, anky, raptor, spino, para,
    ptera: (c) => ptero(c, false),
    quetzal: (c) => ptero(c, true),
  };

  const cache = {};
  function dino(sp) {
    if (!cache[sp.id]) cache[sp.id] = BUILDERS[sp.id](sp.colors);
    return cache[sp.id];
  }

  function egg(sp) {
    const [c1, , c3] = sp.colors;
    return `<svg viewBox="0 0 100 120" overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 6 C78 6 94 52 94 76 C94 102 74 116 50 116 C26 116 6 102 6 76 C6 52 22 6 50 6 Z" fill="${IVORY}" ${OL}/>
      ${dots([[34, 40, 8], [62, 30, 6], [70, 64, 10], [36, 80, 9], [58, 96, 6]], c1, 0.85)}
      ${dots([[48, 58, 4], [26, 62, 3]], c3, 0.7)}
      <path class="crack" d="M18 66 L30 58 L38 70 L50 56 L60 70 L70 58 L82 66" fill="none" ${OL}/>
      <ellipse cx="36" cy="30" rx="6" ry="10" fill="#fff" opacity=".7" transform="rotate(25 36 30)"/></svg>`;
  }

  function bones() {
    return wrap(`
      <ellipse cx="100" cy="150" rx="80" ry="8" fill="#000" opacity=".12"/>
      <path d="M40 140 Q100 128 160 138" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
      <path d="M40 140 Q100 128 160 138" fill="none" stroke="${IVORY}" stroke-width="7" stroke-linecap="round"/>
      ${[70, 88, 106, 124].map((x) => `<path d="M${x} 134 Q${x - 10} 112 ${x + 4} 100" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${x} 134 Q${x - 10} 112 ${x + 4} 100" fill="none" stroke="${IVORY}" stroke-width="4" stroke-linecap="round"/>`).join('')}
      <path d="M150 140 Q148 112 172 112 Q194 114 194 132 Q192 146 172 146 Q156 146 150 140 Z" fill="${IVORY}" ${OL}/>
      <circle cx="172" cy="126" r="6" fill="${INK}"/>
      <path d="M180 140 l3 -5 l3 5 l3 -5" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M22 146 l8 -4 M18 138 l10 0" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`);
  }

  return { dino, egg, bones };
})();
