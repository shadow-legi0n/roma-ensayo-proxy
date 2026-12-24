// Painterly terrain: a smooth per-pixel albedo+light texture, mapped onto the relief triangle by
// triangle, then overpainted with thousands of short brush strokes. Baked once into a canvas.
import { TW, TH, EH, OX, OY, WORLD_W, WORLD_H, cornerHeights } from './iso.js';
import { hash2, fbm, valueNoise, clamp } from '../sim/util.js';
import { T } from '../sim/map.js';

const R = 8; // texture pixels per tile
const BASE = {
  [T.WATER]: [58, 118, 134],
  [T.MEADOW]: [160, 160, 86],
  [T.FOREST]: [100, 116, 58],
  [T.MARSH]: [108, 128, 88],
  [T.ROCK]: [192, 168, 126],
  [T.SAND]: [216, 194, 142],
};

export function makeCanvas(w, h) {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

function tileBase(map, x, y) {
  const i = y * map.n + x, t = map.terr[i];
  const c = BASE[t].slice();
  if (t === T.MEADOW) {
    const dry = fbm(x / 9 + 3, y / 9, 21, 2), v = fbm(x / 4, y / 4, 11, 3) - 0.5;
    c[0] += v * 30 + dry * 44 - 16; c[1] += v * 22 + dry * 8; c[2] += v * 8;
    const e = map.elev[i]; c[0] += e * 8; c[1] += e * 2; c[2] -= e * 3; // sun-dried hilltops
  }
  return c;
}

function buildTexture(map, H, prev, rect) {
  const n = map.n, S = n * R;
  const base = new Float32Array(n * n * 3), water = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = tileBase(map, x, y), i = y * n + x;
    base[i * 3] = c[0]; base[i * 3 + 1] = c[1]; base[i * 3 + 2] = c[2];
    water[i] = map.terr[i] === T.WATER ? 1 : 0;
  }
  const cv = prev ? prev.cv : makeCanvas(S, S), g = cv.getContext('2d');
  const img = prev ? prev.img : g.createImageData(S, S), d = img.data;
  const px0 = rect ? Math.max(0, rect[0] * R) : 0, py0 = rect ? Math.max(0, rect[1] * R) : 0;
  const px1 = rect ? Math.min(S, rect[2] * R) : S, py1 = rect ? Math.min(S, rect[3] * R) : S;
  const at = (arr, x, y, k, stride) => arr[(clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)) * stride + k];
  const hAt = (gx, gy) => { // bilinear over vertex heights
    const x0 = clamp(Math.floor(gx), 0, n - 1), y0 = clamp(Math.floor(gy), 0, n - 1), fx = gx - x0, fy = gy - y0, m = n + 1;
    const a = H[y0 * m + x0], b = H[y0 * m + x0 + 1], c = H[(y0 + 1) * m + x0], e = H[(y0 + 1) * m + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
  };
  const L = [-0.62, -0.28, 0.73]; // light from the west (screen upper-left), high summer sun
  for (let py = py0; py < py1; py++) for (let px = px0; px < px1; px++) {
    const gx = (px + 0.5) / R, gy = (py + 0.5) / R;
    const tx = gx - 0.5, ty = gy - 0.5, x0 = Math.floor(tx), y0 = Math.floor(ty), fx = tx - x0, fy = ty - y0;
    const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    let col = [0, 1, 2].map(k => at(base, x0, y0, k, 3) * w00 + at(base, x0 + 1, y0, k, 3) * w10 + at(base, x0, y0 + 1, k, 3) * w01 + at(base, x0 + 1, y0 + 1, k, 3) * w11);
    let wv = at(water, x0, y0, 0, 1) * w00 + at(water, x0 + 1, y0, 0, 1) * w10 + at(water, x0, y0 + 1, 0, 1) * w01 + at(water, x0 + 1, y0 + 1, 0, 1) * w11;
    wv = clamp((wv - 0.38) * 4, 0, 1);
    // relief light
    const e = 0.18;
    const dzx = (hAt(gx + e, gy) - hAt(gx - e, gy)) / (2 * e) * 1.9, dzy = (hAt(gx, gy + e) - hAt(gx, gy - e)) / (2 * e) * 1.9;
    const nl = Math.hypot(dzx, dzy, 1);
    const lam = (-dzx * L[0] - dzy * L[1] + L[2]) / nl;
    const h = hAt(gx, gy);
    let shade = clamp(0.4 + lam * 0.74 + h * 0.06, 0.7, 1.38);
    // cast shadow: march toward the low western sun
    let sh = 0;
    for (let k = 1; k <= 18; k++) {
      const dd = k * 0.33, hh = hAt(gx - dd * 0.91, gy - dd * 0.41);
      if (hh > h + dd * 0.42 + 0.05) { sh = Math.min(1, (hh - h - dd * 0.42) * 2.2); break; }
    }
    shade *= 1 - sh * 0.2;
    // painterly mottling
    const m1 = valueNoise(gx * 1.3, gy * 1.3, 5) - 0.5, m2 = valueNoise(gx * 4.1, gy * 4.1, 6) - 0.5;
    shade *= 1 + m1 * 0.12 + m2 * 0.07;
    let r = col[0] * shade, gg = col[1] * shade, b = col[2] * shade;
    // warm cast in the light, cool in the shade
    const warm = clamp(lam - 0.75, -0.4, 0.3);
    r += warm * 40; gg += warm * 18; b -= warm * 22;
    if (wv > 0) {
      const deep = clamp(wv, 0, 1);
      const wr = 52 + m1 * 20 + m2 * 10, wg = 112 + m1 * 18, wb = 128 + m1 * 10;
      r = r * (1 - deep) + wr * deep; gg = gg * (1 - deep) + wg * deep; b = b * (1 - deep) + wb * deep;
    }
    const o = (py * S + px) * 4;
    d[o] = clamp(r, 0, 255); d[o + 1] = clamp(gg, 0, 255); d[o + 2] = clamp(b, 0, 255); d[o + 3] = 255;
  }
  if (rect) g.putImageData(img, 0, 0, px0, py0, px1 - px0, py1 - py0); else g.putImageData(img, 0, 0);
  return { cv, data: d, S, img };
}

