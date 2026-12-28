// Every building and tree, drawn in code into cached sprites.
import { TW, TH } from './iso.js';
import { P, sh, poly, box, gable, hip, cylinder, cone, dome, columnsL, columnsR, faceL, faceR, ell } from './draw.js';
import { BUILDINGS } from '../sim/data.js';
import { makeCanvas } from './terrain.js';
import { hash2 } from '../sim/util.js';

export const S = 2;          // sprite supersampling
const TOP = 190;
const C = {
  thatch: '#b9924f', daub: '#c9a175', terra: '#b8573a', plaster: '#eee2cb', ochre: '#dcae6e',
  brick: '#b5633f', trav: '#e6d9be', marble: '#f3eee4', tuff: '#c4a674', wood: '#8a5a33',
  bronze: '#7f9c87', lead: '#9ea4a2', basalt: '#7e786e', dark: '#3a2a20', red: '#a8322a',
};

const cache = new Map();

// The Temple of Jupiter Optimus Maximus as the Tarquins built it (dedicated 509 BC): Etruscan, not Greek.
// A tall tuff podium, a deep porch of widely spaced columns at the front only, a closed cella behind,
// a low spreading terracotta roof with painted antefixes, and Jupiter's quadriga of terracotta on the ridge.
function etruscanTemple(g) {
  shadow(g, 2);
  box(g, 0.08, 0.08, 1.92, 1.92, 0, 13, C.tuff); // the high podium
  g.strokeStyle = 'rgba(80,55,30,0.35)'; g.lineWidth = 0.8;
  for (const h of [4, 8.5]) { const a = P(0.08, 1.92, h), b = P(1.92, 1.92, h), c = P(1.92, 0.08, h); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke(); }
  for (let i = 0; i < 5; i++) box(g, 0.82, 1.92, 1.18, 1.92 + 0.06 * (5 - i), 0, 2.6 * (i + 1), '#d2b682', { edge: null }); // one stair, at the front
  box(g, 0.2, 0.15, 1.8, 1.05, 13, 18, '#d9b98a'); // the closed cella: three shrines, Jupiter, Juno, Minerva
  for (const u of [0.55, 1.0, 1.45]) { const a = P(u - 0.1, 1.05, 13), b = P(u + 0.1, 1.05, 13); g.fillStyle = '#4a2e1e'; g.fillRect(a[0], a[1] - 12, b[0] - a[0], 12 - (b[1] - a[1])); }
  // the deep porch: two rows of four stout columns, painted, with Tuscan capitals
  const col = (u, w) => { const a = P(u, w, 13); g.fillStyle = sh('#e8d4ae', 0.95); g.fillRect(a[0] - 1.6, a[1] - 18, 3.2, 18); g.fillStyle = sh('#e8d4ae', 0.7); g.fillRect(a[0] + 0.6, a[1] - 18, 1, 18); g.fillStyle = '#7a3a22'; g.fillRect(a[0] - 2.4, a[1] - 19.5, 4.8, 1.8); };
  for (const w of [1.35, 1.8]) for (const u of [0.25, 0.75, 1.25, 1.75]) col(u, w);
  box(g, 0.12, 0.08, 1.88, 1.92, 31, 3, '#a8502e', { kt: 1.0 }); // the painted timber entablature
  // terracotta revetment plaques along the front: alternating red and black
  for (let i = 0; i < 12; i++) { const a = P(0.12 + i * 0.147, 1.92, 31.5); g.fillStyle = i % 2 ? '#2a1a12' : '#d8b070'; g.fillRect(a[0], a[1] - 2.2, 3.5, 1.6); }
  gable(g, 0.02, 0.0, 1.98, 2.0, 34, 10, '#b8573a', 'v'); // low, wide roof with deep eaves
  const a = P(0.02, 2.0, 34), b = P(1.98, 2.0, 34), c = P(1.0, 2.0, 44);
  poly(g, [a, b, c], '#c9a070', sh('#c9a070', 0.6)); // the open pediment, painted
  const q = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 + 1]; g.fillStyle = '#a8322a'; g.beginPath(); g.arc(q[0], q[1], 2.2, 0, 7); g.fill();
  // antefixes: little painted heads along the eave
  for (let i = 0; i < 9; i++) { const e = P(1.98, 0.1 + i * 0.22, 34); g.fillStyle = i % 2 ? '#d8b070' : '#a8322a'; g.beginPath(); g.arc(e[0] + 1, e[1] - 1.5, 1.2, 0, 7); g.fill(); }
  // Jupiter's quadriga on the ridge, the work of Vulca of Veii
  const r = P(1.0, 2.0, 44);
  g.fillStyle = '#9a4a2a';
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(r[0] - 4 + i * 1.4, r[1] - 3.5 - i * 0.2, 2.6, 1.4, -0.2, 0, 7); g.fill(); g.fillRect(r[0] - 6 + i * 1.4, r[1] - 3, 0.7, 3); g.fillRect(r[0] - 2.5 + i * 1.4, r[1] - 3, 0.7, 3); }
  g.fillRect(r[0] + 1.5, r[1] - 9, 2.2, 6); g.beginPath(); g.arc(r[0] + 2.6, r[1] - 10, 1.3, 0, 7); g.fill();
  // statues on the corners (acroteria)
  for (const u of [0.02, 1.98]) { const e = P(u, 2.0, 34); g.fillStyle = '#9a4a2a'; g.fillRect(e[0] - 1, e[1] - 6, 2, 6); g.beginPath(); g.arc(e[0], e[1] - 7, 1.2, 0, 7); g.fill(); }
}

// An empty home of late antiquity: the plaster dulled, the roof broken open to the sky, ivy up the walls (drawn over the house's own paint only)
function decay(cv) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, d = g.getImageData(0, 0, w, h).data;
  let r0 = 0; scan: for (; r0 < h; r0++) for (let x = 0; x < w; x += 2) if (d[(r0 * w + x) * 4 + 3] > 60) break scan;
  let r1 = h - 1; scan2: for (; r1 > r0; r1--) for (let x = 0; x < w; x += 2) if (d[(r1 * w + x) * 4 + 3] > 60) break scan2;
  const row = r => { let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[(r * w + x) * 4 + 3] > 60) { if (a < 0) a = x; b = x; } return [a, b]; };
  let seed = w * 7 + h; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(92,82,66,0.42)'; g.fillRect(0, 0, w, h); // weathered, unswept, unpainted
  const H = r1 - r0, roofRow = Math.round(r0 + H * 0.18), [a, b] = row(Math.min(r1, Math.round(r0 + H * 0.22)));
  if (a >= 0) for (let i = 0; i < 2; i++) { // ragged holes where the tiles have fallen in, the rafters showing
    const cx = a + (b - a) * (0.3 + rnd() * 0.4), cy = roofRow + H * (0.02 + rnd() * 0.1), rx = Math.max(2, (b - a) * (0.05 + rnd() * 0.04)), ry = rx * 0.6;
    g.fillStyle = 'rgba(36,24,16,0.9)'; g.beginPath();
    for (let k = 0; k < 9; k++) { const t = k / 9 * Math.PI * 2, f = 0.6 + rnd() * 0.5; k ? g.lineTo(cx + Math.cos(t) * rx * f, cy + Math.sin(t) * ry * f) : g.moveTo(cx + Math.cos(t) * rx * f, cy + Math.sin(t) * ry * f); }
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(128,92,58,0.95)'; g.lineWidth = Math.max(1, rx * 0.14); g.beginPath();
    for (let k = -1; k <= 1; k++) { g.moveTo(cx + k * rx * 0.45 - ry * 0.3, cy - ry * 0.7); g.lineTo(cx + k * rx * 0.45 + ry * 0.3, cy + ry * 0.7); } g.stroke();
  }
  const [c, e] = row(Math.round(r0 + H * 0.8));
  if (c >= 0) for (let i = 0; i < 7; i++) { // ivy and weeds climbing from the ground
    const cx = c + (e - c) * rnd(), cy = r0 + H * (0.62 + rnd() * 0.3), r = Math.max(2, (e - c) * (0.03 + rnd() * 0.04));
    g.fillStyle = `rgba(${60 + rnd() * 20 | 0},${88 + rnd() * 20 | 0},40,0.7)`; g.beginPath(); g.ellipse(cx, cy, r, r * 1.6, 0, 0, 7); g.fill();
  }
  g.restore();
}
export function sprite(k, variant = 0, mask = 0) {
  const key = k + '|' + variant + '|' + mask;
  let sp = cache.get(key);
  if (sp) return sp;
  const sz = BUILDINGS[k] ? BUILDINGS[k].size : 1;
  const W = sz * TW + 60, Hh = TOP + sz * TH + 30;
  const cv = makeCanvas(W * S, Hh * S);
  const g = cv.getContext('2d');
  g.scale(S, S); g.translate(W / 2, TOP);
  g.lineJoin = 'round';
  (DRAW[k] || DRAW.generic)(g, sz, variant >= 100 ? variant - 100 : variant, mask);
  if (variant >= 100) decay(cv); // an empty home of the late city
  sp = { cv, ax: W / 2, ay: TOP, w: W, h: Hh };
  cache.set(key, sp);
  return sp;
}

export function treeSprite(kind, variant) {
  const key = 'tree|' + kind + '|' + variant;
  let sp = cache.get(key);
  if (sp) return sp;
  const W = 48, Hh = 70;
  const cv = makeCanvas(W * S, Hh * S);
  const g = cv.getContext('2d');
  g.scale(S, S); g.translate(W / 2, Hh - 8);
  drawTree(g, kind, variant);
  sp = { cv, ax: W / 2, ay: Hh - 8, w: W, h: Hh };
  cache.set(key, sp);
  return sp;
}

function blob(g, x, y, r, col, k = 1) {
  const gr = g.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.1);
  gr.addColorStop(0, sh(col, 1.35 * k)); gr.addColorStop(0.55, sh(col, 1.0 * k)); gr.addColorStop(1, sh(col, 0.62 * k));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

