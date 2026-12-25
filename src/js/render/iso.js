import { N } from '../sim/map.js';
export const TW = 64, TH = 32, EH = 21;
export const OX = N * TW / 2 + 40;   // world origin of tile (0,0) top corner
export const OY = 80;
export const WORLD_W = N * TW + 80;
export const WORLD_H = N * TH + 220;

export function iso(gx, gy, e = 0) {
  return { x: OX + (gx - gy) * TW / 2, y: OY + (gx + gy) * TH / 2 - e * EH };
}

export function cornerHeights(map) {
  // (N+1)^2 vertex heights averaged from the tiles that touch each vertex.
  const n = map.n, H = new Float32Array((n + 1) * (n + 1));
  for (let vy = 0; vy <= n; vy++) for (let vx = 0; vx <= n; vx++) {
    let s = 0, c = 0, water = 0;
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
      const x = vx + dx, y = vy + dy;
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const i = y * n + x;
      s += map.elev[i]; c++;
      if (map.terr[i] === 0) water++;
    }
    H[vy * (n + 1) + vx] = c ? s / c - (water ? 0.12 * water : 0) : 0;
  }
  return H;
}

export function tileElev(map, x, y, sz = 1) {
  let s = 0;
  for (let dy = 0; dy < sz; dy++) for (let dx = 0; dx < sz; dx++) s += map.elev[(y + dy) * map.n + x + dx];
  return s / (sz * sz);
}

export function screenToTile(map, wx, wy) {
  // Raised tiles are drawn higher on screen, so the tile under a point is the frontmost one whose
  // raised diamond contains it. A fixed-point guess can lock onto the wrong tile on steep hills,
  // so search the tiles the point could belong to, from the flat estimate upward.
  const u = (wx - OX) / (TW / 2);
  let best = null, bestDepth = -Infinity;
  for (let k = 0; k <= 24; k++) {
    const e = k * 0.25, v = (wy + e * EH - OY) / (TH / 2);
    const gx = (u + v) / 2, gy = (v - u) / 2, ix = Math.floor(gx), iy = Math.floor(gy);
    if (ix < 0 || iy < 0 || ix >= map.n || iy >= map.n) continue;
    const te = map.elev[iy * map.n + ix];
    // this tile, at its own height, really covers the point
    const v2 = (wy + te * EH - OY) / (TH / 2), gx2 = (u + v2) / 2, gy2 = (v2 - u) / 2;
    if (Math.floor(gx2) === ix && Math.floor(gy2) === iy && ix + iy > bestDepth) { bestDepth = ix + iy; best = { x: ix, y: iy, fx: gx2, fy: gy2 }; }
  }
  if (best) return best;
  const v = (wy - OY) / (TH / 2), gx = (u + v) / 2, gy = (v - u) / 2;
  return { x: Math.floor(gx), y: Math.floor(gy), fx: gx, fy: gy };
}