function vtx(x, y, H, n) { const h = H[y * (n + 1) + x]; return [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2 - h * EH]; }

function drawTile(g, map, x, y, H, tex, pat) {
  const n = map.n;
  const p0 = vtx(x, y, H, n), p1 = vtx(x + 1, y, H, n), p2 = vtx(x + 1, y + 1, H, n), p3 = vtx(x, y + 1, H, n);
  // two triangles, each with the exact affine texture map
  const tri = (a, b, c, A, b0) => {
    pat.setTransform(new DOMMatrix([A[0], A[1], A[2], A[3], b0[0], b0[1]]));
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.closePath();
    g.fill(); g.stroke();
  };
  // triangle top-right-left: texture origin at (x,y)
  {
    const ax = (p1[0] - p0[0]) / R, ay = (p1[1] - p0[1]) / R, cx = (p3[0] - p0[0]) / R, cy = (p3[1] - p0[1]) / R;
    const tx = x * R, ty = y * R;
    tri(p0, p1, p3, [ax, ay, cx, cy], [p0[0] - ax * tx - cx * ty, p0[1] - ay * tx - cy * ty]);
  }
  {
    const ax = (p2[0] - p3[0]) / R, ay = (p2[1] - p3[1]) / R, cx = (p2[0] - p1[0]) / R, cy = (p2[1] - p1[1]) / R;
    const tx = (x + 1) * R, ty = (y + 1) * R;
    tri(p1, p2, p3, [ax, ay, cx, cy], [p2[0] - ax * tx - cx * ty, p2[1] - ay * tx - cy * ty]);
  }
}

function texColor(tex, gx, gy) {
  const px = clamp(Math.floor(gx * R), 0, tex.S - 1), py = clamp(Math.floor(gy * R), 0, tex.S - 1);
  const o = (py * tex.S + px) * 4; return [tex.data[o], tex.data[o + 1], tex.data[o + 2]];
}

