// Black-figure scenes on a terracotta band, drawn in SVG, to head the events: war, feast, river, rite, omen, sickness.
const K = '#1e1610', CLAY = '#c8703a';
const KIND = { sabines: 'war', veii: 'war', gauls: 'war', horatii: 'war', tarquin: 'war', spolia: 'war',
  lupercalia: 'feast', harvest: 'feast', robigalia: 'feast', calendar: 'feast',
  flood: 'river', vestal: 'rite', asylum: 'rite', sibyl: 'omen', census: 'omen', plague: 'sick' };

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

export function vaseSVG(id) {
  const kind = KIND[id] || 'feast', B = 92;
  let scene = '';
  if (kind === 'war') scene = warrior(160, B, 1) + warrior(300, B, -1) + (id === 'sabines' ? man(230, B, 1, -1) : '');
  else if (kind === 'feast') scene = sheaf(130, B) + amphora(230, B) + sheaf(330, B) + man(80, B, 1) + man(380, B, -1, 1);
  else if (kind === 'river') scene = wave(B - 30) + wave(B - 14) + reed(60, B - 34) + reed(400, B - 34) + `<path d="M190,${B - 40} h80 l-10,10 h-60 z"/>`;
  else if (kind === 'rite') scene = temple(230, B) + flame(230, B - 6) + man(120, B, 1, 1) + man(340, B, -1, 1);
  else if (kind === 'omen') scene = man(150, B, 1, 1) + bird(250, 40) + bird(290, 30, 0.8) + bird(320, 46, 0.7) + bird(270, 56, 0.6) + `<rect x="340" y="${B - 36}" width="34" height="26" rx="3"/><path d="M340,${B - 30} h34" stroke="${CLAY}"/>`;
  else scene = man(150, B, 1, -1) + man(310, B, -1, -1) + `<path d="M190,${B - 50} q20,-20 40,0 q20,-20 40,0" fill="none" stroke="${K}" stroke-width="2" stroke-dasharray="3 4"/>`;
  return `<svg class="vase" viewBox="0 0 460 112" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="vg" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#d98a4e"/><stop offset="1" stop-color="#a9552a"/></radialGradient></defs>
  <rect width="460" height="112" rx="8" fill="url(#vg)"/>${meander(2)}${meander(100)}<g fill="${K}">${scene}</g></svg>`;
}