function drawTree(g, kind, v) {
  const r = n => hash2(v, n, 77);
  g.fillStyle = 'rgba(40,30,10,0.22)'; g.beginPath(); g.ellipse(4, 0, 13, 5, 0, 0, 7); g.fill();
  const greens = ['#5e7434', '#667a3a', '#53682e', '#6f8040'];
  const col = greens[v % 4];
  if (kind === 'pine') { // stone pine, the umbrella of the Campagna
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-2 + r(1) * 4, -16, 1, -30); g.stroke();
    for (let i = 0; i < 6; i++) blob(g, -11 + i * 4.4 + r(i) * 2, -32 - Math.sin(i / 5 * Math.PI) * 5 - r(i + 9) * 3, 6 + r(i + 3) * 2, col);
  } else if (kind === 'cypress') {
    g.fillStyle = '#5a3d25'; g.fillRect(-1, -4, 2, 5);
    const gr = g.createLinearGradient(-5, 0, 5, 0);
    gr.addColorStop(0, sh('#3f5a2a', 1.3)); gr.addColorStop(1, sh('#3f5a2a', 0.7));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -42 - r(2) * 8); g.quadraticCurveTo(7, -18, 3, -2); g.lineTo(-3, -2); g.quadraticCurveTo(-7, -18, 0, -42 - r(2) * 8); g.fill();
  } else { // oak / olive
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -12); g.stroke();
    blob(g, -5, -16, 8, col); blob(g, 5, -17, 8, col, 0.95); blob(g, 0, -23, 8.5, col, 1.05);
  }
}

// ---- ground shadow under every building
function shadow(g, sz, k = 1) {
  const c = P(sz / 2, sz / 2);
  const gr = g.createRadialGradient(c[0] + 5, c[1] + 1, 0, c[0] + 5, c[1] + 1, sz * TW * 0.42);
  gr.addColorStop(0, `rgba(50,35,15,${0.22 * k})`); gr.addColorStop(1, 'rgba(50,35,15,0)');
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(c[0] + 5, c[1] + 1, sz * TW * 0.42, sz * TH * 0.42, 0, 0, 7); g.fill();
}

function smallDoor(g, u, v, z = 0, h = 9) { faceL(g, u - 0.07, u + 0.07, v, z, z + h, C.dark); }

