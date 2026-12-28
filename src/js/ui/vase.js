// Black-figure scenes on a terracotta band, drawn in SVG, to head the events: war, feast, river, rite, omen, chariot race, eagle, sickness.
const K = '#1e1610', CLAY = '#c8703a';
const KIND = { pertinax: 'march', raid: 'war', abritus: 'war', carthago: 'galley', antoniniana: 'senate', millennium: 'chariot', valerian: 'war', aurelian: 'wall', tetrarchy: 'senate', milvian: 'bridge', constantinople: 'galley', altar: 'rite', ravenna: 'river', alaric: 'blaze', vandals: 'galley', fall: 'eagle', sabines: 'war', sabinae: 'feast', tarpeia: 'war', tatius: 'rite', ostia: 'galley', coriolanus: 'plea', camillus: 'war', quirinus: 'omen', veii: 'war', gauls: 'war', horatii: 'war', cocles: 'war', ludi: 'chariot', stones: 'omen', eagle: 'eagle', tarquin: 'senate', spolia: 'war',
  lupercalia: 'feast', harvest: 'feast', robigalia: 'feast', calendar: 'feast',
  flood: 'river', vestal: 'rite', asylum: 'rite', sibyl: 'omen', parilia: 'bonfire', census: 'omen', plague: 'sick',
  secession: 'senate', cincinnatus: 'plough', caudine: 'war', pyrrhus: 'march', torquatus: 'war',
  hannibal: 'elephant', adportas: 'elephant', cannae: 'war', zama: 'elephant', delenda: 'senate', gracchi: 'senate', marius: 'march', pirates: 'galley', spartacus: 'war', mylae: 'galley', mithridates: 'war', rubicon: 'march', ides: 'senate',
  divus: 'eagle', incitatus: 'chariot', marmor: 'rite', arapacis: 'laurel', sejanus: 'senate', portus: 'galley', teutoburg: 'war', boudica: 'war', insula: 'blaze', annona: 'galley', saturnalia: 'feast', pecunia: 'scribe', britannia: 'elephant', greatfire: 'blaze', fouremperors: 'senate', jerusalem: 'march', vesuvius: 'volcano', plague80: 'sick', hundreddays: 'galley',
  nerva: 'senate', dacia: 'bridge', parthia: 'march', vallum: 'wall', antonina: 'wall', roma900: 'bonfire', marcomanni: 'war',
  alimenta: 'feast', antinous: 'river', galen: 'scribe' };

const meander = y => { let d = ''; for (let x = 6; x < 460; x += 16) d += `M${x},${y + 8}v-6h10v6h-4v-3h-3`; return `<path d="${d}" fill="none" stroke="${K}" stroke-width="1.6"/>`; };
// a striding figure in profile: x foot position, dir 1 faces right
const man = (x, y, dir, arm = 0) => `<g transform="translate(${x},${y}) scale(${dir},1)">
  <circle cx="0" cy="-44" r="5"/><path d="M-4,-38 L5,-38 L7,-18 L12,0 L7,0 L2,-15 L-3,0 L-8,0 L-4,-18 Z"/>
  <path d="M3,-35 L${14 + arm * 2},${-30 - arm * 8}" stroke="${K}" stroke-width="3" stroke-linecap="round"/></g>`;
const warrior = (x, y, dir) => `<g transform="translate(${x},${y}) scale(${dir},1)">${man(0, 0, 1, 1)}
  <path d="M-6,-52 q6,-10 12,0 l-1,4 h-10 z"/><path d="M-2,-56 q4,-10 14,-8 q-6,2 -8,8" />
  <circle cx="-4" cy="-28" r="10" fill="${CLAY}" stroke="${K}" stroke-width="3"/><circle cx="-4" cy="-28" r="3"/>
  <path d="M16,-44 L44,-62" stroke="${K}" stroke-width="2"/><path d="M44,-62 l-5,1 l3,3 z"/></g>`;
