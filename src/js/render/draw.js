// Drawing primitives in footprint space: u, v in tiles from the footprint's top corner, z in pixels up.
import { TW, TH } from './iso.js';

export const P = (u, v, z = 0) => [(u - v) * TW / 2, (u + v) * TH / 2 - z];

export function hexRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function sh(h, k, a = 1) {
  const [r, g, b] = hexRgb(h);
  const f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return a === 1 ? `rgb(${f(r)},${f(g)},${f(b)})` : `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}

export function poly(g, pts, fill, stroke, lw = 1) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}

// An axis-aligned box. col = base colour; faces lit from the upper left.
export function box(g, u0, v0, u1, v1, z0, h, col, opt = {}) {
  const top = opt.top || col;
  const L = [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z0 + h), P(u0, v1, z0 + h)];
  const R = [P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z0 + h), P(u1, v1, z0 + h)];
  const Tp = [P(u0, v0, z0 + h), P(u1, v0, z0 + h), P(u1, v1, z0 + h), P(u0, v1, z0 + h)];
  const edge = opt.edge === undefined ? sh(col, 0.55, 0.5) : opt.edge;
  poly(g, L, sh(col, opt.kl || 0.92), edge, 0.8);
  poly(g, R, sh(col, opt.kr || 0.7), edge, 0.8);
  if (!opt.noTop) poly(g, Tp, sh(top, opt.kt || 1.08), edge, 0.8);
  return { L, R, Tp };
}

// Windows / doors on the left (v = v1) face: t0..t1 along u, z range.
export function faceL(g, u0, u1, v, z0, z1, fill) {
  poly(g, [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P(u0, v, z1)], fill);
}
export function faceR(g, u, v0, v1, z0, z1, fill) {
  poly(g, [P(u, v1, z0), P(u, v0, z0), P(u, v0, z1), P(u, v1, z1)], fill);
}

// Gable roof with ridge along u (axis 'u') or along v.
export function gable(g, u0, v0, u1, v1, z, rh, col, axis = 'u', over = 0.06) {
  u0 -= over; v0 -= over; u1 += over; v1 += over;
  const tile = (pts, k) => { poly(g, pts, sh(col, k), sh(col, 0.5, 0.6), 0.8); };
  if (axis === 'u') {
    const vm = (v0 + v1) / 2;
    tile([P(u0, v0, z), P(u1, v0, z), P(u1, vm, z + rh), P(u0, vm, z + rh)], 0.85);
    poly(g, [P(u1, v0, z), P(u1, v1, z), P(u1, vm, z + rh)], sh(col, 0.62), sh(col, 0.45, 0.6));
    const F = [P(u0, v1, z), P(u1, v1, z), P(u1, vm, z + rh), P(u0, vm, z + rh)];
    tile(F, 1.0);
    // tile rows
    g.strokeStyle = sh(col, 0.72, 0.55); g.lineWidth = 0.8;
    for (let k = 1; k < 8; k++) {
      const t = k / 8, a = P(u0 + (u1 - u0) * t, v1, z), b = P(u0 + (u1 - u0) * t, vm, z + rh);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  } else {
    const um = (u0 + u1) / 2;
    tile([P(u0, v0, z), P(u0, v1, z), P(um, v1, z + rh), P(um, v0, z + rh)], 0.9);
    poly(g, [P(u0, v1, z), P(u1, v1, z), P(um, v1, z + rh)], sh(col, 0.8), sh(col, 0.45, 0.6));
    const F = [P(u1, v0, z), P(u1, v1, z), P(um, v1, z + rh), P(um, v0, z + rh)];
    tile(F, 0.7);
    g.strokeStyle = sh(col, 0.55, 0.55); g.lineWidth = 0.8;
    for (let k = 1; k < 8; k++) {
      const t = k / 8, a = P(u1, v0 + (v1 - v0) * t, z), b = P(um, v0 + (v1 - v0) * t, z + rh);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  }
}

// Hip / pyramid roof
export function hip(g, u0, v0, u1, v1, z, rh, col) {
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, A = P(um, vm, z + rh);
  poly(g, [P(u0, v1, z), P(u1, v1, z), A], sh(col, 1.0), sh(col, 0.5, 0.6), 0.8);
  poly(g, [P(u1, v1, z), P(u1, v0, z), A], sh(col, 0.72), sh(col, 0.5, 0.6), 0.8);
}

export function ell(u, v, r) { const c = P(u, v); return { x: c[0], y: c[1], rx: r * TW * 0.7071, ry: r * TH * 0.7071 }; }

export function cylinder(g, u, v, r, z0, h, col, opt = {}) {
  const e = ell(u, v, r); const y0 = e.y - z0;
  const gr = g.createLinearGradient(e.x - e.rx, 0, e.x + e.rx, 0);
  gr.addColorStop(0, sh(col, 1.0)); gr.addColorStop(0.35, sh(col, 1.05)); gr.addColorStop(1, sh(col, 0.62));
  g.beginPath(); g.moveTo(e.x - e.rx, y0); g.lineTo(e.x - e.rx, y0 - h);
  g.ellipse(e.x, y0 - h, e.rx, e.ry, 0, Math.PI, 0, true);
  g.lineTo(e.x + e.rx, y0); g.ellipse(e.x, y0, e.rx, e.ry, 0, 0, Math.PI, false);
  g.closePath(); g.fillStyle = gr; g.fill();
  g.strokeStyle = sh(col, 0.5, 0.5); g.lineWidth = 0.8; g.stroke();
  if (!opt.noTop) { g.beginPath(); g.ellipse(e.x, y0 - h, e.rx, e.ry, 0, 0, 7); g.fillStyle = sh(opt.top || col, 1.1); g.fill(); g.stroke(); }
  return e;
}

export function cone(g, u, v, r, z, h, col) {
  const e = ell(u, v, r); const y0 = e.y - z;
  const gr = g.createLinearGradient(e.x - e.rx, 0, e.x + e.rx, 0);
  gr.addColorStop(0, sh(col, 1.08)); gr.addColorStop(0.4, sh(col, 1.0)); gr.addColorStop(1, sh(col, 0.6));
  g.beginPath(); g.moveTo(e.x - e.rx, y0); g.lineTo(e.x, y0 - h); g.lineTo(e.x + e.rx, y0);
  g.ellipse(e.x, y0, e.rx, e.ry, 0, 0, Math.PI, false); g.closePath();
  g.fillStyle = gr; g.fill(); g.strokeStyle = sh(col, 0.5, 0.6); g.lineWidth = 0.8; g.stroke();
}

export function dome(g, u, v, r, z, col, kh = 0.85) {
  const e = ell(u, v, r); const y0 = e.y - z; const hh = e.rx * kh;
  const gr = g.createRadialGradient(e.x - e.rx * 0.35, y0 - hh * 0.7, 2, e.x, y0 - hh * 0.3, e.rx * 1.2);
  gr.addColorStop(0, sh(col, 1.25)); gr.addColorStop(0.6, sh(col, 0.95)); gr.addColorStop(1, sh(col, 0.6));
  g.beginPath(); g.ellipse(e.x, y0, e.rx, hh, 0, Math.PI, 0, false);
  g.ellipse(e.x, y0, e.rx, e.ry, 0, 0, Math.PI, false); g.closePath();
  g.fillStyle = gr; g.fill(); g.strokeStyle = sh(col, 0.5, 0.6); g.lineWidth = 0.8; g.stroke();
  return { x: e.x, y: y0 - hh };
}

export function columnsL(g, u0, u1, v, z0, h, n, col) {
  for (let i = 0; i < n; i++) {
    const u = u0 + (u1 - u0) * (i + 0.5) / n;
    const a = P(u - 0.035, v, z0), b = P(u + 0.035, v, z0);
    g.fillStyle = sh(col, 1.05); g.fillRect(a[0], a[1] - h, Math.max(1.6, b[0] - a[0]), h);
    g.fillStyle = sh(col, 0.7); g.fillRect(b[0] - 1, b[1] - h, 1, h);
  }
}
export function columnsR(g, u, v0, v1, z0, h, n, col) {
  for (let i = 0; i < n; i++) {
    const v = v0 + (v1 - v0) * (i + 0.5) / n;
    const a = P(u, v + 0.035, z0), b = P(u, v - 0.035, z0);
    g.fillStyle = sh(col, 0.9); g.fillRect(a[0], a[1] - h, Math.max(1.6, b[0] - a[0]), h);
    g.fillStyle = sh(col, 0.6); g.fillRect(b[0] - 1, b[1] - h, 1, h);
  }
}