const DRAW = {
  generic(g, sz) { shadow(g, sz); box(g, 0.15, 0.15, sz - 0.15, sz - 0.15, 0, 20, C.plaster); },

  hut(g, sz, v) {
    shadow(g, 1);
    const wall = v % 2 ? '#c19a6b' : C.daub;
    cylinder(g, 0.5, 0.52, 0.3, 0, 11, wall, { noTop: true });
    // door
    const d = P(0.5, 0.82, 0);
    g.fillStyle = C.dark; g.beginPath(); g.ellipse(d[0], d[1] - 5, 2.6, 5, 0, Math.PI, 0); g.lineTo(d[0] + 2.6, d[1]); g.lineTo(d[0] - 2.6, d[1]); g.fill();
    cone(g, 0.5, 0.52, 0.38, 10, 21 + (v % 3) * 2, C.thatch);
    // thatch strokes
    const e = ell(0.5, 0.52, 0.38), top = 21 + (v % 3) * 2; g.strokeStyle = 'rgba(110,80,35,0.5)'; g.lineWidth = 0.8;
    for (let i = 0; i < 9; i++) { const t = -1 + i / 4; g.beginPath(); g.moveTo(e.x + t * e.rx * 0.9, e.y - 10 + Math.abs(t) * -2 + 2); g.lineTo(e.x + t * 3, e.y - 28); g.stroke(); }
    // tied bands of the thatch, and a ragged eave
    g.strokeStyle = 'rgba(90,62,25,0.55)'; g.lineWidth = 1;
    for (const f of [0.38, 0.68]) { g.beginPath(); g.ellipse(e.x, e.y - 10 - top * f, e.rx * (1 - f) * 0.98, e.ry * (1 - f) * 0.98, 0, 0.1, Math.PI - 0.1); g.stroke(); }
    g.strokeStyle = 'rgba(240,210,140,0.55)'; g.lineWidth = 0.7;
    for (let i = 0; i < 12; i++) { const a = 0.15 + i / 11 * (Math.PI - 0.3), x = e.x + Math.cos(a) * e.rx, y = e.y - 10 + Math.sin(a) * e.ry; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.6, y + 2.2); g.stroke(); }
    // wattle-and-daub: a few dark streaks on the wall, and the smoke-blackened tip
    g.strokeStyle = 'rgba(80,55,30,0.28)'; g.lineWidth = 0.8;
    for (let i = 0; i < 5; i++) { const q = P(0.32 + i * 0.09 + hash2(i, v, 5) * 0.03, 0.82 - i * 0.03 + 0.04, 0); if (Math.abs(i - 2) < 1) continue; g.beginPath(); g.moveTo(q[0], q[1] - 2); g.lineTo(q[0], q[1] - 8); g.stroke(); }
    g.fillStyle = 'rgba(60,40,20,0.55)'; g.beginPath(); g.ellipse(e.x, e.y - 10 - top + 3, 2, 1.2, 0, 0, 7); g.fill();
    // door frame of rough timber
    g.strokeStyle = '#6e5238'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(d[0] - 3, d[1]); g.lineTo(d[0] - 3, d[1] - 6); g.moveTo(d[0] + 3, d[1]); g.lineTo(d[0] + 3, d[1] - 6); g.stroke();
  },

  farm(g, sz, vv0) {
    // a field of emmer or barley ploughed in strips, a thatched shed, a haystack and a wattle fence.
    // The variant carries the season in its tens: green shoots in spring, ripe ears in summer, stubble in autumn, bare furrows in winter
    const season = Math.floor(vv0 / 10) % 4, v = vv0 % 10;
    const crop = season === 0 ? [['#94b04c', '#74963a'], ['#8aa848', '#6c8e36'], ['#9cb452', '#7a9a3e']][v % 3]
      : season === 2 ? [['#cbb27a', '#a98c55'], ['#c4ac74', '#a08550'], ['#d0b680', '#ae9058']][v % 3]
      : season === 3 ? [['#8a6840', '#73532f'], ['#866440', '#6e4f2e'], ['#8e6c44', '#765632']][v % 3]
      : [['#d4b25c', '#b8933f'], ['#c3b45a', '#97a046'], ['#d9b862', '#c2903c']][v % 3];
    poly(g, [P(0.04, 0.04), P(0.96, 0.04), P(0.96, 0.96), P(0.04, 0.96)], sh('#8a6a3a', 0.9), sh('#6a4f2a', 0.8, 0.6));
    const rows = 9;
    for (let i = 0; i < rows; i++) {
      const v0 = 0.06 + i * 0.88 / rows, v1 = v0 + 0.88 / rows * 0.72;
      poly(g, [P(0.06, v0), P(0.94, v0), P(0.94, v1), P(0.06, v1)], sh(crop[i % 2], 1.0 + (i % 3) * 0.04));
    }
    // tufts of grain along the strips, ears catching the light
    for (let i = 0; i < rows; i++) for (let j = 0; j < 9; j++) {
      const u = 0.1 + j * 0.095 + hash2(i, j, v) * 0.03, vv = 0.09 + i * 0.88 / rows;
      if (u < 0.44 && vv < 0.4) continue; // the shed's corner
      const p = P(u, vv);
      if (season === 3) continue; // winter: the furrows lie bare
      const ht = season === 0 ? 0.5 : season === 2 ? 0.35 : 1;
      g.strokeStyle = sh(crop[1], 0.8); g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 0.8, p[1] - 4 * ht); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 1, p[1] - 3.5 * ht); g.stroke();
      if (season === 1) { g.fillStyle = sh(crop[0], 1.25); g.fillRect(p[0] - 1.3, p[1] - 5.5, 1.6, 2); g.fillRect(p[0] + 0.6, p[1] - 5, 1.4, 1.8); }
    }
    // wattle fence on the two far edges
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { for (const p of [P(0.03 + i * 0.094, 0.03), P(0.03, 0.03 + i * 0.094)]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 4); g.stroke(); } }
    g.beginPath(); { const a = P(0.03, 0.03), b = P(0.97, 0.03), c = P(0.03, 0.97); g.moveTo(b[0], b[1] - 2.5); g.lineTo(a[0], a[1] - 2.5); g.lineTo(c[0], c[1] - 2.5); } g.stroke();
    box(g, 0.08, 0.08, 0.34, 0.3, 0, 8, C.daub);
    gable(g, 0.08, 0.08, 0.34, 0.3, 8, 6, C.thatch, 'u');
    // haystack
    const h = P(0.78, 0.22); g.fillStyle = sh('#d9b45a', 1); g.beginPath(); g.ellipse(h[0], h[1] - 5, 5.5, 7, 0, 0, 7); g.fill();
    g.fillStyle = sh('#d9b45a', 0.75); g.beginPath(); g.ellipse(h[0] + 2, h[1] - 4, 3.2, 5.5, 0, -1, 1.5); g.fill();
    g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(h[0], h[1] - 12); g.lineTo(h[0], h[1] - 15); g.stroke();
  },

  woodcutter(g) {
    shadow(g, 1);
    box(g, 0.15, 0.15, 0.6, 0.55, 0, 10, C.wood, { kt: 1 });
    gable(g, 0.15, 0.15, 0.6, 0.55, 10, 8, C.thatch, 'v');
    smallDoor(g, 0.38, 0.55, 0, 7);
    // log pile
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) {
      const p = P(0.68 + i * 0.09 + r * 0.045, 0.82, 0); const x = p[0], y = p[1] - 3 - r * 4.5;
      g.fillStyle = '#7a5130'; g.beginPath(); g.ellipse(x, y, 2.6, 2.6, 0, 0, 7); g.fill();
      g.fillStyle = '#d6b27e'; g.beginPath(); g.ellipse(x, y, 1.7, 1.7, 0, 0, 7); g.fill();
    }
    const s = P(0.78, 0.4); g.fillStyle = '#6b4a2e'; g.fillRect(s[0] - 3, s[1] - 4, 6, 4);
    g.fillStyle = '#c9a26c'; g.beginPath(); g.ellipse(s[0], s[1] - 4, 3, 1.4, 0, 0, 7); g.fill();
  },

  quarry(g) {
    // an open pit cut in steps into the yellow tuff, blocks on the rim, a tripod crane
    const D = 12, rim = [P(0.06, 0.06), P(0.94, 0.06), P(0.94, 0.94), P(0.06, 0.94)];
    poly(g, rim, sh(C.tuff, 0.95), sh(C.tuff, 0.6, 0.7));
    const o = [P(0.2, 0.18), P(0.84, 0.18), P(0.84, 0.82), P(0.2, 0.82)];
    g.save(); g.beginPath(); o.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
    poly(g, [P(0.2, 0.18, -D), P(0.84, 0.18, -D), P(0.84, 0.82, -D), P(0.2, 0.82, -D)], sh(C.tuff, 0.72));
    // back walls with a ledge halfway down
    poly(g, [P(0.2, 0.18), P(0.84, 0.18), P(0.84, 0.18, -D), P(0.2, 0.18, -D)], sh(C.tuff, 1.08));
    poly(g, [P(0.2, 0.18), P(0.2, 0.82), P(0.2, 0.82, -D), P(0.2, 0.18, -D)], sh(C.tuff, 0.84));
    poly(g, [P(0.2, 0.18, -D / 2), P(0.84, 0.18, -D / 2), P(0.84, 0.3, -D / 2), P(0.32, 0.3, -D / 2), P(0.32, 0.82, -D / 2), P(0.2, 0.82, -D / 2)], sh(C.tuff, 0.95));
    poly(g, [P(0.32, 0.3, -D / 2), P(0.84, 0.3, -D / 2), P(0.84, 0.3, -D), P(0.32, 0.3, -D)], sh(C.tuff, 1.02));
    poly(g, [P(0.32, 0.3, -D / 2), P(0.32, 0.82, -D / 2), P(0.32, 0.82, -D), P(0.32, 0.3, -D)], sh(C.tuff, 0.8));
    // strata and chisel marks
    g.strokeStyle = sh(C.tuff, 0.7, 0.6); g.lineWidth = 0.6;
    for (let i = 1; i < 6; i++) { const a = P(0.22 + i * 0.1, 0.18, -2), b = P(0.22 + i * 0.1, 0.18, -D / 2 + 1); g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + 1, b[1]); g.stroke(); }
    // blocks being cut on the floor
    box(g, 0.5, 0.5, 0.62, 0.62, -D, 4, '#d8bd88');
    box(g, 0.66, 0.42, 0.78, 0.54, -D, 4, '#d0b27c');
    g.restore();
    // front lip of the pit
    g.strokeStyle = sh(C.tuff, 0.55); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(...P(0.84, 0.18)); g.lineTo(...P(0.84, 0.82)); g.lineTo(...P(0.2, 0.82)); g.stroke();
    // squared blocks stacked on the rim, ready to haul
    box(g, 0.66, 0.84, 0.8, 0.94, 0, 5, '#dcc28e');
    box(g, 0.82, 0.84, 0.94, 0.94, 0, 5, '#d2b580');
    box(g, 0.74, 0.86, 0.88, 0.94, 5, 4, '#e0c896');
    box(g, 0.86, 0.6, 0.95, 0.72, 0, 5, '#d6ba86');
    // tripod crane at the back corner, rope down into the pit
    const a = P(0.12, 0.1), b = P(0.3, 0.08), c = P(0.18, 0.24), top = [a[0] + 9, a[1] - 28];
    g.strokeStyle = C.wood; g.lineWidth = 1.8;
    for (const p of [a, b, c]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(top[0], top[1]); g.stroke(); }
    g.beginPath(); g.moveTo(top[0], top[1]); g.lineTo(top[0] + 16, top[1] + 6); g.stroke();
    g.strokeStyle = '#3a3020'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(top[0] + 16, top[1] + 6); g.lineTo(top[0] + 16, top[1] + 26); g.stroke();
    g.fillStyle = '#d8bd88'; g.fillRect(top[0] + 13, top[1] + 26, 6, 4);
    // two quarrymen
    person(g, P(0.45, 0.7, -D)[0], P(0.45, 0.7, -D)[1], 4);
    person(g, P(0.6, 0.88)[0], P(0.6, 0.88)[1], 0);
  },

  shrine(g) { // round temple of Vesta (tholos)
    shadow(g, 1);
    cylinder(g, 0.5, 0.5, 0.36, 0, 4, C.trav);
    cylinder(g, 0.5, 0.5, 0.27, 4, 14, '#e9dcc4', { noTop: true });
    const e = ell(0.5, 0.5, 0.33);
    for (let i = 0; i < 7; i++) { const t = Math.PI * (i / 6); const x = e.x - Math.cos(t) * e.rx; const y = e.y + Math.sin(t) * e.ry - 4;
      g.fillStyle = sh(C.marble, 1.05 - i * 0.05); g.fillRect(x - 1, y - 14, 2.2, 14); }
    smallDoor(g, 0.5, 0.78, 4, 8);
    cone(g, 0.5, 0.5, 0.38, 18, 10, '#b56a43');
    const p = P(0.5, 0.5); g.fillStyle = '#ffcf6b'; g.beginPath(); g.arc(p[0], p[1] - 30, 1.6, 0, 7); g.fill();
  },

  well(g) {
    shadow(g, 1, 0.6);
    cylinder(g, 0.5, 0.5, 0.2, 0, 6, C.tuff, { top: '#3d5a66' });
    const a = P(0.32, 0.5), b = P(0.68, 0.5);
    g.strokeStyle = C.wood; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(a[0], a[1] - 4); g.lineTo(a[0], a[1] - 18); g.moveTo(b[0], b[1] - 4); g.lineTo(b[0], b[1] - 18); g.stroke();
    g.beginPath(); g.moveTo(a[0] - 3, a[1] - 18); g.lineTo(b[0] + 3, b[1] - 18); g.stroke();
    poly(g, [[a[0] - 5, a[1] - 17], [b[0] + 5, b[1] - 17], [(a[0] + b[0]) / 2, a[1] - 25]], sh(C.terra, 1));
  },

  road(g, sz, v, m) {
    // roads are ground decals; the sprite only adds kerb stones
  },

  porta(g, sz, v) {
    // a city gate over the road: jambs and an arched passage under a crenellated lintel
    const col = C.tuff, t0 = 0.34, t1 = 0.66;
    shadow(g, 1, 0.4);
    if (v === 0) {
      box(g, 0.0, t0, 0.16, t1, 0, 12, col); box(g, 0.84, t0, 1.0, t1, 0, 12, col);
      box(g, 0.0, t0, 1.0, t1, 12, 7, col);
      for (let k = 0; k < 4; k++) box(g, 0.05 + k * 0.25, t1 - 0.08, 0.17 + k * 0.25, t1, 19, 3.5, col, { edge: null });
      const a = P(0.16, t1, 6), b = P(0.84, t1, 6);
      g.strokeStyle = sh(col, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(...P(0.16, t1, 0)); g.lineTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 9, ...b); g.lineTo(...P(0.84, t1, 0)); g.stroke();
    } else {
      box(g, t0, 0.0, t1, 0.16, 0, 12, col); box(g, t0, 0.84, t1, 1.0, 0, 12, col);
      box(g, t0, 0.0, t1, 1.0, 12, 7, col);
      for (let k = 0; k < 4; k++) box(g, t1 - 0.08, 0.05 + k * 0.25, t1, 0.17 + k * 0.25, 19, 3.5, col, { edge: null });
      const a = P(t1, 0.16, 6), b = P(t1, 0.84, 6);
      g.strokeStyle = sh(col, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(...P(t1, 0.16, 0)); g.lineTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 9, ...b); g.lineTo(...P(t1, 0.84, 0)); g.stroke();
    }
  },

  wall(g, sz, v, m) {
    // v = 1 marks a tower; otherwise a continuous curtain wall following the neighbours
    const col = C.tuff, h = 16, t0 = 0.36, t1 = 0.64;
    const straight = m === 5 || m === 10;
    const tower = v === 1 || !straight;
    const arm = dir => {
      if (dir === 0) box(g, 0.5, t0, 1.0, t1, 0, h, col);
      if (dir === 1) box(g, t0, 0.5, t1, 1.0, 0, h, col);
      if (dir === 2) box(g, 0.0, t0, 0.5, t1, 0, h, col);
      if (dir === 3) box(g, t0, 0.0, t1, 0.5, 0, h, col);
    };
    const merlons = (u0, v0, u1, v1, z) => {
      const along = (u1 - u0) > (v1 - v0);
      for (let k = 0; k < 3; k++) {
        const f = k / 3;
        if (along) box(g, u0 + (u1 - u0) * f, v1 - 0.08, u0 + (u1 - u0) * (f + 0.17), v1, z, 3.5, col, { edge: null });
        else box(g, u1 - 0.08, v0 + (v1 - v0) * f, u1, v0 + (v1 - v0) * (f + 0.17), z, 3.5, col, { edge: null });
      }
    };
    shadow(g, 1, 0.5);
    if (m & 8) { arm(3); merlons(t0, 0, t1, 0.5, h); }
    if (m & 4) { arm(2); merlons(0, t0, 0.5, t1, h); }
    if (tower) {
      box(g, 0.28, 0.28, 0.72, 0.72, 0, h + 8, col);
      for (const [u, w] of [[0.28, 0.38], [0.47, 0.57], [0.62, 0.72]]) box(g, u, 0.64, w, 0.72, h + 8, 4, col);
      for (const [q, w] of [[0.28, 0.38], [0.47, 0.57]]) box(g, 0.64, q, 0.72, w, h + 8, 4, col);
      faceL(g, 0.46, 0.54, 0.72, h - 2, h + 4, 'rgba(40,30,20,0.7)');
    } else {
      box(g, m === 5 ? 0.3 : t0, m === 5 ? t0 : 0.3, m === 5 ? 0.7 : t1, m === 5 ? t1 : 0.7, 0, h, col);
    }
    if (m & 1) { arm(0); merlons(0.5, t0, 1, t1, h); }
    if (m & 2) { arm(1); merlons(t0, 0.5, t1, 1, h); }
    if (!m) box(g, 0.3, 0.3, 0.7, 0.7, 0, h, col);
    g.strokeStyle = 'rgba(90,70,40,0.3)'; g.lineWidth = 0.6;
    for (let z = 4; z < h; z += 4.5) { const a = P(t0, t1, z), b = P(t1, t1, z); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  },

  regia(g) { // the king's house: an irregular tuff hall with a shrine court and two laurels at the door
    shadow(g, 1);
    box(g, 0.1, 0.18, 0.92, 0.86, 0, 12, '#d9c39a');
    smallDoor(g, 0.5, 0.86, 0, 9);
    faceR(g, 0.92, 0.32, 0.44, 5, 9, sh(C.dark, 1, 0.8));
    gable(g, 0.06, 0.14, 0.96, 0.9, 12, 9, C.terra);
    // the sacred shields (ancilia) on the front, bronze
    for (const x of [0.28, 0.72]) { const q = P(x, 0.86, 7); g.fillStyle = '#b88a3a'; g.beginPath(); g.ellipse(q[0], q[1], 1.6, 2.4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,160,0.6)'; g.fillRect(q[0] - 0.4, q[1] - 1.8, 0.8, 1.2); }
    for (const x of [0.04, 0.9]) { const q = P(x, 0.98); blob(g, q[0], q[1] - 9, 3.6, '#557030'); g.fillStyle = '#5a4020'; g.fillRect(q[0] - 0.6, q[1] - 6, 1.2, 6); }
  },
  domus(g, sz, v) {
    shadow(g, 1);
    const wall = v % 2 ? C.plaster : C.ochre;
    box(g, 0.12, 0.12, 0.88, 0.88, 0, 13, wall);
    // windows & door
    smallDoor(g, 0.5, 0.88, 0, 9);
    faceR(g, 0.88, 0.3, 0.42, 6, 10, sh(C.dark, 1, 0.8)); faceR(g, 0.88, 0.58, 0.7, 6, 10, sh(C.dark, 1, 0.8));
    // roof around an open atrium (compluvium)
    hip(g, 0.08, 0.08, 0.92, 0.92, 13, 8, C.terra);
    const c = P(0.5, 0.5, 13 + 5.5); g.fillStyle = 'rgba(60,40,30,0.75)';
    g.beginPath(); g.moveTo(c[0], c[1] - 2.5); g.lineTo(c[0] + 5, c[1]); g.lineTo(c[0], c[1] + 2.5); g.lineTo(c[0] - 5, c[1]); g.fill();
    g.fillStyle = 'rgba(80,140,160,0.8)'; g.beginPath(); g.moveTo(c[0], c[1] - 1); g.lineTo(c[0] + 2.5, c[1]); g.lineTo(c[0], c[1] + 1); g.lineTo(c[0] - 2.5, c[1]); g.fill();
    // garden tree
    const t = P(0.15, 0.85); blob(g, t[0] - 2, t[1] - 12, 4.5, '#5e7434');
  },

  forum(g, sz, v) {
    shadow(g, 2, 0.6);
    // paving decal is in the ground layer; draw basilica at back, rostra and an honorary column
    box(g, 0.12, 0.12, 1.88, 0.62, 0, 16, C.trav);
    columnsL(g, 0.15, 1.85, 0.62, 0, 16, 11, C.marble);
    gable(g, 0.08, 0.08, 1.92, 0.66, 16, 9, C.terra, 'u');
    box(g, 0.25, 1.3, 0.85, 1.7, 0, 6, C.trav); // the speakers' platform (the Comitium's, under the kings)
    if (v >= 1) { // the Rostra: bronze rams of the ships taken at Antium in 338 BC, and an orator speaking
      for (let i = 0; i < 4; i++) {
        const a = P(0.31 + i * 0.16, 1.7, 2.2), b = P(0.39 + i * 0.16, 1.7, 2.2), tip = P(0.35 + i * 0.16, 1.86, 3.2), up = P(0.35 + i * 0.16, 1.7, 4.6);
        g.fillStyle = '#6a7a5a'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(tip[0], tip[1]); g.lineTo(b[0], b[1]); g.lineTo(up[0], up[1]); g.closePath(); g.fill();
        g.fillStyle = 'rgba(220,230,180,0.5)'; g.beginPath(); g.moveTo(up[0], up[1]); g.lineTo(tip[0], tip[1]); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
      }
      const o = P(0.55, 1.5, 6);
      g.fillStyle = '#f4f0e4'; g.beginPath(); g.moveTo(o[0] - 2, o[1]); g.lineTo(o[0] - 1.6, o[1] - 7); g.lineTo(o[0] + 1.6, o[1] - 7); g.lineTo(o[0] + 2, o[1]); g.fill();
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(o[0], o[1] - 8.4, 1.5, 0, 7); g.fill();
      g.strokeStyle = '#f4f0e4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(o[0] + 1.2, o[1] - 6); g.lineTo(o[0] + 3.6, o[1] - 10.5); g.stroke(); // the arm raised in speech
    } else for (let i = 0; i < 3; i++) { const p = P(0.32 + i * 0.2, 1.7, 2); g.fillStyle = '#6d4a2a'; g.fillRect(p[0], p[1] - 3, 3, 2); }
    cylinder(g, 1.5, 1.4, 0.07, 0, 30, C.marble, { noTop: false });
    const p = P(1.5, 1.4, 34); g.fillStyle = '#9b8a50'; g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill();
    if (v === 1) { // the imperial Forum (v 2 is the Republic's): statues of emperors on plinths and a gilded rider, as Marcus Aurelius rides still
      for (let i = 0; i < 4; i++) {
        const x = 0.95 + i * 0.22; box(g, x, 1.78, x + 0.1, 1.88, 0, 5, C.trav);
        const q = P(x + 0.05, 1.83, 5); g.fillStyle = '#e8e2d4'; g.fillRect(q[0] - 1.6, q[1] - 7, 3.2, 7); // a togate figure
        g.fillStyle = '#d8d0c0'; g.beginPath(); g.arc(q[0], q[1] - 8.2, 1.5, 0, 7); g.fill();
        g.fillStyle = '#9a9080'; g.fillRect(q[0] + 0.6, q[1] - 7, 1, 7);
      }
      box(g, 1.55, 0.85, 1.8, 1.0, 0, 7, C.marble); // the equestrian statue
      const h = P(1.67, 0.92, 7); g.fillStyle = '#b8902a';
      g.beginPath(); g.ellipse(h[0], h[1] - 5, 5, 2.4, 0, 0, 7); g.fill(); // horse body
      g.fillRect(h[0] - 4, h[1] - 4, 1.2, 4); g.fillRect(h[0] + 3, h[1] - 4, 1.2, 4); g.fillRect(h[0] - 1.5, h[1] - 4, 1.2, 3); g.fillRect(h[0] + 4.6, h[1] - 9, 1.2, 4); // legs, one raised
      g.beginPath(); g.moveTo(h[0] + 4, h[1] - 6); g.lineTo(h[0] + 7, h[1] - 10); g.lineTo(h[0] + 8.4, h[1] - 9); g.lineTo(h[0] + 5.6, h[1] - 5); g.fill(); // neck and head
      g.fillStyle = '#d8b040'; g.fillRect(h[0] - 1, h[1] - 11, 2.4, 5); g.beginPath(); g.arc(h[0] + 0.2, h[1] - 12, 1.3, 0, 7); g.fill(); // the rider, arm out
      g.strokeStyle = '#d8b040'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(h[0] + 1, h[1] - 9.5); g.lineTo(h[0] + 4, h[1] - 11); g.stroke();
    }
    // Romans
    for (let i = 0; i < 9; i++) { const q = P(0.6 + hash2(i, 3, 4) * 1.2, 0.85 + hash2(3, i, 4) * 0.9); person(g, q[0], q[1], i); }
  },

  temple(g, sz, v) {
    if (v === 1) return etruscanTemple(g);
    shadow(g, 2);
    box(g, 0.1, 0.1, 1.9, 1.9, 0, 9, C.tuff); // podium
    // steps at front (+v)
    for (let i = 0; i < 3; i++) box(g, 0.5, 1.9 - 0.02, 1.5, 1.9 + 0.08 * (3 - i), 0, 3 * (i + 1), C.trav, { edge: null });
    box(g, 0.3, 0.25, 1.7, 1.2, 9, 22, C.plaster); // cella
    columnsL(g, 0.25, 1.75, 1.75, 9, 22, 6, C.marble);
    columnsR(g, 1.75, 0.25, 1.75, 9, 22, 6, C.marble);
    box(g, 0.2, 0.2, 1.8, 1.8, 31, 4, C.marble, { kt: 1.0 });
    gable(g, 0.2, 0.2, 1.8, 1.8, 35, 13, C.terra, 'v');
    // pediment
    const a = P(0.2, 1.8, 35), b = P(1.8, 1.8, 35), c = P(1.0, 1.8, 48);
    poly(g, [a, b, c], sh(C.marble, 0.98), sh(C.marble, 0.6));
    const q = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(q[0], q[1] + 1, 2, 0, 7); g.fill();
  },

  market(g, sz, v) {
    shadow(g, 1, 0.6);
    const aw = ['#b8433a', '#3f6f8f', '#d39a3a', '#6f8a3a'];
    for (let i = 0; i < 3; i++) {
      const u = 0.12 + (i % 2) * 0.42, w = 0.38, vv = 0.12 + Math.floor(i / 2) * 0.44;
      box(g, u, vv, u + w, vv + 0.34, 0, 6, C.wood);
      const col = aw[(i + v) % 4];
      poly(g, [P(u - 0.04, vv + 0.38, 12), P(u + w + 0.04, vv + 0.38, 12), P(u + w + 0.04, vv, 15), P(u - 0.04, vv, 15)], sh(col, 1), sh(col, 0.6));
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) { const a = P(u - 0.04 + (w + 0.08) * k / 4, vv + 0.38, 12), b = P(u - 0.04 + (w + 0.08) * k / 4, vv, 15); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    }
    for (let i = 0; i < 4; i++) { const q = P(0.3 + hash2(i, 9, 1) * 0.5, 0.55 + hash2(9, i, 1) * 0.4); person(g, q[0], q[1], i + v); }
    const a = P(0.75, 0.8); g.fillStyle = '#b06a3a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(a[0] + i * 4, a[1] - 4, 1.8, 4, 0, 0, 7); g.fill(); }
  },

  cloaca(g) {
    poly(g, [P(0.1, 0.1), P(0.9, 0.1), P(0.9, 0.9), P(0.1, 0.9)], sh(C.basalt, 0.9));
    box(g, 0.2, 0.55, 0.8, 0.85, 0, 10, C.tuff);
    const a = P(0.35, 0.85), b = P(0.65, 0.85); const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    g.fillStyle = '#20262a'; g.beginPath(); g.ellipse(cx, cy - 3, 6, 6, -0.46, Math.PI, 0); g.lineTo(cx + 5, cy + 1); g.lineTo(cx - 5, cy - 2); g.fill();
    g.strokeStyle = sh(C.trav, 1); g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, cy - 3, 7.5, 7.5, -0.46, Math.PI, 0); g.stroke();
    // grating
    const c = P(0.5, 0.3); g.strokeStyle = '#3a3430'; g.lineWidth = 1;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(c[0] - 8 + i * 3, c[1] - 2 + i * 1.5); g.lineTo(c[0] + 2 + i * 3, c[1] + 3 + i * 1.5); g.stroke(); }
  },

  insula(g, sz, v) {
    shadow(g, 1);
    const wall = v % 3 === 0 ? C.brick : v % 3 === 1 ? '#c27a4a' : '#d49a62';
    const h = 34 + (v % 2) * 6;
    box(g, 0.08, 0.08, 0.92, 0.92, 0, h, wall);
    // shop arches
    for (let i = 0; i < 3; i++) faceL(g, 0.14 + i * 0.27, 0.32 + i * 0.27, 0.92, 0, 8, sh(C.dark, 1, 0.85));
    // windows per floor
    for (let f = 0; f < 3; f++) {
      const z = 12 + f * 9;
      if (z + 5 > h) break;
      for (let i = 0; i < 4; i++) faceL(g, 0.14 + i * 0.2, 0.22 + i * 0.2, 0.92, z, z + 5, 'rgba(50,30,20,0.85)');
      for (let i = 0; i < 4; i++) faceR(g, 0.92, 0.14 + i * 0.2, 0.22 + i * 0.2, z, z + 5, 'rgba(40,25,15,0.85)');
    }
    // balcony
    box(g, 0.1, 0.92, 0.9, 1.0, 20, 2, C.wood);
    gable(g, 0.08, 0.08, 0.92, 0.92, h, 7, C.terra, v % 2 ? 'u' : 'v');
  },

  curia(g) {
    shadow(g, 1);
    box(g, 0.1, 0.12, 0.9, 0.9, 0, 30, C.brick);
    box(g, 0.1, 0.86, 0.9, 0.92, 0, 4, C.trav);
    const a = P(0.38, 0.9, 4), b = P(0.62, 0.9, 4);
    g.fillStyle = '#6b5a2a'; poly(g, [a, b, [b[0], b[1] - 14], [a[0], a[1] - 14]], '#7a6a34', '#3a3020');
    faceL(g, 0.25, 0.75, 0.9, 20, 26, 'rgba(40,30,20,0.85)');
    gable(g, 0.06, 0.08, 0.94, 0.94, 30, 9, C.terra, 'v');
    const p = P(0.5, 0.94, 30); g.fillStyle = C.trav; g.beginPath(); g.moveTo(p[0] - 18, p[1] + 9); g.lineTo(p[0] + 16, p[1] - 8); g.lineTo(p[0], p[1] - 9); g.closePath(); void 0;
  },

  aqueduct(g, sz, v, m) {
    const col = '#c99a66', h = 34;
    const axisU = (m & 5) || !(m & 10);
    const seg = (u0, v0, u1, v1, isU) => {
      const bx = box(g, u0, v0, u1, v1, 0, h, col);
      // arches cut out of the front face
      g.save(); g.globalCompositeOperation = 'destination-out';
      const n = 1;
      for (let i = 0; i < n; i++) {
        if (isU) { const a = P(u0 + 0.1, v1, 0), b = P(u1 - 0.1, v1, 0); archHole(g, a, b, 22); const c = P(u1, v0 + 0.06, 0), d = P(u1, v1 - 0.06, 0); void c; void d; }
        else { const a = P(u1, v1 - 0.1, 0), b = P(u1, v0 + 0.1, 0); archHole(g, a, b, 22); }
      }
      g.restore();
      // water channel on top
      poly(g, isU ? [P(u0, v0 + 0.08, h), P(u1, v0 + 0.08, h), P(u1, v1 - 0.08, h), P(u0, v1 - 0.08, h)] : [P(u0 + 0.08, v0, h), P(u1 - 0.08, v0, h), P(u1 - 0.08, v1, h), P(u0 + 0.08, v1, h)], 'rgba(90,150,170,0.9)');
      void bx;
    };
    shadow(g, 1, 0.5);
    if (axisU) seg(0, 0.38, 1, 0.62, true); else seg(0.38, 0, 0.62, 1, false);
    if (axisU && (m & 10)) seg(0.38, 0, 0.62, 1, false);
  },

  baths(g) {
    shadow(g, 2);
    box(g, 0.1, 0.1, 1.9, 1.9, 0, 6, C.trav);
    // pool (natatio)
    poly(g, [P(0.25, 1.2, 6), P(1.75, 1.2, 6), P(1.75, 1.8, 6), P(0.25, 1.8, 6)], '#4f97a8', '#2f6b78');
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { const a = P(0.4 + i * 0.35, 1.45, 6); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + 8, a[1] + 1); g.stroke(); }
    box(g, 0.2, 0.2, 1.8, 1.05, 6, 22, C.brick);
    for (let i = 0; i < 5; i++) faceL(g, 0.3 + i * 0.3, 0.45 + i * 0.3, 1.05, 12, 22, 'rgba(40,30,25,0.8)');
    dome(g, 1.0, 0.62, 0.4, 28, C.lead);
    box(g, 0.25, 0.25, 0.6, 0.6, 28, 6, C.brick); box(g, 1.4, 0.25, 1.75, 0.6, 28, 6, C.brick);
    for (let i = 0; i < 5; i++) { const q = P(0.4 + hash2(i, 4, 5) * 1.2, 1.25 + hash2(4, i, 5) * 0.5, 6); g.fillStyle = '#e0b090'; g.beginPath(); g.arc(q[0], q[1] - 1, 1.3, 0, 7); g.fill(); }
  },

  port(g) {
    shadow(g, 2, 0.5);
    poly(g, [P(0, 0), P(2, 0), P(2, 2), P(0, 2)], sh('#8a6a44', 1), sh('#5a4028', 1));
    g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 0.8;
    for (let i = 1; i < 10; i++) { const a = P(0, i / 5), b = P(2, i / 5); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    box(g, 0.9, 0.15, 1.85, 0.75, 0, 16, C.brick);
    gable(g, 0.9, 0.15, 1.85, 0.75, 16, 7, C.terra, 'u');
    for (let i = 0; i < 6; i++) { const q = P(0.3 + (i % 3) * 0.12, 1.2 + Math.floor(i / 3) * 0.15); g.fillStyle = '#b5673d'; g.beginPath(); g.ellipse(q[0], q[1] - 4, 2, 4.5, 0, 0, 7); g.fill(); }
    // crane
    const c = P(1.6, 1.4); g.strokeStyle = C.wood; g.lineWidth = 2; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] - 4, c[1] - 30); g.lineTo(c[0] - 22, c[1] - 22); g.stroke();
    g.lineWidth = 0.6; g.beginPath(); g.moveTo(c[0] - 22, c[1] - 22); g.lineTo(c[0] - 22, c[1] - 10); g.stroke();
    for (let i = 0; i < 4; i++) { const q = P(0.5 + hash2(i, 2, 6) * 1.2, 1.0 + hash2(2, i, 6) * 0.8); person(g, q[0], q[1], i); }
  },

  barracks(g) {
    shadow(g, 2, 0.6);
    poly(g, [P(0.08, 0.08), P(1.92, 0.08), P(1.92, 1.92), P(0.08, 1.92)], '#b59a6a');
    // palisade walls
    box(g, 0.08, 0.08, 1.92, 0.2, 0, 10, C.wood); box(g, 0.08, 0.08, 0.2, 1.92, 0, 10, C.wood);
    // tents in rows
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const u = 0.4 + i * 0.45, v = 0.45 + r * 0.45;
      gable(g, u, v, u + 0.3, v + 0.25, 0, 8, '#d8c9a2', 'u', 0);
    }
    box(g, 1.8, 0.08, 1.92, 1.92, 0, 10, C.wood); box(g, 0.08, 1.8, 1.92, 1.92, 0, 10, C.wood, { kl: 1 });
    // gate & standard
    const s = P(1.0, 1.0); g.strokeStyle = '#4a3420'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[0], s[1] - 34); g.stroke();
    g.fillStyle = '#c9a43a'; g.beginPath(); g.moveTo(s[0] - 5, s[1] - 36); g.lineTo(s[0], s[1] - 40); g.lineTo(s[0] + 5, s[1] - 36); g.lineTo(s[0], s[1] - 33); g.fill();
    g.fillStyle = C.red; g.fillRect(s[0] - 4, s[1] - 31, 8, 7);
  },

  warehouse(g) {
    shadow(g, 1);
    box(g, 0.08, 0.15, 0.92, 0.85, 0, 13, C.brick);
    for (let i = 0; i < 4; i++) faceL(g, 0.14 + i * 0.2, 0.24 + i * 0.2, 0.85, 0, 8, 'rgba(40,25,20,0.85)');
    gable(g, 0.08, 0.15, 0.92, 0.85, 13, 7, C.terra, 'u');
  },

  colosseum(g) {
    shadow(g, 3, 1.2);
    const e = ell(1.5, 1.5, 1.35); const H = 52;
    // outer drum (back half drawn first, inner arena, then front half)
    const tiers = 4;
    g.fillStyle = sh(C.trav, 0.75);
    g.beginPath(); g.ellipse(e.x, e.y - H, e.rx, e.ry, 0, Math.PI, 0); g.lineTo(e.x + e.rx, e.y); g.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI, true); g.closePath(); g.fill();
    // seating cavea
    for (let k = 0; k < 6; k++) {
      const f = 0.95 - k * 0.09;
      g.fillStyle = sh(k % 2 ? '#d8c8a8' : '#cdb994', 1 - k * 0.03);
      g.beginPath(); g.ellipse(e.x, e.y - H + k * 7, e.rx * f, e.ry * f, 0, 0, 7); g.fill();
    }
    g.fillStyle = '#d9bf86'; g.beginPath(); g.ellipse(e.x, e.y - H + 24, e.rx * 0.44, e.ry * 0.44, 0, 0, 7); g.fill(); // the arena's sand, where the games are fought (see drawGames)
    g.strokeStyle = 'rgba(120,90,50,0.6)'; g.lineWidth = 1; g.stroke();
    // crowd specks
    for (let i = 0; i < 160; i++) {
      const a = hash2(i, 1, 9) * Math.PI * 2, r = 0.55 + hash2(1, i, 9) * 0.38;
      const x = e.x + Math.cos(a) * e.rx * r, y = e.y - H + Math.sin(a) * e.ry * r + (0.95 - r) * 60;
      g.fillStyle = ['#e8d8b8', '#b8433a', '#f0f0f0', '#7a5a3a', '#3f6f8f'][i % 5]; g.fillRect(x, y, 1.4, 1.4);
    }
    // front facade with arcades
    const gr = g.createLinearGradient(e.x - e.rx, 0, e.x + e.rx, 0);
    gr.addColorStop(0, sh(C.trav, 1.02)); gr.addColorStop(0.4, sh(C.trav, 1.06)); gr.addColorStop(1, sh(C.trav, 0.66));
    g.beginPath(); g.moveTo(e.x - e.rx, e.y - H); g.ellipse(e.x, e.y - H, e.rx, e.ry, 0, Math.PI, 0, true);
    g.lineTo(e.x + e.rx, e.y); g.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI, false); g.closePath();
    g.fillStyle = gr; g.fill(); g.strokeStyle = sh(C.trav, 0.55); g.stroke();
    for (let t = 0; t < tiers; t++) {
      const z0 = t * 13 + 2, ah = t === 3 ? 0 : 9;
      for (let i = 1; i < 20; i++) {
        const a = Math.PI * (i / 20); const x = e.x - Math.cos(a) * e.rx; const y = e.y + Math.sin(a) * e.ry - z0;
        const w = Math.sin(a) * 4.2;
        if (ah) { g.fillStyle = `rgba(60,45,30,${0.55 + Math.cos(a) * -0.2})`; g.beginPath(); g.ellipse(x, y - ah + 3, w * 0.55, 3, 0, Math.PI, 0); g.lineTo(x + w * 0.55, y); g.lineTo(x - w * 0.55, y); g.fill(); }
        else if (i % 2) { g.fillStyle = 'rgba(60,45,30,0.5)'; g.fillRect(x - 1, y - 6, 2, 3); }
      }
      g.strokeStyle = sh(C.trav, 0.62, 0.8); g.lineWidth = 1;
      g.beginPath(); g.ellipse(e.x, e.y - z0 - 11, e.rx, e.ry, 0, 0, Math.PI); g.stroke();
    }
    // velarium masts
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 0.8;
    for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * i / 12; const x = e.x + Math.cos(a) * e.rx, y = e.y - H + Math.sin(a) * e.ry; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6); g.stroke(); }
  },

  palace(g) {
    shadow(g, 2);
    box(g, 0.1, 0.1, 1.9, 1.9, 0, 8, C.trav);
    box(g, 0.2, 0.2, 1.1, 1.0, 8, 24, C.ochre); gable(g, 0.2, 0.2, 1.1, 1.0, 32, 8, C.terra, 'u');
    box(g, 1.15, 0.2, 1.8, 1.25, 8, 18, C.plaster); hip(g, 1.15, 0.2, 1.8, 1.25, 26, 7, C.terra);
    box(g, 0.2, 1.1, 1.05, 1.8, 8, 14, C.plaster);
    columnsL(g, 0.22, 1.03, 1.8, 8, 14, 6, C.marble);
    gable(g, 0.2, 1.1, 1.05, 1.8, 22, 7, C.terra, 'u');
    // garden peristyle
    poly(g, [P(1.15, 1.35, 8), P(1.8, 1.35, 8), P(1.8, 1.8, 8), P(1.15, 1.8, 8)], '#6f8a44');
    for (let i = 0; i < 3; i++) { const q = P(1.25 + i * 0.2, 1.55, 8); blob(g, q[0], q[1] - 8, 3.5, '#4f6a30'); }
    const f = P(1.5, 0.7, 26 + 7); g.strokeStyle = '#4a3420'; g.beginPath(); g.moveTo(f[0], f[1]); g.lineTo(f[0], f[1] - 14); g.stroke();
    g.fillStyle = '#7a2a5a'; g.fillRect(f[0], f[1] - 14, 8, 5);
  },

  vigiles(g) {
    shadow(g, 1);
    box(g, 0.12, 0.12, 0.88, 0.88, 0, 14, C.brick);
    gable(g, 0.12, 0.12, 0.88, 0.88, 14, 6, C.terra, 'u');
    box(g, 0.55, 0.15, 0.85, 0.45, 14, 16, C.brick);
    hip(g, 0.52, 0.12, 0.88, 0.48, 30, 6, C.terra);
    for (let i = 0; i < 3; i++) { const p = P(0.2 + i * 0.2, 0.95); g.fillStyle = '#7a5130'; g.beginPath(); g.ellipse(p[0], p[1] - 3, 2.5, 3, 0, 0, 7); g.fill(); }
    smallDoor(g, 0.35, 0.88, 0, 9);
  },

  pantheon(g) {
    shadow(g, 2, 1.1);
    box(g, 0.1, 0.1, 1.9, 1.9, 0, 4, C.trav);
    cylinder(g, 1.0, 0.85, 0.75, 4, 28, '#d8c4a0', { noTop: true });
    const top = dome(g, 1.0, 0.85, 0.75, 32, '#a9a596', 0.55);
    g.fillStyle = '#2a2420'; g.beginPath(); g.ellipse(top.x, top.y + 1.5, 4, 2, 0, 0, 7); g.fill();
    // portico with 8 columns and pediment
    box(g, 0.45, 1.45, 1.55, 1.85, 4, 2, C.marble);
    box(g, 0.5, 1.2, 1.5, 1.5, 4, 24, '#e0d2b6');
    columnsL(g, 0.48, 1.52, 1.82, 6, 22, 8, C.marble);
    box(g, 0.45, 1.2, 1.55, 1.85, 28, 4, C.marble);
    gable(g, 0.45, 1.2, 1.55, 1.85, 32, 10, C.lead, 'v', 0);
    poly(g, [P(0.45, 1.85, 32), P(1.55, 1.85, 32), P(1.0, 1.85, 42)], sh(C.marble, 0.98), sh(C.marble, 0.6));
  },

  mausoleum(g) { // Hadrian's tomb by the Tiber (AD 134-139): a square podium, a great drum faced with marble, a mound planted with cypresses, a gilded quadriga on top
    shadow(g, 2, 1.1);
    box(g, 0.08, 0.08, 1.92, 1.92, 0, 10, C.trav); // the square base, 84 m a side
    for (let i = 0; i < 9; i++) { const q = P(0.18 + i * 0.2, 1.92, 7.5); g.fillStyle = 'rgba(90,70,40,0.55)'; g.beginPath(); g.arc(q[0], q[1], 0.9, 0, 7); g.fill(); } // its frieze of garlands and ox skulls
    { const d = P(1.0, 1.92, 0); g.fillStyle = '#3a2a1c'; g.beginPath(); g.moveTo(d[0] - 3, d[1]); g.lineTo(d[0] - 3, d[1] - 5); g.arc(d[0], d[1] - 5, 3, Math.PI, 0); g.lineTo(d[0] + 3, d[1]); g.fill(); } // the bronze door to the spiral ramp
    cylinder(g, 1.0, 1.0, 0.74, 10, 24, '#e8dec6', { noTop: true }); // the drum, 64 m across
    const e = ell(1.0, 1.0, 0.74); g.strokeStyle = 'rgba(120,100,70,0.45)'; g.lineWidth = 0.7;
    for (const hh of [16, 26]) { g.beginPath(); g.ellipse(e.x, e.y - hh, e.rx, e.ry, 0, 0, Math.PI); g.stroke(); } // courses of the marble facing
    const top = dome(g, 1.0, 1.0, 0.74, 34, '#5d7a3c', 0.32); // the mound of earth
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, q = P(1.0 + Math.cos(a) * 0.5, 1.0 + Math.sin(a) * 0.5, 36 + Math.sin(a) * 1.5); // a ring of cypresses
      g.fillStyle = Math.sin(a) > 0 ? '#2e4a26' : '#3a5a30'; g.beginPath(); g.ellipse(q[0], q[1] - 5, 1.5, 5.5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#d8c4a0'; g.fillRect(top.x - 3, top.y - 6, 6, 6); // the small temple on the summit
    g.fillStyle = '#c9a24a'; g.fillRect(top.x - 4, top.y - 9, 8, 3); for (let k = 0; k < 4; k++) g.fillRect(top.x - 3.5 + k * 2.1, top.y - 12, 1.2, 3); // and Hadrian's gilded quadriga
    g.fillStyle = '#e8c860'; g.fillRect(top.x - 0.6, top.y - 15, 1.2, 4);
  },

  ecclesia(g) { // an early Christian basilica (Old St Peter's, c. 320-360): atrium in front, a long brick nave with a clerestory, lower aisles, an apse at the far end
    shadow(g, 2, 0.8);
    box(g, 0.1, 1.35, 1.9, 1.95, 0, 6, C.trav); // the atrium's wall
    poly(g, [P(0.3, 1.45, 6), P(1.7, 1.45, 6), P(1.7, 1.85, 6), P(0.3, 1.85, 6)], '#cfc2a4', '#a89a7c'); // its open court
    { const f = P(1.0, 1.65, 6); g.fillStyle = '#4f97a8'; g.beginPath(); g.ellipse(f[0], f[1], 3, 1.6, 0, 0, 7); g.fill(); } // the fountain (cantharus) for washing before entering
    cylinder(g, 1.0, 0.18, 0.32, 0, 18, C.brick, { top: C.terra }); // the apse at the far end, behind the altar
    box(g, 0.2, 0.25, 1.8, 1.35, 0, 14, C.plaster); // the aisles
    box(g, 0.55, 0.25, 1.45, 1.35, 14, 12, C.plaster); // the nave rising above them, its clerestory windows
    for (let i = 0; i < 4; i++) { const v = 0.4 + i * 0.24; faceR(g, v, v + 0.12, 1.45, 17, 23, 'rgba(60,45,30,0.75)'); }
    for (let i = 0; i < 3; i++) { const u = 0.65 + i * 0.27; faceL(g, u, u + 0.14, 1.35, 16, 23, 'rgba(60,45,30,0.75)'); }
    gable(g, 0.2, 0.25, 0.55, 1.35, 14, 3, C.terra, 'v', 0.03); gable(g, 1.45, 0.25, 1.8, 1.35, 14, 3, C.terra, 'v', 0.03);
    gable(g, 0.55, 0.25, 1.45, 1.35, 26, 7, C.terra, 'v');
    const c = P(1.0, 1.35, 30); g.strokeStyle = '#e8d8a8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(c[0], c[1] - 7); g.lineTo(c[0], c[1]); g.moveTo(c[0] - 2.5, c[1] - 5); g.lineTo(c[0] + 2.5, c[1] - 5); g.stroke(); // a small cross on the façade's gable
  },

  caracalla(g) { // the Baths of Caracalla (AD 212-216): a brick platform, the natatio open to the sky, the great frigidarium and the round caldarium behind
    shadow(g, 3, 1.1);
    box(g, 0.05, 0.05, 2.95, 2.95, 0, 7, C.brick); // the platform over the furnaces and store rooms
    poly(g, [P(0.35, 2.15, 7), P(2.65, 2.15, 7), P(2.65, 2.75, 7), P(0.35, 2.75, 7)], '#4f97a8', '#2f6b78'); // the natatio, a pool under the sky
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const q = P(0.55 + i * 0.36, 2.45, 7); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + 9, q[1] + 1); g.stroke(); }
    for (let i = 0; i < 7; i++) { const q = P(0.5 + hash2(i, 9, 3) * 2, 2.25 + hash2(9, i, 3) * 0.4, 7); g.fillStyle = '#e0b090'; g.beginPath(); g.arc(q[0], q[1] - 1, 1.3, 0, 7); g.fill(); } // bathers
    box(g, 0.2, 0.25, 0.85, 2.0, 7, 16, C.brick); box(g, 2.15, 0.25, 2.8, 2.0, 7, 16, C.brick); // the two palaestrae wings
    columnsL(g, 0.25, 0.8, 2.02, 7, 14, 4, C.trav); columnsL(g, 2.2, 2.75, 2.02, 7, 14, 4, C.trav);
    box(g, 0.85, 0.55, 2.15, 2.0, 7, 30, C.brick); // the frigidarium hall, vaulted
    for (let i = 0; i < 3; i++) { const u = 1.0 + i * 0.4; faceL(g, u, u + 0.28, 2.0, 18, 30, 'rgba(40,30,25,0.8)'); } // its great arched windows
    gable(g, 0.85, 0.55, 2.15, 2.0, 37, 8, C.lead, 'h', 0);
    cylinder(g, 1.5, 0.45, 0.42, 7, 30, C.brick, { noTop: true }); // the caldarium, 35 m across
    for (let i = 0; i < 5; i++) { const a = (0.15 + i * 0.17) * Math.PI, e = ell(1.5, 0.45, 0.42), x = e.x - Math.cos(a) * e.rx * 0.8, y = e.y - 7 + Math.sin(a) * e.ry * 0.8; g.fillStyle = 'rgba(40,30,25,0.75)'; g.fillRect(x - 1.5, y - 26, 3, 9); }
    dome(g, 1.5, 0.45, 0.42, 37, C.lead, 0.6);
  },

  aurelian(g) { // the Aurelian Walls (AD 271-275) at the Porta Appia: brick curtain, crenels, two towers faced in marble by Honorius
    shadow(g, 2, 0.8);
    box(g, 0.0, 0.85, 2.0, 1.25, 0, 22, C.brick); // the curtain wall
    for (let i = 0; i < 10; i++) box(g, 0.02 + i * 0.2, 0.85, 0.12 + i * 0.2, 1.25, 22, 3, C.brick); // its crenels
    for (const u of [0.55, 1.45]) { cylinder(g, u, 1.1, 0.3, 0, 32, C.trav, { top: '#d8ccb0' }); // the gate towers
      const e = ell(u, 1.1, 0.3); g.fillStyle = 'rgba(40,30,25,0.7)'; g.fillRect(e.x - 2, e.y - 24, 4, 6); }
    box(g, 0.75, 0.9, 1.25, 1.3, 0, 26, C.trav); // the gate between them
    const d = P(1.0, 1.3, 0); g.fillStyle = '#2a1e16'; g.beginPath(); g.moveTo(d[0] - 5, d[1] - 1); g.lineTo(d[0] - 5, d[1] - 11); g.arc(d[0], d[1] - 11, 5, Math.PI, 0); g.lineTo(d[0] + 5, d[1] - 1); g.fill(); // the arch of the Appian Way
    for (let i = 0; i < 2; i++) { const w = P(0.85 + i * 0.25, 1.3, 18); g.fillStyle = 'rgba(40,30,25,0.75)'; g.fillRect(w[0] - 1.5, w[1] - 5, 3, 5); } // the windows of the gate chamber
  },

  basilica(g) { // the Basilica of Maxentius and Constantine (AD 308-312): three coffered bays on each side under a higher nave
    shadow(g, 2, 1.0);
    box(g, 0.1, 0.15, 1.9, 1.85, 0, 4, C.trav);
    box(g, 0.15, 0.2, 1.85, 1.8, 4, 22, C.brick); // the side bays
    for (let i = 0; i < 3; i++) { const u0 = 0.25 + i * 0.55, u1 = u0 + 0.42, a = P(u0, 1.8, 4), b = P(u1, 1.8, 4), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, r = (b[0] - a[0]) / 2; // the great arched bays, coffered inside
      g.fillStyle = '#3a2a20'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0], a[1] - 10); g.quadraticCurveTo(cx, cy - 10 - r * 1.6, b[0], b[1] - 10); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(200,160,110,0.35)'; g.lineWidth = 0.6; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(a[0] + (b[0] - a[0]) * k / 3, a[1] - 10 - k); g.lineTo(a[0] + (b[0] - a[0]) * k / 3, a[1] - 2); g.stroke(); } }
    box(g, 0.15, 0.6, 1.85, 1.4, 22, 14, C.brick); // the nave rising above, with its clerestory
    for (let i = 0; i < 3; i++) { const u = 0.35 + i * 0.55; faceL(g, u, u + 0.28, 1.4, 26, 34, 'rgba(40,30,25,0.8)'); }
    gable(g, 0.15, 0.6, 1.85, 1.4, 36, 6, C.lead, 'h', 0);
    box(g, 0.15, 0.2, 1.85, 0.6, 26, 2, C.lead); box(g, 0.15, 1.4, 1.85, 1.8, 26, 2, C.lead); // the lead roofs of the side bays
  },

  column(g) {
    shadow(g, 1, 0.6);
    box(g, 0.25, 0.25, 0.75, 0.75, 0, 12, C.marble);
    const e = ell(0.5, 0.5, 0.12);
    const h = 78;
    const gr = g.createLinearGradient(e.x - e.rx, 0, e.x + e.rx, 0);
    gr.addColorStop(0, '#fbf6ec'); gr.addColorStop(1, '#bdb29c');
    g.fillStyle = gr; g.fillRect(e.x - e.rx, e.y - 12 - h, e.rx * 2, h);
    g.strokeStyle = 'rgba(120,100,70,0.55)'; g.lineWidth = 0.9;
    for (let i = 0; i < 12; i++) { const y = e.y - 14 - i * 6.3; g.beginPath(); g.moveTo(e.x - e.rx, y); g.lineTo(e.x + e.rx, y - 4); g.stroke(); }
    // the frieze between the turns: soldiers, ships and the Danube bridge, once painted; tiny figures in faded colour
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
      const fx = e.x - e.rx + 1 + j * (e.rx * 2 - 2) / 4 + (i % 2) * 1.2, fy = e.y - 17 - i * 6.3 - (fx - (e.x - e.rx)) / (e.rx * 2) * 4;
      g.fillStyle = ['rgba(150,70,50,0.55)', 'rgba(70,90,120,0.5)', 'rgba(130,110,70,0.55)'][(i + j) % 3]; g.fillRect(fx, fy - 2.6, 1.1, 2.6);
    }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(e.x - e.rx + 1, e.y - 12 - h, 1.4, h); // the morning light down its flank
    box(g, 0.4, 0.4, 0.6, 0.6, 12 + h, 3, C.marble);
    { // Trajan in gilded bronze, spear in hand, facing his Forum
      const sx = e.x, sy = e.y - 12 - h - 3;
      g.fillStyle = '#7a6230'; g.beginPath(); g.moveTo(sx - 2.4, sy); g.lineTo(sx - 1.6, sy - 9); g.lineTo(sx + 1.6, sy - 9); g.lineTo(sx + 2.4, sy); g.closePath(); g.fill();
      g.beginPath(); g.arc(sx, sy - 11, 2.1, 0, 7); g.fill();
      g.fillStyle = '#d9b45a'; g.fillRect(sx - 1.4, sy - 8.5, 1, 7); g.beginPath(); g.arc(sx - 0.6, sy - 11.4, 0.9, 0, 7); g.fill(); // the sun on the gilt
      g.strokeStyle = '#5c4a24'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(sx + 3, sy + 1); g.lineTo(sx + 3.6, sy - 17); g.stroke();
    }
  },

  circus(g) {
    shadow(g, 3, 0.8);
    // elongated track along u
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(P(0.6 - Math.sin(a) * 0.45, 1.5 - Math.cos(a) * 1.2)); }
    for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(P(2.4 + Math.sin(a) * 0.45, 1.5 + Math.cos(a) * 1.2)); }
    // stands (outer ring)
    box(g, 0.05, 0.1, 2.95, 0.3, 0, 14, C.trav);
    box(g, 0.05, 0.1, 0.25, 2.9, 0, 14, C.trav);
    poly(g, pts, '#d8bd85', '#a98d5a');
    // spina with obelisk
    box(g, 0.8, 1.42, 2.2, 1.58, 0, 4, C.marble);
    const o = P(1.5, 1.5, 4); g.fillStyle = '#c9a774'; g.beginPath(); g.moveTo(o[0] - 2.5, o[1]); g.lineTo(o[0] - 1.5, o[1] - 34); g.lineTo(o[0], o[1] - 38); g.lineTo(o[0] + 1.5, o[1] - 34); g.lineTo(o[0] + 2.5, o[1]); g.fill();
    for (const u of [0.85, 2.15]) { const m = P(u, 1.5, 4); g.fillStyle = '#c9a24a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(m[0] - 2 + k * 2, m[1]); g.lineTo(m[0] - 1 + k * 2, m[1] - 9); g.lineTo(m[0] + k * 2, m[1]); g.fill(); } }
    // (the chariots race live on the track: see the renderer's drawRaces)
    box(g, 2.75, 0.1, 2.95, 2.9, 0, 14, C.trav);
    box(g, 0.05, 2.7, 2.95, 2.9, 0, 14, C.trav);
    for (let i = 0; i < 14; i++) faceL(g, 0.1 + i * 0.2, 0.2 + i * 0.2, 2.9, 2, 10, 'rgba(60,45,30,0.6)');
    // a hundred and fifty thousand on the stands: the crowd on every side, in tunics of every colour, and the factions' banners
    const CROWD = ['#b8433a', '#3f6f8f', '#6f8a3a', '#e8e0d0', '#c9a24a', '#8a5a8a', '#efe6d2'];
    let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (const [u0, v0, u1, v1] of [[0.1, 0.13, 2.9, 0.27], [0.08, 0.15, 0.22, 2.85], [2.78, 0.15, 2.92, 2.85], [0.1, 2.73, 2.9, 2.87]])
      for (let i = 0; i < 70; i++) { const q = P(u0 + rnd() * (u1 - u0), v0 + rnd() * (v1 - v0), 14); g.fillStyle = CROWD[(rnd() * CROWD.length) | 0]; g.fillRect(q[0] - 0.6, q[1] - 1.4, 1.2, 1.4); }
    for (const [u, c] of [[0.6, '#b8433a'], [1.2, '#3f6f8f'], [1.8, '#6f8a3a'], [2.4, '#e8e0d0']]) { // the Reds, Blues, Greens and Whites
      const q = P(u, 0.18, 14); g.strokeStyle = '#4a3a24'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 9); g.stroke();
      g.fillStyle = c; g.fillRect(q[0], q[1] - 9, 4, 2.6);
    }
  },

  saturn(g) { // the Temple of Saturn: a high podium holding the treasury, a deep Ionic porch of grey granite, gilded acroteria
    shadow(g, 1);
    box(g, 0.08, 0.08, 0.92, 0.92, 0, 11, C.tuff); // the podium: the aerarium inside
    g.strokeStyle = 'rgba(80,55,30,0.35)'; g.lineWidth = 0.7;
    { const a = P(0.08, 0.92, 5.5), b = P(0.92, 0.92, 5.5), c = P(0.92, 0.08, 5.5); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke(); }
    { const d = P(0.62, 0.92, 0); g.fillStyle = '#2e2014'; g.fillRect(d[0] - 2, d[1] - 6, 4, 6); g.fillStyle = '#b8902a'; g.fillRect(d[0] - 0.5, d[1] - 3.5, 1, 1); } // the treasury door
    for (let i = 0; i < 4; i++) box(g, 0.2, 0.92, 0.42, 0.92 + 0.035 * (4 - i), 0, 2.7 * (i + 1), '#d2b682', { edge: null }); // the stair at the side, as in the Forum
    box(g, 0.2, 0.14, 0.8, 0.52, 11, 15, '#e6d8bc'); // the cella
    columnsL(g, 0.14, 0.86, 0.86, 11, 15, 6, '#a8a49a'); // the grey granite columns
    columnsR(g, 0.86, 0.5, 0.86, 11, 15, 2, '#a8a49a');
    box(g, 0.1, 0.1, 0.9, 0.9, 26, 3, C.marble); // the entablature, with its inscription
    for (let i = 0; i < 7; i++) { const a = P(0.18 + i * 0.1, 0.9, 27); g.fillStyle = '#6a5a40'; g.fillRect(a[0], a[1] - 1.2, 2.2, 0.7); }
    gable(g, 0.08, 0.08, 0.92, 0.92, 29, 7, C.terra, 'v');
    { const a = P(0.06, 0.94, 29), b = P(0.94, 0.94, 29), c = P(0.5, 0.94, 36); poly(g, [a, b, c], '#e8dcc4', sh('#e8dcc4', 0.6)); g.fillStyle = '#d8b040'; for (const q of [a, b, c]) { g.beginPath(); g.arc(q[0], q[1] - 1.5, 1.4, 0, 7); g.fill(); } } // the pediment, gilded at its corners
  },

  library(g) {
    shadow(g, 1);
    box(g, 0.1, 0.1, 0.9, 0.9, 0, 5, C.trav);
    box(g, 0.18, 0.15, 0.85, 0.75, 5, 20, C.plaster);
    columnsL(g, 0.15, 0.88, 0.86, 5, 20, 5, C.marble);
    columnsR(g, 0.88, 0.15, 0.86, 5, 20, 4, C.marble);
    box(g, 0.1, 0.1, 0.9, 0.9, 25, 3, C.marble);
    gable(g, 0.1, 0.1, 0.9, 0.9, 28, 8, C.terra, 'v');
  },

  lupercal(g) {
    shadow(g, 1, 0.7);
    // tuff outcrop with a cave mouth
    poly(g, [P(0.05, 0.6), P(0.2, 0.15, 18), P(0.6, 0.05, 24), P(0.95, 0.3, 14), P(0.95, 0.75), P(0.6, 0.95)], sh(C.tuff, 0.85), sh(C.tuff, 0.5));
    poly(g, [P(0.2, 0.15, 18), P(0.6, 0.05, 24), P(0.95, 0.3, 14), P(0.55, 0.45, 18)], sh(C.tuff, 1.1));
    const m = P(0.45, 0.85, 0); g.fillStyle = '#1e1610'; g.beginPath(); g.ellipse(m[0] - 2, m[1] - 6, 7, 8, -0.3, Math.PI, 0); g.lineTo(m[0] + 5, m[1]); g.lineTo(m[0] - 9, m[1] - 3); g.fill();
    // ivy
    for (let i = 0; i < 6; i++) { const q = P(0.15 + hash2(i, 1, 3) * 0.7, 0.2 + hash2(1, i, 3) * 0.5, 10 + hash2(i, i, 3) * 10); blob(g, q[0], q[1], 2.6, '#55702e'); }
    // the bronze she-wolf on a plinth
    box(g, 0.68, 0.7, 0.86, 0.86, 0, 5, C.trav);
    const w = P(0.77, 0.78, 5); g.fillStyle = '#7a5a2a';
    g.beginPath(); g.ellipse(w[0], w[1] - 4, 6, 2.6, 0, 0, 7); g.fill();
    g.fillRect(w[0] - 5, w[1] - 3, 1.4, 4); g.fillRect(w[0] + 3.6, w[1] - 3, 1.4, 4);
    g.beginPath(); g.moveTo(w[0] + 5, w[1] - 6); g.lineTo(w[0] + 9, w[1] - 9); g.lineTo(w[0] + 8.5, w[1] - 5); g.fill();
    g.fillStyle = '#c9a26a'; g.beginPath(); g.arc(w[0] - 1.5, w[1] - 1, 1.1, 0, 7); g.arc(w[0] + 1.2, w[1] - 1, 1.1, 0, 7); g.fill();
  },

  ficus(g) {
    shadow(g, 1, 0.9);
    box(g, 0.55, 0.62, 0.78, 0.82, 0, 5, C.trav);
    const p = P(0.45, 0.45);
    g.strokeStyle = '#6e5238'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] - 5, p[1] - 14, p[0] + 1, p[1] - 24); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(p[0] - 2, p[1] - 14); g.lineTo(p[0] - 11, p[1] - 22); g.moveTo(p[0], p[1] - 18); g.lineTo(p[0] + 10, p[1] - 26); g.stroke();
    for (let i = 0; i < 9; i++) blob(g, p[0] - 16 + hash2(i, 7, 1) * 32, p[1] - 26 - hash2(7, i, 1) * 14, 6 + hash2(i, 2, 2) * 3, '#4f6b2a');
    g.fillStyle = '#6a3a5a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(p[0] - 12 + hash2(i, 9, 4) * 24, p[1] - 24 - hash2(9, i, 4) * 10, 1.2, 0, 7); g.fill(); }
  },

  arch(g) {
    shadow(g, 1, 0.7);
    box(g, 0.15, 0.35, 0.85, 0.65, 0, 34, C.marble);
    g.save(); g.globalCompositeOperation = 'destination-out';
    archHole(g, P(0.38, 0.65), P(0.62, 0.65), 22);
    g.restore();
    faceL(g, 0.2, 0.32, 0.65, 4, 16, 'rgba(160,140,110,0.5)'); faceL(g, 0.68, 0.8, 0.65, 4, 16, 'rgba(160,140,110,0.5)');
    faceL(g, 0.25, 0.75, 0.65, 26, 31, 'rgba(150,120,70,0.6)');
    box(g, 0.4, 0.42, 0.6, 0.58, 34, 6, '#6e7c62');
  },
};