function strokes(g, map, x, y, H, tex) {
  const n = map.n, t = map.terr[y * n + x];
  const hc = (H[y * (n + 1) + x] + H[y * (n + 1) + x + 1] + H[(y + 1) * (n + 1) + x] + H[(y + 1) * (n + 1) + x + 1]) / 4;
  const k = t === T.WATER ? 4 : 11;
  for (let i = 0; i < k; i++) {
    const r1 = hash2(x * 13 + i, y * 7, 1), r2 = hash2(x, y * 31 + i, 2), r3 = hash2(x + i * 5, y, 3);
    const gx = x + r1, gy = y + r2;
    const sx = OX + (gx - gy) * TW / 2, sy = OY + (gx + gy) * TH / 2 - hc * EH;
    const c = texColor(tex, gx, gy);
    const kk = 0.86 + r3 * 0.3;
    let ang = -0.45 + (r3 - 0.5) * 0.6, len = 4 + r3 * 8, a = 0.45;
    if (t === T.WATER) { ang = 0.46 + (r1 - 0.5) * 0.15; len = 8 + r3 * 10; a = 0.22; }
    let col = c.map(v => clamp(v * kk, 0, 255) | 0);
    if (t === T.MEADOW && r2 > 0.86) col = [206, 178, 104];
    if (t === T.MEADOW && r2 < 0.06) col = [128, 140, 70];
    g.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`;
    g.lineWidth = 1.4 + r2 * 2.4;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); g.stroke();
  }
  const cx = OX + (x + 0.5 - y - 0.5) * TW / 2, cy = OY + (x + y + 1) * TH / 2 - hc * EH;
  // hachures: short strokes running downhill, dark on the shaded side, warm on the lit side
  {
    const m = n + 1;
    const dzx = (H[y * m + x + 1] + H[(y + 1) * m + x + 1] - H[y * m + x] - H[(y + 1) * m + x]) / 2;
    const dzy = (H[(y + 1) * m + x] + H[(y + 1) * m + x + 1] - H[y * m + x] - H[y * m + x + 1]) / 2;
    const gm = Math.hypot(dzx, dzy);
    if (gm > 0.22 && t !== T.WATER) {
      const lit = dzx * 0.62 + dzy * 0.28 > 0; // faces the western sun
      const ux = -dzx / gm, uy = -dzy / gm;  // downhill in grid space
      const sx = (ux - uy) * TW / 2, sy = (ux + uy) * TH / 2, sl = Math.hypot(sx, sy) || 1;
      const k = Math.min(6, Math.floor(gm * 7));
      for (let i = 0; i < k; i++) {
        const r1 = hash2(x * 17 + i, y * 3, 61), r2 = hash2(x * 5, y * 19 + i, 62);
        const px = cx + (r1 - 0.5) * TW * 0.7, py = cy + (r2 - 0.5) * TH * 0.7;
        const len = 5 + gm * 8;
        g.strokeStyle = lit ? `rgba(250,225,160,${0.18 + gm * 0.12})` : `rgba(60,50,30,${0.16 + gm * 0.14})`;
        g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + sx / sl * len, py + sy / sl * len); g.stroke();
      }
    }
  }
  if (t === T.MARSH) {
    for (let i = 0; i < 3; i++) {
      const r1 = hash2(x * 3 + i, y, 7), r2 = hash2(x, y * 3 + i, 8);
      g.fillStyle = 'rgba(86,138,148,0.6)';
      g.beginPath(); g.ellipse(cx + (r1 - 0.5) * 30, cy + (r2 - 0.5) * 14, 6 + r1 * 4, 2.5 + r2 * 2, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(70,90,40,0.85)'; g.lineWidth = 1;
      const rx = cx + (r2 - 0.5) * 34, ry = cy + (r1 - 0.5) * 14;
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 1, ry - 7); g.moveTo(rx + 2, ry); g.lineTo(rx + 3, ry - 6); g.moveTo(rx + 4, ry); g.lineTo(rx + 6, ry - 5); g.stroke();
    }
  }
  if (t === T.ROCK) {
    for (let i = 0; i < 3; i++) {
      const r1 = hash2(x * 5 + i, y, 9), r2 = hash2(x, y * 5 + i, 10);
      const rx = cx + (r1 - 0.5) * 30, ry = cy + (r2 - 0.5) * 12;
      g.fillStyle = 'rgba(140,118,88,0.8)';
      g.beginPath(); g.moveTo(rx - 5, ry + 2); g.lineTo(rx - 2, ry - 4); g.lineTo(rx + 4, ry - 3); g.lineTo(rx + 6, ry + 2); g.closePath(); g.fill();
      g.fillStyle = 'rgba(232,212,166,0.75)';
      g.beginPath(); g.moveTo(rx - 2, ry - 4); g.lineTo(rx + 4, ry - 3); g.lineTo(rx + 1, ry); g.closePath(); g.fill();
    }
  }
  if (t === T.MEADOW && hash2(x, y, 44) < 0.12) { // poppies and flowers
    for (let i = 0; i < 4; i++) {
      const r1 = hash2(x * 7 + i, y, 45), r2 = hash2(x, y * 7 + i, 46);
      g.fillStyle = i % 2 ? 'rgba(200,60,40,0.85)' : 'rgba(240,226,170,0.85)';
      g.fillRect(cx + (r1 - 0.5) * 34, cy + (r2 - 0.5) * 16, 1.6, 1.6);
    }
  }
}

function drawSkirt(g, map, H) {
  const n = map.n, depth = 46;
  for (let x = 0; x < n; x++) {
    const a = vtx(x, n, H, n), b = vtx(x + 1, n, H, n);
    face(g, a, b, depth, 0.82, map.terr[(n - 1) * n + x] === T.WATER);
  }
  for (let y = 0; y < n; y++) {
    const a = vtx(n, y, H, n), b = vtx(n, y + 1, H, n);
    face(g, a, b, depth, 0.62, map.terr[y * n + n - 1] === T.WATER);
  }
}
function face(g, a, b, depth, k, water) {
  const base = OY + 0 * k;
  void base;
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] + depth); g.lineTo(a[0], a[1] + depth); g.closePath();
  const gr = g.createLinearGradient(0, Math.min(a[1], b[1]), 0, Math.max(a[1], b[1]) + depth);
  if (water) { gr.addColorStop(0, '#3d7484'); gr.addColorStop(1, '#1f414b'); }
  else { gr.addColorStop(0, `rgb(${156 * k | 0},${110 * k | 0},${70 * k | 0})`); gr.addColorStop(0.35, `rgb(${138 * k | 0},${93 * k | 0},${59 * k | 0})`); gr.addColorStop(1, `rgb(${92 * k | 0},${62 * k | 0},${38 * k | 0})`); }
  g.fillStyle = gr; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.8; g.stroke();
}

function prep(g, tex) {
  const pat = g.createPattern(tex.cv, 'no-repeat');
  g.fillStyle = pat; g.strokeStyle = pat; g.lineWidth = 0.9; g.lineJoin = 'round';
  return pat;
}

export function renderTerrain(map, canvas) {
  const g = canvas.getContext('2d');
  const H = cornerHeights(map);
  const tex = buildTexture(map, H);
  g.clearRect(0, 0, WORLD_W, WORLD_H);
  drawSkirt(g, map, H);
  const n = map.n;
  const pat = prep(g, tex);
  for (let s = 0; s < 2 * n - 1; s++) for (let x = Math.max(0, s - n + 1); x <= Math.min(n - 1, s); x++) drawTile(g, map, x, s - x, H, tex, pat);
  for (let s = 0; s < 2 * n - 1; s++) for (let x = Math.max(0, s - n + 1); x <= Math.min(n - 1, s); x++) strokes(g, map, x, s - x, H, tex);
  canvas._tex = tex;
  return H;
}

export function rerenderRegion(map, canvas, tx, ty, r = 2) {
  const g = canvas.getContext('2d');
  const H = cornerHeights(map);
  const tex = buildTexture(map, H, canvas._tex, [tx - r - 4, ty - r - 4, tx + r + 5, ty + r + 5]);
  canvas._tex = tex;
  const n = map.n;
  const a = { x: OX + (tx - ty) * TW / 2, y: OY + (tx + ty) * TH / 2 };
  g.save();
  g.beginPath();
  g.moveTo(a.x, a.y - r * TH - 60); g.lineTo(a.x + (r + 0.5) * TW, a.y + TH / 2); g.lineTo(a.x, a.y + (r + 1) * TH + 10); g.lineTo(a.x - (r + 0.5) * TW, a.y + TH / 2); g.closePath();
  g.clip();
  const pat = prep(g, tex);
  const Rr = r + 3, list = [];
  for (let s = 0; s < 2 * n - 1; s++) for (let x = Math.max(0, s - n + 1); x <= Math.min(n - 1, s); x++) {
    const y = s - x;
    if (Math.abs(x - tx) <= Rr && Math.abs(y - ty) <= Rr) { drawTile(g, map, x, y, H, tex, pat); list.push([x, y]); }
  }
  for (const [x, y] of list) strokes(g, map, x, y, H, tex);
  g.restore();
}

export function waterTiles(map) {
  const out = [];
  for (let y = 0; y < map.n; y++) for (let x = 0; x < map.n; x++) if (map.terr[y * map.n + x] === T.WATER) out.push([x, y]);
  return out;
}
