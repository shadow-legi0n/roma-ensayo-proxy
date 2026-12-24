// The site of Rome: seven hills, the Tiber with its island, the Janiculum ridge, the Forum marsh.
import { fbm, clamp } from './util.js';

export const N = 48;
export const T = { WATER: 0, MEADOW: 1, FOREST: 2, MARSH: 3, ROCK: 4, SAND: 5 };

export const HILLS = [
  { id: 'capitoline', x: 16.5, y: 22, r: 2.4, h: 2.3, name: { en: 'Capitoline', es: 'Capitolio' } },
  { id: 'palatine', x: 21, y: 28, r: 2.9, h: 2.5, name: { en: 'Palatine', es: 'Palatino' } },
  { id: 'aventine', x: 15.5, y: 34.5, r: 3.1, h: 2.3, name: { en: 'Aventine', es: 'Aventino' } },
  { id: 'caelian', x: 28.5, y: 32.5, r: 3.3, h: 2.0, name: { en: 'Caelian', es: 'Celio' } },
  { id: 'esquiline', x: 32, y: 22, r: 3.8, h: 2.2, name: { en: 'Esquiline', es: 'Esquilino' } },
  { id: 'viminal', x: 27, y: 16, r: 2.7, h: 2.0, name: { en: 'Viminal', es: 'Viminal' } },
  { id: 'quirinal', x: 21, y: 13, r: 3.3, h: 2.3, name: { en: 'Quirinal', es: 'Quirinal' } },
];

export function riverX(y) {
  // Tiber flows north to south along the west, bending east at the Campus Martius.
  const bend = 4.2 * Math.exp(-((y - 17) ** 2) / 40);
  return 8.5 + 1.6 * Math.sin(y / 6.5) + bend;
}
export function riverW(y) {
  return 1.5 + (Math.abs(y - 28.5) < 2.2 ? 1.1 : 0);
}

export function generateMap(seed = 753) {
  const elev = new Float32Array(N * N);
  const terr = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let e = 0.25 + (fbm(x / 9, y / 9, seed, 4) - 0.5) * 0.7;
    for (const h of HILLS) {
      const d2 = ((x - h.x) ** 2 + (y - h.y) ** 2) / (h.r * h.r);
      e += h.h * 1.25 * Math.exp(-d2 * 0.75) * (0.85 + fbm(x / 3, y / 3, seed + 5, 2) * 0.3);
    }
    // Janiculum ridge west of the river
    const jd = Math.abs(x - 2.5 + (y - 26) * 0.08);
    e += 2.6 * Math.exp(-(jd * jd) / 5) * Math.exp(-((y - 26) ** 2) / 260);
    // valley floor toward the river
    const rx = riverX(y);
    const dr = Math.abs(x + 0.5 - rx);
    e -= 0.5 * Math.exp(-(dr * dr) / 18);
    elev[y * N + x] = Math.max(0, e);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const rx = riverX(y), rw = riverW(y);
    const dr = Math.abs(x + 0.5 - rx);
    const island = Math.abs(y - 28.5) < 1.2 && dr < 0.6;
    const e = elev[i];
    let t = T.MEADOW;
    if (dr < rw && !island) { t = T.WATER; elev[i] = 0; }
    else if (dr < rw + 0.9 && !island) t = T.SAND;
    else {
      const f = fbm(x / 5 + 40, y / 5, seed + 9, 3);
      const cx = x - 24, cy = y - 24;
      const outskirts = clamp((Math.hypot(cx, cy) - 13) / 10, 0, 1);
      const westBank = x < rx - rw ? 0.35 : 0;
      if (e > 2.0 && fbm(x / 2, y / 2, seed + 3, 2) > 0.55) t = T.ROCK;
      else if (f + outskirts * 0.35 + westBank > 0.78) t = T.FOREST;
    }
    elev[i] = clamp(elev[i], 0, 4.2);
    terr[i] = t;
  }
  // Forum valley marsh (Velabrum) between Capitoline and Palatine, and a patch near the Campus Martius.
  const marsh = [[19, 24.5, 1.5], [17.5, 26.5, 0.9], [14.5, 15.5, 1.3]];
  for (const [mx, my, mr] of marsh) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (terr[i] === T.WATER) continue;
      if (Math.hypot(x - mx, y - my) < mr + fbm(x, y, seed + 2, 2) * 0.8) {
        terr[i] = T.MARSH; elev[i] = Math.min(elev[i], 0.35);
      }
    }
  }
  return { n: N, elev, terr };
}

export function idx(x, y) { return y * N + x; }
export function inBounds(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }

export function hillAt(x, y) {
  let best = null, bd = 1e9;
  for (const h of HILLS) {
    const d = Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y) / h.r;
    if (d < bd) { bd = d; best = h; }
  }
  return bd < 1.1 ? best : null;
}