const amphora = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-5,-48 h10 v6 q12,6 12,22 q0,14 -10,20 l-2,6 h-10 l-2,-6 q-10,-6 -10,-20 q0,-16 12,-22 z"/>
  <path d="M-5,-42 q-12,0 -10,12 M5,-42 q12,0 10,12" fill="none" stroke="${K}" stroke-width="2.4"/><path d="M-10,-22 h20" stroke="${CLAY}" stroke-width="1.4"/></g>`;
const sheaf = (x, y) => `<g transform="translate(${x},${y})">${[-8, -4, 0, 4, 8].map(a => `<path d="M0,0 L${a * 1.2},-34" stroke="${K}" stroke-width="1.6"/><ellipse cx="${a * 1.3}" cy="-38" rx="2.4" ry="6" transform="rotate(${a * 2} ${a * 1.3} -38)"/>`).join('')}<path d="M-6,-14 h12" stroke="${K}" stroke-width="3"/></g>`;
const temple = (x, y) => `<g transform="translate(${x},${y})"><path d="M-40,-50 L0,-68 L40,-50 Z"/><rect x="-40" y="-50" width="80" height="5"/>${[-32, -16, 0, 16, 32].map(c => `<rect x="${c - 3}" y="-45" width="6" height="40"/>`).join('')}<rect x="-44" y="-5" width="88" height="5"/></g>`;
const flame = (x, y) => `<g transform="translate(${x},${y})"><path d="M-10,0 h20 l-3,-8 h-14 z"/><path d="M0,-10 q-9,-10 0,-26 q2,10 6,12 q4,8 -6,14 z"/></g>`;
const bird = (x, y, s = 1) => `<path transform="translate(${x},${y}) scale(${s})" d="M-14,0 q7,-8 14,0 q7,-8 14,0 q-7,-3 -14,3 q-7,-6 -14,-3 z"/>`;
const wave = y => { let d = `M6,${y}`; for (let x = 6; x < 460; x += 24) d += ` q6,-8 12,0 t12,0`; return `<path d="${d}" fill="none" stroke="${K}" stroke-width="3"/>`; };
const reed = (x, y) => `<path d="M${x},${y} q2,-20 -2,-38 M${x + 5},${y} q-1,-16 4,-30" stroke="${K}" stroke-width="1.8" fill="none"/><ellipse cx="${x - 2}" cy="${y - 40}" rx="2" ry="6"/>`;

// a seated king with a sceptre, a row of togate senators, legionaries on the march, a laurel wreath
const king = (x, y) => `<g transform="translate(${x},${y})"><path d="M-14,0 v-30 h4 v-14 h4 v14 h18 v30 h-4 v-14 h-18 v14 z"/><circle cx="2" cy="-50" r="5"/><path d="M-4,-44 h12 l2,16 h-16 z"/><path d="M-2,-62 l2,-5 l2,4 l2,-4 l2,5 z"/><path d="M12,-40 L22,-66" stroke="${K}" stroke-width="2.4"/><circle cx="22" cy="-67" r="3"/></g>`;
const toga = (x, y, dir) => `<g transform="translate(${x},${y}) scale(${dir},1)"><circle cx="0" cy="-46" r="5"/><path d="M-6,-40 q8,-2 12,0 l4,40 h-20 z"/><path d="M-6,-36 q10,8 12,22" fill="none" stroke="${CLAY}" stroke-width="1.2"/></g>`;
const wreath = (x, y) => `<g transform="translate(${x},${y}) scale(1,-1)">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.15 + i * 0.09); return `<ellipse cx="${(-Math.cos(a) * 34).toFixed(1)}" cy="${(-Math.sin(a) * 30).toFixed(1)}" rx="7" ry="3" transform="rotate(${(a * 57 + 60).toFixed(0)} ${(-Math.cos(a) * 34).toFixed(1)} ${(-Math.sin(a) * 30).toFixed(1)})"/><ellipse cx="${(Math.cos(a) * 34).toFixed(1)}" cy="${(-Math.sin(a) * 30).toFixed(1)}" rx="7" ry="3" transform="rotate(${(-a * 57 - 60).toFixed(0)} ${(Math.cos(a) * 34).toFixed(1)} ${(-Math.sin(a) * 30).toFixed(1)})"/>`; }).join('')}</g>`;
// an ox in profile, facing right
const ox = (x, y) => `<g transform="translate(${x},${y})"><ellipse cx="0" cy="-24" rx="22" ry="11"/><path d="M-16,-16 v16 h4 v-14 M-8,-16 v16 h4 v-14 M10,-16 v16 h4 v-14 M16,-18 v18 h4 v-16"/><path d="M18,-30 q10,-4 16,2 l2,10 q-6,4 -12,0 z"/><path d="M28,-30 q2,-8 8,-8 M24,-31 q-2,-7 -8,-8" fill="none" stroke="${K}" stroke-width="2"/><path d="M-22,-26 q-8,6 -6,16" fill="none" stroke="${K}" stroke-width="1.6"/></g>`;
const plough = (x, y) => `<path d="M${x},${y - 30} L${x + 34},${y - 4} L${x + 44},${y - 2} L${x + 30},${y} Z"/><path d="M${x + 30},${y - 8} L${x + 120},${y - 30}" stroke="${K}" stroke-width="2.4"/><path d="M${x - 4},${y - 34} l8,-6" stroke="${K}" stroke-width="2.4"/>`;
// a racing chariot: a galloping pair, the wheel, the charioteer leaning on the reins
const horse = (x, y) => `<g transform="translate(${x},${y})"><ellipse cx="0" cy="-30" rx="20" ry="9"/><path d="M14,-34 q10,-14 18,-18 l6,4 q-4,4 -10,6 q-2,8 -8,12 z"/><path d="M-14,-24 l-14,14 l-2,-4 l12,-14 M-6,-24 l-6,22 h4 l6,-20 M10,-24 l14,16 l3,-3 l-12,-15 M16,-26 l20,4 l0,-4 l-18,-4"/><path d="M-20,-32 q-10,-2 -14,10" fill="none" stroke="${K}" stroke-width="2.4"/></g>`;
const chariot = (x, y) => `${horse(x + 70, y)}${horse(x + 92, y - 4)}<g transform="translate(${x},${y})"><circle cx="0" cy="-14" r="14" fill="none" stroke="${K}" stroke-width="3"/><path d="M0,-28 V0 M-14,-14 H14 M-10,-24 L10,-4 M10,-24 L-10,-4" stroke="${K}" stroke-width="1.4"/><path d="M-8,-30 h22 l-4,-14 h-14 z"/><circle cx="4" cy="-58" r="5"/><path d="M0,-52 l10,0 l4,10 l-10,0 z"/><path d="M8,-50 L52,-36" stroke="${K}" stroke-width="1.4"/><path d="M8,-30 L60,-30" stroke="${K}" stroke-width="2.4"/></g>`;
const AGE_SCENE = ['plough', 'king', 'senate', 'march', 'rite', 'feast', 'laurel'];
export function vaseAge(age) { return vaseSVG(null, AGE_SCENE[age] || 'feast'); }

export function vaseSVG(id, forced) {
  const kind = forced || KIND[id] || 'feast', B = 92;
  let scene = '';
  if (kind === 'war') scene = warrior(160, B, 1) + warrior(300, B, -1) + (id === 'sabines' ? man(230, B, 1, -1) : '');
  else if (kind === 'feast') scene = sheaf(130, B) + amphora(230, B) + sheaf(330, B) + man(80, B, 1) + man(380, B, -1, 1);
  else if (kind === 'blaze') scene = `<path d="M180,${B} v-52 h70 v52 z"/>` + [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${190 + c * 20}" y="${B - 46 + r * 15}" width="8" height="8" fill="${CLAY}"/>`).join('')).join('') // an insula, its windows lit
    + `<path d="M186,${B - 52} q-10,-20 6,-36 q0,14 10,18 q4,-18 18,-26 q-4,16 6,24 q8,-10 18,-12 q-8,14 2,32 z"/>`
    + `<g transform="translate(0,0)">${man(110, B, 1, 1)}</g><rect x="118" y="${B - 36}" width="8" height="8"/>` + man(320, B, -1, 1) + `<rect x="300" y="${B - 36}" width="8" height="8"/>`
    + `<path d="M270,${B - 40} q-14,-18 -26,-10" fill="none" stroke="${K}" stroke-width="2" stroke-dasharray="3 3"/>`;
  else if (kind === 'volcano') scene = `<path d="M120,${B} L205,${B - 52} h50 L340,${B} Z"/><path d="M215,${B - 54} q-30,-20 -10,-40 q10,-14 25,-6 q15,-14 30,0 q20,8 6,30 q-6,14 -26,16 z"/>`
    + [[180, 30], [290, 24], [250, 12], [200, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join('') + man(70, B, 1, 1) + man(400, B, -1, 1);
  else if (kind === 'bridge') scene = wave(B - 8) + `<path d="M40,${B - 40} H420 v8 H40 z"/>` // Apollodorus' bridge over the Danube: a deck on stone piers, a legionary crossing
    + [70, 150, 230, 310, 390].map(x => `<path d="M${x - 9},${B - 2} v-30 h18 v30 z"/><path d="M${x + 9},${B - 8} q31,-48 62,0" fill="none" stroke="${K}" stroke-width="3"/>`).join('')
    + `<g transform="translate(0,-40)">${warrior(200, B, 1)}${man(260, B, 1, 1)}</g>`;
  else if (kind === 'wall') scene = `<path d="M20,${B} q60,-30 120,-14 q70,18 130,-16 q60,-30 170,6 V${B} Z" fill="${CLAY}" opacity="0.5"/>` // Hadrian's Wall over the hills of the north, a milecastle on it
    + `<path d="M20,${B - 14} q60,-30 120,-14 q70,18 130,-16 q60,-30 170,6" fill="none" stroke="${K}" stroke-width="9"/>`
    + `<path d="M205,${B - 30} v-30 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v30 z"/>` + man(90, B - 26, 1, 1) + warrior(360, B - 22, -1);
  else if (kind === 'river') scene = wave(B - 30) + wave(B - 14) + reed(60, B - 34) + reed(400, B - 34) + `<path d="M190,${B - 40} h80 l-10,10 h-60 z"/>`;
  else if (kind === 'rite') scene = temple(230, B) + flame(230, B - 6) + man(120, B, 1, 1) + man(340, B, -1, 1);
  else if (kind === 'omen') scene = man(150, B, 1, 1) + bird(250, 40) + bird(290, 30, 0.8) + bird(320, 46, 0.7) + bird(270, 56, 0.6) + `<rect x="340" y="${B - 36}" width="34" height="26" rx="3"/><path d="M340,${B - 30} h34" stroke="${CLAY}"/>`;
  else if (kind === 'plough') scene = man(110, B, 1, 1) + plough(120, B) + ox(270, B) + ox(330, B) + `<path d="M60,${B + 2} H400" stroke="${K}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
  else if (kind === 'bonfire') scene = `<g transform="translate(230,${B}) scale(1.5)"><path d="M-14,0 h28 l-4,-4 h-20 z"/><path d="M0,-6 q-12,-12 -2,-30 q3,10 7,12 q8,8 -5,18 z"/><path d="M-8,-5 q-6,-8 0,-16 q2,8 4,10 z"/></g>`
    + `<g transform="translate(0,-26)">${man(206, B, 1, -1)}</g>` + man(120, B, 1, 1) + man(330, B, -1, 1) + ox(400, B);
  else if (kind === 'scribe') scene = toga(212, B, 1) + `<path d="M246,${B} h16 l-6,-4 v-30 h-4 v30 z"/><path d="M236,${B - 38} l34,-8 l2,8 l-34,8 z"/><path d="M240,${B - 36} l26,-6" stroke="${CLAY}" stroke-width="1.2"/><path d="M218,${B - 34} L238,${B - 40}" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`
    + [100, 120, 140, 320, 340, 360].map((x, i) => `<rect x="${x - 6}" y="${B - 14 - (i % 3) * 13}" width="12" height="${14 + (i % 3) * 13}" rx="5"/>`).join('');
  else if (kind === 'chariot') scene = chariot(90, B) + `<path d="M300,${B - 2} h120" stroke="${K}" stroke-width="2"/><path d="M330,${B - 2} v-30 l4,-6 l4,6 v30 M380,${B - 2} v-30 l4,-6 l4,6 v30"/>` + `<path d="M20,${B + 2} H440" stroke="${K}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
  else if (kind === 'eagle') scene = man(150, B, 1, 1) + toga(110, B, 1) + `<g transform="translate(250,40)"><path d="M0,0 q-20,-18 -54,-12 q22,4 30,16 q-18,-2 -30,8 q22,-2 40,6 z"/><path d="M0,0 q20,-18 54,-12 q-22,4 -30,16 q18,-2 30,8 q-22,-2 -40,6 z"/><path d="M-6,14 l6,16 l6,-16 z"/><circle cx="0" cy="2" r="5"/><path d="M4,2 l6,2 l-6,2 z"/></g>`
    + `<path d="M196,${B - 58} q8,-12 16,0 z"/><path d="M196,${B - 64} q8,-14 16,-2" fill="none" stroke="${K}" stroke-width="1" stroke-dasharray="2 3"/>` + `<rect x="340" y="${B - 30}" width="50" height="18" rx="3"/><circle cx="350" cy="${B - 8}" r="7" fill="none" stroke="${K}" stroke-width="3"/><circle cx="380" cy="${B - 8}" r="7" fill="none" stroke="${K}" stroke-width="3"/>`;
  else if (kind === 'elephant') scene = `<g transform="translate(230,${B})"><path d="M-44,0 v-20 q-4,-24 22,-30 q30,-6 50,4 q14,6 14,20 q8,-2 10,8 q2,10 -4,18 l-6,0 q4,-8 2,-14 q-4,0 -6,4 v10 h-10 v-12 h-34 v12 h-10 v-12 q-6,4 -8,12 z"/><path d="M44,-24 q10,10 6,26" fill="none" stroke="${K}" stroke-width="4"/><path d="M38,-30 l16,4" stroke="${CLAY}" stroke-width="1.5"/><circle cx="30" cy="-32" r="2" fill="${CLAY}"/><path d="M16,-42 q-14,6 -8,24 q12,-2 14,-16 z" fill="none" stroke="${CLAY}" stroke-width="1.6"/><path d="M-14,-50 q0,-14 8,-14 q8,0 8,14 z"/><rect x="-12" y="-36" width="18" height="8" rx="2" fill="${CLAY}"/><path d="M-2,-64 l14,-16" stroke="${K}" stroke-width="2"/></g>`
    + (id === 'britannia' // Claudius crosses the Ocean; Hannibal the Alps, then camps before Rome's walls; Zama has neither
      ? [0, 1, 2].map(r => `<path d="M${30 + r * 8},${B - 8 - r * 12} q10,-8 20,0 q10,8 20,0 q10,-8 20,0 q10,8 20,0" fill="none" stroke="${K}" stroke-width="2"/>`).join('')
      : id === 'adportas' ? `<path d="M30,${B} v-40 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v40 z"/><path d="M58,${B} v-16 q8,-10 16,0 v16 z" fill="${CLAY}"/>`
      : id === 'zama' ? warrior(90, B, 1)
      : id !== 'hannibal' ? ''
      : `<path d="M40,${B - 20} l26,-34 l26,34 z M70,${B - 30} l20,-26 l20,26 z" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M58,${B - 44} l8,-10 l8,10" fill="${K}"/>`) + warrior(380, B, -1);
  else if (kind === 'galley') scene = `<g transform="translate(230,${B - 18})"><path d="M-80,0 h150 l20,-6 l-6,10 q-10,12 -40,12 h-110 q-20,0 -24,-16 z"/><path d="M-70,10 l-10,18 M-50,10 l-10,18 M-30,10 l-10,18 M-10,10 l-10,18 M10,10 l-10,18 M30,10 l-10,18 M50,10 l-10,18" stroke="${K}" stroke-width="2"/><path d="M0,0 v-58" stroke="${K}" stroke-width="3"/><path d="M-30,-54 h60 q4,20 0,40 h-60 q-4,-20 0,-40 z"/><circle cx="74" cy="0" r="3" fill="${CLAY}"/></g>` + wave(B - 2);
  else if (kind === 'king') scene = king(230, B) + man(130, B, 1, 1) + man(330, B, -1, 1);
  else if (kind === 'plea') scene = toga(150, B, 1) + toga(195, B, 1) + warrior(320, B, -1) + warrior(370, B, -1); // Veturia and Volumnia before Coriolanus and his Volsci
  else if (kind === 'senate') scene = [120, 170, 220, 270, 320].map((x, i) => toga(x, B, i < 2 ? 1 : -1)).join('') + `<rect x="200" y="${B - 70}" width="40" height="8" rx="2"/>`;
  else if (kind === 'march') scene = warrior(110, B, 1) + warrior(200, B, 1) + warrior(290, B, 1) + `<path d="M380,${B} V${B - 66}" stroke="${K}" stroke-width="2"/><path d="M370,${B - 70} q10,-12 20,0 q-10,-4 -20,0 z"/><rect x="372" y="${B - 62}" width="16" height="12"/>`;
  else if (kind === 'laurel') scene = wreath(230, B - 52) + `<circle cx="230" cy="${B - 20}" r="4"/>` + man(120, B, 1, 1) + man(340, B, -1, 1);
  else if (kind === 'sick') scene = `<rect x="180" y="${B - 22}" width="100" height="5"/><path d="M186,${B - 17} v17 M274,${B - 17} v17" stroke="${K}" stroke-width="3"/>` // a bier, the sick man on it, a physician at his side, a mourner
    + `<path d="M196,${B - 22} q30,-14 70,-6 q8,2 6,6 z"/><circle cx="196" cy="${B - 28}" r="7"/>`
    + man(310, B, -1, 1) + man(130, B, 1, -1) + `<path d="M150,${B - 70} q10,-10 20,0 q10,-10 20,0" fill="none" stroke="${K}" stroke-width="1.6" stroke-dasharray="2 3"/>`;
  else scene = man(150, B, 1, -1) + man(310, B, -1, -1) + `<path d="M190,${B - 50} q20,-20 40,0 q20,-20 40,0" fill="none" stroke="${K}" stroke-width="2" stroke-dasharray="3 4"/>`;
  return `<svg class="vase" viewBox="0 0 460 112" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="vg" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#d98a4e"/><stop offset="1" stop-color="#a9552a"/></radialGradient></defs>
  <rect width="460" height="112" rx="8" fill="url(#vg)"/>${meander(2)}${meander(100)}<g fill="${K}">${scene}</g></svg>`;
}