function archHole(g, a, b, h) {
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
  const hw = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.save(); g.translate(cx, cy); g.transform(1, Math.tan(ang), 0, 1, 0, 0);
  const w = hw * Math.cos(ang);
  g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h + w); g.arc(0, -h + w, w, Math.PI, 0); g.lineTo(w, 0); g.closePath();
  g.fillStyle = '#000'; g.fill(); g.restore();
}

export function person(g, x, y, i) {
  const tun = ['#e8e0d0', '#b8433a', '#3f6f8f', '#c9a24a', '#7a5a3a', '#f0ece0'][i % 6];
  g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(x + 1.5, y, 2.2, 0.9, 0, 0, 7); g.fill();
  g.fillStyle = tun; g.fillRect(x - 1.2, y - 4.5, 2.4, 4.5);
  g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(x, y - 5.6, 1.2, 0, 7); g.fill();
}

export function buildIcon(k, size = 44) {
  const sp = sprite(k, k === 'farm' ? 10 : 0, k === 'wall' || k === 'aqueduct' ? 5 : 0); // the farm's icon shows the summer field
  const cv = document.createElement('canvas');
  cv.width = size * 2; cv.height = size * 2;
  const g = cv.getContext('2d');
  if (k === 'road') {
    const c = size;
    g.fillStyle = '#7e786e'; g.beginPath(); g.moveTo(c, c * 0.55); g.lineTo(c * 1.9, c); g.lineTo(c, c * 1.45); g.lineTo(c * 0.1, c); g.fill();
    g.fillStyle = '#a49e92'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(c * (0.5 + (i % 4) * 0.33), c * (0.85 + Math.floor(i / 4) * 0.15), 5, 3, 0, 0, 7); g.fill(); }
    return cv;
  }
  // crop to the sprite's painted bounds
  const w = sp.cv.width, h = sp.cv.height;
  const d = sp.cv.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return cv;
  const bw = x1 - x0 + 2, bh = y1 - y0 + 2, sc = Math.min(size * 2 / bw, size * 2 / bh) * 0.94;
  g.drawImage(sp.cv, x0, y0, bw, bh, (size * 2 - bw * sc) / 2, (size * 2 - bh * sc) / 2, bw * sc, bh * sc);
  return cv;
}
