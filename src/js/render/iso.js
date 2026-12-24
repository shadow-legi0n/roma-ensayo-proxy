import { N } from '../sim/map.js';
export const TW = 64, TH = 32, EH = 16;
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
  let e = 0, gx = 0, gy = 0;
  for (let k = 0; k < 4; k++) {
    const u = (wx - OX) / (TW / 2), v = (wy + e * EH - OY) / (TH / 2);
    gx = (u + v) / 2; gy = (v - u) / 2;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    if (ix < 0 || iy < 0 || ix >= map.n || iy >= map.n) break;
    e = map.elev[iy * map.n + ix];
  }
  return { x: Math.floor(gx), y: Math.floor(gy), fx: gx, fy: gy };
}
