// The city on screen: ground layer, sorted objects, people, smoke, clouds, day and night.
import { TW, TH, EH, OX, OY, WORLD_W, WORLD_H, iso, tileElev, screenToTile, cornerHeights } from './iso.js';
import { renderTerrain, rerenderRegion, makeCanvas, waterTiles } from './terrain.js';
import { sprite, treeSprite, S, person } from './sprites.js';
import { isFloodplain, enclosure, isGate, seasonOf, mapOf, mapVersion, buildingAt, watered } from '../sim/sim.js';
import { BUILDINGS } from '../sim/data.js';
import { openDecrees } from '../sim/senate.js';
import { T, N, idx, inBounds, HILLS, riverX } from '../sim/map.js';
import { hash2, clamp, lerp } from '../sim/util.js';
import { sh } from './draw.js';
const LOADS = { quarry: 'stone', woodcutter: 'wood', farm: 'food' };
const HOMES = new Set(['hut', 'domus', 'insula']);
const TALL = new Set(['insula', 'temple', 'baths', 'curia', 'palace', 'pantheon', 'mausoleum', 'caracalla', 'aurelian', 'basilica', 'colosseum', 'library', 'port', 'warehouse', 'arch']);

const LINE = { road: 1, wall: 1, aqueduct: 1 };

const FOUNDING_LIGHT = [ // tod, colour, amount, night
  [0.0, [255, 168, 150], 0.36, 0.08], [0.1, [255, 226, 196], 0.14, 0.0], [0.38, [255, 228, 182], 0.12, 0.0],
  [0.5, [255, 132, 60], 0.42, 0.15], [0.58, [58, 66, 150], 0.6, 0.88], [0.9, [44, 52, 128], 0.66, 1.0], [1.0, [255, 168, 150], 0.36, 0.08],
];
const KINGDOM_LIGHT = [ // the Etruscan kings' Rome: an amber dawn, terracotta afternoons, a crimson dusk, a violet night of torches
  [0.0, [255, 186, 120], 0.32, 0.06], [0.1, [255, 230, 186], 0.12, 0.0], [0.38, [255, 216, 164], 0.15, 0.0],
  [0.5, [236, 104, 84], 0.44, 0.18], [0.58, [78, 58, 132], 0.58, 0.86], [0.9, [52, 50, 118], 0.62, 1.0], [1.0, [255, 186, 120], 0.32, 0.06],
];
const AGE_LIGHT = { 0: { keys: FOUNDING_LIGHT, dawn: [255, 150, 140], dusk: [255, 130, 40] }, 1: { keys: KINGDOM_LIGHT, dawn: [255, 170, 90], dusk: [230, 70, 70] } }; // each age its own day, as each comes to marble
export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.terrain = makeCanvas(WORLD_W, WORLD_H);
    this.ground = makeCanvas(WORLD_W, WORLD_H);
    this.cam = { x: WORLD_W / 2, y: WORLD_H / 2, z: 0.8 };
    this.s = null; this.mapVer = -1; this.terrVer = ''; this.objs = []; this.walkers = []; this.smoke = [];
    this.ghost = null; this.hover = null; this.selected = null; this.born = new Map(); this.floaters = [];
    this.tod = 0.3; this.dayLen = 300; this.autoDay = true;
    this.glow = this.makeGlow();
    this.cloud = this.makeCloud();
    this.clouds = Array.from({ length: 6 }, (_, i) => ({ x: hash2(i, 1, 5) * WORLD_W, y: hash2(1, i, 5) * WORLD_H, s: 0.7 + hash2(i, i, 5) * 0.8 }));
    this.birds = { x: -200, y: 300, t: 0 };
    this.lastFrame = 0; this.fps = 60; this.rain = 0; this.rainT = 120 + Math.random() * 120; this.raining = false;
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.cv.width = Math.floor(this.cv.clientWidth * dpr);
    this.cv.height = Math.floor(this.cv.clientHeight * dpr);
  }

  setState(s) {
    this.s = s; this.mapVer = -1; this.fishers = null; this.herons = null; this.sheep = null; this.carts = null; this.strollers = null; this.cartKey = null; this.bridge = null; this.terrKey = null; this.walkers = []; this.smoke = []; this.prevB = null;
    // caches keyed on the map's version counter, which another city may share: forget them with the city
    this.occKey = null; this.senKey = null; this.aqKey = null; this.tombKey = null; this.plebs = null; this.senRoutesKey = null; this.lustrum = null; this.lictKey = null; this.lict = null; this.exile = null; this.march = null; this.triumph = null; this.glide = null; this.siege = null; this.ludi = null; this.heronVer = null;
    this.invalidate();
  }

  makeGlow() {
    const c = makeCanvas(64, 64), g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,190,90,0.9)'); gr.addColorStop(0.3, 'rgba(255,150,60,0.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  makeCloud() {
    const c = makeCanvas(400, 200), g = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const x = 80 + hash2(i, 2, 3) * 240, y = 60 + hash2(2, i, 3) * 80, r = 40 + hash2(i, 7, 3) * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(40,40,70,0.1)'); gr.addColorStop(1, 'rgba(40,40,70,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 400, 200);
    }
    return c;
  }

  // --- world <-> screen
  toScreen(wx, wy) {
    return { x: (wx - this.cam.x) * this.cam.z * this.dpr + this.cv.width / 2, y: (wy - this.cam.y) * this.cam.z * this.dpr + this.cv.height / 2 };
  }
  toWorld(sx, sy) {
    return { x: (sx * this.dpr - this.cv.width / 2) / (this.cam.z * this.dpr) + this.cam.x, y: (sy * this.dpr - this.cv.height / 2) / (this.cam.z * this.dpr) + this.cam.y };
  }
  // the tile under a screen point, on the same smooth surface the ground is drawn with: march the
  // view ray down from the highest ground and take the first (frontmost) place it meets the terrain
  tileAt(sx, sy) {
    const w = this.toWorld(sx, sy);
    if (!this.H) return screenToTile(mapOf(this.s), w.x, w.y);
    const u = (w.x - OX) / (TW / 2), at = h => { const v = (w.y + h * EH - OY) / (TH / 2); return [(u + v) / 2, (v - u) / 2]; };
    const top = this.Hmax || (this.Hmax = Math.max(...this.H) + 0.1);
    let hi = top, prev = null;
    for (let h = top; h >= -0.05; h -= 0.05) {
      const [gx, gy] = at(h);
      const inside = gx >= 0 && gy >= 0 && gx < N && gy < N;
      if (inside && this.hAt(gx, gy) >= h) { // crossed the surface between h and the previous step: refine
        let a = h, b = prev ?? h;
        for (let i = 0; i < 8; i++) { const mid = (a + b) / 2, [mx, my] = at(mid); if (this.hAt(mx, my) >= mid) a = mid; else b = mid; }
        const [fx, fy] = at(a); return { x: Math.floor(fx), y: Math.floor(fy), fx, fy };
      }
      prev = h; hi = h;
    }
    return screenToTile(mapOf(this.s), w.x, w.y);
  }
  hAt(gx, gy) {
    const H = this.H, n = N + 1, x0 = clamp(Math.floor(gx), 0, N - 1), y0 = clamp(Math.floor(gy), 0, N - 1), fx = gx - x0, fy = gy - y0;
    return lerp(lerp(H[y0 * n + x0], H[y0 * n + x0 + 1], fx), lerp(H[(y0 + 1) * n + x0], H[(y0 + 1) * n + x0 + 1], fx), fy);
  }
  pan(dx, dy) { this.glide = null; this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.clampCam(); }
  // an eased flight of the camera to a spot, for "Watch" and finished wonders; any pan by the player cancels it
  glideTo(gx, gy, z, dur = 1.6) { const p = iso(gx, gy, 1); this.look = { x: gx, y: gy, at: performance.now() + dur * 1000 }; this.glide = { x0: this.cam.x, y0: this.cam.y, z0: this.cam.z, x1: p.x, y1: p.y, z1: z || this.cam.z, t: 0, dur }; }
  stepGlide(dt) {
    const G = this.glide; if (!G) return;
    G.t = Math.min(G.dur, G.t + dt); const u = G.t / G.dur, e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    // zoom out a little in the middle of a long flight, as a bird would rise and come down
    const far = Math.hypot(G.x1 - G.x0, G.y1 - G.y0) * G.z0 > 600 ? 0.7 : 1, dip = 1 - (1 - far) * Math.sin(Math.PI * u);
    this.cam.x = G.x0 + (G.x1 - G.x0) * e; this.cam.y = G.y0 + (G.y1 - G.y0) * e;
    this.cam.z = (G.z0 + (G.z1 - G.z0) * e) * dip;
    if (u >= 1) this.glide = null;
  }
  zoomAt(f, sx, sy) { this.glide = null;
    const a = this.toWorld(sx, sy);
    this.cam.z = clamp(this.cam.z * f, 0.3, 2.6);
    const b = this.toWorld(sx, sy);
    this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.clampCam();
  }
  clampCam() { this.cam.x = clamp(this.cam.x, 0, WORLD_W); this.cam.y = clamp(this.cam.y, 0, WORLD_H); }
  centerOn(gx, gy, z) { const p = iso(gx, gy, 1); this.cam.x = p.x; this.cam.y = p.y; if (z) this.cam.z = z; }
  fitAll() { this.cam.x = WORLD_W / 2; this.cam.y = WORLD_H / 2 - 30; this.cam.z = Math.min(this.cv.width / this.dpr / WORLD_W, this.cv.height / this.dpr / WORLD_H) * 1.05; }

  // Late antiquity: Rome falls from near a million souls to perhaps a hundred thousand by 500. After the sack (410) some outer homes stand empty, more once Africa's grain is gone (439)
  desertion() { const s = this.s, v = !this.replay && s && s.age >= 6 && s.ev && s.ev.seen; return !v ? 0 : v.carthago ? 2 : v.alaric ? 1 : 0; }
  abandoned(b) {
    const L = this.desertion(); if (!L || !HOMES.has(b.k)) return false;
    const F = this.s.b.find(o => o.k === 'forum'); if (F && Math.hypot(b.x - F.x, b.y - F.y) < 5) return false; // the heart of the city stays lived in
    return hash2(b.x, b.y, 11) < (L === 2 ? 0.28 : 0.16);
  }
  // --- layers
  refresh() {
    const s = this.s, m = mapOf(s);
    // the Capitol's temple is rebuilt in marble under the late Republic; the fields change with the seasons
    const v = mapVersion(s) + ':' + (s.age >= 4 ? 'm' : 'e') + ':' + seasonOf(s).i + ':' + this.desertion(); // (and the city empties after 410 and 439)
    if (v === this.mapVer) return;
    const was = String(this.mapVer).split(':'), now = v.split(':');
    if (was[1] !== now[1] || (was[3] !== undefined && was[3] !== now[3])) this.terrFull = true;
    const newSeason = was[2] !== undefined && was[2] !== now[2];
    const key = Object.keys(s.mods).length + ':' + s.seed;
    if (key !== this.terrKey) {
      const prevMods = this.prevMods || {};
      const changed = Object.keys(s.mods).filter(k => prevMods[k] !== s.mods[k]);
      this.changedTiles = changed.map(Number);
      if (!this.terrKey || changed.length > 12 || s.seed !== this.seed) { renderTerrain(m, this.terrain); this.terrFull = true; }
      else for (const k of changed) rerenderRegion(m, this.terrain, (+k) % N, Math.floor(+k / N), 1);
      this.prevMods = { ...s.mods }; this.terrKey = key; this.seed = s.seed;
      this.H = cornerHeights(m); this.Hmax = 0;
      this.water = waterTiles(m);
      { const pts = []; for (let y = 1; y < m.n - 1; y++) for (let x = 1; x < m.n - 1; x++) { const t = m.terr[y * m.n + x]; if ((t === T.MARSH ? hash2(x, y, 43) < 0.5 : t === T.WATER ? hash2(x, y, 41) < 0.16 : isFloodplain(s, x, y) && hash2(x, y, 42) < 0.05)) pts.push([x + hash2(x, y, 44), y + hash2(x, y, 45), hash2(x, y, 46)]); } this.mistPts = pts; } // where the morning mist lies: the Tiber and its marshes
    }
    // which buildings changed since the last refresh? only their neighbourhood needs repainting
    const cur = new Map(s.b.map(b => [b.id, b]));
    let rects = null;
    if (this.prevB && !this.terrFull) {
      rects = [];
      const add = b => { const sz = BUILDINGS[b.k].size; const a = iso(b.x - 1.5, b.y + sz + 1.5), c = iso(b.x + sz + 1.5, b.y - 1.5), t = iso(b.x - 1.5, b.y - 1.5), u = iso(b.x + sz + 1.5, b.y + sz + 1.5); rects.push({ x0: a.x, x1: c.x, y0: t.y - 260, y1: u.y + 40 }); };
      for (const [id, b] of cur) if (!this.prevB.has(id)) { add(b); this.born.set(id, performance.now()); this.dust(b); }
      for (const [id, b] of this.prevB) if (!cur.has(id)) add(b);
      for (const k of this.changedTiles || []) add({ k: 'hut', x: k % N, y: Math.floor(k / N) });
      if (newSeason) for (const b of s.b) if (b.k === 'farm') add(b);
    }
    this.prevB = cur; this.changedTiles = []; this.terrFull = false;
    this.buildGround();
    this.buildObjects();
    const ck = this.circ && this.circ.p ? this.circ.p.x + ',' + this.circ.p.y : '';
    this.invalidate(this.circKey !== undefined && this.circKey !== ck ? null : rects); // the cleared Circus valley moved: bake the ground afresh
    this.circKey = ck;
    this.mapVer = v;
  }

  gp(gx, gy) { // ground point with bilinear corner heights
    const H = this.H, n = N + 1;
    const x0 = clamp(Math.floor(gx), 0, N - 1), y0 = clamp(Math.floor(gy), 0, N - 1);
    const fx = gx - x0, fy = gy - y0;
    const h = lerp(lerp(H[y0 * n + x0], H[y0 * n + x0 + 1], fx), lerp(H[(y0 + 1) * n + x0], H[(y0 + 1) * n + x0 + 1], fx), fy);
    const p = iso(gx, gy, h); return [p.x, p.y];
  }

  buildGround() {
    const g = this.ground.getContext('2d');
    g.clearRect(0, 0, WORLD_W, WORLD_H);
    g.drawImage(this.terrain, 0, 0);
    const s = this.s;
    const quad = (pts, fill, stroke) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } };
    // Romulus's sacred furrow (pomerium) around the Palatine
    {
      const P0 = HILLS.find(h => h.id === 'palatine');
      g.lineCap = 'round';
      for (const [w, col] of [[5, 'rgba(90,60,30,0.55)'], [1.6, 'rgba(230,200,140,0.5)']]) {
        g.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = i / 72 * Math.PI * 2, r = 3.3 + Math.sin(a * 3) * 0.25;
          const p = this.gp(P0.x + Math.cos(a) * r, P0.y + Math.sin(a) * r * 0.9);
          if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
        }
        g.strokeStyle = col; g.lineWidth = w; g.setLineDash(w > 2 ? [] : [6, 5]); g.stroke();
      }
      g.setLineDash([]);
    }
    for (const b of s.b) {
      const B = BUILDINGS[b.k], sz = B.size;
      if (b.k === 'road') {
        const w = 0.27, c = [b.x + 0.5, b.y + 0.5];
        const m = this.mask(b);
        const rect = (u0, v0, u1, v1) => quad([this.gp(b.x + u0, b.y + v0), this.gp(b.x + u1, b.y + v0), this.gp(b.x + u1, b.y + v1), this.gp(b.x + u0, b.y + v1)], '#8a8378', 'rgba(70,64,56,0.6)');
        rect(0.5 - w, 0.5 - w, 0.5 + w, 0.5 + w);
        if (m & 1) rect(0.5, 0.5 - w, 1, 0.5 + w);
        if (m & 4) rect(0, 0.5 - w, 0.5, 0.5 + w);
        if (m & 2) rect(0.5 - w, 0.5, 0.5 + w, 1);
        if (m & 8) rect(0.5 - w, 0, 0.5 + w, 0.5);
        for (let i = 0; i < 7; i++) {
          const p = this.gp(c[0] + (hash2(b.x, i, b.y) - 0.5) * 0.4, c[1] + (hash2(i, b.y, b.x) - 0.5) * 0.4);
          g.fillStyle = 'rgba(160,152,140,0.8)'; g.beginPath(); g.ellipse(p[0], p[1], 2.4, 1.3, 0, 0, 7); g.fill();
        }
      } else if (b.k === 'forum' || b.k === 'temple' || b.k === 'palace' || b.k === 'pantheon' || b.k === 'mausoleum' || b.k === 'library' || b.k === 'colosseum' || b.k === 'circus') {
        quad([this.gp(b.x, b.y), this.gp(b.x + sz, b.y), this.gp(b.x + sz, b.y + sz), this.gp(b.x, b.y + sz)], '#ddd0b2', 'rgba(150,130,100,0.7)');
        g.strokeStyle = 'rgba(160,140,110,0.5)'; g.lineWidth = 0.7;
        for (let i = 1; i < sz * 4; i++) {
          let a = this.gp(b.x + i / 4, b.y), c = this.gp(b.x + i / 4, b.y + sz); g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke();
          a = this.gp(b.x, b.y + i / 4); c = this.gp(b.x + sz, b.y + i / 4); g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke();
        }
      }
    }
  }

  mask(b) {
    const s = this.s;
    const same = (x, y) => { const o = buildingAt(s, x, y); return o && (o.k === b.k || (b.k === 'road' && (o.k === 'forum' || o.k === 'arch')) || (b.k === 'wall' && (o.k === 'arch' || (o.k === 'aqueduct' && o.w)))); }; // the wall runs up to an aqueduct that rides over it
    return (same(b.x + 1, b.y) ? 1 : 0) | (same(b.x, b.y + 1) ? 2 : 0) | (same(b.x - 1, b.y) ? 4 : 0) | (same(b.x, b.y - 1) ? 8 : 0);
  }

  buildObjects() {
    const s = this.s, m = mapOf(s), objs = [];
    this.circ = null; const cs = s.age >= 1 && s.age <= 5 && !s.b.some(b => b.k === 'circus') ? this.circusSpot() : null; // the Circus valley is cleared of stray trees
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = idx(x, y), t = m.terr[i];
      if (buildingAt(s, x, y)) continue;
      if (cs && x >= cs.x - 1 && x < cs.x + 9 && y >= cs.y - 1 && y < cs.y + 5) continue; // felled for the Circus
      const forest = t === T.FOREST;
      const count = forest ? 2 + (hash2(x, y, 4) > 0.5 ? 1 : 0) : (t === T.MEADOW && hash2(x, y, 6) < 0.05) ? 1 : 0;
      for (let k = 0; k < count; k++) {
        const fx = 0.2 + hash2(x * 3 + k, y, 1) * 0.6, fy = 0.2 + hash2(x, y * 3 + k, 2) * 0.6;
        const r = hash2(x + k, y + k, 3);
        const kind = forest ? (r < 0.4 ? 'pine' : r < 0.6 ? 'cypress' : 'oak') : (r < 0.5 ? 'cypress' : 'pine');
        const p = this.gp(x + fx, y + fy);
        objs.push({ d: x + fx + y + fy, sp: treeSprite(kind, Math.floor(hash2(x, y + k, 8) * 8)), x: p[0], y: p[1] });
      }
    }
    for (const b of s.b) {
      const B = BUILDINGS[b.k];
      if (b.k === 'road') {
        if (isGate(s, b.x, b.y)) { // porta: walls east-west of it, or north-south
          const ew = buildingAt(s, b.x - 1, b.y) && buildingAt(s, b.x - 1, b.y).k === 'wall' && buildingAt(s, b.x + 1, b.y) && buildingAt(s, b.x + 1, b.y).k === 'wall';
          const e = tileElev(m, b.x, b.y, 1), p = iso(b.x, b.y, e);
          objs.push({ d: b.x + b.y + 0.5, sp: sprite('porta', ew ? 0 : 1, 0), x: p.x, y: p.y, b, e, anim: false });
        }
        continue;
      }
      const sz = B.size;
      const e = tileElev(m, b.x, b.y, sz);
      const p = iso(b.x, b.y, e);
      const mask = LINE[b.k] ? this.mask(b) : 0;
      const variant = b.k === 'wall' ? ((b.x + b.y) % 4 === 0 ? 1 : 0) : b.k === 'temple' ? (s.age >= 4 ? 0 : 1) : b.k === 'forum' ? (s.age >= 4 ? 1 : s.age >= 2 ? 2 : 0) : b.k === 'farm' ? (b.id * 7) % 6 + 10 * seasonOf(s).i : (b.id * 7) % 6;
      objs.push({ d: b.x + b.y + sz - 1 + 0.5, sp: sprite(b.k, variant + (this.abandoned(b) ? 100 : 0), mask), x: p.x, y: p.y, b, e, anim: this.born.has(b.id) });
    }
    objs.sort((a, b) => a.d - b.d);
    this.objs = objs;
    this.homes = s.b.filter(b => BUILDINGS[b.k].house && !this.abandoned(b)); // (no hearth smoke from the empty homes of the late city)
    this.works = s.b.filter(b => BUILDINGS[b.k].jobs || BUILDINGS[b.k].amen);
  }

  // --- animated folk
  stepWalkers(dt) {
    const s = this.s;
    const want = Math.floor(Math.min(90, Math.floor(s.pop / 4)) * (1 - 0.7 * this.plagueOn()));
    const m = mapOf(s);
    while (this.walkers.length < want && this.homes.length && this.works.length) {
      const h = this.homes[Math.floor(Math.random() * this.homes.length)];
      const w = this.works[Math.floor(Math.random() * this.works.length)];
      const sp = 0.35 + Math.random() * 0.3, c = Math.floor(Math.random() * 6);
      if (LOADS[w.k] && Math.random() < 0.5) this.walkers.push({ x: w.x + 0.5, y: w.y + BUILDINGS[w.k].size + 0.1, tx: h.x + 0.5, ty: h.y + 0.9, sp, c, to: h, load: LOADS[w.k] }); // already on the way home with the day's yield
      else this.walkers.push({ x: h.x + 0.5, y: h.y + 0.9, tx: w.x + 0.5, ty: w.y + BUILDINGS[w.k].size + 0.1, sp, c, to: w });
    }
    const nAsy = this.walkers.reduce((n, w) => n + (w.asy ? 1 : 0), 0);
    if (this.walkers.length > want + nAsy) this.walkers.length = want + nAsy;
    if (s.flags.asylumIn !== undefined && this.asyFrom !== s.flags.asylumIn && s.t - s.flags.asylumIn < 5) { // the Asylum opened: outlaws and runaways walk in from the hills to the grove, then into the village
      this.asyFrom = s.flags.asylumIn;
      for (let i = 0; i < 8; i++) this.walkers.unshift({ x: 27 + i * 0.7, y: 4 + (i % 3) * 0.6, tx: 16.5 + (i % 3 - 1) * 0.4, ty: 21.5, sp: 0.7 + (i % 4) * 0.05, c: i % 2 ? 4 : 5, to: null, asy: 1 });
    }
    for (const w of this.walkers) {
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
      if (d < 0.1 && w.asy) { w.gone = 1; continue; } // an outlaw reaches the grove of the Asylum
      if (d < 0.1) {
        // from a quarry, woodcutter or farm a worker goes home with its yield on the shoulder
        const from = w.to, carry = from && LOADS[from.k];
        const pool = carry || Math.random() < 0.5 ? this.homes : this.works;
        if (!pool.length) continue;
        const o = pool[Math.floor(Math.random() * pool.length)];
        w.tx = o.x + 0.5; w.ty = o.y + BUILDINGS[o.k].size + 0.1; w.to = o; w.load = pool === this.homes ? carry || null : null;
        continue;
      }
      // walk in an L: first along x then y, like streets
      const step = w.sp * dt;
      if (Math.abs(dx) > 0.05) w.x += Math.sign(dx) * Math.min(step, Math.abs(dx)); else w.y += Math.sign(dy) * Math.min(step, Math.abs(dy));
      const ix = Math.floor(w.x), iy = Math.floor(w.y);
      if (inBounds(ix, iy) && m.terr[idx(ix, iy)] === T.WATER) { w.x = w.tx; w.y = w.ty; }
    }
    if (this.walkers.some(w => w.gone)) this.walkers = this.walkers.filter(w => !w.gone);
  }

  // Small figures are drawn over the baked scene, so one inside a building, or just behind one, would show
  // through its walls. Such figures are not drawn: (x, y) is hidden if its tile or a tile in front holds a building.
  occluder() { // a test: is a figure at (x, y) hidden by a building drawn over it?
    const s = this.s, key = mapVersion(s) + ':' + s.b.length;
    if (this.occKey !== key) {
      this.occKey = key; const o = this.occ = new Uint8Array(N * N);
      for (const b of s.b) {
        if (b.k === 'road' || b.k === 'forum') continue; const sz = BUILDINGS[b.k].size;
        // tall buildings also hide the row of tiles behind them (up the screen)
        const back = TALL.has(b.k) ? 1 : 0;
        for (let y = -back; y < sz; y++) for (let x = -back; x < sz; x++) if (inBounds(b.x + x, b.y + y)) o[(b.y + y) * N + b.x + x] = 1;
      }
    }
    const o = this.occ;
    return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      const at = (a, b) => inBounds(a, b) && o[b * N + a];
      return at(ix, iy) || (fx > 0.55 && at(ix + 1, iy)) || (fy > 0.55 && at(ix, iy + 1)) || (fx > 0.55 && fy > 0.55 && at(ix + 1, iy + 1)); };
  }

  // Ox carts haul the city's goods along its roads: they wander the road network, never doubling back
  // unless the road ends, and carry what the city makes: tuff blocks, timber, amphorae, sacks of grain
  drawCarts(g, dt, tt, view, night) {
    const s = this.s, key = mapVersion(s) + ':' + s.b.length;
    if (this.cartKey !== key) {
      this.cartKey = key;
      const set = new Set(); for (const b of s.b) if (b.k === 'road') set.add(b.y * N + b.x);
      this.roadSet = set; this.roadList = [...set];
      if (this.carts) this.carts = this.carts.filter(c => set.has(c.ty * N + c.tx) && set.has(c.fy * N + c.fx));
      if (this.strollers) this.strollers = this.strollers.filter(c => set.has(c.ty * N + c.tx) && set.has(c.fy * N + c.fx));
    }
    const R = this.roadSet, list = this.roadList, hid = this.occluder();
    const want = Math.min(14, Math.floor(list.length / 7)) * (night > 0.5 ? 0.3 : 1) | 0;
    this.carts = this.carts || [];
    const nbrs = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => R.has(b * N + a));
    while (this.carts.length < want) {
      const i = list[Math.floor(Math.random() * list.length)], x = i % N, y = (i / N) | 0, nb = nbrs(x, y);
      if (!nb.length) break;
      const [tx, ty] = nb[Math.floor(Math.random() * nb.length)];
      this.carts.push({ fx: x, fy: y, tx, ty, f: Math.random(), load: Math.floor(Math.random() * 4), sp: 0.45 + Math.random() * 0.2 });
    }
    if (this.carts.length > want) this.carts.length = want;
    // townsfolk stroll the streets too, each keeping to one side
    this.strollers = this.strollers || [];
    const wantS = Math.min(40, Math.floor(list.length / 2)) * (night > 0.5 ? 0.25 : 1) * (1 - 0.7 * this.plagueOn()) | 0;
    while (this.strollers.length < wantS) {
      const i = list[Math.floor(Math.random() * list.length)], x = i % N, y = (i / N) | 0, nb = nbrs(x, y);
      if (!nb.length) break;
      const [tx, ty] = nb[Math.floor(Math.random() * nb.length)];
      this.strollers.push({ fx: x, fy: y, tx, ty, f: Math.random(), side: Math.random() < 0.5 ? -0.28 : 0.28, sp: 0.3 + Math.random() * 0.25, c: Math.floor(Math.random() * 6) });
    }
    if (this.strollers.length > wantS) this.strollers.length = wantS;
    for (const w of this.strollers) {
      w.f += w.sp * dt;
      while (w.f >= 1) {
        w.f -= 1;
        let nb = nbrs(w.tx, w.ty).filter(([a, b]) => a !== w.fx || b !== w.fy);
        if (!nb.length) nb = [[w.fx, w.fy]];
        const [nx, ny] = nb[Math.floor(Math.random() * nb.length)];
        w.fx = w.tx; w.fy = w.ty; w.tx = nx; w.ty = ny;
      }
      const dx = w.tx - w.fx, dy = w.ty - w.fy; // walk on the right of the way: offset across the direction of travel
      const x = w.fx + dx * w.f + 0.5 - dy * w.side, y = w.fy + dy * w.f + 0.5 + dx * w.side;
      if (hid(x, y)) continue;
      const p = this.gp(x, y); if (p[0] < view.x0 - 20 || p[0] > view.x1 + 20 || p[1] < view.y0 - 20 || p[1] > view.y1 + 20) continue;
      person(g, p[0], p[1], w.c);
    }
    for (const c of this.carts) {
      c.f += c.sp * dt;
      while (c.f >= 1) {
        c.f -= 1;
        let nb = nbrs(c.tx, c.ty).filter(([a, b]) => a !== c.fx || b !== c.fy);
        if (!nb.length) nb = [[c.fx, c.fy]]; // a dead end: turn the oxen round
        const [nx, ny] = nb[Math.floor(Math.random() * nb.length)];
        c.fx = c.tx; c.fy = c.ty; c.tx = nx; c.ty = ny;
      }
      const x = c.fx + (c.tx - c.fx) * c.f + 0.5, y = c.fy + (c.ty - c.fy) * c.f + 0.5;
      if (hid(x + 0.3, y + 0.3)) continue; // behind a building that stands in front of the road
      const p = this.gp(x, y); if (p[0] < view.x0 - 30 || p[0] > view.x1 + 30 || p[1] < view.y0 - 30 || p[1] > view.y1 + 30) continue;
      // screen direction of travel: +1 right, -1 left; going "up" the screen we see the cart from behind
      const sdx = (c.tx - c.fx) - (c.ty - c.fy), dir = sdx >= 0 ? 1 : -1, bob = Math.abs(Math.sin(tt * 6 + c.fx)) * 0.5;
      g.save(); g.translate(p[0], p[1]); g.scale(dir * 1.5, 1.5);
      g.fillStyle = 'rgba(40,30,10,0.28)'; g.beginPath(); g.ellipse(0, 1, 11, 2.6, 0, 0, 7); g.fill();
      // the ox, ahead of the cart
      g.fillStyle = '#5e4630'; g.beginPath(); g.ellipse(6, -4 - bob, 4, 2.4, 0, 0, 7); g.fill();
      g.fillRect(3.4, -3, 1, 3); g.fillRect(7.6, -3, 1, 3);
      g.beginPath(); g.ellipse(10.2, -5 - bob, 1.6, 1.3, 0, 0, 7); g.fill();
      g.strokeStyle = '#e8dcc0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(10, -6.3 - bob); g.lineTo(9.3, -7.6 - bob); g.moveTo(10.8, -6.3 - bob); g.lineTo(11.6, -7.4 - bob); g.stroke();
      // the cart: bed, two solid wheels, and its load
      g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(2, -3.5); g.lineTo(5, -4); g.stroke();
      g.fillStyle = '#8a5a30'; g.fillRect(-7, -6, 9, 2.4);
      g.fillStyle = '#4a2e14'; g.beginPath(); g.arc(-4.5, -2.4, 2.2, 0, 7); g.arc(0.5, -2.4, 2.2, 0, 7); g.fill();
      g.fillStyle = '#9a7040'; g.beginPath(); g.arc(-4.5, -2.4, 0.7, 0, 7); g.arc(0.5, -2.4, 0.7, 0, 7); g.fill();
      if (c.load === 0) { g.fillStyle = '#b8a888'; g.fillRect(-6.5, -9.2, 3.6, 3.2); g.fillRect(-2.6, -9.2, 3.6, 3.2); g.fillStyle = '#a89878'; g.fillRect(-4.6, -11.6, 3.6, 2.6); }
      else if (c.load === 1) { g.fillStyle = '#7a4e28'; for (let i = 0; i < 3; i++) { g.fillRect(-7.5, -7.6 - i * 1.6, 10, 1.4); } g.fillStyle = '#c89a60'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(2.5, -6.9 - i * 1.6, 0.7, 0, 7); g.fill(); } }
      else if (c.load === 2) { g.fillStyle = '#b5683a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(-5 + i * 2.8, -8.6, 1.3, 2.4, 0, 0, 7); g.fill(); } }
      else { g.fillStyle = '#d8c69a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(-5 + i * 2.7, -7.6 - (i % 2) * 1.2, 1.7, 1.5, 0, 0, 7); g.fill(); } }
      // the drover walks beside his oxen
      g.restore();
      person(g, p[0] + dir * 14, p[1] + 3, (c.fx + c.fy) % 6);
    }
  }

  // The Pons Sublicius: Rome's first bridge, of timber on piles without one iron nail (King Ancus Marcius,
  // c. 642 BC), just below the Tiber island. From the Expansion it is rebuilt in stone, like the Pons Aemilius (179 BC).
  drawBridge(g, tt, night) {
    const s = this.s; if (s.age < 1 || (s.age === 1 && s.year < -642)) return;
    const m = mapOf(s), y = 31;
    if (!this.bridge || this.bridge.ver !== mapVersion(s)) {
      let x0 = -1, x1 = -1; // the run of water across row y; the bridge rests on the land at each end
      for (let x = 0; x < 20; x++) if (m.terr[idx(x, y)] === T.WATER) { if (x0 < 0) x0 = x; x1 = x; } else if (x0 >= 0) break;
      this.bridge = { ver: mapVersion(s), x0, x1 };
    }
    const { x0, x1 } = this.bridge; if (x0 < 0 || x1 - x0 > 6) return;
    const stone = s.age >= 3, L = 7, a = x0 - 0.4, b = x1 + 1.4, yc = y + 0.5, w = 0.28;
    const pt = (x, yy) => { // along the deck: lifted, straight from bank to bank (screen x does not depend on height)
      const f = (x - a) / (b - a), pa = this.gp(a, yy), pb = this.gp(b, yy);
      return [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f - L];
    };
    // piers or piles, from the deck down into the water
    if (!stone) for (let x = x0 + 0.5; x <= x1 + 0.6; x += 0.5) {
      for (const dy of stone ? [0] : [-w + 0.05, w - 0.05]) {
        const top = pt(x, yc + dy), bot = this.gp(x, yc + dy);
        if (stone) {
          g.fillStyle = '#b8a888'; g.fillRect(top[0] - 4, top[1], 8, bot[1] - top[1] + 3);
          g.fillStyle = '#9a8a6a'; g.fillRect(top[0] + 1, top[1], 3, bot[1] - top[1] + 3);
        } else { g.strokeStyle = '#4a3220'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(top[0], top[1]); g.lineTo(bot[0], bot[1] + 3); g.stroke(); }
      }
    }
    if (stone) { // the downstream face: dressed stone down to the water, pierced by round arches
      g.fillStyle = '#bcaa84'; g.beginPath();
      const steps = 12; for (let i = 0; i <= steps; i++) { const x = a + (b - a) * i / steps, p1 = pt(x, yc + w); i ? g.lineTo(...p1) : g.moveTo(...p1); }
      for (let i = steps; i >= 0; i--) { const x = a + (b - a) * i / steps, q = this.gp(x, yc + w); g.lineTo(q[0], q[1] + 3); }
      g.closePath(); g.fill();
      for (let x = x0 + 1; x <= x1 + 0.1; x += 1) {
        const top = pt(x, yc + w), q = this.gp(x, yc + w), h = q[1] + 3 - top[1] - 3, r = Math.min(9, h);
        g.fillStyle = '#3e6470'; g.beginPath(); g.moveTo(top[0] - 9, q[1] + 3); g.lineTo(top[0] - 9, q[1] + 3 - (h - r)); g.ellipse(top[0], q[1] + 3 - (h - r), 9, r, 0, Math.PI, 0); g.lineTo(top[0] + 9, q[1] + 3); g.closePath(); g.fill();
        g.strokeStyle = '#d8c8a0'; g.lineWidth = 1; g.beginPath(); g.ellipse(top[0], q[1] + 3 - (h - r), 10, r + 1, 0, Math.PI, 0); g.stroke();
      }
    }
    // the deck; cut down (Horatius Cocles, 508 BC), only stubs stand on the banks and the span floats away
    const cut = !stone && s.flags.bridgeCut > s.t, mid = (a + b) / 2;
    if (cut && this.cutT !== s.flags.bridgeCut) { this.cutT = s.flags.bridgeCut; if (s.flags.bridgeCut - s.t > 148) (this.events = this.events || []).push({ type: 'bridgeCut' }); }
    const segs = cut ? [[a, x0 + 0.3], [x1 + 0.7, b]] : [[a, b]];
    for (const [u0, u1] of segs) {
      const A = pt(u0, yc - w), B = pt(u1, yc - w), C = pt(u1, yc + w), D = pt(u0, yc + w);
      g.fillStyle = stone ? '#cdbd98' : '#8a5a33'; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.lineTo(...D); g.closePath(); g.fill();
      g.fillStyle = stone ? '#a8986f' : '#5e3c20'; g.beginPath(); g.moveTo(...D); g.lineTo(...C); g.lineTo(C[0], C[1] + 3); g.lineTo(D[0], D[1] + 3); g.closePath(); g.fill();
      if (!stone) { g.strokeStyle = 'rgba(50,30,15,0.5)'; g.lineWidth = 0.6; for (let x = u0 + 0.15; x < u1; x += 0.15) { const p1 = pt(x, yc - w), p2 = pt(x, yc + w); g.beginPath(); g.moveTo(...p1); g.lineTo(...p2); g.stroke(); } }
    }
    if (cut) { // timbers adrift downstream
      const k = clamp(1 - (s.flags.bridgeCut - s.t) / 150, 0, 1);
      for (let i = 0; i < 4; i++) { const q = this.gp(mid - 0.4 + i * 0.3, yc + 0.6 + k * 4 + i * 0.4); g.save(); g.translate(q[0], q[1] - 1); g.rotate(0.3 + i * 0.7 + Math.sin(tt + i) * 0.1); g.fillStyle = '#6a4426'; g.fillRect(-7, -1.2, 14, 2.4); g.restore(); }
    }
    // folk crossing, and a cart now and then
    if (night < 0.6 && !cut) for (let i = 0; i < 3; i++) {
      const f = ((tt * 0.05 + i * 0.37) % 1), dir = i % 2 ? 1 : -1, x = dir > 0 ? a + f * (b - a) : b - f * (b - a), p = pt(x, yc + (i - 1) * 0.12);
      person(g, p[0], p[1] + 1, i + 2);
    }
    // railings
    g.strokeStyle = stone ? '#e0d2b0' : '#6a4426'; g.lineWidth = 1.2;
    for (const [u0, u1] of segs) for (const yy of [yc - w, yc + w]) { const p1 = pt(u0, yy), p2 = pt(u1, yy); g.beginPath(); g.moveTo(p1[0], p1[1] - 3); g.lineTo(p2[0], p2[1] - 3); g.stroke();
      for (let x = u0; x <= u1 + 0.01; x += 0.5) { const q = pt(x, yy); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 3); g.stroke(); } }
  }

  // A siege: the enemy column comes down from the north to the nearest stretch of wall, fights there under
  // a rain of arrows, then falls back if the walls held; if they did not, it pours in to the Forum and leaves with loot.
  drawSiege(g, dt, tt) {
    const s = this.s, F = s.flags && s.flags.siege;
    if (!F || s.t - F.from > 30) { this.siege = null; return; }
    if (!this.siege || this.siege.from !== F.from) {
      const sab = F.by === 'tarpeia'; // the Sabines come down from the Quirinal onto the Capitol, which Tarpeia opened
      const src = sab ? { x: 21, y: 4 } : { x: 30, y: 1 }; let tgt = sab ? { x: 17.5, y: 21 } : null, d = 1e9;
      if (!sab) for (const b of s.b) if (b.k === 'wall') { const e = Math.hypot(b.x - src.x, b.y - src.y); if (e < d) { d = e; tgt = { x: b.x + 0.5, y: b.y + 0.5 }; } }
      const core = s.b.find(b => b.k === 'forum') || s.b.find(b => BUILDINGS[b.k].house) || { x: 21, y: 28 };
      if (!tgt) tgt = { x: core.x + 0.5, y: core.y + 0.5 };
      // where raiders can be seen once inside: open ground and streets near the heart of the city
      const hid = this.occluder(), spots = [];
      for (let r = 0; r < 7 && spots.length < 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || spots.length >= 16) continue;
        const x = core.x + 1 + dx + 0.5, y = core.y + 1 + dy + 0.5;
        if (inBounds(x | 0, y | 0) && !hid(x, y) && mapOf(s).terr[idx(x | 0, y | 0)] !== T.WATER) spots.push({ x, y });
      }
      this.siege = { from: F.from, src, tgt, core: { x: core.x + 1, y: core.y + 1 }, spots, gaul: F.by === 'gauls', punic: F.by === 'adportas', held: F.held, t: 0 };
      if (s.t - F.from < 3) (this.events = this.events || []).push({ type: 'siege', sab, held: F.held, gaul: F.by === 'gauls', punic: F.by === 'adportas', volsci: F.by === 'coriolanus', open: !s.b.some(b => b.k === 'wall') });
    }
    const S0 = this.siege; S0.t += dt;
    const el = S0.t, n = 16, dx = S0.tgt.x - S0.src.x, dy = S0.tgt.y - S0.src.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    // where the head of the column stands: marching in (0–9 s), at the wall (9–17 s), then away or through
    let head, phase;
    if (el < 9) { head = len * el / 9 - 1.2; phase = 'march'; }
    else if (el < 17) { head = len - 1.2 + Math.sin(el * 3) * 0.15; phase = 'fight'; if (!S0.clash) { S0.clash = true; (this.events = this.events || []).push({ type: 'clash' }); } }
    else if (S0.held) { head = len - 1.2 - (el - 17) * 2.2; phase = 'flee'; }
    else { head = len - 1.2 + (el - 17) * 1.3; phase = 'sack'; }
    if (S0.gaul && el > 6 && el < 24) { // Juno's sacred geese on the Capitol, honking and flapping: they woke Manlius (Livy 5.47)
      const al = clamp(Math.min(el - 6, 24 - el) / 1.5, 0, 1); g.globalAlpha = al;
      if (!S0.honked) { S0.honked = true; (this.events = this.events || []).push({ type: 'geese' }); }
      for (let k = 0; k < 5; k++) {
        const gx = 16.9 + Math.cos(k * 2.4) * 0.6 + Math.sin(tt * 1.7 + k) * 0.12, gy = 23.4 + Math.sin(k * 2.4) * 0.35;
        const p0 = this.gp(gx, gy), fl = Math.sin(tt * 18 + k * 1.3), dir = k % 2 ? 1 : -1;
        g.save(); g.translate(p0[0], p0[1]); g.scale(1.5, 1.5); const p = [0, 0];
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(p[0], p[1], 3.2, 1.2, 0, 0, 7); g.fill();
        g.fillStyle = '#f4f0e6'; g.beginPath(); g.ellipse(p[0], p[1] - 3, 3.2, 2, 0, 0, 7); g.fill(); // body
        g.strokeStyle = '#f4f0e6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p[0] + dir * 2, p[1] - 3.5); g.lineTo(p[0] + dir * 3, p[1] - 7.5); g.stroke(); // neck up, honking
        g.fillStyle = '#e8902a'; g.beginPath(); g.moveTo(p[0] + dir * 3, p[1] - 8); g.lineTo(p[0] + dir * 5, p[1] - 7.6 + fl * 0.5); g.lineTo(p[0] + dir * 3, p[1] - 7); g.fill(); // beak, open and shut
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(p[0] - 1, p[1] - 4); g.lineTo(p[0] - dir * 1.5, p[1] - 7 - fl * 2.5); g.lineTo(p[0] + 1.5, p[1] - 4); g.fill(); // a beating wing
        g.restore();
      }
      g.globalAlpha = 1;
    }
    const fade = clamp((30 - el) / 3, 0, 1); g.globalAlpha = fade;
    const sh = S0.gaul ? ['#3d6a8a', '#5a7a3a', '#8a6a3a'] : S0.punic ? ['#6a3a7a', '#e8dcc0', '#2a1a12'] : ['#2a1a12', '#b8602a', '#c8902a'];
    for (let k = 0; k < n; k++) {
      const row = Math.floor(k / 3), col = (k % 3) - 1, back = row * 0.55 + (phase === 'flee' ? -row * 0.2 : 0);
      let along = head - back, side = col * 0.35 + Math.sin(k * 7.1) * 0.08;
      if (phase === 'sack') { // past the wall, spreading toward the Forum
        const f = clamp((el - 17) / 6, 0, 1), sp = S0.spots[k % Math.max(1, S0.spots.length)] || S0.core;
        const x = S0.tgt.x + (sp.x - S0.tgt.x) * f + Math.sin(tt * 2 + k) * 0.08, y = S0.tgt.y + (sp.y - S0.tgt.y) * f;
        this.warrior(g, x, y, sh[k % 3], S0.gaul, tt, k, (sp.x - S0.tgt.x) - (sp.y - S0.tgt.y) >= 0 ? 1 : -1); continue;
      }
      if (along < 0) continue;
      const x = S0.src.x + ux * along - uy * side, y = S0.src.y + uy * along + ux * side;
      if (S0.punic && k === 1) { if (!this.occluder()(x, y)) { const p = this.gp(x, y); elephantGlyph(g, p[0], p[1], ((ux - uy) >= 0 ? 1 : -1) * (phase === 'flee' ? -1 : 1), tt); } continue; } // Hannibal's elephant at the head of the column
      this.warrior(g, x, y, sh[k % 3], S0.gaul, tt, k, phase === 'flee' ? -1 : 1, ux - uy);
    }
    if (phase === 'fight') { // arrows from the walls, sparks where bronze meets bronze
      const w = this.gp(S0.tgt.x, S0.tgt.y);
      for (let i = 0; i < 8; i++) {
        const f = (tt * 0.9 + i * 0.13) % 1, tx = S0.tgt.x - ux * (1.5 + (i % 4) * 0.5), ty = S0.tgt.y - uy * (1.5 + (i % 4) * 0.5) + (i % 3 - 1) * 0.4, e = this.gp(tx, ty);
        const x = w[0] + (e[0] - w[0]) * f, y = w[1] - 22 + (e[1] - w[1] + 22) * f - Math.sin(f * Math.PI) * 26;
        g.strokeStyle = '#3a2a1a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (e[0] - w[0]) * 0.03, y - 3); g.stroke();
      }
      const c = this.gp(S0.tgt.x - ux * 1.1, S0.tgt.y - uy * 1.1);
      for (let i = 0; i < 5; i++) if (Math.random() < 0.4) { g.fillStyle = '#ffe9a0'; g.fillRect(c[0] + (Math.random() - 0.5) * 22, c[1] - 6 - Math.random() * 10, 1.6, 1.6); }
    }
    if (phase === 'sack' && Math.random() < 0.3) { const c = this.gp(S0.core.x + (Math.random() - 0.5) * 3, S0.core.y + (Math.random() - 0.5) * 3); this.smoke.push({ x: c[0], y: c[1] - 10, a: 0.5, r: 4, vx: 6, col: '70,60,55' }); }
    g.globalAlpha = 1;
  }
  warrior(g, x, y, col, gaul, tt, k, facing, sd = 1) {
    if (this.occluder()(x, y)) return;
    const p = this.gp(x, y), dir = (sd >= 0 ? 1 : -1) * facing, step = Math.sin(tt * 9 + k) * 0.7;
    person(g, p[0], p[1] + step * 0.2, gaul ? 3 : 0);
    g.fillStyle = col; // the shield: long and oval for a Gaul, round for an Etruscan hoplite
    if (gaul) { g.beginPath(); g.ellipse(p[0] + dir * 2, p[1] - 4, 1.6, 3.4, 0, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(p[0] + dir * 2, p[1] - 4, 2.4, 0, 7); g.fill(); g.fillStyle = '#c8a040'; g.beginPath(); g.arc(p[0], p[1] - 9.4, 1.5, Math.PI, 0); g.fill(); }
    g.strokeStyle = '#5a4630'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(p[0] - dir, p[1] - 1); g.lineTo(p[0] + dir * 4, p[1] - 13); g.stroke();
  }

  // The Horatii and the Curiatii (Livy 1.25): three Romans in red against three Albans in blue on open ground. Two Horatii fall;
  // the third runs, the three wounded Curiatii follow strung out at the pace of their wounds, and he turns and kills each as he comes.
  // Paid off instead of fought, the champions only face each other and go home.
  // Caesar's funeral (March 44 BC): the crowd heaps the benches and the magistrates' chairs into a pyre in the Forum and burns him there, where the temple of the Deified Julius will stand (Suetonius, Caesar 84).
  drawPyre(g, tt) {
    const s = this.s, F = s.flags.pyre; if (!F || s.t - F.from > 45 || s.age < 3 || s.age > 4) return; // (read at the march, it burns as the Empire opens)
    const f = s.b.find(b => b.k === 'forum'); if (!f && !F.campus) return;
    if (!F.at && F.campus) { const m = mapOf(s), c0 = this.campusSpot() || { x: 16, y: 17 }, cand = []; // Augustus burned on the Campus Martius (AD 14)
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const cx = c0.x + dx, cy = c0.y + dy; if (inBounds(cx, cy) && (dx || dy) && this.markClear(cx, cy) && m.terr[idx(cx, cy)] !== T.WATER) cand.push([Math.hypot(dx - 1.5, dy - 1.5), cx, cy]); }
      cand.sort((a, b) => a[0] - b[0]); F.at = cand.length ? [cand[0][1], cand[0][2]] : [c0.x + 2, c0.y + 1]; }
    if (!F.at) { const fs = BUILDINGS.forum.size || 2, m = mapOf(s), cand = [];
      for (let dy = -1; dy <= fs; dy++) for (let dx = -1; dx <= fs; dx++) if (dx < 0 || dy < 0 || dx >= fs || dy >= fs) cand.push([f.x + dx, f.y + dy]);
      cand.sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]));
      const free = cand.filter(([cx, cy]) => inBounds(cx, cy) && !buildingAt(s, cx, cy) && m.terr[idx(cx, cy)] !== T.WATER);
      F.at = free[2] || free[0] || [f.x + fs, f.y + fs]; }
    if (!F.told) { F.told = true; (this.events = this.events || []).push({ type: F.campus ? 'pyreAug' : 'pyre' }); }
    const x = F.at[0] + 0.5, y = F.at[1] + 0.5, el = s.t - F.from, k = clamp(Math.min(el / 3, (45 - el) / 6), 0, 1), hid = this.occluder();
    this.pyreAt = [x, y];
    const ring = [];
    for (let i = 0; i < 18; i++) { const a = i * 0.349 + 0.2, r = 1.05 + (i % 3) * 0.18; ring.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, i]); }
    const draw = ([px, py, i]) => { if (hid(px, py) || buildingAt(s, Math.floor(px), Math.floor(py))) return; const q = this.gp(px, py); g.save(); g.translate(q[0], q[1] - (i % 4 === 0 ? Math.abs(Math.sin(tt * 5 + i)) * 1.2 : 0)); g.scale(1.25, 1.25); person(g, 0, 0, i + 3); g.restore(); };
    g.save(); g.globalAlpha = clamp((45 - el) / 4, 0, 1);
    ring.filter(r => r[0] + r[1] < x + y).forEach(draw); // those behind the pyre
    if (!hid(x, y)) { const p = this.gp(x, y);
      g.save(); g.translate(p[0], p[1]);
      g.fillStyle = 'rgba(40,30,15,0.35)'; g.beginPath(); g.ellipse(0, 1, 13, 4, 0, 0, 7); g.fill();
      for (let l = 0; l < 4; l++) { g.fillStyle = l % 2 ? '#6a4a2a' : '#8a6038'; g.fillRect(-10 + l, -3 - l * 3, 20 - l * 2, 3); } // benches and chairs, heaped
      g.fillStyle = '#efe6d2'; g.fillRect(-6, -16, 12, 3); g.fillStyle = '#7a2a5a'; g.fillRect(-6, -16, 12, 0.9); // the body in its purple-bordered robe
      if (F.eagle && el > 5 && el < 34) { const u = (el - 5) / 29, ey = -24 - u * 150, ex = Math.sin(u * 7) * 10 + u * 20, fl = Math.sin(tt * 10) * 4; // the eagle let loose from the pyre to carry his spirit to the gods (Cassius Dio 56.42)
        g.save(); g.translate(ex, ey); g.globalAlpha = clamp(Math.min(u * 8, (1 - u) * 6), 0, 1); g.fillStyle = '#3a2a1a';
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -2 - fl, -12, -1 - fl * 1.4); g.quadraticCurveTo(-6, 1, 0, 2); g.quadraticCurveTo(6, 1, 12, -1 - fl * 1.4); g.quadraticCurveTo(6, -2 - fl, 0, 0); g.fill();
        g.fillRect(-1, -1, 2, 5); g.fillStyle = '#e8d8b0'; g.beginPath(); g.arc(0, -1.6, 1.3, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 9; i++) { const ox = ((i * 37) % 19 - 9), ph = tt * 9 + i * 1.7, h = (18 + 10 * Math.sin(ph) + (i % 3) * 6) * k, yy = -10 - (i % 3) * 2;
        const fg = g.createLinearGradient(0, yy, 0, yy - h); fg.addColorStop(0, 'rgba(255,240,180,0.95)'); fg.addColorStop(0.5, 'rgba(255,150,40,0.9)'); fg.addColorStop(1, 'rgba(200,50,20,0.1)'); g.fillStyle = fg;
        const tx = ox + Math.sin(ph * 1.3) * 3; g.beginPath(); g.moveTo(ox - 4, yy); g.bezierCurveTo(ox - 7, yy - h * 0.35, ox - 2, yy - h * 0.7, tx, yy - h); g.bezierCurveTo(ox + 3, yy - h * 0.65, ox + 7, yy - h * 0.3, ox + 4, yy); g.fill(); }
      for (let i = 0; i < 7; i++) { const life = (tt * 0.25 + i / 7) % 1; g.fillStyle = `rgba(80,70,64,${0.35 * (1 - life) * k})`; g.beginPath(); g.arc(Math.sin(i + tt) * 4 + life * 26, -32 - life * 80, 5 + life * 14, 0, 7); g.fill(); } // the smoke leans on the wind
      g.restore(); }
    ring.filter(r => r[0] + r[1] >= x + y).forEach(draw); // and those in front
    g.restore();
  }
  // Coriolanus (491 BC): his mother Veturia, his wife Volumnia and the matrons of Rome walk out to the Volscian camp, veiled, and come back with Rome spared (Livy 2.40).
  drawSejanus(g, tt) { // 18 October AD 31: the crowd drags the fallen prefect's bronze statue from the Forum to the Tiber (Cassius Dio 58.11)
    const s = this.s, F = s.flags.sejanus; if (!F || s.t - F.from > 34 || s.age !== 4) return;
    const f = s.b.find(b => b.k === 'forum'), A = f ? [f.x + 1, f.y + 1] : [21, 28], el = s.t - F.from;
    if (!F.to) { // the nearest bank of the river, west or north of the Forum
      const m = mapOf(s); let best = null;
      for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { if (m.terr[idx(x, y)] === T.WATER || buildingAt(s, x, y)) continue; let wet = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.terr[idx(x + dx, y + dy)] === T.WATER) wet = true; if (!wet) continue; const d = Math.hypot(x - A[0], y - A[1]); if (d > 5 && (!best || d < best[0])) best = [d, x + 0.5, y + 0.5]; }
      F.to = best ? [best[1], best[2]] : [A[0] - 8, A[1] - 6];
    }
    const B = F.to; if (!F.told) { F.told = true; (this.events = this.events || []).push({ type: 'sejanus' }); }
    this.sejMid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const go = clamp(el / 20, 0, 1), fade = clamp(Math.min(el, 34 - el) / 2, 0, 1), hid = this.occluder(), dir = B[0] >= A[0] ? 1 : -1;
    const ux = (B[0] - A[0]), uy = (B[1] - A[1]), L = Math.hypot(ux, uy) || 1, at = (t) => [A[0] + ux * t, A[1] + uy * t];
    g.save(); g.globalAlpha = fade;
    const sT = clamp(go - 0.9 / L, 0, 1), sp = at(sT), sunk = clamp((el - 21) / 2.5, 0, 1); // the statue, a few steps behind the haulers; at the bank it tips in
    if (!hid(sp[0], sp[1]) && sunk < 1) { const q = this.gp(sp[0], sp[1]); g.save(); g.translate(q[0], q[1] + sunk * 4); g.globalAlpha = fade * (1 - sunk); g.scale(2.2 * dir, 2.2);
      g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.ellipse(0, 0.4, 4.5, 1.1, 0, 0, 7); g.fill();
      g.fillStyle = '#7a5a2a'; g.fillRect(-4, -1.6, 6.5, 1.6); g.fillStyle = '#a07a3a'; g.fillRect(-4, -1.6, 6.5, 0.5); // the bronze body, face up
      g.beginPath(); g.arc(3.4, -0.9, 1.1, 0, 7); g.fillStyle = '#8a6a30'; g.fill(); // its head
      g.fillStyle = '#6a4a22'; g.fillRect(-5.2, -2.2, 1.4, 2.2); g.fillStyle = '#b08a44'; g.fillRect(-1.5, -2.6, 1, 1.2); g.fillRect(0.5, -2.6, 1, 1.2); g.restore(); } // (its arms raised in the orator's salute, now to the sky)
    if (sunk > 0 && sunk < 1) { const q = this.gp(B[0] + 0.5 * Math.sign(ux || 1) * 0.6, B[1]); g.strokeStyle = `rgba(230,240,250,${0.8 * (1 - sunk)})`; g.lineWidth = 1; for (let r = 0; r < 3; r++) { g.beginPath(); g.ellipse(q[0], q[1], 3 + r * 3 + sunk * 6, (3 + r * 3 + sunk * 6) * 0.45, 0, 0, 7); g.stroke(); } }
    if (go < 1 && sunk === 0) { const h = at(clamp(go, 0, 1)), q0 = this.gp(sp[0], sp[1]), q1 = this.gp(h[0], h[1]); g.strokeStyle = '#6a5034'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(q0[0] + 4 * dir, q0[1] - 1.5); g.lineTo(q1[0], q1[1] - 3); g.stroke(); } // the rope
    const tunic = ['#a8937a', '#8a6a4a', '#c8b898', '#6a5a4a', '#9a4a3a'];
    for (let k = 0; k < 11; k++) {
      const lag = k * 0.18 / L, side = ((k % 3) - 1) * 0.35, t = clamp(go - lag, 0, 1) + (el > 21 ? (el - 21) * 0.03 * (k % 2 ? 1 : -1) : 0), xy = at(clamp(t, 0, 1)), x = xy[0] + side * 0.7, y = xy[1] - side * 0.7;
      if (hid(x, y)) continue;
      const p = this.gp(x, y), walking = go > 0 && go < 1;
      g.save(); g.translate(p[0], p[1] - (walking ? Math.abs(Math.sin(tt * 7 + k)) * 0.7 : 0)); g.scale(1.3 * dir, 1.3);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0.4, 0, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = tunic[k % 5]; g.fillRect(-1.3, -5.2, 2.6, 4.2); g.fillStyle = '#3a2a1a'; g.fillRect(-1.1, -1, 0.8, 1); g.fillRect(0.3, -1, 0.8, 1);
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0.2, -6.2, 1.05, 0, 7); g.fill();
      if (k % 3 === 0) { g.strokeStyle = '#d9a37a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0.8, -4.6); g.lineTo(2.2, -7.4 - Math.sin(tt * 8 + k)); g.stroke(); } // fists in the air
      g.restore();
    }
    g.restore();
  }
  drawMatrons(g, tt) {
    const s = this.s, F = s.flags.matres; if (!F || s.t - F.from > 40 || s.age !== 2) return;
    const f = s.b.find(b => b.k === 'forum'), A = f ? [f.x + 1, f.y + 1] : [21, 28], el = s.t - F.from;
    if (!F.to) { // out to open country: the first free meadow along the roads south and east, 8 to 14 tiles off
      const m = mapOf(s), ok = (x, y) => inBounds(x, y) && !buildingAt(s, x, y) && m.terr[idx(x, y)] !== T.WATER && m.terr[idx(x, y)] !== T.MARSH && m.terr[idx(x, y)] !== T.FOREST;
      F.to = [Math.min(44, A[0] + 10), Math.min(44, A[1] + 10)];
      search: for (let d = 8; d <= 14; d++) for (const [dx, dy] of [[1, 1], [1, 0], [0, 1], [1, -1], [-1, 1]]) { const x = A[0] + dx * d, y = A[1] + dy * d;
        if (ok(x, y) && ok(x - dx, y - dy) && ok(x + 1, y) && ok(x, y + 1)) { F.to = [x + 0.5, y + 0.5]; break search; } }
    }
    const B = F.to;
    if (!F.told) { F.told = true; (this.events = this.events || []).push({ type: 'matres' }); }
    this.matresMid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const go = clamp(el / 13, 0, 1), back = clamp((el - 26) / 12, 0, 1), f0 = go - back, fade = clamp(Math.min(el, 40 - el) / 2, 0, 1), hid = this.occluder();
    const dress = ['#2a2a3a', '#5a3a5a', '#8a3a2a', '#e8dcc0', '#3a4a6a', '#6a5a3a']; // the first two in mourning dark: mother and wife
    g.save(); g.globalAlpha = fade;
    for (let k = 0; k < 14; k++) {
      const lag = Math.floor(k / 2) * 0.03, side = ((k % 2) - 0.5) * 0.3;
      const t = clamp(f0 + (back > 0 ? lag : -lag), 0, 1), x = A[0] + (B[0] - A[0]) * t + side, y = A[1] + (B[1] - A[1]) * t - side;
      if (hid(x, y)) continue;
      const p = this.gp(x, y), walking = (go > 0 && go < 1) || (back > 0 && back < 1), dir = back > 0 ? -1 : 1;
      g.save(); g.translate(p[0], p[1] - (walking ? Math.abs(Math.sin(tt * 6 + k)) * 0.6 : 0)); g.scale(1.35 * dir, 1.35);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0.4, 0, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = dress[k < 2 ? k : 2 + (k % 4)]; g.beginPath(); g.moveTo(-1.7, 0); g.lineTo(-1.1, -5.4); g.lineTo(1.1, -5.4); g.lineTo(1.7, 0); g.fill();
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0.2, -6.4, 1.1, 0, 7); g.fill();
      g.fillStyle = k < 2 ? '#1a1a24' : '#efe6d2'; g.beginPath(); g.arc(-0.2, -6.7, 1.35, Math.PI * 0.95, Math.PI * 2.1); g.lineTo(-1.5, -4.6); g.fill(); // the palla drawn over the head
      g.restore();
    }
    g.restore();
  }
  // Cincinnatus at his plough (458 BC): the dictator gives up his power after sixteen days and goes home to plough his four acres.
  // 21 April 753 BC, the Parilia: Romulus yokes a white bull (outside) and a white cow (inside) to a bronze ploughshare
  // and cuts the sacred furrow round the Palatine, lifting the plough where the gates will be (Plutarch, Romulus 11);
  // then the twelve vultures of his augury wheel over the hill (Livy 1.7)
  drawFurrow(g, tt) {
    const s = this.s, F = s.flags && s.flags.furrow; if (!F || this.replay) return;
    const e = F.wall !== undefined ? tt - F.wall : s.t - F.from; if (e < 0 || e > (F.dur || 24) + 16) return; // (on the Tour the city's clock stands still: the furrow keeps the wall clock)
    const P0 = HILLS.find(h => h.id === 'palatine'), D = F.dur || 24, p = clamp(e / D, 0, 1), a0 = Math.PI * 0.6, END = D + 16;
    const at = a => { const r = 3.3 + Math.sin(a * 3) * 0.25; return this.gp(P0.x + Math.cos(a) * r, P0.y + Math.sin(a) * r * 0.9); };
    const fade = e > END - 8 ? 1 - (e - END + 8) / 8 : 1, n = Math.ceil(72 * p);
    // the fresh furrow: dark turned earth, with a pale lip of clods; lifted at the three gates
    g.save(); g.lineCap = 'round'; g.globalAlpha = fade;
    for (const [w, col] of [[5.5, 'rgba(58,36,18,0.9)'], [1.4, 'rgba(200,170,120,0.8)']]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let pen = false;
      for (let i = 0; i <= n; i++) { const a = a0 + (i / 72) * Math.PI * 2, gate = [18, 42, 62].some(k => Math.abs(i - k) < 1.5); const q = at(a); if (gate) { pen = false; continue; } if (pen) g.lineTo(q[0], q[1]); else { g.moveTo(q[0], q[1]); pen = true; } }
      g.stroke();
    }
    g.restore();
    // the onlookers: shepherds of the Palatine, gathered by the start
    const st = at(a0 - 0.35);
    for (let i = 0; i < 9; i++) { const px = st[0] + (hash2(i, 3, 81) - 0.3) * 46, py = st[1] + 10 + hash2(i, 4, 81) * 18; g.globalAlpha = fade; person(g, px, py, i % 5 === 0 ? 5 : i); }
    g.globalAlpha = 1;
    if (p < 1) { // the team, the plough and the founder
      const a = a0 + p * Math.PI * 2, q = at(a), q2 = at(a + 0.08), dir = Math.sign(q2[0] - q[0]) || 1, bob = Math.sin(tt * 6) * 0.6;
      const ox = (x, y, col) => { g.save(); g.translate(x, y); g.scale(0.55, 0.55); g.translate(-x, -y); /* an ox stands little taller than its driver */ g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(x + 1, y + 1, 6, 2, 0, 0, 7); g.fill(); g.fillStyle = '#5a4a3a'; for (const lx of [-3.5, -1.5, 2, 4]) g.fillRect(x + lx * dir, y - 2, 1, 3 + (lx > 0 ? bob : -bob) * 0.5); g.fillStyle = col; g.beginPath(); g.ellipse(x, y - 4, 5.5, 2.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 5.5 * dir, y - 5, 2.2, 1.8, 0, 0, 7); g.fill(); g.strokeStyle = '#d8cfb8'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + 5 * dir, y - 6.5); g.quadraticCurveTo(x + 6 * dir, y - 9, x + 8 * dir, y - 8.5); g.stroke(); g.restore(); };
      const ahead = at(a + 0.14);
      ox(ahead[0] - 1.5, ahead[1] - 1.5, '#f4efe4'); ox(ahead[0] + 1.5, ahead[1] + 2, '#ebe3d2'); // the bull outside, the cow within
      g.strokeStyle = '#6a4a28'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ahead[0], ahead[1] - 4); g.lineTo(q[0], q[1] - 2); g.stroke(); // the pole
      g.strokeStyle = '#b08040'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - 4 * dir, q[1] - 5); g.stroke(); // the share and the stilt
      const r = at(a - 0.06); person(g, r[0], r[1], 5); g.fillStyle = '#7a1f19'; g.fillRect(r[0] - 1.2, r[1] - 3.5, 2.4, 0.8); // Romulus, his toga girt in the Gabine manner
      g.strokeStyle = '#d8b860'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(r[0] + 1.5, r[1] - 2.5); g.lineTo(r[0] + 1.5, r[1] - 7); g.arc(r[0] + 2.3, r[1] - 7, 0.8, Math.PI, 0); g.stroke(); // the lituus
    }
    if (e > D - 2 && e < END) { // the twelve vultures wheel over the hill
      const c = this.gp(P0.x, P0.y), k = clamp((e - D + 2) / 3, 0, 1) * (e > END - 4 ? (END - e) / 4 : 1);
      for (let i = 0; i < 12; i++) {
        const ang = tt * 0.35 + i / 12 * Math.PI * 2 + Math.sin(i * 7) * 0.2, R = 46 + (i % 3) * 14;
        const x = c[0] + Math.cos(ang) * R, y = c[1] - 70 - (i % 4) * 8 + Math.sin(ang) * R * 0.45, flap = Math.sin(tt * 3 + i) * 0.5;
        g.globalAlpha = 0.18 * k; g.fillStyle = '#20180f'; g.beginPath(); g.ellipse(c[0] + Math.cos(ang) * R, c[1] + Math.sin(ang) * R * 0.45, 5, 1.6, 0, 0, 7); g.fill();
        g.globalAlpha = 0.9 * k; g.fillStyle = '#231a12'; g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
        g.beginPath(); g.moveTo(-9, -flap * 3); g.quadraticCurveTo(-4, -2.5, 0, 0); g.quadraticCurveTo(4, -2.5, 9, -flap * 3); g.quadraticCurveTo(4, 0, 0, 2); g.quadraticCurveTo(-4, 0, -9, -flap * 3); g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
      if (!this.furrowCried && e > D) { this.furrowCried = true; (this.events = this.events || []).push({ type: 'vultures' }); }
    } else if (e < D) this.furrowCried = false;
  }

  // The Parilia (21 April), the shepherds' feast on Rome's birthday: on spring evenings in the first ages, bonfires of straw
  // on the Palatine, and the young leap through the flames three times to be cleansed (Ovid, Fasti 4.721–862)
  parSpots() {
    const s = this.s, key = mapVersion(s) + ':' + s.b.length; // (a hut raised on the spot puts the fire elsewhere)
    if (this.parKey === key) return this.parS;
    const out = [], m = mapOf(s);
    for (const [dx, dy] of [[-2, 2], [2, 2.5], [0.5, -2.5], [-3, -0.5], [3, 0], [-1, 3.5]]) { const x = Math.round(21 + dx), y = Math.round(28 + dy); if (out.length < 3 && inBounds(x, y) && !buildingAt(s, x, y) && m.terr[idx(x, y)] !== T.WATER && !(s.roads && s.roads[idx(x, y)])) out.push([x + 0.5, y + 0.5]); }
    this.parKey = key; this.parS = out; return out;
  }
  // 715 BC, the inauguration of Numa (Livy 1.18): on the citadel the augur, head veiled, the lituus in his left hand, lays his
  // right on the head of Numa seated on a stone facing south, and asks Jupiter for clear signs; birds cross from the left, and
  // Numa is declared king. Shepherds and senators watch from below.
  drawInaug(g, tt) {
    const s = this.s, F = s.flags && s.flags.inaug; if (!F || this.replay) return;
    const e = s.t - F.from; if (e < 0 || e > 26) return;
    if (this.inaugKey !== F.from) { this.inaugKey = F.from; this.inaugAt = null; const m = mapOf(s); let best = 1e9;
      const clear5 = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (buildingAt(s, x + dx, y + dy)) return false; return true; };
      for (const wide of [true, false]) { if (this.inaugAt) break; for (let y = 18; y <= 26; y++) for (let x = 12; x <= 21; x++) { if (!inBounds(x, y) || !(wide ? clear5(x, y) : this.markClear(x, y)) || m.terr[idx(x, y)] === T.WATER || m.terr[idx(x, y)] === T.MARSH || Math.hypot(x - 16, y - 21) < 1.5 || Math.hypot(x - 17, y - 23) < 1.5) continue; const d = Math.hypot(x + 0.5 - 15.4, y + 0.5 - 22.8) - tileElev(m, x, y) * 0.3; /* (the summit holds the Asylum's grove and the spoils' oak, marks of Romulus' choices: the western brow) */ if (d < best) { best = d; this.inaugAt = [x + 0.5, y + 0.5]; } } } }
    if (!this.inaugAt) return;
    const [cx, cy] = this.inaugAt, hid = this.occluder(), fade = Math.min(1, e / 1.5, (26 - e) / 2.5); g.globalAlpha = fade;
    // the onlookers, in an arc below
    for (let i = 0; i < 10; i++) { const a = 0.3 + i / 9 * 2.5, x = cx + Math.cos(a) * 0.95, y = cy + Math.sin(a) * 0.75 + 0.25; if (hid(x, y)) continue; const q = this.gp(x, y); person(g, q[0], q[1], i % 3 ? i % 6 : 5); }
    const P = this.gp(cx, cy), A = this.gp(cx - 0.35, cy - 0.1);
    // Numa on his stone
    g.fillStyle = 'rgba(40,30,15,0.3)'; g.beginPath(); g.ellipse(P[0], P[1] + 0.5, 4, 1.4, 0, 0, 7); g.fill();
    g.fillStyle = '#a8a090'; g.fillRect(P[0] - 2.6, P[1] - 2.6, 5.2, 3); g.fillStyle = '#8a8272'; g.fillRect(P[0] - 2.6, P[1] - 0.6, 5.2, 1);
    g.fillStyle = '#ece6d8'; g.fillRect(P[0] - 1.8, P[1] - 7.4, 3.6, 4.8); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(P[0], P[1] - 8.6, 1.4, 0, 7); g.fill(); g.fillStyle = '#d8d0c0'; g.fillRect(P[0] - 1.2, P[1] - 7.8, 2.4, 2.2); // the old man's beard, white
    // the augur, veiled, his right hand on Numa's head, the lituus raised toward the quarters of the sky
    const raise = Math.min(1, e / 3), sweep = e > 3 && e < 9 ? Math.sin((e - 3) * 0.9) * 0.9 : 0;
    g.fillStyle = '#f2ede0'; g.fillRect(A[0] - 2, A[1] - 9.5, 4, 9.5); g.fillStyle = '#7a2a6a'; g.fillRect(A[0] - 2, A[1] - 3, 4, 0.8); g.fillStyle = '#f2ede0'; g.beginPath(); g.arc(A[0], A[1] - 10.8, 1.9, Math.PI, 0); g.fill(); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(A[0] + 0.5, A[1] - 10.4, 1.1, 0, 7); g.fill();
    g.strokeStyle = '#d9a37a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(A[0] + 1.6, A[1] - 8); g.lineTo(P[0] - 0.4, P[1] - 10); g.stroke(); // the hand laid on his head
    const la = -1.9 - raise * 0.5 + sweep, lx = A[0] - 1.6, ly = A[1] - 7.5, tx = lx + Math.cos(la) * 7, ty = ly + Math.sin(la) * 7;
    g.strokeStyle = '#8a6a30'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(lx, ly); g.lineTo(tx, ty); g.arc(tx + 1.2, ty, 1.2, Math.PI, Math.PI * 2.6); g.stroke(); // the lituus, curled at its head
    // the signs: birds from the left, high and then over the hill
    if (e > 7) for (let i = 0; i < 5; i++) { const f = (e - 7 - i * 0.35) / 7; if (f < 0 || f > 1) continue; const bx = P[0] - 80 + f * 160 + i * 5, by = P[1] - 34 + Math.sin(f * 3 + i) * 6 - i * 3, w = Math.sin(tt * 9 + i) * 2.4;
      g.strokeStyle = '#2a2420'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx - 5, by - w); g.quadraticCurveTo(bx - 2, by - 2, bx, by); g.quadraticCurveTo(bx + 2, by - 2, bx + 5, by - w); g.stroke(); }
    if (e > 9 && !this.inaugCried) { this.inaugCried = true; (this.events = this.events || []).push({ type: 'inaug' }); }
    if (e < 9) this.inaugCried = false;
    g.globalAlpha = 1;
  }

  // The dedication of Jupiter Best and Greatest on the Capitol: priests in white, the flamen Dialis in his spiked cap,
  // a white bull for the sacrifice, lictors, smoke from the altar; on the ridge, Vulca of Veii's terracotta four-horse
  // chariot (Pliny 35.157), which shines out when the rite is done
  drawDedication(g, tt) {
    const s = this.s, F = s.flags && s.flags.dedic; if (!F || this.replay) return;
    const D = F.dur || 18, e = F.wall !== undefined ? performance.now() / 1000 - F.wall : s.t - F.from; if (e < 0 || e > D + 12) return; // (the Tour's s.t stands still: it runs on the wall clock)
    const T0 = s.b.find(b => b.k === 'temple'); if (!T0) return;
    const m = mapOf(s), el = tileElev(m, T0.x, T0.y), front = iso(T0.x + 1, T0.y + 2.25, el), p = clamp(e / D, 0, 1);
    const path = k => { const q = iso(T0.x + 1 + Math.sin(k * 2) * 0.15, T0.y + 2.25 + (1 - k) * 5, el); return [q.x, q.y]; };
    // the altar before the steps, and its smoke
    g.fillStyle = '#d8ccb0'; g.fillRect(front.x - 3, front.y + 2, 6, 3); g.fillStyle = '#b8a888'; g.fillRect(front.x - 3, front.y + 4, 6, 1);
    if (e > D - 4) { for (let i = 0; i < 6; i++) { const f = ((tt * 0.4 + i / 6) % 1); g.fillStyle = `rgba(230,225,215,${0.5 * (1 - f) * Math.min(1, (e - D + 4) / 2) * (e > D + 8 ? (D + 12 - e) / 4 : 1)})`; g.beginPath(); g.arc(front.x + Math.sin(f * 6 + i) * 3 * f, front.y + 1 - f * 34, 2 + f * 6, 0, 7); g.fill(); } g.fillStyle = `rgba(255,150,50,${0.8 * Math.min(1, e - D + 4)})`; g.fillRect(front.x - 1.5, front.y + 0.5, 3, 1.6); }
    // the procession: lictors with fasces, the flamen, priests, the white bull led by its halter
    const who = [['lictor', 0], ['lictor', 0.05], ['flamen', 0.11], ['priest', 0.16], ['priest', 0.2], ['bull', 0.27], ['priest', 0.33], ['priest', 0.37]];
    for (const [k, off] of who) {
      const kk = clamp(p - off * (1 - p * 0.6), 0, 0.96); if (p - off < -0.02 && e < 1) continue;
      const [x, y] = path(kk), bob = Math.abs(Math.sin(tt * 5 + off * 40)) * 0.6;
      if (k === 'bull') { g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(x + 1, y + 0.5, 4, 1.4, 0, 0, 7); g.fill(); g.fillStyle = '#f6f2e8'; g.beginPath(); g.ellipse(x, y - 3 - bob * 0.5, 3.6, 1.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 1, y - 5.2, 1.4, 1.2, 0, 0, 7); g.fill(); g.fillStyle = '#c8a040'; g.fillRect(x - 0.4, y - 4.8, 0.8, 1.6); /* gilded horns and the garland */ g.fillStyle = '#8a7a60'; for (const lx of [-2.6, -1, 1.2, 2.6]) g.fillRect(x + lx, y - 1.6, 0.7, 1.8); continue; }
      person(g, x, y - bob, k === 'lictor' ? 1 : 5);
      if (k === 'lictor') { g.fillStyle = '#7a5230'; g.fillRect(x + 1.2, y - 7 - bob, 0.9, 5); g.fillStyle = '#c0c0c0'; g.fillRect(x + 1.5, y - 7.6 - bob, 1.4, 0.9); } // the fasces with the axe
      if (k === 'flamen') { g.strokeStyle = '#f0ece0'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y - 6.5 - bob); g.lineTo(x, y - 9 - bob); g.stroke(); g.fillStyle = '#6a2a8a'; g.fillRect(x - 1.2, y - 4 - bob, 2.4, 0.8); } // the apex on his cap, the purple-bordered laena
    }
    // the terracotta quadriga on the ridge, glowing as the rite ends
    if (e > D) { const k = Math.min(1, (e - D) / 2) * (e > D + 9 ? (D + 12 - e) / 3 : 1), top = iso(T0.x + 1, T0.y + 1, el); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 * k; g.drawImage(this.glow, top.x - 30, top.y - 70, 60, 40); g.restore(); if (!this.dedicCried) { this.dedicCried = true; (this.events = this.events || []).push({ type: 'dedic' }); } }
    else this.dedicCried = false;
  }

  // The Lupercal: the grotto under the Palatine's south-west face where the she-wolf nursed the twins, beneath the
  // Ruminal fig (Livy 1.4; Dionysius 1.79); Augustus restored it, and it was shown to visitors for centuries
  lupSpot() {
    const s = this.s, key = mapVersion(s) + ':' + s.b.length;
    if (this.lupKey === key) return this.lupS;
    const m = mapOf(s); let out = null;
    for (const [x, y] of [[18, 29], [18, 30], [19, 30], [18, 28], [19, 31]]) if (inBounds(x, y) && !buildingAt(s, x, y) && m.terr[idx(x, y)] !== T.WATER && m.terr[idx(x, y)] !== T.MARSH && !(s.roads && s.roads[idx(x, y)])) { out = [x + 0.5, y + 0.5]; break; }
    this.lupKey = key; this.lupS = out; return out;
  }
  drawLupercal(g, tt, n) {
    if (this.replay || this.s.age > 2) return; const L = this.lupSpot(); if (!L) return;
    const m = mapOf(this.s), c = iso(L[0], L[1], tileElev(m, Math.floor(L[0]), Math.floor(L[1]))), x = c.x, y = c.y;
    g.fillStyle = '#8a7a62'; g.beginPath(); g.moveTo(x - 14, y + 3); g.lineTo(x - 11, y - 9); g.lineTo(x - 3, y - 14); g.lineTo(x + 7, y - 12); g.lineTo(x + 14, y - 4); g.lineTo(x + 12, y + 4); g.closePath(); g.fill(); // the tufa outcrop
    g.fillStyle = '#a8977a'; g.beginPath(); g.moveTo(x - 11, y - 9); g.lineTo(x - 3, y - 14); g.lineTo(x + 7, y - 12); g.lineTo(x + 2, y - 8); g.closePath(); g.fill();
    g.fillStyle = '#1e1610'; g.beginPath(); g.ellipse(x - 1, y - 1, 5.5, 5, 0, Math.PI, 0); g.lineTo(x + 4.5, y + 1); g.lineTo(x - 6.5, y + 1); g.fill(); // the cave mouth
    g.fillStyle = '#5a3e26'; g.fillRect(x + 9, y - 16, 1.6, 12); // the Ruminal fig
    g.fillStyle = '#4e6e30'; for (const [dx, dy, r] of [[10, -19, 5], [6, -17, 4], [13, -16, 4], [9, -22, 3.5]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
    // the she-wolf, standing, head turned back; the twins beneath her
    const wx = x - 2, wy = y + 4;
    g.fillStyle = '#6e5a44'; g.beginPath(); g.ellipse(wx, wy - 3.2, 4.2, 1.8, 0, 0, 7); g.fill();
    g.fillRect(wx - 3.6, wy - 2.6, 0.9, 3); g.fillRect(wx - 1.8, wy - 2.6, 0.9, 3); g.fillRect(wx + 1.6, wy - 2.6, 0.9, 3); g.fillRect(wx + 3.2, wy - 2.6, 0.9, 3);
    g.beginPath(); g.ellipse(wx + 4.6, wy - 4.6, 1.6, 1.2, -0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(wx + 5.5, wy - 5.5); g.lineTo(wx + 5.9, wy - 7); g.lineTo(wx + 4.8, wy - 5.8); g.fill(); // head and ear
    g.strokeStyle = '#6e5a44'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(wx - 4, wy - 3.5); g.quadraticCurveTo(wx - 6.5, wy - 4, wx - 6.5, wy - 1.5); g.stroke(); // tail
    g.fillStyle = '#e0b890'; g.beginPath(); g.arc(wx - 0.8, wy - 0.4, 0.8, 0, 7); g.fill(); g.beginPath(); g.arc(wx + 1, wy - 0.3, 0.8, 0, 7); g.fill(); // Romulus and Remus
    if (n > 0.55) { g.fillStyle = `rgba(255,220,120,${(n - 0.55) * 2 * (0.6 + 0.4 * Math.sin(tt * 2))})`; g.fillRect(wx + 5.1, wy - 5, 0.8, 0.6); } // her eye catches the light
  }

  // The Lupercalia (15 February): in the first weeks of winter, the Luperci, naked but for goatskins, run round the
  // Palatine from the Lupercal cave, striking with thongs of hide the women who line the way (Plutarch, Romulus 21)
  lupercalia() { const s = this.s; if (this.replay || s.age > 1) return -1; const { i, f } = seasonOf(s); return i === 3 && f < 0.42 && f > 0.05 ? (f - 0.05) / 0.37 : -1; }
  drawLupercalia(g, tt, n) {
    const p = this.lupercalia(); if (p < 0 || n > 0.6) return;
    const P0 = HILLS.find(h => h.id === 'palatine'), at = a => { const r = 3.7 + Math.sin(a * 3) * 0.25; return this.gp(P0.x + Math.cos(a) * r, P0.y + Math.sin(a) * r * 0.9); };
    const a0 = Math.PI * 0.95; // from the Lupercal, below the hill's west face
    for (let i = 0; i < 8; i++) { const q = at(a0 + i * 0.7 + 0.35); person(g, q[0] + 4, q[1] + 3, i % 2 ? 1 : 5); person(g, q[0] + 7, q[1] + 5, i % 3 ? 2 : 0); } // women waiting to be struck: a blessing for children
    for (let i = 0; i < 10; i++) {
      const a = a0 + p * Math.PI * 2 - i * 0.07, q = at(a), bob = Math.abs(Math.sin(tt * 12 + i)) * 1.6;
      g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(q[0] + 1, q[1], 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#c89a70'; g.fillRect(q[0] - 1, q[1] - 5 - bob, 2, 5); g.beginPath(); g.arc(q[0], q[1] - 6 - bob, 1.2, 0, 7); g.fill(); // bare skin
      g.fillStyle = '#7a6040'; g.fillRect(q[0] - 1.2, q[1] - 2.6 - bob, 2.4, 1.4); // the goatskin
      g.strokeStyle = '#6a5030'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(q[0] + 1, q[1] - 4 - bob); g.lineTo(q[0] + 3 + Math.sin(tt * 14 + i) * 1.5, q[1] - 6 - bob); g.stroke(); // the februa, thongs of hide
    }
  }
  parilia(n) { const s = this.s; return !this.replay && s.age <= 1 && seasonOf(s).i === 0 && n > 0.2 ? Math.min(1, (n - 0.2) * 2.5) : 0; }
  drawParilia(g, tt, n) {
    const k = this.parilia(n); if (!k) return;
    for (const [i, [x, y]] of this.parSpots().entries()) {
      const c = this.gp(x, y);
      g.fillStyle = 'rgba(60,40,20,0.5)'; g.beginPath(); g.ellipse(c[0], c[1], 6, 2.4, 0, 0, 7); g.fill(); // the pile of straw and bean stalks
      for (let j = 0; j < 5; j++) { // flames
        const f = Math.sin(tt * (7 + j) + j * 2 + i) * 0.5 + 0.5, h = (7 + f * 6) * k, w = 2.6 - j * 0.3;
        g.fillStyle = j < 2 ? 'rgba(255,120,30,0.85)' : j < 4 ? 'rgba(255,190,60,0.85)' : 'rgba(255,245,190,0.9)';
        const ox = (j - 2) * 1.4; g.beginPath(); g.moveTo(c[0] + ox - w, c[1]); g.quadraticCurveTo(c[0] + ox + Math.sin(tt * 5 + j) * 1.5, c[1] - h * 1.2, c[0] + ox + w, c[1]); g.fill();
      }
      for (let j = 0; j < 5; j++) { // shepherds round the fire
        const a = j / 5 * Math.PI * 2 + i, px = c[0] + Math.cos(a) * 11, py = c[1] + Math.sin(a) * 4.5;
        if (j === 0) { // one leaps through: a hop across the flames, every few seconds
          const L = ((tt * 0.45 + i * 0.37) % 1), jump = L < 0.35 ? L / 0.35 : -1;
          if (jump >= 0) { const qx = c[0] - 12 + jump * 24, qy = c[1] + 2 - Math.sin(jump * Math.PI) * 10 * k; person(g, qx, qy, 3 + i); continue; }
        }
        person(g, px, py, j + i);
      }
    }
  }

  drawPlough(g, tt) {
    const s = this.s, F = s.flags.plough; if (!F || s.t < F.from || s.t > F.from + 40) { this.ploughFarm = null; return; }
    if (!this.ploughFarm || !s.b.includes(this.ploughFarm)) {
      const farms = s.b.filter(b => b.k === 'farm'); if (!farms.length) return;
      this.ploughFarm = farms[Math.floor(farms.length / 2)];
      (this.events = this.events || []).push({ type: 'plough' });
    }
    const b = this.ploughFarm, el = s.t - F.from, fade = clamp(Math.min(el, 40 - el) / 2, 0, 1);
    const lap = (el * 0.12) % 2, f = lap < 1 ? lap : 2 - lap, dir = lap < 1 ? 1 : -1; // up and back along the furrow
    const x = b.x + 0.15 + f * 0.7, y = b.y + 0.5, p = this.gp(x, y), bob = Math.abs(Math.sin(tt * 5)) * 0.6;
    g.save(); g.globalAlpha = fade; g.translate(p[0], p[1]); g.scale(1.4 * dir, 1.4);
    g.fillStyle = '#5e4630'; g.beginPath(); g.ellipse(6, -4 - bob, 4, 2.4, 0, 0, 7); g.fill(); // the ox
    g.fillRect(3.4, -3, 1, 3); g.fillRect(7.6, -3, 1, 3); g.beginPath(); g.ellipse(10.2, -5 - bob, 1.6, 1.3, 0, 0, 7); g.fill();
    g.strokeStyle = '#4a3220'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(3, -4); g.lineTo(-2, -1); g.lineTo(-1, 1); g.moveTo(-2, -1); g.lineTo(-4, -4); g.stroke(); // the plough and its handle
    g.fillStyle = '#f2eee2'; g.fillRect(-6, -6.5 - bob * 0.5, 2.8, 5.5); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-4.6, -7.6 - bob * 0.5, 1.2, 0, 7); g.fill(); // the old man in his tunic
    g.restore();
  }
  drawDuel(g, dt, tt) {
    const s = this.s, F = s.flags && s.flags.duel;
    if (!F || s.t - F.from > 26) { this.duel = null; return; }
    if (!this.duel || this.duel.from !== F.from) {
      const hid = this.occluder(), m = mapOf(s), ok = (x, y) => inBounds(x | 0, y | 0) && m.terr[idx(x | 0, y | 0)] !== T.WATER && !hid(x, y) && !s.b.some(b => x >= b.x - 0.3 && x <= b.x + BUILDINGS[b.k].size + 0.3 && y >= b.y - 0.3 && y <= b.y + BUILDINGS[b.k].size + 0.3);
      let c = null;
      for (let r = 0; r < 12 && !c; r++) for (let dy = -r; dy <= r && !c; dy++) for (let dx = -r; dx <= r && !c; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = 30.5 + dx, y = 38.5 + dy; let all = true;
        for (let a = -4.6; a <= 3.2 && all; a += 0.4) for (const v of [-0.6, 0, 0.6]) if (!ok(x + a, y + v)) { all = false; break; }
        if (all) c = { x, y };
      }
      this.duel = { from: F.from, c: c || { x: 30.5, y: 38.5 }, won: F.won, t: 0, told: false };
      if (s.t - F.from < 3) (this.events = this.events || []).push({ type: 'duelStart', won: F.won });
    }
    const D0 = this.duel; D0.t += dt;
    const t = D0.t, C = D0.c, g0 = g.globalAlpha;
    g.globalAlpha = g0 * clamp((26 - t) / 3, 0, 1) * clamp(t / 1, 0, 1);
    const RED = '#a8322a', BLUE = '#3d6a8a';
    const at = (a, v) => ({ x: C.x + a, y: C.y + v });
    const fallen = (x, y, col) => { if (this.occluder()(x, y)) return; const p = this.gp(x, y); g.fillStyle = '#5a3a28'; g.beginPath(); g.ellipse(p[0], p[1] - 1, 4.5, 1.4, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(p[0] + 4, p[1], 2.2, 1, 0, 0, 7); g.fill(); };
    const meet = Math.min(1, t / 3), front = 3 - 2.4 * meet; // the lines close from three tiles apart
    if (!D0.won) { // a peace bought: they stand, salute and turn away
      for (let i = 0; i < 3; i++) { const v = (i - 1) * 0.6, back = clamp((t - 9) / 6, 0, 1) * 2.5;
        this.warrior(g, ...Object.values(at(-front - back, v)), RED, false, tt, i, t > 9 ? -1 : 1); this.warrior(g, ...Object.values(at(front + back, v)), BLUE, false, tt, i + 3, t > 9 ? 1 : -1); }
      g.globalAlpha = g0; return;
    }
    const kill = [12.5, 15.8, 21.5], speed = [0.85, 0.6, 0.35];
    for (let i = 0; i < 3; i++) { // the Horatii
      const v = (i - 1) * 0.6;
      if (i < 2) { const dead = t > (i ? 6.5 : 5); const p = at(-front + (t > 3 && !dead ? Math.sin(tt * 7 + i) * 0.08 : 0), v); if (dead) fallen(p.x, p.y, RED); else this.warrior(g, p.x, p.y, RED, false, tt, i, 1); continue; }
      const a = t < 7 ? -front : t < 11 ? -0.6 - (t - 7) * 0.9 : -4.2;
      const p = at(a + (t > 3 && t < 7 ? Math.sin(tt * 7) * 0.08 : 0), t < 7 ? v : v * Math.max(0, 1 - (t - 7) / 4));
      this.warrior(g, p.x, p.y, RED, false, tt, 2, t >= 7 && t < 11 ? -1 : 1);
    }
    for (let i = 0; i < 3; i++) { // the Curiatii, wounded, each slower than the last
      const v = (i - 1) * 0.6, a = t < 7 ? front : Math.max(-3.85, 0.6 - (t - 7) * speed[i]);
      const p = at(a + (t > 3 && t < 7 ? Math.sin(tt * 6 + i) * 0.08 : 0), t < 7 ? v : v * Math.max(0, 1 - (t - 7) / 6));
      if (t > kill[i]) fallen(p.x, p.y, BLUE); else this.warrior(g, p.x, p.y, BLUE, false, tt, i + 3, -1);
    }
    if ((t > 3 && t < 3.2) || kill.some(k => t > k - 0.6 && t - dt <= k - 0.6)) (this.events = this.events || []).push({ type: 'clash' });
    if (t > 22 && !D0.told) { D0.told = true; (this.events = this.events || []).push({ type: 'duel' }); }
    g.globalAlpha = g0;
  }

  // The Ludi Romani: a racecourse marked out in the valley of the Murcia, four chariots, a cheering crowd.
  // The track takes the free ground nearest the valley, so a city that has built there still gets its races.
  // The Circus Maximus as Tarquinius Priscus laid it out (Livy 1.35, c. 600 BC): a sand course with wooden stands in the valley of the
  // Murcia, kept until the stone Circus rises. It is drawn over the baked ground, so only where no tree or building stands on it or before it.
  circusOn() { const s = this.s; return s.age >= 1 && s.age <= 5 && s.year >= -616 && !s.b.some(b => b.k === 'circus'); }
  circusSpot() {
    const s = this.s, m = mapOf(s);
    if (this.circ && this.circ.v === this.mapVer) return this.circ.p;
    const ok = (x0, y0) => { let lo = 99, hi = -99;
      for (let y = y0 - 1; y < y0 + 4; y++) for (let x = x0 - 1; x < x0 + 8; x++) {
        if (!inBounds(x, y)) return false;
        const on = true;
        if (on && (buildingAt(s, x, y) || m.terr[idx(x, y)] === T.WATER || m.terr[idx(x, y)] === T.MARSH)) return false;
        if (on) { const e = m.elev[idx(x, y)]; lo = Math.min(lo, e); hi = Math.max(hi, e); }
      }
      return hi - lo < 0.8; };
    let p = null;
    for (let r = 0; r < 16 && !p; r++) for (let dy = -r; dy <= r && !p; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (ok(15 + dx, 30 + dy)) { p = { x: 15 + dx, y: 30 + dy }; break; }
    }
    this.circ = { v: this.mapVer, p }; return p;
  }
  stadiumPath(g, cx, cy, h, r) { g.beginPath(); let first = true;
    const add = (x, y) => { const p = this.gp(x, y); first ? g.moveTo(...p) : g.lineTo(...p); first = false; };
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; add(cx + h + Math.cos(a) * r, cy + Math.sin(a) * r); }
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + i / 16 * Math.PI; add(cx - h + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.closePath(); }
  drawCircusTrack(g) {
    if (!this.circusOn() || (this.ludi && this.ludi.at)) return; // during the games the races draw their own course here
    const sp = this.circusSpot(); if (!sp) return;
    const cx = sp.x + 3.5, cy = sp.y + 1.5, A = 3.0, B = 0.95;
    this.stadiumPath(g, cx, cy, A - B, B + 0.62); g.fillStyle = '#8a6a42'; g.fill(); // the wooden stands, a dark rim of timber
    for (let k = 0; k < 3; k++) { this.stadiumPath(g, cx, cy, A - B, B + 0.6 - k * 0.1); g.strokeStyle = k % 2 ? '#a8865a' : '#6e5232'; g.lineWidth = 0.8; g.stroke(); } // the rows of seats
    this.stadiumPath(g, cx, cy, A - B, B + 0.3); g.fillStyle = '#d8bf8a'; g.fill(); g.strokeStyle = '#a88a5a'; g.lineWidth = 1.2; g.stroke();
    const s0 = this.gp(cx - A + 0.7, cy), s1 = this.gp(cx + A - 0.7, cy);
    g.strokeStyle = '#a89068'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s0[0], s0[1] - 1); g.lineTo(s1[0], s1[1] - 1); g.stroke();
    for (const q of [s0, s1]) { g.fillStyle = '#c9a24a'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(q[0] + k * 2.5 - 1.5, q[1]); g.lineTo(q[0] + k * 2.5, q[1] - 6); g.lineTo(q[0] + k * 2.5 + 1.5, q[1]); g.fill(); } }
  }
  drawLudi(g, dt, tt) {
    const s = this.s, F = s.flags && s.flags.ludi;
    if (!F || F.until <= s.t) { this.ludi = null; return; }
    if (!this.ludi || this.ludi.from !== F.from) {
      const m = mapOf(s), free = (x0, y0) => { // empty, dry and level enough that the course lies flat
        let lo = 99, hi = -99;
        for (let y = y0 - 1; y < y0 + 4; y++) for (let x = x0 - 1; x < x0 + 8; x++) {
          const core = y >= y0 && y < y0 + 3 && x >= x0 && x < x0 + 7; // the course itself; the crowd stands on the rim
          if (!inBounds(x, y) || buildingAt(s, x, y) || m.terr[idx(x, y)] === T.WATER || (core && m.terr[idx(x, y)] === T.FOREST)) return false;
          const e = m.elev[idx(x, y)]; lo = Math.min(lo, e); hi = Math.max(hi, e);
        }
        return hi - lo < 0.8;
      };
      let best = this.circusOn() ? this.circusSpot() : null; // the games run in the Circus once it is laid out
      for (let r = 0; r < 16 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(15 + dx, 30 + dy)) { best = { x: 15 + dx, y: 30 + dy }; break; }
      }
      this.ludi = { from: F.from, at: best, th: [0, 0.4, 0.8, 1.2], sp: [1.0, 0.96, 1.04, 0.92] };
      if (best) (this.events = this.events || []).push({ type: 'ludi', consus: !!F.consus });
    }
    const L = this.ludi; if (!L.at) return;
    const cx = L.at.x + 3.5, cy = L.at.y + 1.5, A = 3.0, B = 0.95;
    const fade = clamp(Math.min((s.t - F.from) / 2, (F.until - s.t) / 3), 0, 1);
    g.globalAlpha = fade;
    // the sand of the course: a stadium, two straights joined by round turns
    const stadium = (h, r) => { g.beginPath(); let first = true;
      const add = (x, y) => { const p = this.gp(x, y); first ? g.moveTo(...p) : g.lineTo(...p); first = false; };
      for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; add(cx + h + Math.cos(a) * r, cy + Math.sin(a) * r); }
      for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + i / 16 * Math.PI; add(cx - h + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.closePath(); };
    stadium(A - B, B + 0.3); g.fillStyle = '#d8bf8a'; g.fill(); g.strokeStyle = '#a88a5a'; g.lineWidth = 1.5; g.stroke();
    stadium(A - B, B - 0.45); g.fillStyle = 'rgba(120,90,50,0.22)'; g.fill();
    // the spina down the middle, with its turning posts (metae) at either end
    const s0 = this.gp(cx - A + 0.7, cy), s1 = this.gp(cx + A - 0.7, cy);
    g.strokeStyle = '#a89068'; g.lineWidth = 3; g.beginPath(); g.moveTo(s0[0], s0[1] - 1); g.lineTo(s1[0], s1[1] - 1); g.stroke();
    for (const q of [s0, s1]) { g.fillStyle = '#c9a24a'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(q[0] + k * 2.5 - 1.5, q[1]); g.lineTo(q[0] + k * 2.5, q[1] - 7); g.lineTo(q[0] + k * 2.5 + 1.5, q[1]); g.fill(); } }
    // the chariots, the colours of the four factions
    const COL = ['#c0392b', '#f4f0e6', '#3d8a4a', '#3a64a8'], order = [0, 1, 2, 3].map(i => {
      L.th[i] += dt * 0.55 * L.sp[i] * (1 + 0.08 * Math.sin(tt * 0.7 + i * 2));
      // position on the stadium by arc length: straight, turn, straight, turn
      const h = A - B, per = 4 * h + 2 * Math.PI * B, u = ((L.th[i] / (Math.PI * 2)) % 1) * per;
      let gx, gy, tx, ty;
      if (u < 2 * h) { gx = cx - h + u; gy = cy + B; tx = 1; ty = 0; }
      else if (u < 2 * h + Math.PI * B) { const a = Math.PI / 2 - (u - 2 * h) / B; gx = cx + h + Math.cos(a) * B; gy = cy + Math.sin(a) * B; tx = Math.sin(a); ty = -Math.cos(a); }
      else if (u < 4 * h + Math.PI * B) { gx = cx + h - (u - 2 * h - Math.PI * B); gy = cy - B; tx = -1; ty = 0; }
      else { const a = -Math.PI / 2 - (u - 4 * h - Math.PI * B) / B; gx = cx - h + Math.cos(a) * B; gy = cy + Math.sin(a) * B; tx = Math.sin(a); ty = -Math.cos(a); }
      return { i, gx, gy, tx, ty, d: gx + gy };
    }).sort((u, v) => u.d - v.d);
    for (const c of order) {
      const p = this.gp(c.gx, c.gy), dir = (c.tx - c.ty) >= 0 ? 1 : -1, gal = Math.sin(tt * 14 + c.i) * 0.8;
      g.save(); g.translate(p[0], p[1]); g.scale(dir * 1.2, 1.2);
      g.fillStyle = 'rgba(80,60,30,0.3)'; g.beginPath(); g.ellipse(2, 1, 9, 2, 0, 0, 7); g.fill();
      g.fillStyle = c.i === 1 ? '#7a5a3a' : '#e8e0d0';
      for (let h = 0; h < 2; h++) { g.beginPath(); g.ellipse(6 + h, -4 + h * 0.8 + gal * 0.4, 3, 1.6, 0, 0, 7); g.fill(); g.fillRect(4 + h, -3 + h * 0.8, 0.7, 3 - gal * 0.5); g.fillRect(7.5 + h, -3 + h * 0.8, 0.7, 3 + gal * 0.5); g.beginPath(); g.ellipse(9.6 + h, -5.8 + h * 0.8, 1.1, 1.4, 0.5, 0, 7); g.fill(); }
      g.fillStyle = '#7a4a10'; g.beginPath(); g.arc(-2, -1.5, 1.6, 0, 7); g.fill();
      g.fillStyle = COL[c.i]; g.fillRect(-3.5, -6, 3, 4.5); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-2, -7.4, 1.3, 0, 7); g.fill();
      g.restore();
      if (Math.random() < 0.5) this.smoke.push({ x: p[0] - dir * 6, y: p[1], a: 0.35, r: 2, vx: -dir * 8, col: '210,185,140' });
    }
    // the crowd on the slopes, cheering
    for (let i = 0; i < 46; i++) {
      const a = i / 46 * Math.PI * 2, k = 0.5 + (i % 3) * 0.22, p = this.gp(cx + Math.cos(a) * (A + k), cy + Math.sin(a) * (B + k));
      const jump = Math.max(0, Math.sin(tt * 6 + i * 1.7)) * 2;
      person(g, p[0], p[1] - jump, i % 6);
    }
    g.globalAlpha = 1;
  }

  // A triumph: the victors march in along the roads from the outermost gate to the Temple of Jupiter:
  // trumpeters, standards, legionaries, captives, the general in his four-horse chariot, then more troops
  triumphPath() {
    const s = this.s; if (!this.roadSet || this.roadSet.size < 6) return null;
    const R = new Set(this.roadSet); // the Via Sacra runs through the Forum: its paving is part of the route
    for (const b of s.b) if (b.k === 'forum') for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) R.add((b.y + y) * N + b.x + x);
    const temple = s.b.find(b => b.k === 'temple') || s.b.find(b => b.k === 'forum'); if (!temple) return null; // to Jupiter's temple, or the Forum while it is unbuilt
    const tx = temple.x + 1, ty = temple.y + 1;
    let goal = null, gd = 1e9; for (const i of R) { const d = Math.hypot(i % N - tx, ((i / N) | 0) - ty); if (d < gd) { gd = d; goal = i; } }
    // breadth-first from the goal over the road network; start from the farthest reachable tile
    const prev = new Map([[goal, -1]]), q = [goal]; let far = goal;
    while (q.length) { const i = q.shift(); far = i; const x = i % N, y = (i / N) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + b) * N + x + a; if (R.has(j) && !prev.has(j)) { prev.set(j, i); q.push(j); } } }
    const path = []; for (let i = far; i !== -1; i = prev.get(i)) path.push([i % N + 0.5, ((i / N) | 0) + 0.5]);
    path.push([tx, ty]);
    return path.length > 4 ? path : null;
  }
  // The ruler goes about the city behind twelve lictors bearing the fasces (Livy 1.8: Romulus took them from the
  // Etruscans). Under the kings the rods carry the axe and the king wears purple; the Republic's consuls lay the
  // axe aside inside the city (Valerius Publicola, 509 BC) and wear the purple-bordered toga; emperors take purple again.
  drawLictors(g, dt, tt) {
    const s = this.s; if (s.age < 1 || (this.triumph && this.triumph.path) || (this.exile && this.exile.path) || (this.march && this.march.path)) return;
    const key = mapVersion(s);
    if (this.lictKey !== key) {
      this.lictKey = key; const P = this.triumphPath(), seg = P ? P.slice(-Math.min(P.length, 14), -1) : null;
      this.lict = seg && seg.length >= 7 ? { loop: seg.concat(seg.slice(1, -1).reverse()), head: 0 } : null;
    }
    const L0 = this.lict; if (!L0) return;
    const Lp = L0.loop, len = Lp.length; L0.head = (L0.head + dt * 0.32) % len;
    const hid = this.occluder(), ROW = 0.32, emp = s.age >= 4, rep = s.age >= 2 && !emp;
    const at = d => { d = ((d % len) + len) % len; const i = Math.floor(d), j = (i + 1) % len, f = d - i; return [Lp[i][0] + (Lp[j][0] - Lp[i][0]) * f, Lp[i][1] + (Lp[j][1] - Lp[i][1]) * f, (Lp[j][0] - Lp[i][0]) - (Lp[j][1] - Lp[i][1])]; };
    for (let k = 12; k >= 0; k--) { // k = 0 is the ruler, the lictors walk ahead of him
      const [x0, y0, sd] = at(L0.head + k * ROW + (k ? 0.3 : 0)), side = (k % 2 ? 0.12 : -0.12) * (k ? 1 : 0);
      const x = x0 + side, y = y0 - side; if (k === 0) L0.at = [x, y, performance.now()]; if (hid(x, y)) continue;
      const p = this.gp(x, y), dir = sd >= 0 ? 1 : -1, bob = Math.abs(Math.sin(tt * 6 + k)) * 0.5;
      g.save(); g.translate(p[0], p[1] - bob); g.scale(1.35 * dir, 1.35);
      g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(1, bob, 2.4, 0.9, 0, 0, 7); g.fill();
      if (k) {
        g.fillStyle = '#8a3a2a'; g.fillRect(-1.2, -4.6, 2.4, 4.6); // the lictor's red cloak
        g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -5.7, 1.2, 0, 7); g.fill();
        g.strokeStyle = '#7a5a30'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-0.5, -2.5); g.lineTo(-1.8, -10); g.stroke(); // the bundle of rods on the shoulder
        g.strokeStyle = '#b8433a'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-0.8, -4.5); g.lineTo(-1.5, -8.5); g.stroke(); // its red thongs
        if (!rep) { g.fillStyle = '#c8ccd0'; g.beginPath(); g.moveTo(-1.8, -10); g.lineTo(-3.6, -10.6); g.lineTo(-3.4, -8.6); g.closePath(); g.fill(); } // the axe
      } else {
        g.fillStyle = rep ? '#f2eee2' : '#6a2a6a'; g.fillRect(-1.6, -5.6, 3.2, 5.6);
        if (rep) { g.fillStyle = '#7a2a6a'; g.fillRect(-1.6, -5.6, 0.7, 5.6); g.fillRect(-1.6, -0.8, 3.2, 0.8); } // the purple border
        else { g.fillStyle = '#d8b040'; g.fillRect(-1.6, -3.2, 3.2, 0.6); }
        g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.9, 1.4, 0, 7); g.fill();
        if (!rep) { g.fillStyle = emp ? '#5a8a3a' : '#e0b840'; g.fillRect(-1.5, -8.6, 3, 0.9); } // a gold circlet, or the emperor's laurel
        if (!emp && !rep) { g.strokeStyle = '#e8d8a0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(1.6, -3); g.lineTo(2.6, -10); g.stroke(); g.fillStyle = '#e0b840'; g.beginPath(); g.arc(2.6, -10.4, 0.8, 0, 7); g.fill(); } // the sceptre with its eagle
      }
      g.restore();
    }
  }
  // The dead lie outside the walls: from the Republic, tombs line the roads that leave the city, as along the Via Appia —
  // round drums like Caecilia Metella's, gabled stelae, and cypresses.
  // Marks of Romulus' choices on the Capitoline: the grove of the Asylum between its two summits (752 BC),
  // and the oak where he hung King Acron's armour for Jupiter Feretrius, the first temple of Rome. Until something is built there.
  quirinusSpot() { // an open tile on the Quirinal for the altar, found again whenever the city changes
    const v = mapVersion(this.s); if (this.qsKey === v) return this.qs; this.qsKey = v; this.qs = null;
    const cand = []; for (let y = 9; y <= 17; y++) for (let x = 17; x <= 25; x++) { const d = Math.hypot(x + 0.5 - 21.5, y + 0.5 - 12.5); if (d < 3.2) cand.push([d, x, y]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of cand) if (this.markClear(x, y)) { this.qs = { x, y }; break; }
    return this.qs;
  }
  campusSpot() { // an open meadow tile on the Campus Martius, between the Capitol, the Quirinal and the river bend
    const v = mapVersion(this.s); if (this.csKey === v) return this.cs; this.csKey = v; this.cs = null;
    const m = mapOf(this.s), cand = [];
    for (let y = 13; y <= 21; y++) for (let x = 13; x <= 20; x++) { const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 17); if (d < 3.5 && m.terr[y * N + x] === T.MEADOW) cand.push([d, x, y]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of cand) if (this.markClear(x, y)) { this.cs = { x, y }; break; }
    return this.cs;
  }
  markClear(x, y) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (buildingAt(this.s, x + dx, y + dy)) return false; return true; }
  drawCapitolMarks(g, tt) {
    const M = this.s.flags && this.s.flags.marks; if (!M) return;
    const hid = this.occluder(), clear = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (buildingAt(this.s, x + dx, y + dy)) return false; return true; }; // a later building takes the ground: the mark gives way
    if (M.asylum && clear(16, 21) && !hid(16.5, 21.5)) {
      const p = this.gp(16.5, 21.5);
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 1; g.beginPath(); // a rough fence of stakes round the grove
      for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, x = p[0] + Math.cos(a) * 13, y = p[1] + Math.sin(a) * 6.5; g.moveTo(x, y); g.lineTo(x, y - 4); }
      g.stroke(); g.beginPath(); g.ellipse(p[0], p[1] - 2.5, 13, 6.5, 0, 0, 7); g.stroke();
      for (const [dx, dy, r] of [[-6, -1, 5], [5, -2, 5.5], [0, 2, 4.5]]) { g.fillStyle = '#3e5a2a'; g.beginPath(); g.arc(p[0] + dx, p[1] + dy - 8, r, 0, 7); g.fill(); g.fillStyle = '#5a7a3a'; g.beginPath(); g.arc(p[0] + dx - 1.2, p[1] + dy - 9.5, r * 0.55, 0, 7); g.fill(); g.fillStyle = '#4a3420'; g.fillRect(p[0] + dx - 0.6, p[1] + dy - 4, 1.2, 4); }
    }
    const qs = M.quirinus && this.quirinusSpot();
    if (qs && !hid(qs.x + 0.5, qs.y + 0.5)) { // the altar of Quirinus, Romulus made a god, on his hill (wherever the hill is still open)
      const p = this.gp(qs.x + 0.5, qs.y + 0.5), fl = Math.sin(tt * 11) * 0.8;
      g.fillStyle = '#d8ccb0'; g.fillRect(p[0] - 5, p[1] - 7, 10, 7); g.fillStyle = '#b8ac90'; g.fillRect(p[0] + 1, p[1] - 7, 4, 7);
      g.fillStyle = '#e8dcc0'; g.fillRect(p[0] - 6, p[1] - 9, 12, 2.2);
      g.fillStyle = '#f0a040'; g.beginPath(); g.moveTo(p[0] - 2.5, p[1] - 9); g.quadraticCurveTo(p[0] + fl, p[1] - 17, p[0] + 2.5, p[1] - 9); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(p[0] - 1.2, p[1] - 9); g.quadraticCurveTo(p[0] + fl * 0.6, p[1] - 13.5, p[0] + 1.2, p[1] - 9); g.fill();
    }
    const cs = M.campus && this.campusSpot();
    if (cs && !hid(cs.x + 0.5, cs.y + 0.5)) { // the altar of Mars on the Campus Martius, the field of the Tarquins given to the god (509 BC)
      const p = this.gp(cs.x + 0.5, cs.y + 0.5), fl = Math.sin(tt * 9) * 0.8;
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(p[0], p[1], 10, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#d8ccb0'; g.fillRect(p[0] - 6, p[1] - 6, 12, 6); g.fillStyle = '#b8ac90'; g.fillRect(p[0] + 1, p[1] - 6, 5, 6);
      g.fillStyle = '#e8dcc0'; g.fillRect(p[0] - 7, p[1] - 8, 14, 2.2);
      g.fillStyle = '#f0a040'; g.beginPath(); g.moveTo(p[0] - 3, p[1] - 8); g.quadraticCurveTo(p[0] + fl, p[1] - 16, p[0] + 3, p[1] - 8); g.fill();
      g.strokeStyle = '#5a3e22'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(p[0] + 10, p[1] + 1); g.lineTo(p[0] + 10, p[1] - 22); g.stroke(); // the spear of Mars beside it
      g.fillStyle = '#c0c0c8'; g.beginPath(); g.moveTo(p[0] + 8.6, p[1] - 22); g.lineTo(p[0] + 10, p[1] - 28); g.lineTo(p[0] + 11.4, p[1] - 22); g.fill();
      g.fillStyle = '#a02020'; g.beginPath(); g.moveTo(p[0] + 10, p[1] - 21); g.lineTo(p[0] + 13.5, p[1] - 19); g.lineTo(p[0] + 10, p[1] - 17.5); g.fill(); // a red ribbon
    }
    if (M.feretrius && clear(17, 23) && !hid(17.5, 23.2)) {
      const p = this.gp(17.5, 23.2), sw = Math.sin(tt * 1.3) * 0.4;
      g.fillStyle = '#4a3420'; g.fillRect(p[0] - 1.2, p[1] - 16, 2.4, 16); // the oak
      g.fillStyle = '#35502a'; g.beginPath(); g.arc(p[0], p[1] - 22, 8, 0, 7); g.arc(p[0] - 6, p[1] - 18, 5, 0, 7); g.arc(p[0] + 6, p[1] - 18, 5, 0, 7); g.fill();
      g.fillStyle = '#4e6e36'; g.beginPath(); g.arc(p[0] - 2, p[1] - 24, 4, 0, 7); g.fill();
      g.strokeStyle = '#5a3e22'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p[0] - 6, p[1] - 12); g.lineTo(p[0] + 6, p[1] - 12); g.stroke(); // the crossbar of the tropaeum
      g.fillStyle = '#b8863a'; g.beginPath(); g.moveTo(p[0] - 3.5, p[1] - 12); g.lineTo(p[0] + 3.5, p[1] - 12); g.lineTo(p[0] + 2.5, p[1] - 5); g.lineTo(p[0] - 2.5, p[1] - 5); g.closePath(); g.fill(); // Acron's bronze cuirass
      g.fillStyle = '#9a6a2a'; g.beginPath(); g.arc(p[0], p[1] - 14.5, 2.2, Math.PI, 0); g.fill(); // his helmet
      g.fillStyle = '#c8a04a'; g.beginPath(); g.arc(p[0] + 6 + sw, p[1] - 9, 2.6, 0, 7); g.fill(); g.fillStyle = '#7a5220'; g.beginPath(); g.arc(p[0] + 6 + sw, p[1] - 9, 0.9, 0, 7); g.fill(); // his round shield, swaying
      g.fillStyle = '#c8a04a'; g.beginPath(); g.arc(p[0] - 6 - sw, p[1] - 9, 2.2, 0, 7); g.fill();
    }
  }

  drawTombs(g) {
    const s = this.s; if (s.age < 2) return;
    if (this.tombKey !== mapVersion(s)) {
      this.tombKey = mapVersion(s);
      const enc = enclosure(s), m = mapOf(s), road = new Set();
      for (const b of s.b) if (b.k === 'road') road.add(b.y * N + b.x);
      const inside = enc.some(v => v), out = [];
      if (inside) for (const i of road) {
        const x = i % N, y = (i / N) | 0; if (enc[i]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const tx = x + dx, ty = y + dy; if (!inBounds(tx, ty)) continue;
          const j = idx(tx, ty); if (enc[j] || road.has(j) || buildingAt(s, tx, ty) || m.terr[j] !== T.MEADOW) continue;
          if (hash2(tx, ty, 41) < 0.5 && !out.some(o => o.x === tx && o.y === ty)) out.push({ x: tx, y: ty, k: Math.floor(hash2(tx, ty, 42) * 3) });
        }
      }
      out.sort((a, b) => hash2(a.x, a.y, 43) - hash2(b.x, b.y, 43));
      this.tombs = out.slice(0, 16).sort((a, b) => (a.x + a.y) - (b.x + b.y));
    }
    if (!this.tombs || !this.tombs.length) return;
    const hid = this.occluder();
    for (const T0 of this.tombs) {
      if (hid(T0.x + 0.5, T0.y + 0.5)) continue;
      const p = this.gp(T0.x + 0.5, T0.y + 0.5), x = 0, y = 0;
      g.save(); g.translate(p[0], p[1]); g.scale(1.35, 1.35);
      g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(x + 2, y + 1, 10, 4, 0, 0, 7); g.fill();
      if (T0.k === 0) { // a drum tomb on a square base
        g.fillStyle = '#cbbfa4'; g.fillRect(x - 9, y - 6, 18, 6); g.fillStyle = '#b5a88c'; g.fillRect(x - 9, y - 6, 18, 1.5);
        g.fillStyle = '#e8e0cc'; g.fillRect(x - 7, y - 16, 14, 10); g.beginPath(); g.ellipse(x, y - 16, 7, 2.6, 0, 0, 7); g.fill();
        g.fillStyle = '#c8bca0'; g.fillRect(x, y - 16, 7, 10); // shaded side of the drum
        g.fillStyle = '#9a8a6a'; g.fillRect(x - 7, y - 14, 14, 1.3); // the frieze
        g.fillStyle = '#7a8a4a'; g.beginPath(); g.ellipse(x, y - 17, 5, 1.8, 0, 0, 7); g.fill(); // grass on the top, as on the old tombs
      } else if (T0.k === 1) { // a gabled stele
        g.fillStyle = '#e4dcc8'; g.fillRect(x - 3, y - 12, 6, 12); g.fillStyle = '#cfc6b0'; g.fillRect(x, y - 12, 3, 12);
        g.fillStyle = '#d8ceb6'; g.beginPath(); g.moveTo(x - 4, y - 12); g.lineTo(x, y - 16); g.lineTo(x + 4, y - 12); g.fill();
        g.fillStyle = '#8a7a5a'; for (let r = 0; r < 3; r++) g.fillRect(x - 2, y - 10 + r * 2.2, 3.6, 0.7); // the inscription
      } else { // an altar tomb and a cypress
        g.fillStyle = '#ddd4be'; g.fillRect(x - 6, y - 8, 9, 8); g.fillStyle = '#c4ba9f'; g.fillRect(x - 1, y - 8, 4, 8); g.fillStyle = '#efe8d8'; g.fillRect(x - 7, y - 9.5, 11, 2);
        g.fillStyle = '#3d5a2a'; g.beginPath(); g.ellipse(x + 6, y - 11, 2.6, 10, 0, 0, 7); g.fill(); g.fillStyle = '#4e6e34'; g.beginPath(); g.ellipse(x + 5.4, y - 12, 1.4, 8, 0, 0, 7); g.fill();
      }
      g.restore();
    }
  }
  // Water in the aqueducts: glints running along the channel toward the city, and where the arcade ends nearest the
  // centre it pours down into a basin (a lacus) where the women fill their jars.
  // The springs in the eastern hills that feed the aqueducts (the Aqua Appia's sources lay some eight miles east of Rome)
  drawSprings(g, tt) {
    const s = this.s; if (s.age < 2 || s.age > 5) return;
    const p0 = this.gp(45.5, 20.5), hid = this.occluder(); if (hid(45.5, 20.5) || buildingAt(s, 45, 20)) return;
    g.save(); g.translate(p0[0], p0[1]); g.scale(1.5, 1.5); const p = [0, 0];
    g.fillStyle = 'rgba(40,30,15,0.2)'; g.beginPath(); g.ellipse(p[0], p[1] + 1, 15, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#4a86a8'; g.beginPath(); g.ellipse(p[0], p[1], 11, 4.6, 0, 0, 7); g.fill(); // the pool
    g.fillStyle = 'rgba(200,235,250,0.55)'; for (let i = 0; i < 3; i++) { const a = tt * 0.8 + i * 2.1; g.beginPath(); g.ellipse(p[0] + Math.cos(a) * 5, p[1] + Math.sin(a) * 1.6, 2.4, 0.8, 0, 0, 7); g.fill(); } // ripples where the water wells up
    for (const [dx, dy, r, c] of [[-11, -1, 4, '#9a9284'], [-8, -4, 3, '#b0a898'], [9, -2, 3.6, '#a29a8a'], [12, 1, 2.6, '#8e8678'], [0, -5, 2.6, '#b8b0a0']]) { g.fillStyle = c; g.beginPath(); g.ellipse(p[0] + dx, p[1] + dy, r, r * 0.7, 0, 0, 7); g.fill(); } // its stones
    g.fillStyle = '#3e5a2a'; g.beginPath(); g.arc(p[0] - 13, p[1] - 6, 4, 0, 7); g.arc(p[0] + 14, p[1] - 4, 3.4, 0, 7); g.fill(); // reeds and bushes
    g.restore();
  }
  drawAqueductWater(g, tt) {
    const s = this.s; if (s.age < 2) return;
    if (this.aqKey !== mapVersion(s)) {
      this.aqKey = mapVersion(s);
      const set = watered(s); // only arches joined to the springs carry water
      const has = (x, y) => set.has(y * N + x), C = [21, 28];
      const tiles = [], ends = [];
      for (const i of set) {
        const x = i % N, y = (i / N) | 0, m = (has(x, y - 1) ? 1 : 0) | (has(x + 1, y) ? 2 : 0) | (has(x, y + 1) ? 4 : 0) | (has(x - 1, y) ? 8 : 0);
        const axisU = (m & 5) || !(m & 10); // the same rule as the sprite: along u (x) unless only x-neighbours… mirrored as drawn
        const sgn = axisU ? (y > C[1] ? -1 : 1) : (x > C[0] ? -1 : 1);
        tiles.push({ x, y, axisU: !!axisU, sgn });
        const deg = [1, 2, 4, 8].filter(b => m & b).length;
        if (deg <= 1) ends.push({ x, y, m, d: Math.hypot(x - C[0], y - C[1]) });
      }
      ends.sort((a, b) => a.d - b.d);
      this.aq = { tiles, end: set.size >= 3 && ends.length ? ends[0] : null };
    }
    const A = this.aq; if (!A || !A.tiles.length) return;
    const hid = this.occluder(), H = 34;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const t of A.tiles) {
      if (hid(t.x + 0.5, t.y + 0.5)) continue;
      for (let k = 0; k < 2; k++) {
        let f = (tt * 0.45 + k * 0.5 + ((t.x * 7 + t.y * 13) % 10) / 10) % 1; if (t.sgn < 0) f = 1 - f;
        const u = t.axisU ? [t.y + f, t.x + 0.5] : [t.y + 0.5, t.x + f]; // [y, x] along the run
        const p = this.gp(u[1], u[0]), q = this.gp(t.axisU ? u[1] : u[1] + 0.12 * t.sgn, t.axisU ? u[0] + 0.12 * t.sgn : u[0]);
        g.strokeStyle = 'rgba(170,220,255,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p[0], p[1] - H); g.lineTo(q[0], q[1] - H); g.stroke();
      }
    }
    g.restore();
    const E = A.end; if (!E) return;
    // the outlet: water falls from the channel into a round basin before the last arch
    const alongX = !!(E.m & 10) || !(E.m & 5); // the outlet opens on the arch's side facing the viewer
    const dx = alongX ? 0 : 1, dy = alongX ? 1 : 0;
    const ox = E.x + 0.5 + dx * 0.15, oy = E.y + 0.5 + dy * 0.15, top = this.gp(ox, oy), bx = E.x + 0.5 + dx * 0.62, by = E.y + 0.5 + dy * 0.62, bp = this.gp(bx, by);
    if (hid(bx, by)) return;
    g.fillStyle = '#b8a888'; g.beginPath(); g.ellipse(bp[0], bp[1], 9, 4.5, 0, 0, 7); g.fill();
    g.fillStyle = '#6a9ab8'; g.beginPath(); g.ellipse(bp[0], bp[1] - 1, 7, 3.3, 0, 0, 7); g.fill();
    const w = 1.4 + Math.sin(tt * 9) * 0.3;
    g.strokeStyle = 'rgba(200,235,255,0.85)'; g.lineWidth = w; g.beginPath(); g.moveTo(top[0], top[1] - H + 2); g.quadraticCurveTo(top[0] + (bp[0] - top[0]) * 0.8, top[1] - H * 0.5, bp[0], bp[1] - 2); g.stroke();
    for (let k = 0; k < 4; k++) { const a = tt * 3 + k * 1.6, r = 2 + ((tt * 4 + k) % 3); g.fillStyle = 'rgba(230,245,255,0.7)'; g.beginPath(); g.arc(bp[0] + Math.cos(a) * r, bp[1] - 2 + Math.sin(a) * r * 0.4, 0.8, 0, 7); g.fill(); }
    // a woman with a jar on her head, coming and going
    const ph = (tt * 0.12) % 1, side = ph < 0.5 ? ph * 2 : 2 - ph * 2, wx = bx + 0.25 + side * 1.4, wy = by + 0.35 + side * 0.4;
    if (!hid(wx, wy)) {
      const p = this.gp(wx, wy), dir = ph < 0.5 ? 1 : -1;
      g.save(); g.translate(p[0], p[1]); g.scale(1.3 * dir, 1.3);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0.4, 0, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#b8603a'; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(-1.1, -5.2); g.lineTo(1.1, -5.2); g.lineTo(1.6, 0); g.fill();
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.3, 1.1, 0, 7); g.fill();
      g.fillStyle = '#c8804a'; g.beginPath(); g.ellipse(0, -8.6, 1.4, 1.5, 0, 0, 7); g.fill(); g.fillRect(-0.5, -10.4, 1, 1); // the jar
      g.restore();
    }
  }
  // Before the Senate sits, the senators walk to the Curia from every quarter: white togas with the broad purple stripe.
  drawSenators(g, tt) {
    const s = this.s, S = s.senate;
    if (!S || S.motion) return;
    const left = S.next - s.t; if (!(left > 0 && left < 14)) return;
    const cu = s.b.find(b => b.k === 'curia'); if (!cu) return;
    if (this.senBizAt !== S.next) { this.senBizAt = S.next; this.senBiz = openDecrees(s).length > 0; } if (!this.senBiz) return; // no law left to debate: no procession that leads nowhere
    if (this.senKey !== S.next) { this.senKey = S.next; (this.events = this.events || []).push({ type: 'senate', x: cu.x, y: cu.y }); }
    const hid = this.occluder(), p01 = clamp(1 - left / 13, 0, 1), cx = cu.x + 0.5, cy = cu.y + 1.15; // the door faces the viewer
    if (this.senRoutesKey !== mapVersion(s) + ':' + cu.x + ',' + cu.y) { // routes over open ground, roads and the Forum only: never through a house
      this.senRoutesKey = mapVersion(s) + ':' + cu.x + ',' + cu.y;
      const open = (x, y) => { const o = buildingAt(s, Math.floor(x), Math.floor(y)); return !o || o.k === 'road' || o.k === 'forum' || o === cu; };
      const R = [];
      for (let i = 0; i < 48 && R.length < 12; i++) {
        const a = -1.2 + (i % 24) * 0.2 + (i >= 24 ? 0.1 : 0), r0 = i >= 24 ? 2.6 : 3.6;
        let ok = true; for (let u = 0.15; u <= 1; u += 0.12) { const r = 0.4 + (r0 - 0.4) * u; if (!open(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85) || hid(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85)) { ok = false; break; } }
        if (ok) R.push([a, r0]);
      }
      this.senRoutes = R;
    }
    const nR = this.senRoutes.length;
    for (let k = 0; nR && k < 12; k++) { // twelve senators; where routes are few, the later ones follow a little behind
      const [a0, r0] = this.senRoutes[k % nR], j = Math.floor(k / nR), a = a0 + (j % 2 ? 0.09 : -0.09) * Math.min(j, 1);
      const e = clamp(p01 * (1.25 + (k % 4) * 0.1) - j * 0.22, 0, 1);
      const r = r0 * (1 - e) + 0.4 + (k % 3) * 0.15, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.85;
      if (hid(x, y)) continue;
      const p = this.gp(x, y), dir = Math.cos(a) > 0 ? -1 : 1, bob = e < 1 ? Math.abs(Math.sin(tt * 6 + k)) * 0.5 : 0;
      g.save(); g.translate(p[0], p[1] - bob); g.scale(1.3 * dir, 1.3);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0.4, bob, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#f4f0e4'; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(-1.3, -5.4); g.lineTo(1.3, -5.4); g.lineTo(1.7, 0); g.fill();
      g.fillStyle = '#7a2a6a'; g.fillRect(-0.3, -5.4, 0.8, 5.4); // the latus clavus
      g.fillStyle = '#a8322a'; g.fillRect(-1.2, -0.5, 1, 0.5); g.fillRect(0.4, -0.5, 1, 0.5); // red senatorial shoes
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.5, 1.15, 0, 7); g.fill();
      g.fillStyle = k % 3 ? '#c8c0b0' : '#5a4a3a'; g.beginPath(); g.arc(-0.1, -6.9, 1.1, Math.PI, 0); g.fill(); // grey heads and dark
      g.restore();
    }
  }
  // Election day: the citizens crowd the Campus Martius (or the Forum, if the field is built over), togas and tunics, arms raised for their man, until the result is known.
  drawComitia(g, tt) {
    const s = this.s, C = s.comitia;
    if (!C || !(C.cand || s.t - C.at < 15)) return;
    const cs = this.campusSpot(), f = s.b.find(b => b.k === 'forum'); if (!cs && !f) return; // the centuries vote on the Campus Martius; if it is all built over, in the Forum
    const hid = this.occluder(), cx = cs ? cs.x + 0.5 : f.x + 1, cy = cs ? cs.y + 0.5 : f.y + 1, fade = C.cand ? 1 : clamp((15 - (s.t - C.at)) / 4, 0, 1);
    const cols = ['#f2eee2', '#f2eee2', '#c0703a', '#4a6a8a', '#8a3a2a', '#e8dcc0', '#6a7a3a'];
    g.save(); g.globalAlpha = fade;
    if (cs && !hid(cx, cy)) { // the saepta: wooden pens where each century files across its bridge to vote, with the presiding magistrate's platform at the end
      const L = (x0, y0, x1, y1, h) => { const a = this.gp(x0, y0), b = this.gp(x1, y1); g.beginPath(); g.moveTo(a[0], a[1] - h); g.lineTo(b[0], b[1] - h); g.stroke(); };
      g.strokeStyle = '#7a5a34'; g.lineWidth = 0.9;
      for (let i = 0; i <= 4; i++) { const x = cx - 0.8 + i * 0.4; L(x, cy - 0.55, x, cy + 0.55, 2.2); L(x, cy - 0.55, x, cy + 0.55, 4.2);
        for (let j = 0; j <= 2; j++) { const q = this.gp(x, cy - 0.55 + j * 0.55); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 4.6); g.stroke(); } }
      const T0 = this.gp(cx, cy - 0.85); g.fillStyle = '#b89a6a'; g.fillRect(T0[0] - 7, T0[1] - 5, 14, 5); g.fillStyle = '#8a6a44'; g.fillRect(T0[0] - 7, T0[1] - 1, 14, 1); // the tribunal
      g.fillStyle = '#f2eee2'; g.fillRect(T0[0] - 1.6, T0[1] - 11, 3.2, 6); g.fillStyle = '#9a2a1a'; g.fillRect(T0[0] - 1.6, T0[1] - 11, 3.2, 0.9); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(T0[0], T0[1] - 12.2, 1.2, 0, 7); g.fill(); // the consul, purple-bordered toga
    }
    const pts = [];
    for (let k = 0; k < 34; k++) { const a = k * 2.399, r = 1.25 + (k % 5) * 0.22; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, k]); }
    pts.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1])); // far to near
    for (const [x, y, k] of pts) {
      const o = buildingAt(s, Math.floor(x), Math.floor(y));
      const tr = mapOf(s).terr[Math.floor(y) * N + Math.floor(x)]; if (tr === T.WATER || tr === T.MARSH) continue; // no one votes in the reeds
      if (hid(x, y) || (o && o.k !== 'road' && o.k !== 'forum') || (o && o.k === 'forum' && y - o.y < 0.75)) continue; // no one stands on a roof (the basilica fills the Forum's back)
      const p = this.gp(x, y), dir = (x - cx) - (y - cy) > 0 ? -1 : 1, cheer = !C.cand && (k % 3 === 0), bob = cheer ? Math.abs(Math.sin(tt * 7 + k)) * 1.5 : Math.abs(Math.sin(tt * 2 + k)) * 0.3;
      g.save(); g.translate(p[0], p[1] - bob); g.scale(1.25 * dir, 1.25);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0.4, bob, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = cols[k % cols.length]; g.fillRect(-1.4, -5, 2.8, 5);
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.1, 1.15, 0, 7); g.fill();
      if (cheer || (C.cand && k % 7 === 0)) { g.strokeStyle = '#d9a37a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0.8, -4.4); g.lineTo(1.8, -8.6); g.stroke(); } // an arm raised
      g.restore();
    }
    g.restore();
  }
  // The Columna Rostrata of Duilius (260 BC): once the city has won a land across the sea, a column studded with Carthaginian rams stands at the Forum's corner.
  // The Twelve Tables (451–450 BC): once the Senate passes them, the laws stand in the Forum on twelve bronze tablets, for all to read (Livy 3.57).
  drawTables(g) {
    const s = this.s; this.tablesAt = null; if (s.age < 2 || s.age > 5 || !(s.senate && s.senate.passed.includes('tables'))) return;
    const f = s.b.find(b => b.k === 'forum'); if (!f) return;
    if (this.tabKey !== mapVersion(s)) {
      this.tabKey = mapVersion(s); this.tabSpot = null; const fs = BUILDINGS.forum.size || 2, m = mapOf(s), cand = [];
      for (let dy = -1; dy <= fs; dy++) for (let dx = -1; dx <= fs; dx++) if (dx < 0 || dy < 0 || dx >= fs || dy >= fs) cand.push([f.x + dx, f.y + dy]);
      cand.sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]));
      const free = cand.filter(([cx, cy]) => inBounds(cx, cy) && !buildingAt(s, cx, cy) && m.terr[idx(cx, cy)] !== T.WATER);
      this.tabSpot = free[4] || free[free.length - 1] || null; // past the Rostrata's corner and the Greek statues
    }
    if (!this.tabSpot) return;
    const x = this.tabSpot[0] + 0.5, y = this.tabSpot[1] + 0.5; if (this.occluder()(x, y)) return;
    this.tablesAt = this.tabSpot;
    const p = this.gp(x, y);
    g.save(); g.translate(p[0], p[1]); g.scale(1.3, 1.3);
    g.fillStyle = 'rgba(40,30,15,0.3)'; g.beginPath(); g.ellipse(2, 0, 10, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = '#6a4a2a'; g.fillRect(-9, -13, 18, 1.2); g.fillRect(-9, -1.5, 1.4, 1.5); g.fillRect(7.6, -1.5, 1.4, 1.5); g.fillRect(-9, -2.2, 18, 1); // the wooden stand
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const tx = -8.4 + c * 2.85, ty = -11.6 + r * 4.8;
      g.fillStyle = '#9a7a3a'; g.fillRect(tx, ty, 2.4, 4); g.fillStyle = '#c8a050'; g.fillRect(tx, ty, 2.4, 0.8); // bronze, catching the light
      g.fillStyle = 'rgba(60,40,10,0.5)'; for (let l = 0; l < 3; l++) g.fillRect(tx + 0.4, ty + 1.4 + l * 0.8, 1.6, 0.3); } // the lines of the law
    g.restore();
  }
  drawAraPacis(g) { // the Altar of Augustan Peace (13–9 BC) on the Campus Martius, if the Senate's altar was carved: a white marble screen round the altar, the procession in relief along it
    const s = this.s; this.paxAt = null; if (s.age < 4 || !(s.flags.keep && s.flags.keep.pax)) return;
    if (this.paxKey !== mapVersion(s) + ':' + (this.drillAt ? this.drillAt.join() : '')) {
      this.paxKey = mapVersion(s) + ':' + (this.drillAt ? this.drillAt.join() : ''); this.paxSpot = null; const m = mapOf(s), cs = this.campusSpot(), qs = this.quirinusSpot && this.quirinusSpot(), cand = [];
      for (let y = 7; y <= 24; y++) for (let x = 8; x <= 25; x++) { if (cs && Math.abs(cs.x - x) < 3 && Math.abs(cs.y - y) < 3) continue; if (qs && Math.abs(qs.x - x) < 2 && Math.abs(qs.y - y) < 2) continue; const D = this.drillAt; if (D && x >= D[0] - 2 && x <= D[0] + 3 && y >= D[1] - 2 && y <= D[1] + 3) continue; /* (clear of the legions' drill field) */ let tree = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m.terr[(y + dy) * N + x + dx] === T.MEADOW && hash2(x + dx, y + dy, 6) < 0.05) tree = true; /* no stray pine through the marble */ if (!tree && m.terr[y * N + x] === T.MEADOW) cand.push([Math.hypot(x + 0.5 - 16, y + 0.5 - 14), x, y]); }
      cand.sort((a, b) => a[0] - b[0]);
      const front = (x, y, n = 3) => { for (let dy = 0; dy <= n; dy++) for (let dx = 0; dx <= n; dx++) if (buildingAt(s, x + dx, y + dy)) return false; return true; }; // nothing in front to be painted over (the marks are drawn after the buildings)
      for (const [, x, y] of cand) if (this.markClear(x, y) && front(x, y)) { this.paxSpot = [x, y]; break; }
      if (!this.paxSpot) for (const [, x, y] of cand) if (this.markClear(x, y) && front(x, y, 2)) { this.paxSpot = [x, y]; break; }
    }
    if (!this.paxSpot) return; const [x, y] = this.paxSpot; if (this.occluder()(x + 0.5, y + 0.5)) return;
    this.paxAt = this.paxSpot;
    const c = [this.gp(x + 0.18, y + 0.18), this.gp(x + 0.82, y + 0.18), this.gp(x + 0.82, y + 0.82), this.gp(x + 0.18, y + 0.82)], H = 9;
    const face = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] - H); g.lineTo(a[0], a[1] - H); g.closePath(); g.fill(); };
    g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.moveTo(c[0][0], c[0][1] + 2); g.lineTo(c[1][0] + 3, c[1][1] + 2); g.lineTo(c[2][0], c[2][1] + 3); g.lineTo(c[3][0] - 3, c[3][1] + 2); g.closePath(); g.fill();
    face(c[0], c[1], '#d8d2c4'); face(c[0], c[3], '#cfc8b8'); // the far walls, seen inside
    const m0 = this.gp(x + 0.5, y + 0.5); g.fillStyle = '#e4ddcc'; g.fillRect(m0[0] - 5, m0[1] - 8, 10, 6); g.fillStyle = '#f2ecdc'; g.fillRect(m0[0] - 6, m0[1] - 9.5, 12, 2); // the altar itself, on its steps
    face(c[3], c[2], '#ece6d6'); face(c[2], c[1], '#ddd6c6'); // the near walls
    for (const [a, b] of [[c[3], c[2]], [c[2], c[1]]]) { // the relief: a frieze of acanthus below, the procession above
      g.strokeStyle = 'rgba(120,105,80,0.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(a[0], a[1] - H * 0.45); g.lineTo(b[0], b[1] - H * 0.45); g.stroke();
      for (let i = 1; i < 9; i++) { const u = i / 9, px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u; g.fillStyle = 'rgba(110,95,70,0.6)'; g.fillRect(px - 0.4, py - H * 0.92, 0.9, H * 0.4); g.beginPath(); g.arc(px, py - H * 0.95, 0.6, 0, 7); g.fill(); }
    }
    const d = this.gp(x + 0.5, y + 0.82); g.fillStyle = '#5a4a38'; g.fillRect(d[0] - 1.6, d[1] - H * 0.8, 3.2, H * 0.8); // the doorway, up its steps
    g.strokeStyle = '#f8f4ea'; g.lineWidth = 1; g.beginPath(); g.moveTo(c[3][0], c[3][1] - H); g.lineTo(c[2][0], c[2][1] - H); g.lineTo(c[1][0], c[1][1] - H); g.stroke(); // sun on the cornice
  }
  drawMarcus(g) { // the gilded bronze of Marcus Aurelius on horseback (c. AD 176), raised near the Capitol; it survived because it was taken for Constantine
    const s = this.s; this.marcusAt = null; if (s.age < 5 || (s.year < 176 && !(s.ev && s.ev.seen && s.ev.seen.marcomanni))) return; /* (raised for the German wars of 166–180: seen once their chapter is read) */
    const T0 = s.b.find(b => b.k === 'temple'); if (!T0) return;
    if (this.marKey !== mapVersion(s)) {
      this.marKey = mapVersion(s); this.marSpot = null; const m = mapOf(s), cand = [];
      for (let y = T0.y - 4; y <= T0.y + 6; y++) for (let x = T0.x - 4; x <= T0.x + 6; x++) { if (!inBounds(x, y) || buildingAt(s, x, y) || m.terr[idx(x, y)] === T.WATER || m.terr[idx(x, y)] === T.MARSH || hash2(x, y, 6) < 0.05) continue; if (buildingAt(s, x + 1, y) || buildingAt(s, x, y + 1) || buildingAt(s, x + 1, y + 1)) continue; cand.push([Math.hypot(x - T0.x - 1, y - T0.y - 2.5), x, y]); }
      cand.sort((a, b) => a[0] - b[0]); if (cand.length) this.marSpot = [cand[0][1], cand[0][2]];
    }
    if (!this.marSpot) return; const [x, y] = this.marSpot; if (this.occluder()(x + 0.5, y + 0.5)) return;
    this.marcusAt = this.marSpot;
    const p = this.gp(x + 0.5, y + 0.5), X = p[0], Y = p[1];
    g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.ellipse(X + 2, Y + 1, 9, 3.5, 0, 0, 7); g.fill();
    g.fillStyle = '#cfc6b2'; g.fillRect(X - 6, Y - 7, 12, 7); g.fillStyle = '#e6dfcd'; g.fillRect(X - 7, Y - 8.5, 14, 2); g.fillStyle = '#b6ac96'; g.fillRect(X + 2, Y - 7, 4, 7); // the marble pedestal
    const gold = g.createLinearGradient(X - 6, Y - 22, X + 6, Y - 9); gold.addColorStop(0, '#f4d47a'); gold.addColorStop(0.5, '#b88a2c'); gold.addColorStop(1, '#6e5418'); g.fillStyle = gold;
    g.beginPath(); g.ellipse(X, Y - 13, 5.2, 2.4, 0, 0, 7); g.fill(); // the horse's body
    g.fillRect(X - 4.2, Y - 12, 1.1, 3.5); g.fillRect(X - 1.8, Y - 12, 1.1, 3.5); g.fillRect(X + 2.6, Y - 12, 1.1, 3.5); // legs on the plinth
    g.save(); g.translate(X + 3.6, Y - 13); g.rotate(-0.6); g.fillRect(0, -1, 1.4, -4.2); g.restore(); // the raised foreleg
    g.beginPath(); g.moveTo(X + 4, Y - 14); g.lineTo(X + 6.5, Y - 18.5); g.lineTo(X + 7.8, Y - 17.6); g.lineTo(X + 5.8, Y - 13.2); g.closePath(); g.fill(); // neck and head
    g.fillRect(X - 1, Y - 19.5, 2.2, 5); g.beginPath(); g.arc(X + 0.1, Y - 20.6, 1.4, 0, 7); g.fill(); // the emperor
    g.strokeStyle = gold; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 1, Y - 18.5); g.lineTo(X + 4, Y - 19.8); g.stroke(); // his arm out, in the gesture of clemency
    g.fillStyle = 'rgba(255,240,190,0.7)'; g.fillRect(X - 3, Y - 14.6, 4, 0.8); // sun on the gilding
  }
  drawLateran(g) { // the Lateran basilica (begun c. 312–324): Constantine gives the Laterani's palace by the walls to the bishop of Rome after the Milvian Bridge; a long brick hall, clerestory and apse, timber roof
    const s = this.s; this.lateranAt = null; if (s.age < 6 || !(s.ev && s.ev.seen && s.ev.seen.milvian) || s.b.some(b => b.k === 'ecclesia')) return; // (once the city raises its own Christian Basilica, that is the Lateran)
    const C = s.b.find(b => b.k === 'colosseum') || s.b.find(b => b.k === 'forum'); if (!C) return;
    if (this.latKey !== mapVersion(s)) {
      this.latKey = mapVersion(s); this.latSpot = null; const m = mapOf(s), cand = [];
      const free = (x, y) => { for (let dy = 0; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (!inBounds(X, Y) || buildingAt(s, X, Y) || (dx < 2 && dy < 2 && (m.terr[idx(X, Y)] === T.WATER || m.terr[idx(X, Y)] === T.MARSH))) return false; } return true; };
      for (let y = C.y - 6; y <= C.y + 10; y++) for (let x = C.x - 2; x <= C.x + 12; x++) if (free(x, y) && !(this.marSpot && Math.abs(this.marSpot[0] - x) < 2 && Math.abs(this.marSpot[1] - y) < 2)) cand.push([Math.hypot(x - C.x - 5, y - C.y - 3), x, y]); // a little beyond the amphitheatre, toward the walls, as the Lateran lies from the Colosseum
      cand.sort((a, b) => a[0] - b[0]); if (cand.length) this.latSpot = [cand[0][1], cand[0][2]];
    }
    if (!this.latSpot) return; const [x, y] = this.latSpot; if (this.occluder()(x + 0.5, y + 0.5)) return;
    this.lateranAt = this.latSpot;
    const P = (u, v, h = 0) => { const q = this.gp(x + u, y + v); return [q[0], q[1] - h]; };
    const quad = (a, b, c, d, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
    const box = (u0, v0, u1, v1, h0, h1, wall, side, roof) => { // a brick block: two lit walls and a red-tiled pitched roof along u
      quad(P(u0, v1, h0), P(u1, v1, h0), P(u1, v1, h1), P(u0, v1, h1), wall); quad(P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1), side);
      const vm = (v0 + v1) / 2, r = h1 + (v1 - v0) * 5; quad(P(u0, v0, h1), P(u1, v0, h1), P(u1, vm, r), P(u0, vm, r), '#9a4a32'); quad(P(u0, vm, r), P(u1, vm, r), P(u1, v1, h1), P(u0, v1, h1), roof);
      g.fillStyle = '#7e3a26'; g.beginPath(); const e0 = P(u1, v0, h1), e1 = P(u1, vm, r), e2 = P(u1, v1, h1); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.lineTo(e2[0], e2[1]); g.closePath(); g.fill(); };
    const sh = P(0.15, 1.85); g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.ellipse(sh[0] + 6, sh[1] - 8, 20, 7, -0.45, 0, 7); g.fill();
    box(0.15, 0.3, 1.85, 0.62, 0, 6, '#b8754e', '#a0623e', '#b65a3c'); // the north aisle
    box(0.15, 1.38, 1.85, 1.7, 0, 6, '#c07e56', '#a8694a', '#c0643f'); // the south aisle, in the light
    box(0.15, 0.62, 1.85, 1.38, 0, 13, '#c88a60', '#ad714c', '#c86a44'); // the nave rises above them
    for (let i = 0; i < 6; i++) { const a = P(0.35 + i * 0.25, 1.38, 9), b = P(0.35 + i * 0.25, 1.38, 11.5); g.strokeStyle = 'rgba(70,40,24,0.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } // the clerestory windows
    const ap = P(0.1, 1, 0); g.fillStyle = '#a8673f'; g.beginPath(); g.ellipse(ap[0] - 1, ap[1] - 5, 6, 7.5, 0, Math.PI * 0.5, Math.PI * 1.5); g.fill(); // the apse at the west end (the Lateran faced east)
    const f = P(1.85, 1, 13); g.strokeStyle = '#f0e0b0'; g.lineWidth = 1; g.beginPath(); g.moveTo(f[0], f[1] + 3); g.lineTo(f[0], f[1] + 8); g.moveTo(f[0] - 2, f[1] + 4.5); g.lineTo(f[0] + 2, f[1] + 6.5); g.moveTo(f[0] + 2, f[1] + 4.5); g.lineTo(f[0] - 2, f[1] + 6.5); g.stroke(); // the Chi-Rho over the door
    const d = P(1.85, 1, 0); g.fillStyle = '#4a3020'; g.fillRect(d[0] - 1.5, d[1] - 5, 3, 5); // the door
  }
  drawAurea(g, tt) { // Nero's Golden House (AD 64–68), if it was built on the ashes: its lake, a gilded portico, and the bronze Colossus; Vespasian drains the lake for the Colosseum
    const s = this.s; this.aureaAt = null; if (s.age !== 4 || !(s.flags.keep && s.flags.keep.aurea) || s.b.some(b => b.k === 'colosseum')) return;
    if (this.aurKey !== mapVersion(s)) {
      this.aurKey = mapVersion(s); this.aurSpot = null; const m = mapOf(s), cand = [];
      const free = (x, y) => { for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (!inBounds(X, Y) || buildingAt(s, X, Y) || m.terr[idx(X, Y)] !== T.MEADOW || hash2(X, Y, 6) < 0.05) return false; } for (let dy = 0; dy <= 4; dy++) for (let dx = 0; dx <= 5; dx++) if (buildingAt(s, x + dx, y + dy)) return false; return true; };
      for (let y = 14; y <= 34; y++) for (let x = 18; x <= 38; x++) if (free(x, y)) cand.push([Math.hypot(x + 1.5 - 28, y + 1 - 26), x, y]);
      cand.sort((a, b) => a[0] - b[0]); if (cand.length) this.aurSpot = [cand[0][1], cand[0][2]];
    }
    if (!this.aurSpot) return; const [x, y] = this.aurSpot; if (this.occluder()(x + 1.5, y + 1)) return;
    this.aureaAt = this.aurSpot;
    const c = this.gp(x + 1.5, y + 1), q = [this.gp(x + 0.1, y + 0.1), this.gp(x + 2.9, y + 0.1), this.gp(x + 2.9, y + 1.9), this.gp(x + 0.1, y + 1.9)];
    g.save(); g.fillStyle = '#c8b890'; g.beginPath(); q.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.fill(); // the lake's stone rim
    const w = [this.gp(x + 0.35, y + 0.35), this.gp(x + 2.65, y + 0.35), this.gp(x + 2.65, y + 1.65), this.gp(x + 0.35, y + 1.65)];
    const lg = g.createLinearGradient(w[0][0], w[0][1], w[2][0], w[2][1]); lg.addColorStop(0, '#5a8ab0'); lg.addColorStop(1, '#3a6a90'); g.fillStyle = lg;
    g.beginPath(); w.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(230,240,250,0.5)'; g.lineWidth = 0.8; for (let i = 0; i < 4; i++) { const ph = (tt * 0.4 + i * 0.27) % 1, px = c[0] - 18 + i * 12, py = c[1] - 2 + Math.sin(i * 2) * 3; g.beginPath(); g.moveTo(px - 4 * ph, py); g.lineTo(px + 4 * ph, py); g.stroke(); }
    const back = [q[0], q[1]], H = 8; // the gilded portico along the far shore
    g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(back[0][0], back[0][1]); g.lineTo(back[1][0], back[1][1]); g.lineTo(back[1][0], back[1][1] - H); g.lineTo(back[0][0], back[0][1] - H); g.closePath(); g.fill();
    g.fillStyle = '#9a8a6a'; for (let i = 1; i < 12; i++) { const u = i / 12, px = back[0][0] + (back[1][0] - back[0][0]) * u, py = back[0][1] + (back[1][1] - back[0][1]) * u; g.fillRect(px - 0.4, py - H + 1.5, 0.9, H - 1.5); }
    g.fillStyle = '#d8a830'; g.beginPath(); g.moveTo(back[0][0] - 1, back[0][1] - H); g.lineTo(back[1][0] + 1, back[1][1] - H); g.lineTo(back[1][0], back[1][1] - H - 3); g.lineTo(back[0][0], back[0][1] - H - 3); g.closePath(); g.fill(); // the gilded roof
    g.fillStyle = 'rgba(255,240,160,0.7)'; g.fillRect((back[0][0] + back[1][0]) / 2 - 3, (back[0][1] + back[1][1]) / 2 - H - 2.6, 6, 0.8);
    const k = this.gp(x + 3.3, y + 1.9); g.translate(k[0], k[1]); // the Colossus of Nero, thirty metres of bronze as the sun god
    g.fillStyle = 'rgba(30,20,10,0.3)'; g.beginPath(); g.ellipse(0, 0, 5, 1.6, 0, 0, 7); g.fill();
    g.fillStyle = '#b8b0a0'; g.fillRect(-3, -4, 6, 4); g.fillStyle = '#8a6a32'; g.fillRect(-1.6, -24, 3.2, 20); g.fillRect(-2.6, -18, 5.2, 7);
    g.strokeStyle = '#8a6a32'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(1.6, -20); g.lineTo(4.5, -27); g.stroke(); // the raised arm
    g.fillStyle = '#9a7a3a'; g.beginPath(); g.arc(0, -26, 2, 0, 7); g.fill();
    g.strokeStyle = '#f0c850'; g.lineWidth = 0.7; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * 2.4, -26 + Math.sin(a) * 2.4); g.lineTo(Math.cos(a) * 4.6, -26 + Math.sin(a) * 4.6); g.stroke(); } // its crown of rays
    g.restore();
  }
  drawRostrata(g) {
    const s = this.s, W = s.world; if (!W || s.age < 3 || s.age > 5) return;
    if (!W.owned.some(id => ['sicilia', 'sardinia', 'hispania', 'africa', 'graecia', 'asia', 'syria', 'aegyptus'].includes(id)) && !(s.flags.marks && s.flags.marks.rostrata)) return; // (or Duilius' own victory at Mylae, 260 BC, for which it was raised)
    const f = s.b.find(b => b.k === 'forum'); if (!f) return;
    if (this.rostKey !== mapVersion(s)) { // the first open tile around the Forum, nearest its front
      this.rostKey = mapVersion(s); this.rostrataAt = null; const fs = BUILDINGS.forum.size || 2, m = mapOf(s), cand = [];
      for (let dy = -1; dy <= fs; dy++) for (let dx = -1; dx <= fs; dx++) if (dx < 0 || dy < 0 || dx >= fs || dy >= fs) cand.push([f.x + dx, f.y + dy]);
      cand.sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]));
      const free = cand.filter(([cx, cy]) => inBounds(cx, cy) && !buildingAt(s, cx, cy) && m.terr[idx(cx, cy)] !== T.WATER);
      if (free[0]) this.rostrataAt = [free[0][0] + 0.5, free[0][1] + 0.5];
      this.spoilsTiles = free.slice(1, 4).map(([cx, cy]) => [cx + 0.5, cy + 0.5]);
    }
    this.spoilsAt = W.owned.includes('graecia') ? this.spoilsTiles || [] : [];
    this.drawSpoils(g);
    if (!this.rostrataAt) return;
    const [x, y] = this.rostrataAt; if (this.occluder()(x, y)) return;
    const p = this.gp(x, y);
    g.save(); g.translate(p[0], p[1]); g.scale(1.3, 1.3);
    g.fillStyle = 'rgba(40,30,15,0.3)'; g.beginPath(); g.ellipse(3, 0, 6, 2, 0, 0, 7); g.fill();
    g.fillStyle = '#d8ccb0'; g.fillRect(-3.5, -3, 7, 3); // plinth
    const cg = g.createLinearGradient(-2, 0, 2, 0); cg.addColorStop(0, '#f2ead6'); cg.addColorStop(1, '#bfb092');
    g.fillStyle = cg; g.fillRect(-1.8, -26, 3.6, 23); // shaft
    for (let k = 0; k < 4; k++) { // the prows of captured ships, in pairs, their rams of bronze
      const yy = -7 - k * 5, d = k % 2 ? 1 : -1;
      g.fillStyle = '#6a4a2a'; g.beginPath(); g.moveTo(d * 1.8, yy - 1.6); g.lineTo(d * 4.6, yy - 0.6); g.lineTo(d * 1.8, yy + 1.2); g.closePath(); g.fill();
      g.fillStyle = '#b08a3a'; g.beginPath(); g.moveTo(d * 4.2, yy - 0.9); g.lineTo(d * 6, yy - 0.3); g.lineTo(d * 4.2, yy + 0.3); g.closePath(); g.fill();
    }
    g.fillStyle = '#e6dcc4'; g.fillRect(-2.4, -27.2, 4.8, 1.4); // capital
    g.fillStyle = '#b08a3a'; g.fillRect(-0.8, -31.5, 1.6, 4.3); g.beginPath(); g.arc(0, -32.4, 1, 0, 7); g.fill(); // Duilius in bronze
    g.restore();
  }
  // The spoils of Corinth (146 BC): Greek statues Mummius brought to Rome stand on their bases around the Forum, marble and bronze.
  drawSpoils(g) {
    const hid = this.occluder();
    this.spoilsAt.forEach(([x, y], i) => {
      if (hid(x, y)) return;
      const p = this.gp(x, y), bronze = i === 1;
      g.save(); g.translate(p[0], p[1]); g.scale(1.25, 1.25);
      g.fillStyle = 'rgba(40,30,15,0.3)'; g.beginPath(); g.ellipse(2, 0, 5, 1.6, 0, 0, 7); g.fill();
      g.fillStyle = '#cfc2a4'; g.fillRect(-3, -5, 6, 5); g.fillStyle = '#e8dec6'; g.fillRect(-3.4, -5.8, 6.8, 1.2); // the base
      const c1 = bronze ? '#8a6a3a' : '#f2ead8', c2 = bronze ? '#5a4220' : '#c9bc9e';
      const gr = g.createLinearGradient(-2, 0, 2, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr;
      g.beginPath(); g.moveTo(-1.6, -5.8); g.lineTo(-1.2, -11); g.lineTo(-1.8, -15); g.lineTo(1.8, -15); g.lineTo(1.2, -11); g.lineTo(1.6, -5.8); g.closePath(); g.fill(); // body in contrapposto
      g.beginPath(); g.arc(0, -16.6, 1.5, 0, 7); g.fill(); // head
      g.strokeStyle = c2; g.lineWidth = 1; g.beginPath();
      if (i === 0) { g.moveTo(1.6, -14); g.lineTo(3.6, -17.5); } // an arm raised, an athlete's
      else if (i === 1) { g.moveTo(-1.6, -14); g.lineTo(-3.4, -10); g.moveTo(1.6, -14); g.lineTo(3.4, -12); g.lineTo(5.5, -12.8); } // a spear-bearer
      else { g.moveTo(1.6, -14); g.lineTo(2.6, -10.5); } // a goddess at rest
      g.stroke(); g.restore();
    });
  }
  // The legions raised drill beside the barracks by day: a century in ranks for each legion, red shields, a centurion with a crest pacing the line.
  drawDrill(g, tt, n) {
    const s = this.s, W = s.world; if (!W || s.age < 3 || n >= 0.5) return;
    const L = Math.min(4, W.legions); if (L < 1) return;
    const bk = s.b.find(b => b.k === 'barracks'); if (!bk) return;
    if (this.drillKey !== mapVersion(s) + ':' + bk.id) { // the nearest open ground, a 2×2 field of meadow or dirt
      this.drillKey = mapVersion(s) + ':' + bk.id; this.drillAt = null;
      const m = mapOf(s), free = (x, y) => inBounds(x, y) && !buildingAt(s, x, y) && (m.terr[idx(x, y)] === T.MEADOW || m.terr[idx(x, y)] === T.FOREST && false);
      let best = null;
      for (let r = 2; r <= 5 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = bk.x + dx, y = bk.y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(x, y) && free(x + 1, y) && free(x, y + 1) && free(x + 1, y + 1)) { best = [x, y]; break; }
      }
      this.drillAt = best;
    }
    if (!this.drillAt) return;
    const hid = this.occluder(), [fx, fy] = this.drillAt, sway = Math.sin(tt * 0.45) * 0.35, step = Math.floor(tt * 3) % 2;
    const men = [];
    for (let row = 0; row < L; row++) for (let col = 0; col < 5; col++) men.push([fx + 0.35 + col * 0.3 + sway, fy + 0.3 + row * 0.38, row, col]);
    men.push([fx + 0.2 + sway + Math.sin(tt * 0.9) * 0.5, fy + 0.15 + L * 0.38, -1, 0]); // the centurion walks before the ranks
    men.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    for (const [x, y, row, col] of men) {
      if (hid(x, y)) continue;
      const p = this.gp(x, y), cen = row < 0, bob = (step + col + row) % 2 ? 0.5 : 0;
      g.save(); g.translate(p[0], p[1] - bob); g.scale(1.3, 1.3);
      g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(0.4, bob, 2, 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#4a3a2a'; g.fillRect(-1, -1.4, 0.8, 1.4); g.fillRect(0.3, -1.4, 0.8, 1.4); // legs
      g.fillStyle = cen ? '#8a2a20' : '#a8322a'; g.fillRect(-1.4, -5, 2.8, 3.8); // tunic
      g.fillStyle = '#9a9aa0'; g.fillRect(-1.4, -5, 2.8, 1.6); // mail
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.1, 1.1, 0, 7); g.fill();
      g.fillStyle = '#b08a3a'; g.beginPath(); g.arc(0, -6.6, 1.2, Math.PI, 0); g.fill(); // bronze helmet
      if (cen) { g.fillStyle = '#c03a2a'; g.fillRect(-2, -8.4, 4, 1.1); g.strokeStyle = '#6a4a2a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(2, -4); g.lineTo(3.2, 0); g.stroke(); } // the transverse crest, the vine staff
      else {
        g.fillStyle = '#a8322a'; g.fillRect(-2.6, -5.2, 1.6, 4.2); g.fillStyle = '#e0b850'; g.fillRect(-2.1, -3.4, 0.7, 0.7); // the scutum and its boss
        g.strokeStyle = '#5a4a3a'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(1.3, -2); g.lineTo(1.9, -9); g.stroke(); // the pilum
      }
      g.restore();
    }
  }
  // Two Vestals in white, veiled, walk slowly round each shrine of Vesta; at night one keeps watch by the door, for the fire must not go out.
  drawVestals(g, tt, n) {
    const s = this.s, hid = this.occluder(); let c = 0;
    for (const b of s.b) {
      if (b.k !== 'shrine' || ++c > 4) continue;
      for (let k = 0; k < 2; k++) {
        if (n >= 0.5 && k) continue;
        const a = n >= 0.5 ? 1.2 : tt * 0.18 + k * Math.PI + b.id;
        const x = b.x + 0.5 + Math.cos(a) * 0.62, y = b.y + 0.5 + Math.sin(a) * 0.62;
        if (hid(x, y)) continue;
        const p = this.gp(x, y), dir = Math.cos(a + Math.PI / 2) - Math.sin(a + Math.PI / 2) >= 0 ? 1 : -1;
        g.save(); g.translate(p[0], p[1]); g.scale(1.3 * dir, 1.3);
        g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(0.5, 0, 2.2, 0.8, 0, 0, 7); g.fill();
        g.fillStyle = '#f6f2e6'; g.beginPath(); g.moveTo(-1.8, 0); g.lineTo(-1.2, -5.4); g.lineTo(1.2, -5.4); g.lineTo(1.8, 0); g.fill(); // the white stola
        g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0.2, -6.6, 1.2, 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-1.5, -6.2); g.quadraticCurveTo(0, -9.2, 1.4, -6.8); g.lineTo(-1.3, -3.6); g.closePath(); g.fill(); // the suffibulum veil
        g.restore();
      }
    }
  }
  // 509 BC: the last king leaves. Tarquin and Tullia ride out in a covered cart with their guards, down the
  // triumph route from the Capitol to the city's edge, while Brutus's citizens line the way and shake their fists.
  drawExile(g, dt, tt) {
    const s = this.s, F = s.flags.exile;
    if (F === undefined) { this.exile = null; return; }
    if (!this.exile || this.exile.from !== F) {
      const P = s.t - F < 10 ? this.triumphPath() : null;
      this.exile = { from: F, path: P ? P.slice().reverse() : null, head: 1.5 };
      if (this.exile.path) (this.events = this.events || []).push({ type: 'exile' });
    }
    const E = this.exile, P = E.path; if (!P) return;
    const len = P.length - 1; E.head += dt * 0.7;
    if (E.head - 3 > len + 1) { E.path = null; return; }
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, (P[i + 1][0] - P[i][0]) - (P[i + 1][1] - P[i][1])]; };
    const hid = this.occluder();
    // citizens along the first stretch, jeering
    for (let k = 0; k < 14; k++) {
      const d = 1 + k * 0.8; if (d > len) break;
      const [x, y] = at(d), side = k % 2 ? 0.45 : -0.45; if (hid(x + side, y - side)) continue;
      const p = this.gp(x + side, y - side); person(g, p[0], p[1], k + 2);
      g.strokeStyle = '#d9a37a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(p[0] + 1, p[1] - 4); g.lineTo(p[0] + 2, p[1] - 7 - Math.abs(Math.sin(tt * 7 + k)) * 1.5); g.stroke(); // a raised fist
    }
    for (let k = 4; k >= 0; k--) { // two guards ahead, the cart, two guards behind
      const d = E.head - k * 0.55; if (d < 0 || d > len + 0.3) continue;
      const [x, y, sd] = at(d); if (hid(x, y)) continue;
      const p = this.gp(x, y), dir = sd >= 0 ? 1 : -1;
      if (k === 2) { // the covered cart and its mule, the king in purple and the queen
        g.save(); g.translate(p[0], p[1]); g.scale(1.4 * dir, 1.4);
        g.fillStyle = 'rgba(40,30,15,0.25)'; g.beginPath(); g.ellipse(0, 1, 8, 2, 0, 0, 7); g.fill();
        g.fillStyle = '#6a5a4a'; g.beginPath(); g.ellipse(7, -3.5, 3, 1.6, 0, 0, 7); g.fill(); g.fillRect(9, -6, 1.2, 3); // the mule
        g.fillStyle = '#5a3a20'; g.fillRect(-5, -4, 9, 3); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(-3, -0.8, 1.6, 0, 7); g.arc(2, -0.8, 1.6, 0, 7); g.fill();
        g.fillStyle = '#5a2058'; g.fillRect(-3.5, -8, 2.4, 4); g.fillStyle = '#c8a070'; g.fillRect(-0.6, -7.6, 2.2, 3.6); // Tarquin, Tullia
        g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-2.3, -9, 1.1, 0, 7); g.arc(0.5, -8.6, 1, 0, 7); g.fill();
        g.fillStyle = '#d8b040'; g.fillRect(-3.3, -10.4, 2, 0.6);
        g.restore();
      } else this.warrior(g, x, y, ['#8a3a2a', '#7a5a3a', '#6a4a8a'][k % 3], false, tt, k, dir);
    }
  }
  // A campaign begins: the legions march out from the Capitol to the city's edge behind their eagle.
  drawMarch(g, dt, tt) {
    const s = this.s, F = s.flags.march;
    if (!F) { this.march = null; return; }
    if (!this.march || this.march.from !== F.from) {
      const P = s.t - F.from < 10 ? this.triumphPath() : null;
      this.march = { from: F.from, path: P ? P.slice().reverse() : null, head: 1, n: Math.min(18, 4 + F.k * 4) };
      if (s.t - F.from < 10) (this.events = this.events || []).push({ type: 'march', to: F.to, seen: !!this.march.path });
    }
    const M = this.march, P = M.path; if (!P) return;
    const len = P.length - 1, ROW = 0.42; M.head += dt * 0.9;
    if (M.head - (M.n / 2) * ROW > len + 1) { M.path = null; return; }
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, (P[i + 1][0] - P[i][0]) - (P[i + 1][1] - P[i][1])]; };
    const hid = this.occluder();
    for (let k = M.n; k >= 0; k--) {
      const d = M.head - Math.ceil(k / 2) * ROW; if (d < 0 || d > len + 0.3) continue;
      const [x0, y0, sd] = at(d), side = k === 0 ? 0 : (k % 2 ? 0.16 : -0.16), x = x0 + side, y = y0 - side; if (hid(x, y)) continue;
      const dir = sd >= 0 ? 1 : -1;
      if (k === 0) { // the aquilifer with the eagle standard
        const p = this.gp(x, y); this.warrior(g, x, y, '#a83228', false, tt, 0, dir);
        g.strokeStyle = '#5a4020'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p[0] + 2 * dir, p[1] - 4); g.lineTo(p[0] + 2 * dir, p[1] - 20); g.stroke();
        g.fillStyle = '#e0b840'; g.beginPath(); g.moveTo(p[0] + 2 * dir - 4, p[1] - 21); g.quadraticCurveTo(p[0] + 2 * dir, p[1] - 25, p[0] + 2 * dir + 4, p[1] - 21); g.lineTo(p[0] + 2 * dir, p[1] - 19); g.fill();
      } else this.warrior(g, x, y, '#a83228', false, tt, k, dir);
    }
  }
  // AD 410: Alaric's Goths come in from the outer gate along the triumph's road, long shields and a draco standard at their head
  drawGoths(g, dt, tt) {
    const s = this.s, F = s.flags.goths;
    if (!F) { this.goths = null; return; }
    if (!this.goths || this.goths.from !== F.from) this.goths = { from: F.from, path: s.t - F.from < 10 ? this.triumphPath() : null, head: 0, n: 24 };
    const M = this.goths, P = M.path; if (!P) return;
    const len = P.length - 1, ROW = 0.42; M.head += dt * 0.8;
    if (M.head - (M.n / 2) * ROW > len + 1) { M.path = null; return; }
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, (P[i + 1][0] - P[i][0]) - (P[i + 1][1] - P[i][1])]; };
    const hid = this.occluder(), COL = ['#6b5a3a', '#4a5a6a', '#7a4a2a'];
    for (let k = M.n; k >= 0; k--) {
      const d = M.head - Math.ceil(k / 2) * ROW; if (d < 0 || d > len + 0.3) continue;
      const [x0, y0, sd] = at(d), side = k === 0 ? 0 : (k % 2 ? 0.17 : -0.17), x = x0 + side, y = y0 - side; if (hid(x, y)) continue;
      const dir = sd >= 0 ? 1 : -1;
      this.warrior(g, x, y, COL[k % 3], true, tt, k, dir);
      if (k === 0) { // the draco: a dragon's head on a pole, its cloth tail streaming in the wind
        const p = this.gp(x, y), px = p[0] + 2 * dir, w = Math.sin(tt * 6) * 1.5;
        g.strokeStyle = '#4a3420'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, p[1] - 4); g.lineTo(px, p[1] - 21); g.stroke();
        g.fillStyle = '#b8b0a0'; g.beginPath(); g.ellipse(px, p[1] - 22, 2.4, 1.5, 0, 0, 7); g.fill();
        g.strokeStyle = '#a8322a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px - 2 * dir, p[1] - 22); g.quadraticCurveTo(px - 6 * dir, p[1] - 22 + w, px - 10 * dir, p[1] - 21 - w); g.stroke();
      }
    }
  }
  // After the Secession (494 BC) the plebs come back down from the Sacred Mount: a long column of families with bundles,
  // in the triumph's path, back to the Forum.
  drawPlebs(g, dt, tt) {
    const F = this.s.flags && this.s.flags.plebs;
    if (!F) { this.plebs = null; return; }
    if (!this.plebs || this.plebs.from !== F.from) {
      const path = this.s.t - F.from < 10 ? this.triumphPath() : null;
      this.plebs = { from: F.from, path, head: 0 };
      if (path) (this.events = this.events || []).push({ type: 'plebs' });
    }
    const P = this.plebs.path; if (!P) return;
    const ROW = 0.38, n = 26, len = P.length - 1;
    this.plebs.head += dt * 0.7;
    const head = this.plebs.head;
    if (head - n * ROW > len + 1) { this.plebs.path = null; return; }
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
    const hid = this.occluder(), cols = ['#8a6a48', '#a0522d', '#6b7a8a', '#9a8a5a', '#7a5a7a', '#b08050'];
    for (let k = n - 1; k >= 0; k--) {
      const d = head - k * ROW; if (d < 0 || d > len + 0.3) continue;
      const side = (k % 3 - 1) * 0.18, [x0, y0] = at(d), x = x0 + side, y = y0 - side; if (hid(x, y)) continue;
      const p = this.gp(x, y), bob = Math.abs(Math.sin(tt * 7 + k)) * 1.2, small = k % 5 === 2; // some are children
      const h = small ? 5 : 8, c = cols[(k * 7) % cols.length];
      g.fillStyle = 'rgba(30,20,10,0.25)'; g.beginPath(); g.ellipse(p[0], p[1], 3, 1.3, 0, 0, 7); g.fill();
      g.fillStyle = c; g.fillRect(p[0] - 1.8, p[1] - h - bob, 3.6, h);
      g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(p[0], p[1] - h - 1.6 - bob, small ? 1.2 : 1.6, 0, 7); g.fill();
      if (!small && k % 2 === 0) { g.fillStyle = '#c8b088'; g.beginPath(); g.ellipse(p[0] + 2.4, p[1] - h - 1 - bob, 2.6, 2, 0, 0, 7); g.fill(); g.strokeStyle = '#6a5030'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(p[0] + 0.5, p[1] - h + 2 - bob); g.lineTo(p[0] + 3.4, p[1] - h - 2.4 - bob); g.stroke(); } // a bundle on a stick
    }
  }
  // The lustrum (every five years, after the census): the censors lead the suovetaurilia round the city, a boar, a ram
  // and a garlanded bull, with a flute-player and the victimarii, along the triumph's road.
  drawLustrum(g, dt, tt) {
    const F = this.s.flags && this.s.flags.lustrum;
    if (!F) { this.lustrum = null; return; }
    if (!this.lustrum || this.lustrum.from !== F.from) {
      const path = this.s.t - F.from < 10 ? this.triumphPath() : null;
      this.lustrum = { from: F.from, path, head: 0 };
      if (path) (this.events = this.events || []).push({ type: 'lustrum' });
    }
    const P = this.lustrum.path; if (!P) return;
    const order = ['flute', 'censor', 'censor', 'pig', 'ram', 'bull', 'axe', 'axe', 'toga', 'toga', 'toga'], ROW = 0.55, len = P.length - 1;
    this.lustrum.head += dt * 0.55;
    const head = this.lustrum.head;
    if (head - order.length * ROW > len + 1) { this.lustrum.path = null; return; }
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, (P[i + 1][0] - P[i][0]) - (P[i + 1][1] - P[i][1])]; };
    const hid = this.occluder();
    for (let k = order.length - 1; k >= 0; k--) {
      const d = head - k * ROW; if (d < 0 || d > len + 0.3) continue;
      const [x, y, sd] = at(d); if (hid(x, y)) continue;
      if (order[k] === 'bull') this.lustrum.at = [x, y, performance.now()]; // for the tooltip
      const p = this.gp(x, y), dir = sd >= 0 ? 1 : -1, step = Math.abs(Math.sin(tt * 6 + k)) * 0.8, w = order[k];
      const sc = (w === 'pig' || w === 'ram' || w === 'bull') ? 1.65 : 1.3;
      g.save(); g.translate(p[0], p[1]); g.scale(sc * dir, sc);
      g.fillStyle = 'rgba(40,30,15,0.22)'; g.beginPath(); g.ellipse(0, 0, w === 'bull' ? 5 : 2.4, 1, 0, 0, 7); g.fill();
      if (w === 'pig' || w === 'ram' || w === 'bull') {
        const L = w === 'bull' ? 4.5 : 3, H = w === 'bull' ? 3.6 : 2.4, col = w === 'pig' ? '#d8a8a0' : w === 'ram' ? '#efe8d8' : '#f2ede2';
        g.fillStyle = sh(col, 0.75); for (const lx of [-L + 0.8, L - 1.4]) g.fillRect(lx, -H * 0.55, 0.9, H * 0.55 + (step > 0.4 ? 0 : -0.3)); // legs
        g.fillStyle = col; g.beginPath(); g.ellipse(0, -H * 0.9, L, H * 0.5, 0, 0, 7); g.fill(); // body
        g.beginPath(); g.ellipse(L + 0.6, -H * (w === 'pig' ? 0.8 : 1.15), w === 'bull' ? 1.6 : 1.1, w === 'bull' ? 1.2 : 0.9, 0, 0, 7); g.fill(); // head
        if (w === 'ram') { g.strokeStyle = '#a89878'; g.lineWidth = 0.7; g.beginPath(); g.arc(L + 0.4, -H * 1.25, 0.8, 0, 5); g.stroke(); }
        if (w === 'bull') { g.strokeStyle = '#d8c8a0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(L + 0.2, -H * 1.5); g.lineTo(L + 1.4, -H * 1.9); g.stroke(); g.strokeStyle = '#4a8a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(L - 0.5, -H * 1.1); g.lineTo(L - 0.5, -H * 0.5); g.stroke(); g.fillStyle = '#c83a3a'; g.fillRect(-1, -H * 1.42, 2, 0.8); } // horns, a garland, a red fillet on its back
        if (w === 'pig') { g.fillStyle = '#c88880'; g.fillRect(L + 1.4, -H * 0.85, 0.6, 0.6); }
      } else {
        const robe = w === 'censor' ? '#f4f0e4' : w === 'axe' ? '#c0703a' : w === 'flute' ? '#e8dcc0' : '#ece6d6';
        g.fillStyle = robe; g.fillRect(-1.4, -5.2 - step * 0.3, 2.8, 5.2);
        if (w === 'censor') { g.fillStyle = '#7a2a6a'; g.fillRect(-1.4, -5.2 - step * 0.3, 0.6, 5.2); } // the purple border of the toga praetexta
        g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(0, -6.3 - step * 0.3, 1.1, 0, 7); g.fill();
        if (w === 'censor') { g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(0, -6.7 - step * 0.3, 1.2, Math.PI, 0); g.fill(); } // head veiled for the rite
        if (w === 'axe') { g.strokeStyle = '#6a4a2a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(1.2, -3); g.lineTo(1.2, -8); g.stroke(); g.fillStyle = '#b8b8b0'; g.fillRect(1.2, -8, 1.4, 1.2); }
        if (w === 'flute') { g.strokeStyle = '#a07a3a'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0.6, -6); g.lineTo(2.6, -4.4); g.moveTo(0.6, -6); g.lineTo(2.8, -5.4); g.stroke(); }
      }
      g.restore();
    }
  }
  drawTriumph(g, dt, tt) {
    const T0 = this.s.flags && this.s.flags.triumph;
    if (!T0) { this.triumph = null; return; }
    if (!this.triumph || this.triumph.from !== T0.from) {
      const path = this.s.t - T0.from < 10 ? this.triumphPath() : null; // a victory long past (an old save) is not marched again
      this.triumph = { from: T0.from, path, head: T0.head || 0 };
      if (path) (this.events = this.events || []).push({ type: 'triumph' });
    }
    const P = this.triumph.path; if (!P) return;
    const ROW = 0.55, members = 18, len = P.length - 1;
    this.triumph.head += dt * 0.8;
    const head = this.triumph.head;
    if (head - members * ROW > len + 2) { this.triumph.path = null; return; } // all have reached the Capitol
    const at = d => { d = clamp(d, 0, len); const i = Math.min(len - 1, Math.floor(d)), f = d - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f, (P[i + 1][0] - P[i][0]) - (P[i + 1][1] - P[i][1])]; };
    for (let k = members - 1; k >= 0; k--) {
      const d = head - k * ROW; if (d < 0 || d > len + 0.3) continue;
      const [x, y, sd] = at(d), p = this.gp(x, y), dir = sd >= 0 ? 1 : -1, step = Math.sin(tt * 8 + k) * 0.6;
      if (k === 7) { // the triumphator: four white horses and a gilded chariot, the general in purple wearing laurel
        g.save(); g.translate(p[0], p[1]); g.scale(dir * 1.4, 1.4);
        g.fillStyle = 'rgba(40,30,10,0.3)'; g.beginPath(); g.ellipse(2, 1, 12, 2.5, 0, 0, 7); g.fill();
        for (let h = 0; h < 4; h++) { const hx = 5 + (h % 2) * 1.5, hy = -1.5 + (h >> 1) * 1.6 - h * 0.3; g.fillStyle = h > 1 ? '#f4f0e6' : '#e4dccb';
          g.beginPath(); g.ellipse(hx + 2, hy - 4 + step * 0.3, 3.2, 1.8, 0, 0, 7); g.fill(); g.fillRect(hx, hy - 3, 0.8, 3); g.fillRect(hx + 3.4, hy - 3, 0.8, 3);
          g.beginPath(); g.ellipse(hx + 5.4, hy - 6, 1.2, 1.6, 0.5, 0, 7); g.fill(); }
        g.fillStyle = '#c89a30'; g.beginPath(); g.moveTo(-6, -2); g.lineTo(1, -2); g.lineTo(1.5, -7); g.lineTo(-6, -6); g.closePath(); g.fill();
        g.fillStyle = '#7a4a10'; g.beginPath(); g.arc(-3, -1.6, 1.8, 0, 7); g.fill();
        g.fillStyle = '#6a2a6a'; g.fillRect(-4.5, -12, 3.4, 6); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-2.8, -13.4, 1.6, 0, 7); g.fill();
        g.strokeStyle = '#4a8a2a'; g.lineWidth = 0.8; g.beginPath(); g.arc(-2.8, -13.6, 1.8, Math.PI, 0); g.stroke();
        g.restore();
        continue;
      }
      if (k === 1 || k === 13) { // standards: a pole with a red banner and a bronze disc
        person(g, p[0], p[1], 1);
        g.strokeStyle = '#5a3a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] + 2, p[1]); g.lineTo(p[0] + 2, p[1] - 16); g.stroke();
        g.fillStyle = '#a8322a'; g.fillRect(p[0] + 2, p[1] - 15, 5 * dir, 4); g.fillStyle = '#d9a43a'; g.beginPath(); g.arc(p[0] + 2, p[1] - 17, 1.6, 0, 7); g.fill();
        continue;
      }
      if (k === 0) { // trumpeters lead, horns raised
        person(g, p[0], p[1], 4); g.strokeStyle = '#d9a43a'; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] + dir, p[1] - 6); g.lineTo(p[0] + dir * 7, p[1] - 10); g.stroke();
        continue;
      }
      if ((k === 2 || k === 3) && ['zama', 'africa', 'hispania', 'sicilia', 'sardinia', 'delenda', 'britannia', 'pyrrhus'].includes(T0.by)) { // captured war elephants led on foot: Pyrrhus' four in Curius Dentatus' triumph (275 BC), the first Rome saw; Metellus brought a hundred from Carthage in 250 BC
        g.save(); g.translate(p[0], p[1]); g.scale(dir * 1.5, 1.5);
        g.fillStyle = 'rgba(40,30,10,0.3)'; g.beginPath(); g.ellipse(0, 1, 8, 2, 0, 0, 7); g.fill();
        g.fillStyle = '#8a8580'; const sw = Math.sin(tt * 4 + k) * 0.8;
        for (const [lx, ph] of [[-4.5, 1], [-2, -1], [2, 1], [4.5, -1]]) g.fillRect(lx - 0.9 + sw * ph * 0.3, -3, 1.9, 3.6);
        g.beginPath(); g.ellipse(0, -5.5, 6.5, 4, 0, 0, 7); g.fill(); // body
        g.beginPath(); g.ellipse(6, -7, 2.8, 3.2, 0, 0, 7); g.fill(); // head
        g.fillStyle = '#76716c'; g.beginPath(); g.ellipse(4.6, -7.2, 1.6, 2.4, 0, 0, 7); g.fill(); // ear
        g.strokeStyle = '#8a8580'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, -6); g.quadraticCurveTo(9.6, -3, 8.6, 0); g.stroke(); // trunk
        g.strokeStyle = '#f4ecd8'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(7.6, -5.4); g.lineTo(9.6, -4.6); g.stroke(); // tusk
        if (T0.by === 'britannia') { g.fillStyle = '#a8322a'; g.fillRect(-3, -9.4, 5, 2.4); g.fillStyle = '#d9a43a'; g.fillRect(-3, -7.4, 5, 0.6); } // Claudius' own elephants, in Roman red
        else { g.fillStyle = '#6a3a7a'; g.fillRect(-3, -9.4, 5, 2.4); g.fillStyle = '#c89a30'; g.fillRect(-3, -7.4, 5, 0.6); } // the purple cloth of Carthage
        g.restore(); continue;
      }
      if ((k === 2 || k === 3) && T0.by && !['cincinnatus', 'veii', 'sabines'].includes(T0.by)) { // the spoils of other lands on a ferculum, a litter borne on the shoulders of four men
        const sp = T0.by === 'jerusalem' ? 'menorah' : T0.by === 'graecia' ? 'statue' : ['asia', 'syria', 'aegyptus'].includes(T0.by) ? 'gold' : 'trophy';
        for (const [bx, by] of [[-4, -1], [4, -1], [-4, 1.4], [4, 1.4]]) person(g, p[0] + bx * dir, p[1] + by + step * 0.2, 3);
        g.save(); g.translate(p[0], p[1] - 9 + step * 0.2); g.scale(dir, 1);
        g.fillStyle = '#7a4a1a'; g.fillRect(-7, 0, 14, 1.6); g.fillStyle = '#a8322a'; g.fillRect(-5, -0.6, 10, 1.2); // the litter and its cloth
        if (sp === 'menorah') { // the golden lampstand of the Temple, as the Arch of Titus shows it carried
          g.strokeStyle = '#d9a43a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -11);
          for (const r of [2, 4, 6]) { g.moveTo(-r, -11); g.quadraticCurveTo(-r, -4 - r * 0.4, 0, -4 - r * 0.4); g.quadraticCurveTo(r, -4 - r * 0.4, r, -11); }
          g.stroke(); g.fillStyle = '#ffd77a'; for (const x of [-6, -4, -2, 0, 2, 4, 6]) g.fillRect(x - 0.4, -12.2, 0.8, 1); g.fillStyle = '#b8862a'; g.fillRect(-2.5, -1.4, 5, 1.2);
        } else if (k === 3 && sp !== 'statue') { // a placard naming the conquered land, as triumphs carried
          g.fillStyle = '#f0e6cc'; g.fillRect(-4, -6, 8, 4.4); g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.4; g.strokeRect(-4, -6, 8, 4.4); g.fillStyle = '#5a3a1a'; for (let l = 0; l < 3; l++) g.fillRect(-3, -5 + l * 1.3, 6 - l, 0.5);
        } else if (sp === 'statue') { g.fillStyle = '#efe6d2'; g.fillRect(-1.4, -9, 2.8, 8.6); g.beginPath(); g.arc(0, -10.4, 1.4, 0, 7); g.fill(); g.strokeStyle = '#cfc2a4'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(1.4, -7.6); g.lineTo(3.4, -10.6); g.stroke(); }
        else if (sp === 'gold') { g.fillStyle = '#d9a43a'; for (const [vx, vh] of [[-3.5, 4], [0, 6], [3.5, 4.5]]) { g.beginPath(); g.ellipse(vx, -vh / 2, 1.5, vh / 2, 0, 0, 7); g.fill(); } g.fillStyle = '#f4d47a'; g.fillRect(-0.5, -6, 1, 1); }
        else { g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -12); g.moveTo(-4, -9); g.lineTo(4, -9); g.stroke(); // a tropaeum: the enemy's arms hung on a post
          g.fillStyle = '#8a8a90'; g.fillRect(-2, -9, 4, 5); g.beginPath(); g.arc(0, -11, 1.8, Math.PI, 0); g.fill(); g.fillStyle = '#c8902a'; g.beginPath(); g.ellipse(-4, -7, 1.6, 2.6, 0, 0, 7); g.fill(); g.strokeStyle = '#d9a43a'; g.beginPath(); g.arc(3.5, -7.5, 1.4, 0, 7); g.stroke(); } // helmet, cuirass, an oval Gallic shield, a gold torque
        g.restore(); continue;
      }
      if (k >= 4 && k <= 6) { person(g, p[0], p[1] + step * 0.2, 5); continue; } // the captives, heads down
      // legionaries: red cloak, round shield, spear on the shoulder
      person(g, p[0], p[1] + step * 0.2, 0);
      g.fillStyle = '#a8322a'; g.fillRect(p[0] - 1.6, p[1] - 6, 3.2, 3.5);
      g.fillStyle = '#c8902a'; g.beginPath(); g.arc(p[0] + dir * 1.8, p[1] - 3.5, 1.9, 0, 7); g.fill();
      g.strokeStyle = '#6a5030'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(p[0] - dir, p[1] - 2); g.lineTo(p[0] + dir * 3, p[1] - 13); g.stroke();
    }
    // the crowd's petals fall around the chariot
    const [cx, cy] = at(head - 7 * ROW), cp = this.gp(cx, cy);
    for (let i = 0; i < 14; i++) { const f = (tt * 0.5 + i * 0.137) % 1; g.fillStyle = ['#e85a4a', '#f0d080', '#ffffff', '#c04070'][i % 4]; g.globalAlpha = 1 - f;
      g.fillRect(cp[0] + Math.sin(i * 5.1 + tt) * 16, cp[1] - 30 + f * 26, 2, 2); }
    g.globalAlpha = 1;
  }

  stepSmoke(dt, night) {
    if (this.homes && this.homes.length && Math.random() < dt * Math.min(12, this.homes.length * 0.4)) {
      const h = this.homes[Math.floor(Math.random() * this.homes.length)];
      const m = mapOf(this.s);
      const top = h.k === 'hut' ? 32 : h.k === 'domus' ? 22 : 44;
      const p = iso(h.x + 0.5, h.y + 0.5, tileElev(m, h.x, h.y));
      this.smoke.push({ x: p.x, y: p.y - top, a: 0.5, r: 2, vx: 4 + Math.random() * 3 });
    }
    if (this.s.fire) {
      const m = mapOf(this.s), nf = Object.keys(this.s.fire).length;
      for (const id of Object.keys(this.s.fire)) {
        const b = this.s.b.find(b => b.id === +id); if (!b) continue;
        const sz = BUILDINGS[b.k].size;
        if (Math.random() < dt * 14 * Math.min(1, 3 / nf)) { // a great blaze: one pall of smoke, not a puff per house
          const p = iso(b.x + sz / 2 + (Math.random() - 0.5) * sz * 0.6, b.y + sz / 2 + (Math.random() - 0.5) * sz * 0.6, tileElev(m, b.x, b.y));
          this.smoke.push({ x: p.x, y: p.y - 30 - Math.random() * 15, a: 0.75, r: 4 + Math.random() * 3, vx: 8 + Math.random() * 6, dark: true });
        }
      }
    }
    for (const q of this.smoke) { q.y -= (q.col ? 4 : 9) * dt; q.x += q.vx * dt; q.r += 3 * dt; q.a -= (q.col ? 0.6 : 0.12) * dt; if (q.col) q.vx *= 0.95; }
    this.smoke = this.smoke.filter(q => q.a > 0);
    if (this.smoke.length > 220) this.smoke.splice(0, this.smoke.length - 220); // the oldest, faintest puffs go first
    void night;
  }

  // The Founding's own day: a pink dawn in the mist off the marshes, a long gold dusk, and a night of deep blue
  // with no lamp but the hearths (Varro: the shepherds' huts of the Palatine, c. 753 BC)
  drawMist(g, tt, L) {
    if (!this.mistPts || this.replay) return;
    const t = this.tod, age = this.s.age, se = seasonOf(this.s).i;
    const dawn = t < 0.16 ? 1 - t / 0.16 : t > 0.9 ? (t - 0.9) / 0.1 : 0, m = (Math.max(dawn, L.night * 0.35)) * [1, 0.75, 0.45, 0.3, 0.25, 0.25, 0.3][age] * (se >= 2 ? 1.2 : se === 1 ? 0.7 : 1);
    if (m < 0.03) return;
    if (!this.mistImg) { const c = makeCanvas(160, 64), x = c.getContext('2d'), gr = x.createRadialGradient(80, 32, 4, 80, 32, 78); gr.addColorStop(0, 'rgba(250,248,240,0.55)'); gr.addColorStop(0.5, 'rgba(245,244,238,0.25)'); gr.addColorStop(1, 'rgba(240,240,235,0)'); x.setTransform(1, 0, 0, 0.42, 0, 18.5); x.fillStyle = gr; x.beginPath(); x.arc(80, 32, 78, 0, 7); x.fill(); this.mistImg = c; }
    const v = this.viewRect();
    for (const [x, y, h] of this.mistPts) {
      const p = iso(x + Math.sin(tt * 0.05 + h * 6) * 1.2, y + Math.cos(tt * 0.04 + h * 5) * 0.6, 0.15);
      if (p.x < v.x0 - 120 || p.x > v.x1 + 120 || p.y < v.y0 - 60 || p.y > v.y1 + 60) continue;
      const k = 1.4 + h * 1.6;
      g.globalAlpha = Math.min(1, m * (0.55 + 0.45 * Math.sin(tt * 0.3 + h * 9)));
      g.drawImage(this.mistImg, p.x - 80 * k, p.y - 32 * k, 160 * k, 64 * k);
    }
    g.globalAlpha = 1;
  }
  drawNightLife(g, tt, n, view) { // after dark, additive: fireflies over the wet meadows in spring and summer; sparks from the huts' smoke holes
    if (this.replay) return;
    const age = this.s.age, se = seasonOf(this.s).i;
    if (n > 0.3 && age >= 1) { // walkers abroad after dark carry a torch (a lantern of horn, later): each third one a moving flame
      const hid = this.occluder(), k = Math.min(1, (n - 0.3) * 2.5);
      for (let i = 0; i < this.walkers.length; i += 3) { const w = this.walkers[i], p = this.gp(w.x, w.y); if (p[0] < view.x0 - 20 || p[0] > view.x1 + 20 || p[1] < view.y0 - 20 || p[1] > view.y1 + 20 || hid(w.x, w.y)) continue;
        const fl = 0.8 + Math.sin(tt * 13 + i) * 0.12 + Math.sin(tt * 29 + i * 3) * 0.08;
        g.globalAlpha = 0.55 * k * fl; g.drawImage(this.glow, p[0] + 1 - 9, p[1] - 10 - 9, 18, 18); g.globalAlpha = 0.9 * k; g.fillStyle = '#ffd890'; g.fillRect(p[0] + 0.6, p[1] - 11, 1.2, 1.6); }
      g.globalAlpha = 1;
    }
    if (age === 0 && n > 0.6 && this.water) { // the moon's road on the Tiber
      const k = (n - 0.6) * 2.5;
      g.fillStyle = '#c8d4ff';
      const mx = view.x0 + (view.x1 - view.x0) * 0.62, wd = (view.x1 - view.x0) * 0.07; // the moon stands over the river, a little east of the viewer
      for (const [x, y] of this.water) {
        const c = iso(x + 0.5, y + 0.5, -0.05); if (Math.abs(c.x - mx) > wd + 40 || c.y < view.y0 - 20 || c.y > view.y1 + 20) continue;
        for (let j = 0; j < 4; j++) {
          const p = iso(x + hash2(x, y, 62 + j), y + hash2(x, y, 66 + j), -0.05), d = Math.abs(p.x - mx + Math.sin(p.y * 0.08) * 6) / wd;
          if (d > 1) continue;
          const a = Math.max(0, Math.sin(tt * (1.8 + j * 0.4) + hash2(x, y, 70 + j) * 30)) * k * (1 - d * d) * 0.85;
          if (a < 0.03) continue;
          g.globalAlpha = a; g.fillRect(p.x - 5 * (1 - d * 0.5), p.y, 10 * (1 - d * 0.5), 1.3);
        }
      }
      g.globalAlpha = 1;
    }
    if (this.mistPts && se <= 1 && age <= 3) {
      const k = (n - 0.5) * 2 * [1, 0.8, 0.5, 0.3][age];
      if (k > 0) for (let i = 0; i < this.mistPts.length && i < 160; i++) {
        const [x, y, h] = this.mistPts[i]; if (h > 0.55) continue;
        const p = iso(x + Math.sin(tt * 0.4 + h * 20) * 0.9, y + Math.cos(tt * 0.33 + h * 17) * 0.9, 0.4);
        if (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
        const a = Math.pow(Math.max(0, Math.sin(tt * (1.3 + h) + h * 40)), 6) * k;
        if (a < 0.02) continue;
        g.globalAlpha = a; g.fillStyle = '#e8ff90'; g.beginPath(); g.arc(p.x, p.y - 4 - Math.sin(tt + h * 7) * 3, 1.3, 0, 7); g.fill();
        g.globalAlpha = a * 0.35; g.beginPath(); g.arc(p.x, p.y - 4 - Math.sin(tt + h * 7) * 3, 4, 0, 7); g.fill();
      }
    }
    for (const o of this.objs) { // the hearth seen through the doorway: the dark arch of a hut's door glows at night, flickering
      if (!o.b || o.b.k !== 'hut' || (this.abandoned && this.abandoned(o.b))) continue;
      if (o.x < view.x0 - 30 || o.x > view.x1 + 30 || o.y < view.y0 - 60 || o.y > view.y1 + 30) continue;
      const d = iso(o.b.x + 0.5, o.b.y + 0.82, o.e), fl = 0.75 + 0.25 * Math.sin(tt * 9 + o.b.id * 3) * Math.sin(tt * 5.3 + o.b.id);
      g.globalAlpha = Math.min(1, (n - 0.3) * 2) * fl * 0.6; if (g.globalAlpha <= 0) continue;
      const dx = d.x, dy = d.y - 0.5;
      g.fillStyle = '#c8601c'; g.beginPath(); g.ellipse(dx, dy - 3.2, 1.6, 3, 0, Math.PI, 0); g.lineTo(dx + 1.6, dy); g.lineTo(dx - 1.6, dy); g.fill();
      g.fillStyle = '#ffb860'; g.fillRect(dx - 0.6, dy - 2.2, 1.2, 2.2); // the fire itself, low on the floor
    }
    if (age <= 1) for (const o of this.objs) { // a hut's hearth breathes sparks through the thatch
      if (!o.b || o.b.k !== 'hut' || o.b.v >= 100) continue;
      if (o.x < view.x0 - 30 || o.x > view.x1 + 30 || o.y < view.y0 - 60 || o.y > view.y1 + 30) continue;
      const c = iso(o.b.x + 0.5, o.b.y + 0.5, o.e);
      for (let j = 0; j < 3; j++) {
        const h = hash2(o.b.id, j, 51), f = (tt * (0.35 + h * 0.2) + h) % 1;
        g.globalAlpha = (1 - f) * Math.min(1, (n - 0.4) * 2.5) * 0.9; if (g.globalAlpha <= 0) continue;
        g.fillStyle = f < 0.3 ? '#fff0b0' : '#ff9a40';
        g.fillRect(c.x + Math.sin(f * 9 + h * 20) * 3 * f - 0.7, c.y - 24 - f * 26, 1.4, 1.4);
      }
    }
    g.globalAlpha = 1;
  }

  // --- light
  light() {
    // tod: 0 dawn, .25 noon, .5 dusk, .75 midnight
    const t = this.tod;
    const AL = this.s && !this.replay && AGE_LIGHT[this.s.age], keys = AL ? AL.keys : [
      [0.0, [255, 170, 110], 0.28, 0.0],
      [0.1, [255, 235, 200], 0.10, 0.0],
      [0.38, [255, 225, 185], 0.12, 0.0],
      [0.5, [255, 140, 90], 0.36, 0.2],
      [0.58, [70, 80, 150], 0.55, 0.85],
      [0.9, [60, 70, 140], 0.58, 1.0],
      [1.0, [255, 170, 110], 0.28, 0.0],
    ];
    let a = keys[0], b = keys[1];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; }
    const f = (t - a[0]) / (b[0] - a[0] || 1);
    return { col: a[1].map((v, i) => Math.round(lerp(v, b[1][i], f))), amt: lerp(a[2], b[2], f), night: lerp(a[3], b[3], f) };
  }

  frame(now, dt) {
    const s = this.s; if (!s) return;
    this.refresh();
    if (this.autoDay) this.tod = (this.tod + dt / this.dayLen) % 1;
    this.stepGlide(dt);
    const L = this.light();
    this.stepWalkers(dt); this.stepSmoke(dt, L.night);
    const g = this.g, W = this.cv.width, Hh = this.cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    // sky / sea of haze around the diorama
    const sky = g.createLinearGradient(0, 0, 0, Hh);
    const n = L.night;
    sky.addColorStop(0, `rgb(${lerp(236, 30, n)},${lerp(214, 36, n)},${lerp(170, 70, n)})`);
    sky.addColorStop(1, `rgb(${lerp(214, 18, n)},${lerp(176, 22, n)},${lerp(130, 48, n)})`);
    g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
    if (n > 0.3) { g.fillStyle = `rgba(255,250,230,${(n - 0.3) * 0.9})`; for (let i = 0; i < 80; i++) g.fillRect(hash2(i, 1, 2) * W, hash2(2, i, 2) * Hh, 1.5, 1.5); }
    const z = this.cam.z * this.dpr;
    g.setTransform(z, 0, 0, z, W / 2 - this.cam.x * z, Hh / 2 - this.cam.y * z);
    g.imageSmoothingEnabled = true;
    const view = this.viewRect();
    this.drawChunks(g, view);
    const tt = now / 1000;
    this.drawWater(g, tt);
    const hid = this.occluder();
    for (const w of this.walkers) {
      if (hid(w.x, w.y)) continue; const p = this.gp(w.x, w.y);
      if (!(p[0] > view.x0 - 20 && p[0] < view.x1 + 20 && p[1] > view.y0 - 20 && p[1] < view.y1 + 20)) continue;
      person(g, p[0], p[1], w.c);
      if (w.load === 'stone') { g.fillStyle = '#d8c49a'; g.fillRect(p[0] - 1.8, p[1] - 9, 3.6, 2.6); g.fillStyle = '#a8946a'; g.fillRect(p[0] + 0.8, p[1] - 9, 1, 2.6); } // a block of tuff
      else if (w.load === 'wood') { g.strokeStyle = '#7a5230'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p[0] - 3, p[1] - 7.5); g.lineTo(p[0] + 3, p[1] - 8.5); g.stroke(); } // a log
      else if (w.load === 'food') { g.fillStyle = '#d8b860'; g.beginPath(); g.ellipse(p[0] + 0.5, p[1] - 8, 1.8, 1.4, 0, 0, 7); g.fill(); } // a sack of grain
    }
    this.drawBridge(g, tt, n);
    this.drawCarts(g, dt, tt, view, n);
    this.drawTriumph(g, dt, tt);
    if (n < 0.5) this.drawLictors(g, dt, tt);
    this.drawVestals(g, tt, n);
    this.drawComitia(g, tt);
    this.drawDrill(g, tt, n);
    this.drawRaces(g, tt, n);
    this.drawRostrata(g); this.drawTables(g); this.drawAraPacis(g); this.drawAurea(g, tt); this.drawMarcus(g); this.drawLateran(g);
    this.drawSenators(g, tt);
    this.drawSprings(g, tt); this.drawAqueductWater(g, tt);
    this.drawTombs(g);
    this.drawCapitolMarks(g, tt);
    this.drawExile(g, dt, tt);
    this.drawMarch(g, dt, tt);
    this.drawGoths(g, dt, tt);
    this.drawPlebs(g, dt, tt);
    this.drawLustrum(g, dt, tt);
    this.drawCircusTrack(g);
    this.drawLudi(g, dt, tt);
    this.drawSiege(g, dt, tt);
    this.drawDuel(g, dt, tt);
    this.drawFurrow(g, tt); this.drawLupercal(g, tt, n); this.drawDedication(g, tt); this.drawInaug(g, tt); this.drawParilia(g, tt, n); this.drawLupercalia(g, tt, n); this.drawPlough(g, tt); this.drawMatrons(g, tt); this.drawSejanus(g, tt); this.drawPyre(g, tt);
    if (n < 0.5) { this.drawForumLife(g, tt, view); this.drawHerons(g, tt, view); this.drawFishers(g, tt, view); }
    if (!this.replay) this.drawDrain(g, tt); // in a timelapse the marsh is gone before its pools could ebb
    this.drawAsh(g, tt);
    this.drawEagle(g, tt);
    this.drawBoats(g, dt, tt);
    this.drawSheep(g, dt, tt);
    this.drawPloughs(g, tt);
    this.drawBirths(g, now);
    this.drawFloaters(g, dt, view);
    // smoke
    for (const q of this.smoke) {
      if (q.col) { g.fillStyle = `rgba(${q.col},${q.a})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); continue; }
      const sp = q.dark ? this.puffDark : this.puff; // soft puffs, pre-rendered
      g.globalAlpha = Math.min(1, q.a * 1.3); g.drawImage(sp, q.x - q.r * 1.6, q.y - q.r * 1.6, q.r * 3.2, q.r * 3.2);
    }
    g.globalAlpha = 1;
    this.drawFire(g, tt);
    this.drawPlague(g, tt, view);
    this.drawGames(g, tt);
    this.drawAqueductFlow(g, tt, view);
    // ghost / selection
    this.drawFlood(g, tt);
    this.drawHillNames(g, n);
    this.drawOverlay(g);
    this.drawSuggest(g, tt);
    this.drawLook(g);
    // cloud shadows, clipped to the land
    g.save();
    { const a = iso(0, 0), b = iso(N, 0), c = iso(N, N), d = iso(0, N); g.beginPath(); g.moveTo(a.x, a.y - 40); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y + 40); g.lineTo(d.x, d.y); g.closePath(); g.clip(); }
    for (const c of this.clouds) {
      c.x += dt * 9; if (c.x > WORLD_W + 300) c.x = -400;
      g.globalAlpha = 1 - n * 0.8;
      g.drawImage(this.cloud, c.x, c.y, 400 * c.s, 200 * c.s);
    }
    g.globalAlpha = 1;
    g.restore();
    this.drawMist(g, tt, L);
    // birds
    this.birds.t += dt;
    if (this.birds.x > WORLD_W + 200 || this.birds.t > 60) { this.birds = { x: -100, y: 200 + Math.random() * 700, t: 0 }; }
    this.birds.x += dt * 40;
    if (n < 0.5) {
      g.strokeStyle = 'rgba(40,30,30,0.7)'; g.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) {
        const bx = this.birds.x - i * 14 - (i % 2) * 6, by = this.birds.y + Math.abs(i - 3) * 8 + Math.sin(tt * 4 + i) * 2;
        const f = Math.sin(tt * 9 + i) * 2.5;
        g.beginPath(); g.moveTo(bx - 4, by - f); g.lineTo(bx, by); g.lineTo(bx + 4, by - f); g.stroke();
      }
    }
    // weather: a passing shower now and then
    this.rainT -= dt;
    const se = seasonOf(this.s).i, wet = se === 3 ? 2.2 : se === 2 ? 1.4 : se === 1 ? 0.5 : 1; // winter rains, summer is dry
    if (this.rainT <= 0) { this.raining = !this.raining; this.rainT = this.raining ? (25 + Math.random() * 30) * Math.sqrt(wet) : (150 + Math.random() * 200) / wet; }
    if (this.weather === false) this.raining = false;
    this.rain += ((this.raining ? 1 : 0) - this.rain) * Math.min(1, dt * 0.4);
    if (this.rain > 0.02) {
      g.strokeStyle = `rgba(230,240,245,${0.35 * this.rain})`; g.lineWidth = 0.8;
      for (let i = 0; i < 40 * this.rain && this.water.length; i++) {
        const [x, y] = this.water[Math.floor(Math.random() * this.water.length)];
        const p = iso(x + Math.random(), y + Math.random(), -0.1);
        g.beginPath(); g.ellipse(p.x, p.y, 3, 1.4, 0, 0, 7); g.stroke();
      }
    }
    // light: tint and night glows
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.rain > 0.02) { g.fillStyle = `rgba(70,80,95,${0.28 * this.rain})`; g.fillRect(0, 0, W, Hh); }
    { // one multiply pass = the season's colour (fresh spring, golden summer, russet autumn, grey-blue winter)
      // times the hour's light: a multiply at alpha a by colour c scales each channel by (1 - a + a·c)
      const SC = [[228, 255, 214], [255, 238, 196], [255, 214, 176], [200, 214, 238]];
      const { i, f } = seasonOf(this.s), k = clamp((f - 0.85) / 0.15, 0, 1), a = SC[i], b = SC[(i + 1) % 4];
      const sa = this.hideLabels ? 0.25 : 0.5;
      const nf = this.s.fire ? Object.keys(this.s.fire).length : 0; this.fireGlow = lerp(this.fireGlow || 0, clamp((nf - 2) / 5, 0, 1), 0.03); const fg = this.fireGlow; // three or more houses burning: the sky goes orange
      const V = this.s.flags && this.s.flags.vesuvius, va = V && this.s.t <= V.until ? clamp(Math.min((this.s.t - V.from) / 4, (V.until - this.s.t) / 8), 0, 1) : 0;
      const col = a.map((v, j) => {
        const sc = lerp(v, b[j], k) / 255, lc = L.col[j] / 255;
        return Math.round(255 * (1 - sa + sa * sc) * (1 - L.amt + L.amt * lc) * (1 - va * [0.42, 0.45, 0.48][j]) * (1 - fg * [0, 0.22, 0.42][j])); // Vesuvius' ash dims the sun; a great blaze reddens the air
      });
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = `rgb(${col.join(',')})`;
      g.fillRect(0, 0, W, Hh);
      g.globalCompositeOperation = 'source-over';
    }
    const AL = !this.replay && AGE_LIGHT[this.s.age];
    if (AL) { // the age's low sun: a glow from the east at sunrise, from the west at sunset, in the age's own colours
      const t = this.tod, dw = t < 0.12 ? 1 - t / 0.12 : t > 0.93 ? (t - 0.93) / 0.07 : 0, du = clamp(1 - Math.abs(t - 0.49) / 0.07, 0, 1), A = AL.dawn.join(','), U = AL.dusk.join(',');
      g.globalCompositeOperation = 'screen';
      if (dw > 0.01) { const gr = g.createLinearGradient(0, 0, W * 0.75, Hh * 0.6); gr.addColorStop(0, `rgba(${A},${0.34 * dw})`); gr.addColorStop(1, `rgba(${A},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, Hh); }
      if (du > 0.01) { const gr = g.createLinearGradient(W, Hh * 0.1, W * 0.2, Hh * 0.8); gr.addColorStop(0, `rgba(${U},${0.3 * du})`); gr.addColorStop(1, `rgba(${U},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, Hh); }
      g.globalCompositeOperation = 'source-over';
    }
    if (n > 0.05) {
      g.setTransform(z, 0, 0, z, W / 2 - this.cam.x * z, Hh / 2 - this.cam.y * z);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, n * 1.1);
      const sat = this.s.flags.saturnalia && this.s.t < this.s.flags.saturnalia.until; // Saturnalia: the cerei, candles given as gifts, burn in every house
      for (const o of this.objs) {
        if (!o.b) continue;
        const B = BUILDINGS[o.b.k];
        if (B.line ? (o.b.k !== 'wall' || (o.b.x * 3 + o.b.y) % 5) : (!B.house && B.cat !== 'civic' && B.cat !== 'wonder' && o.b.k !== 'market' && o.b.k !== 'port' && o.b.k !== 'barracks')) continue;
        if (o.x < view.x0 - 100 || o.x > view.x1 + 100 || o.y < view.y0 - 100 || o.y > view.y1 + 100) continue;
        const hut = o.b.k === 'hut'; // a hut shows only firelight at its door, not a lantern of thatch
        const r = ((B.line ? 12 : hut ? 17 : 18 + B.size * 14) + (hash2(o.b.id, 1, 1) * (hut ? 3 : 6)) + Math.sin(tt * 3 + o.b.id) * 1.5) * (sat && B.house ? 1.45 : 1);
        const c = hut ? iso(o.b.x + 0.5, o.b.y + 0.95, o.e) : iso(o.b.x + B.size / 2, o.b.y + B.size / 2, o.e);
        if (hut) g.globalAlpha = Math.min(1, n * 1.1) * 0.85;
        g.drawImage(this.glow, c.x - r, c.y - r * 0.7 - (hut ? 2 : 6), r * 2, r * 1.4);
        if (hut) g.globalAlpha = Math.min(1, n * 1.1);
      }
      { const pk = this.parilia(n); if (pk) for (const [x, y] of this.parSpots()) { const c = this.gp(x, y); g.globalAlpha = 0.9 * pk; g.drawImage(this.glow, c[0] - 34, c[1] - 30, 68, 48); } } // the Parilia fires light the hill
      g.globalAlpha = 1;
      this.drawNightLife(g, tt, n, view);
      g.globalCompositeOperation = 'source-over';
      if (this.s.fire && Object.keys(this.s.fire).length) { g.globalAlpha = Math.min(1, n * 1.2); this.drawFire(g, tt, true); g.globalAlpha = 1; } // a fire is its own light: night must not swallow it
    }
    this.drawStorm(g, dt, W, Hh);
    this.drawFlight(g, dt, W, Hh);
    this.drawStoneRain(g, W, Hh);
    this.drawVesuvius(g, W, Hh);
    if (this.rain > 0.02) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.strokeStyle = `rgba(210,220,235,${0.35 * this.rain})`; g.lineWidth = 1 * this.dpr;
      g.beginPath();
      const n = Math.floor(260 * this.rain);
      for (let i = 0; i < n; i++) {
        const x = (hash2(i, 3, 1) * W + tt * 90 * this.dpr) % W, y = (hash2(3, i, 1) * Hh + tt * (700 + hash2(i, i, 2) * 200) * this.dpr) % Hh;
        g.moveTo(x, y); g.lineTo(x - 4 * this.dpr, y + 14 * this.dpr);
      }
      g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  get puff() { return this._puff || (this._puff = softPuff('225,220,210')); }
  get puffDark() { return this._puffD || (this._puffD = softPuff('60,52,48')); }

  // Life in the Forum by day: an orator on the rostra, arm raised, and a knot of citizens listening
  drawForumLife(g, tt, view) {
    if (this.cam.z < 0.8 || this.plagueOn() > 0.5) return;
    for (const b of this.works || []) {
      if (b.k === 'market') { // shoppers drift between the stalls; one carries an amphora home
        for (let i = 0; i < 5; i++) {
          const a = tt * 0.25 + i * 1.3 + b.id, px = b.x + 0.5 + Math.cos(a) * 0.55, py = b.y + 1.05 + Math.abs(Math.sin(a * 0.7)) * 0.25;
          const p = this.gp(px, py); if (p[0] < view.x0 - 20 || p[0] > view.x1 + 20 || p[1] < view.y0 - 20 || p[1] > view.y1 + 20) continue;
          person(g, p[0], p[1], (b.id + i * 2) % 6);
          if (i === 2) { g.fillStyle = '#b5683a'; g.beginPath(); g.ellipse(p[0] + 2, p[1] - 8, 1.4, 2.2, 0, 0, 7); g.fill(); }
        }
        continue;
      }
      if (b.k !== 'forum') continue;
      const o = this.gp(b.x + 1.0, b.y + 2.35);
      if (o[0] < view.x0 - 40 || o[0] > view.x1 + 40 || o[1] < view.y0 - 40 || o[1] > view.y1 + 40) continue;
      // rostra: a low platform with the orator
      g.fillStyle = '#d8ccb4'; g.fillRect(o[0] - 4, o[1] - 3, 8, 3); g.fillStyle = '#a89a80'; g.fillRect(o[0] - 4, o[1], 8, 1.2);
      person(g, o[0], o[1] - 3, 0);
      const arm = Math.sin(tt * 2.2) * 0.6 - 0.6;
      g.strokeStyle = '#e8e0d0'; g.lineWidth = 1; g.beginPath(); g.moveTo(o[0] + 1, o[1] - 6.5); g.lineTo(o[0] + 1 + Math.cos(arm) * 3.2, o[1] - 6.5 + Math.sin(arm) * 3.2); g.stroke();
      // listeners in an arc, swaying a little; now and then one raises a hand
      for (let i = 0; i < 9; i++) {
        const a = -0.9 + i / 8 * 1.8, r = 0.5 + (i % 2) * 0.22;
        const p = this.gp(b.x + 1.0 + Math.sin(a) * r * 1.6, b.y + 2.35 + 0.35 + Math.cos(a) * r * 0.5);
        const sway = Math.sin(tt * 1.3 + i) * 0.3;
        person(g, p[0] + sway, p[1], (b.id + i * 3) % 6);
        if (Math.sin(tt * 0.9 + i * 2.1) > 0.93) { g.strokeStyle = '#d9a37a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p[0] + sway + 1, p[1] - 4.5); g.lineTo(p[0] + sway + 2, p[1] - 8); g.stroke(); }
      }
    }
  }

  // white herons wade in the Tiber marsh by day; they stalk, dip for fish, and are gone once the Cloaca drains it
  // Burnt plots: black ash, charred beams and fallen tiles where a fire took a house, a last wisp of smoke
  // for the first minute; they fade over four minutes and vanish as soon as anything is built there.
  drawAsh(g, tt) {
    const A = this.s.flags.ash; if (!A || !A.length) return;
    for (const [x, y, sz, t0, kind] of A) {
      const dust = kind === 'r'; // a fallen insula: brick and dust, not char
      const age = this.s.t - t0; if (age < 0 || age > 240 || buildingAt(this.s, x, y)) continue;
      const a = clamp(1 - (age - 180) / 60, 0, 1);
      const c = this.gp(x + sz / 2, y + sz / 2), L0 = this.gp(x, y + sz), R0 = this.gp(x + sz, y), T0 = this.gp(x, y), B0 = this.gp(x + sz, y + sz);
      const rx = Math.abs(R0[0] - L0[0]) * 0.36, ry = Math.abs(B0[1] - T0[1]) * 0.36;
      let front = false; // a house standing in front would be painted over: then only the smoke shows
      for (let d = 0; d <= sz; d++) if (buildingAt(this.s, x + sz, y + d) || buildingAt(this.s, x + d, y + sz)) front = true;
      g.globalAlpha = front ? 0 : 0.75 * a;
      g.fillStyle = dust ? '#a08466' : '#2a221c'; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = dust ? '#b8603a' : '#4a3c30'; g.beginPath(); g.ellipse(c[0] - rx * 0.2, c[1] - ry * 0.1, rx * 0.6, ry * 0.5, 0.3, 0, 7); g.fill();
      for (let k = 0; k < 5 * sz; k++) { // charred beams and broken roof tiles
        const u = hash2(x * 7 + k, y, 31) - 0.5, v = hash2(x, y * 7 + k, 32) - 0.5, px = c[0] + u * rx * 1.4, py = c[1] + v * ry * 1.4;
        if (k % 2) { g.strokeStyle = dust ? '#5a4030' : '#120c08'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(px - 5, py - 1); g.lineTo(px + 5, py + 1 - hash2(k, x, 33) * 4); g.stroke(); }
        else { g.fillStyle = '#8a4a2a'; g.fillRect(px - 2, py - 1, 4, 2); }
      }
      for (const [u, h, w] of [[-0.55, 9, 7], [0.35, 6, 9], [-0.1, 4, 5]]) { // stubs of the walls that stood, blackened at the top
        const px = c[0] + u * rx, py = c[1] - ry * 0.35 + Math.abs(u) * ry * 0.5, hh = h * (sz > 1 ? 1.5 : 1);
        g.fillStyle = '#c9b089'; g.fillRect(px - w / 2, py - hh, w, hh);
        g.fillStyle = '#9a8262'; g.fillRect(px + w / 2 - 2, py - hh, 2, hh);
        g.fillStyle = '#1a120c'; g.beginPath(); g.moveTo(px - w / 2, py - hh); g.lineTo(px - w / 4, py - hh - 2); g.lineTo(px + w / 6, py - hh + 1); g.lineTo(px + w / 2, py - hh - 1.5); g.lineTo(px + w / 2, py - hh + 3); g.lineTo(px - w / 2, py - hh + 3); g.fill();
      }
      if (dust && age < 12) { // the cloud of the fall, rolling out over the street and settling
        g.globalAlpha = 0.6 * (1 - age / 12); g.fillStyle = '#d8c6a4';
        for (let k = 0; k < 7; k++) { const u = hash2(x + k, y, 41) - 0.5, r0 = 10 + age * 4 + k * 2; g.beginPath(); g.arc(c[0] + u * (20 + age * 6), c[1] - 10 - k * 4 - age * 2, r0, 0, 7); g.fill(); }
      }
      if (age < 60 && !dust) for (let k = 0; k < 3; k++) { // the last smoke rising
        const ph = (tt * 0.25 + k / 3) % 1;
        g.globalAlpha = 0.35 * (1 - ph) * a * (1 - age / 60); g.fillStyle = '#6a625a';
        g.beginPath(); g.arc(c[0] + Math.sin(tt + k) * 4 + ph * 10, c[1] - 6 - ph * 40, 4 + ph * 10, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  // Tanaquil's omen (Livy 1.34): an eagle circles down on the Etruscan stranger in the Forum, lifts his cap,
  // wheels away with it and sets it back on his head, then climbs out of sight.
  drawEagle(g, tt) {
    const t0 = this.s.flags.eagle; if (t0 === undefined) return;
    const k = this.s.t - t0; if (k < 0 || k > 13) return;
    if (this.eagleT !== t0) { this.eagleT = t0; if (k < 1) (this.events = this.events || []).push({ type: 'eagle', at: this.eagleAt() }); }
    const at = this.eagleAt(), p = this.gp(at.x, at.y), fade = Math.min(1, k / 0.8, (13 - k) / 1.2);
    // the stranger, his wife and their cart
    g.globalAlpha = fade;
    const cart = this.gp(at.x + 0.45, at.y - 0.1);
    g.fillStyle = '#6a4a2a'; g.fillRect(cart[0] - 6, cart[1] - 6, 12, 4); g.fillStyle = '#3a2a1a';
    g.beginPath(); g.arc(cart[0] - 4, cart[1] - 1.5, 2, 0, 7); g.arc(cart[0] + 4, cart[1] - 1.5, 2, 0, 7); g.fill();
    g.fillStyle = '#b8a070'; g.fillRect(cart[0] - 5, cart[1] - 9, 10, 3);
    person(g, p[0] + 5, p[1] + 1, 7); // Tanaquil
    g.fillStyle = '#7a2a5a'; g.fillRect(p[0] - 2, p[1] - 9, 4, 8); g.fillStyle = '#e0b890'; g.beginPath(); g.arc(p[0], p[1] - 10.5, 1.8, 0, 7); g.fill();
    // the cap: on his head, then in the talons, then back
    const capOn = k < 4.2 || k > 8.6;
    // the eagle's path: a descending spiral, the snatch at 4.2 s, a wide wheel with the cap, the return at 8.6 s, then away
    let ex, ey, sc;
    if (k < 4.2) { const a = k * 1.9, r = 60 * (1 - k / 4.2) + 4; ex = p[0] + Math.cos(a) * r * 1.6; ey = p[1] - 14 - 120 * (1 - k / 4.2) + Math.sin(a) * r * 0.5; sc = 1 + (1 - k / 4.2) * 0.4; }
    else if (k < 8.6) { const u = (k - 4.2) / 4.4, a = u * Math.PI * 2; ex = p[0] + Math.sin(a) * 70; ey = p[1] - 14 - Math.sin(u * Math.PI) * 60 - (1 - Math.cos(a)) * 10; sc = 1.2; }
    else { const u = (k - 8.6) / 4.4; ex = p[0] + u * 260; ey = p[1] - 14 - u * u * 320; sc = 1.2 + u * 0.6; }
    const cap = (x, y) => { g.fillStyle = '#d8c8a0'; g.beginPath(); g.moveTo(x - 2.4, y); g.quadraticCurveTo(x, y - 5, x + 2.4, y); g.closePath(); g.fill(); };
    if (capOn) cap(p[0], p[1] - 12); else cap(ex, ey + 4);
    // shadow on the ground, then the bird: broad wings, a fanned tail, slow beats while it soars
    g.fillStyle = 'rgba(30,20,10,0.18)'; g.beginPath(); g.ellipse(ex, p[1] + (ey - p[1]) * 0.08 + 2, 8 * sc, 2.4 * sc, 0, 0, 7); g.fill();
    const flap = Math.sin(tt * (k > 4 && k < 4.6 ? 14 : 5)) * (k < 3.6 ? 0.35 : 1);
    g.save(); g.translate(ex, ey); g.scale(sc, sc);
    g.fillStyle = '#3a2814';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-7, -4 - flap * 5, -16, -2 - flap * 9); g.quadraticCurveTo(-9, 1, 0, 2.5);
    g.quadraticCurveTo(9, 1, 16, -2 - flap * 9); g.quadraticCurveTo(7, -4 - flap * 5, 0, 0); g.fill();
    g.beginPath(); g.moveTo(-2, 2); g.lineTo(0, 7); g.lineTo(2, 2); g.fill(); // tail
    g.fillStyle = '#d9c6a0'; g.beginPath(); g.arc(0, -1.6, 1.5, 0, 7); g.fill(); // pale head
    g.fillStyle = '#e0a020'; g.fillRect(-0.4, -1, 0.8, 1.2);
    g.restore();
    g.globalAlpha = 1;
  }
  eagleAt() {
    const s = this.s, f = s.b.find(b => b.k === 'forum') || s.b.find(b => b.k === 'temple') || s.b[0] || { x: 22, y: 22 };
    return { x: f.x + 0.5, y: f.y + 2.4 };
  }
  // The Cloaca Maxima at work: for a few seconds after it is built, the marsh's pools shrink and run off
  // along the ground into the drain's mouth, leaving dark wet earth that dries to meadow.
  drawDrain(g, tt) {
    const D0 = this.s.flags.drain; if (!D0) return;
    const age = this.s.t - D0.t; if (age < 0 || age > 12) return;
    const f = age / 12, mouth = this.gp(D0.x + 0.5, D0.y + 0.5), hid = this.occluder(), m = mapOf(this.s);
    for (let k = 0; k < D0.tiles.length; k++) {
      const i = D0.tiles[k], x = i % N, y = Math.floor(i / N);
      const tree = (a, b) => inBounds(a, b) && ((m.terr[idx(a, b)] === T.MEADOW && hash2(a, b, 6) < 0.05) || m.terr[idx(a, b)] === T.FOREST);
      if (hid(x + 0.6, y + 0.6) || buildingAt(this.s, x, y) || tree(x, y) || tree(x + 1, y) || tree(x, y + 1) || tree(x + 1, y + 1)) continue; // (in a timelapse, homes rise on the drained ground at once)
      const far = Math.min(1, Math.hypot(x - D0.x, y - D0.y) / 7), w = clamp(1 - f * 1.6 + far * 0.5, 0, 1); // far pools last longest
      const c = this.gp(x + 0.5, y + 0.5), a = this.gp(x + 0.1, y + 0.1), b = this.gp(x + 0.9, y + 0.1), d = this.gp(x + 0.9, y + 0.9), e = this.gp(x + 0.1, y + 0.9);
      g.globalAlpha = 0.3 * clamp(1 - f, 0, 1); g.fillStyle = '#4e3c28'; // wet earth, drying
      g.beginPath(); g.ellipse(c[0], c[1], Math.abs(d[0] - a[0]) * 0.5, Math.abs(e[1] - b[1]) * 0.5, 0, 0, 7); g.fill();
      if (w > 0) {
        g.globalAlpha = 0.85 * w; g.fillStyle = '#6f97a6';
        g.beginPath(); g.ellipse(c[0], c[1], 17 * w + 2, 8 * w + 1, 0, 0, 7); g.fill();
        g.globalAlpha = 0.5 * w; g.strokeStyle = '#d8eef2'; g.lineWidth = 0.8;
        g.beginPath(); g.ellipse(c[0] + Math.sin(tt * 2 + k) * 2, c[1], 7 * w, 3 * w, 0, 0.3, 2.6); g.stroke();
      }
      // a rivulet running to the drain, its sparkle moving downstream
      if (w > 0.05 && k % 2 === 0 && ![0.25, 0.5, 0.75].some(u => tree(Math.floor(x + 0.5 + (D0.x - x) * u), Math.floor(y + 0.5 + (D0.y - y) * u)) || hid(x + 0.5 + (D0.x - x) * u, y + 0.5 + (D0.y - y) * u))) {
        g.globalAlpha = 0.7 * w; g.strokeStyle = '#7fa8b6'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(c[0], c[1]); g.quadraticCurveTo((c[0] + mouth[0]) / 2 + 6, (c[1] + mouth[1]) / 2 - 3, mouth[0], mouth[1]); g.stroke();
        const u = (tt * 0.8 + k * 0.13) % 1, px = (1 - u) * (1 - u) * c[0] + 2 * u * (1 - u) * ((c[0] + mouth[0]) / 2 + 6) + u * u * mouth[0], py = (1 - u) * (1 - u) * c[1] + 2 * u * (1 - u) * ((c[1] + mouth[1]) / 2 - 3) + u * u * mouth[1];
        g.globalAlpha = w; g.fillStyle = '#eaf6f8'; g.fillRect(px - 1, py - 0.6, 2, 1.2);
      }
    }
    g.globalAlpha = 1;
  }
  drawHerons(g, tt, view) {
    if (this.cam.z < 0.7) return;
    const m = mapOf(this.s);
    const ver = mapVersion(this.s) + ':' + this.s.b.length;
    if (!this.herons || this.heronVer !== ver) {
      this.heronVer = ver; const marsh = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m.terr[idx(x, y)] === T.MARSH && !m.occ?.[idx(x, y)]) marsh.push([x, y]);
      this.herons = [0, 1, 2, 3].map(i => marsh[Math.floor((i * 0.618 + 0.1) % 1 * marsh.length)]).filter(Boolean);
    }
    this.herons.forEach(([x, y], i) => {
      const walk = Math.sin(tt * 0.15 + i * 2) * 0.3, p = this.gp(x + 0.5 + walk, y + 0.5 + Math.cos(tt * 0.11 + i) * 0.2);
      if (p[0] < view.x0 - 20 || p[0] > view.x1 + 20 || p[1] < view.y0 - 20 || p[1] > view.y1 + 20) return;
      const dip = Math.max(0, Math.sin(tt * 0.9 + i * 1.9)) > 0.92, dir = Math.cos(tt * 0.15 + i * 2) > 0 ? 1 : -1;
      g.save(); g.translate(p[0], p[1]); g.scale(dir, 1);
      g.strokeStyle = '#6a5a40'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-0.6, 0); g.lineTo(-0.6, -5); g.moveTo(0.8, 0); g.lineTo(0.8, -5); g.stroke();
      g.fillStyle = '#f4f1e8'; g.beginPath(); g.ellipse(0, -6.5, 3.4, 2, -0.25, 0, 7); g.fill();
      g.strokeStyle = '#f4f1e8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2.4, -7.5);
      if (dip) g.quadraticCurveTo(5, -6, 5.5, -2); else g.quadraticCurveTo(2, -11, 3.6, -12.5); g.stroke();
      g.strokeStyle = '#d9a43a'; g.lineWidth = 0.9; g.beginPath(); if (dip) { g.moveTo(5.5, -2); g.lineTo(6, 0.5); } else { g.moveTo(3.6, -12.5); g.lineTo(6.6, -12); } g.stroke();
      g.restore();
    });
  }

  // two fishermen in skiffs by the bank, rods out, rocking on the current (the early city only)
  drawFishers(g, tt, view) {
    if (this.cam.z < 0.7 || this.s.age > 2) return;
    const m = mapOf(this.s);
    if (!this.fishers) {
      const bank = [];
      for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) if (m.terr[idx(x, y)] === T.WATER && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.terr[idx(x + a, y + b)] !== T.WATER)) bank.push([x, y]);
      this.fishers = [0.27, 0.71].map(f => bank[Math.floor(f * bank.length)]).filter(Boolean);
    }
    this.fishers.forEach(([x, y], i) => {
      const p = this.gp(x + 0.5, y + 0.5); if (p[0] < view.x0 - 30 || p[0] > view.x1 + 30 || p[1] < view.y0 - 30 || p[1] > view.y1 + 30) return;
      const rock = Math.sin(tt * 1.4 + i * 2) * 0.08, bob = Math.sin(tt * 1.4 + i * 2) * 0.8;
      g.save(); g.translate(p[0], p[1] + bob); g.rotate(rock); g.scale(i ? -1 : 1, 1);
      g.fillStyle = 'rgba(20,40,50,0.25)'; g.beginPath(); g.ellipse(0, 2, 10, 2.5, 0, 0, 7); g.fill();
      g.fillStyle = '#6a4424'; g.beginPath(); g.moveTo(-9, -1); g.lineTo(9, -1); g.lineTo(6, 2); g.lineTo(-6, 2); g.closePath(); g.fill();
      g.fillStyle = '#8a5a30'; g.fillRect(-9, -1.6, 18, 1);
      g.fillStyle = '#c9b48a'; g.fillRect(-2.5, -6, 3.5, 5); g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-0.8, -7.5, 1.7, 0, 7); g.fill();
      const tip = [9 + Math.sin(tt * 0.7 + i) * 0.6, -14];
      g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -5); g.lineTo(...tip); g.stroke();
      g.strokeStyle = 'rgba(240,240,230,0.6)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(...tip); g.lineTo(tip[0] + 3, 2 + Math.sin(tt * 2 + i) * 0.5); g.stroke();
      g.restore();
    });
  }

  drawLook(g) { // where a 'Watch ›' (or any glide) lands: two gold rings spread out, so the eye finds the scene
    const L = this.look; if (!L) return; const u = (performance.now() - L.at) / 2200; if (u > 1) { this.look = null; return; } if (u < 0) return;
    const m = mapOf(this.s), p = iso(L.x, L.y, tileElev(m, Math.floor(L.x), Math.floor(L.y)));
    g.save(); g.lineWidth = 2.2;
    for (const d of [0, 0.3]) { const v = u - d; if (v < 0 || v > 0.7) continue; const r = 10 + 70 * v; g.globalAlpha = 0.9 * (1 - v / 0.7); g.strokeStyle = '#f2c24a'; g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.5, 0, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }
  drawSuggest(g, tt) { // bouncing gold markers over the best spots for a newcomer's first buildings
    if (!this.suggest || this.hideLabels) return;
    const m = mapOf(this.s);
    for (const [k, c] of this.suggest.entries()) {
      const e = tileElev(m, Math.floor(c.x), Math.floor(c.y)), p = iso(c.x, c.y, e), h = (c.sz || 1) / 2;
      // the footprint itself, outlined in gold, so there is no doubt which tile is meant
      const q = [iso(c.x - h, c.y - h, e), iso(c.x + h, c.y - h, e), iso(c.x + h, c.y + h, e), iso(c.x - h, c.y + h, e)];
      g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y))); g.closePath();
      g.fillStyle = `rgba(255,220,120,${0.22 + 0.1 * Math.sin(tt * 3 + k)})`; g.fill(); g.strokeStyle = '#f2c24a'; g.lineWidth = 2; g.stroke();
      const b = Math.abs(Math.sin(tt * 3 + k)) * 7, y = p.y - 20 - b; // the arrow's tip comes down to the tile's centre
      g.beginPath(); g.moveTo(p.x, y + 16); g.lineTo(p.x - 8, y + 4); g.lineTo(p.x - 3.5, y + 4); g.lineTo(p.x - 3.5, y - 6); g.lineTo(p.x + 3.5, y - 6); g.lineTo(p.x + 3.5, y + 4); g.lineTo(p.x + 8, y + 4); g.closePath();
      g.fillStyle = '#f2c24a'; g.strokeStyle = '#6a4410'; g.lineWidth = 1.5; g.fill(); g.stroke();
    }
  }

  drawHillNames(g, night) {
    if (this.hideLabels) return;
    const z = this.cam.z, a = clamp((1.7 - z) / 0.6, 0, 1) * 0.75;
    if (a <= 0.02) return;
    const LAT = { capitoline: 'CAPITOLIVM', palatine: 'PALATIVM', aventine: 'AVENTINVS', caelian: 'CAELIVS', esquiline: 'ESQVILIAE', viminal: 'VIMINALIS', quirinal: 'QVIRINALIS' };
    const m = mapOf(this.s);
    g.save();
    g.textAlign = 'center';
    g.font = `italic ${Math.round(15 / Math.max(0.6, z))}px Georgia, 'Times New Roman', serif`;
    g.lineJoin = 'round';
    for (const h of HILLS) {
      const p = iso(h.x + 0.5, h.y + h.r * 0.55, tileElev(m, Math.round(h.x), Math.round(h.y)));
      const txt = LAT[h.id].split('').join('\u2009');
      // a hill covered in houses keeps only a faint name, so the city reads first
      let built = 0; const ly = h.y + h.r * 0.55;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) { const o = buildingAt(this.s, Math.round(h.x + dx), Math.round(ly + dy)); if (o && !['road', 'wall', 'farm', 'quarry', 'woodcutter', 'aqueduct'].includes(o.k)) built++; }
      g.globalAlpha = a * (built >= 4 ? 0.4 : 1);
      g.lineWidth = 4 / Math.max(0.6, z); g.strokeStyle = night > 0.5 ? 'rgba(20,20,40,0.6)' : 'rgba(250,236,200,0.55)'; g.strokeText(txt, p.x, p.y);
      g.fillStyle = night > 0.5 ? 'rgba(240,225,190,0.9)' : 'rgba(70,40,20,0.85)'; g.fillText(txt, p.x, p.y);
    }
    g.restore();
  }

  // The Antonine Plague: a pallid miasma over the crowded homes, and pyre smoke from the edge of the city
  plagueOn() { const p = this.s.flags && this.s.flags.plague; return p && this.s.t < p.until ? clamp(Math.min(this.s.t - p.from, p.until - this.s.t) / 6, 0, 1) : 0; }
  drawPlague(g, tt, view) {
    const a = this.plagueOn(); if (!a) return;
    const m = mapOf(this.s), puff = this.puffSick;
    g.save();
    for (const b of this.homes) {
      if (b.id % 2) continue;
      const p = iso(b.x + 0.5, b.y + 0.5, tileElev(m, b.x, b.y, 1));
      if (view && (p.x < view.x0 - 60 || p.x > view.x1 + 60 || p.y < view.y0 - 60 || p.y > view.y1 + 60)) continue;
      const r = 40 + Math.sin(tt * 0.7 + b.id) * 8;
      g.globalAlpha = a * (0.6 + 0.2 * Math.sin(tt * 0.9 + b.id * 1.7));
      g.drawImage(puff, p.x - r + Math.sin(tt * 0.3 + b.id) * 6, p.y - r * 0.6 - 10, r * 2, r * 1.2);
    }
    g.restore();
    if (Math.random() < 0.15 * a && this.homes.length) { // pyres outside the walls send up dark smoke
      const h = this.homes[Math.floor(Math.random() * this.homes.length)];
      const p = iso(h.x + 0.5, h.y + 0.5, tileElev(m, h.x, h.y, 1));
      this.smoke.push({ x: p.x + (Math.random() - 0.5) * 8, y: p.y - 8, a: 0.5, r: 4, vx: (Math.random() - 0.5) * 8, dark: true });
    }
  }
  get puffSick() { return this._puffS || (this._puffS = softPuff('150,175,105')); }

  drawAqueductFlow(g, tt, view) {
    if (this.cam.z < 0.9) return;
    const m = mapOf(this.s), h = 34;
    g.strokeStyle = 'rgba(235,250,255,0.95)'; g.lineWidth = 1.8; g.lineCap = 'round';
    g.beginPath();
    for (const o of this.objs) {
      if (!o.b || o.b.k !== 'aqueduct') continue;
      if (view && (o.x < view.x0 - 64 || o.x > view.x1 + 64 || o.y < view.y0 - 80 || o.y > view.y1 + 40)) continue;
      const mk = this.mask(o.b), axisU = (mk & 5) || !(mk & 10), b = o.b;
      const e = tileElev(m, b.x, b.y, 1);
      for (let k = 0; k < 2; k++) {
        const f = ((tt * 0.5 + k * 0.5 + (axisU ? b.x : b.y) * 0.37) % 1);
        const a = axisU ? iso(b.x + f, b.y + 0.5, e) : iso(b.x + 0.5, b.y + f, e);
        const c = axisU ? iso(b.x + Math.min(1, f + 0.18), b.y + 0.5, e) : iso(b.x + 0.5, b.y + Math.min(1, f + 0.18), e);
        g.moveTo(a.x, a.y - h); g.lineTo(c.x, c.y - h);
      }
    }
    g.stroke();
  }

  drawFire(g, tt, night) {
    const F = this.s.fire; if (!F) return;
    const nF = Object.keys(F).length;
    const m = mapOf(this.s);
    for (const id of Object.keys(F)) {
      const b = this.s.b.find(b => b.id === +id); if (!b) continue;
      const sz = BUILDINGS[b.k].size, p = iso(b.x + sz / 2, b.y + sz / 2, tileElev(m, b.x, b.y));
      const k = Math.min(1, F[id] / 2.5);
      // glow
      if (!night && nF <= 8) { const a0 = g.globalAlpha; g.globalAlpha = a0 * 0.55 * k; g.drawImage(this.glow, p.x - 46 * sz, p.y - 16 - 36 * sz, 92 * sz, 72 * sz); g.globalAlpha = a0; } // the warm glow, pre-drawn
      if (night) { const a0 = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a0 * 0.8 * k; g.drawImage(this.glow, p.x - 40 * sz, p.y - 52 * sz, 80 * sz, 64 * sz); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a0; } // the blaze lights the street around it
      // the vigiles: from the nearest post within reach, a squad runs to the blaze and passes buckets hand to hand
      let v = null, vd = 8; for (const o of this.s.b) if (o.k === 'vigiles') { const dd = Math.max(Math.abs(o.x - b.x), Math.abs(o.y - b.y)); if (dd <= 7 && dd < vd) { vd = dd; v = o; } }
      if (v && !night) {
        const run = clamp(F[id] / 1.2, 0, 1), fx = b.x + sz / 2, fy = b.y + sz + 0.15, vx = v.x + 0.5, vy = v.y + 1.1;
        for (let k2 = 0; k2 < 4; k2++) {
          const L0 = Math.hypot(fx - vx, fy - vy) || 1, back = 0.25 + (3 - k2) * 0.38, at = run * Math.max(0, 1 - back / L0); // a chain of four, the last at the fire's edge
          const x = vx + (fx - vx) * at, y = vy + (fy - vy) * at, q = iso(x, y, tileElev(m, Math.round(x), Math.round(y)));
          const bob = run < 1 ? Math.abs(Math.sin(tt * 12 + k2)) * 1.5 : 0;
          person(g, q.x, q.y - bob, 1);
          g.fillStyle = '#6a5030'; g.fillRect(q.x + 1.5, q.y - 4 - bob + (run >= 1 ? Math.sin(tt * 6 + k2 * 1.6) * 1.5 : 0), 2, 2); // a bucket of tarred esparto
          if (run >= 1 && k2 === 3) { // the last man throws: a sheet of water arcs onto the flames
            const ph = (tt * 1.6) % 1; g.strokeStyle = `rgba(180,215,240,${0.85 * (1 - ph)})`; g.lineWidth = 1.6;
            g.beginPath(); g.moveTo(q.x + 2, q.y - 5); g.quadraticCurveTo((q.x + p.x) / 2, q.y - 22, p.x + Math.sin(tt * 3) * 6, p.y - 12 + ph * 6); g.stroke();
          }
        }
      }
      // tongues of flame (fewer each when half the quarter burns)
      const nT = Math.ceil(6 * sz * (nF > 6 ? 0.6 : 1));
      for (let i = 0; i < nT; i++) {
        const ox = ((i * 37) % 23 - 11) * sz * 0.9, ph = tt * 9 + i * 1.7;
        const h = (24 + 14 * Math.sin(ph) + (i % 3) * 8) * (0.5 + 0.5 * k) * (0.8 + sz * 0.2);
        const x = p.x + ox, y = p.y - 8 - ((i * 13) % 7) * sz;
        if (night) g.fillStyle = i % 2 ? 'rgba(255,200,90,0.9)' : 'rgba(255,150,50,0.85)'; // by night, flat bright tongues over the darkened city
        else { const fg = g.createLinearGradient(x, y, x, y - h); // white-hot at the root, red at the tip
          fg.addColorStop(0, i % 2 ? 'rgba(255,245,190,0.95)' : 'rgba(255,210,90,0.95)'); fg.addColorStop(0.45, 'rgba(255,150,40,0.9)'); fg.addColorStop(1, 'rgba(200,50,20,0.15)');
          g.fillStyle = fg; }
        const tx = x + Math.sin(ph * 1.3) * 4; // a rounded tongue: full belly, licking tip
        g.beginPath(); g.moveTo(x - 6, y); g.bezierCurveTo(x - 10, y - h * 0.35, x - 3 + Math.sin(ph) * 3, y - h * 0.7, tx, y - h); g.bezierCurveTo(x + 4 + Math.sin(ph) * 2, y - h * 0.65, x + 10, y - h * 0.3, x + 6, y); g.closePath(); g.fill();
      }
      // embers ride the heat upward, drifting on the wind and dimming as they cool
      if (!night) for (let i = 0; i < 10 * sz; i++) {
        const life = (tt * 0.6 + i * 0.137 + b.id * 0.31) % 1, ox = ((i * 53) % 29 - 14) * sz;
        const x = p.x + ox + life * 22 + Math.sin(tt * 3 + i) * 3, y = p.y - 20 - life * (70 + (i % 4) * 12) * k;
        g.fillStyle = `rgba(255,${180 - life * 120 | 0},60,${(1 - life) * 0.95 * k})`; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill();
      }
    }
  }
  // The Circus Maximus never stands empty by day: four quadrigae of the factions (Reds, Whites, Greens, Blues) race their seven laps
  // round the spina, kicking up dust; at night the track is still. Drawn inside the track only, so the front stands hide them.
  drawRaces(g, tt, night) {
    if (night > 0.6 || this.cam.z < 0.55) return;
    const C = this.s.b.find(b => b.k === 'circus'); if (!C) return;
    if (this.born.has(C.id)) return; // not while it rises in scaffolding
    const m = mapOf(this.s), e = tileElev(m, C.x, C.y), P = (u, v, h = 0) => { const q = iso(C.x + u, C.y + v, e); return [q.x, q.y - h]; };
    g.save();
    g.beginPath(); for (const [i, q] of [P(0.25, 0.3), P(2.75, 0.3, 14), P(2.75, 2.7, 14), P(0.25, 2.7, 14)].entries()) i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); g.closePath(); g.clip();
    const lap = (a) => P(1.5 + Math.cos(a) * 1.08, 1.5 + Math.sin(a) * 0.68);
    const TEAM = ['#b8433a', '#efe6d2', '#4f8a3a', '#3f6f8f'];
    const cars = TEAM.map((c, i) => { const a = tt * (0.55 + 0.04 * Math.sin(tt * 0.3 + i * 2.1)) + i * 1.1 + Math.sin(tt * 0.21 + i) * 0.3; return { c, a }; })
      .map(o => ({ ...o, p: lap(o.a) })).sort((x, y) => x.p[1] - y.p[1]); // the farther ones first
    for (const o of cars) { // dust behind each team
      for (let k = 1; k <= 4; k++) { const q = lap(o.a - k * 0.09); g.fillStyle = `rgba(200,170,120,${0.22 - k * 0.045})`; g.beginPath(); g.ellipse(q[0], q[1] - 1.5, 2.5 + k * 1.3, 1.4 + k * 0.6, 0, 0, 7); g.fill(); }
    }
    for (const o of cars) {
      const [x, y] = o.p, f = lap(o.a + 0.05), dx = Math.sign(f[0] - x) || 1, gal = Math.sin(tt * 18 + o.a * 5) * 0.8;
      g.save(); g.translate(x, y); g.scale(dx * 1.35, 1.35);
      g.fillStyle = '#5a3a22'; for (let h = 0; h < 4; h++) { g.fillRect(2 + h * 0.6, -4.2 - h * 0.5 + (h % 2 ? gal : -gal) * 0.4, 5, 2.2); g.fillRect(6.2 + h * 0.6, -6 - h * 0.5, 1.6, 2.2); } // four horses abreast, galloping
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(-1, -1, 1.6, 0, 7); g.fill(); // the wheel
      g.fillStyle = o.c; g.fillRect(-2.5, -4.5, 3.5, 3); // the car in its colours
      g.fillRect(-1.6, -8.2, 2, 3.8); g.fillStyle = '#e0b890'; g.beginPath(); g.arc(-0.6, -9.2, 1.1, 0, 7); g.fill(); // the charioteer leaning on the reins
      g.restore();
    }
    g.restore();
  }

  drawGames(g, tt) {
    const G = this.s.flags && this.s.flags.games; if (!G || G.until <= this.s.t) return;
    const m = mapOf(this.s);
    for (const b of this.s.b) {
      if (b.k !== 'colosseum' && b.k !== 'circus') continue;
      const sz = BUILDINGS[b.k].size, p = iso(b.x + sz / 2, b.y + sz / 2, tileElev(m, b.x, b.y));
      // banners on poles and petals in the air
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, col = b.k === 'colosseum', x = p.x + Math.cos(a) * (col ? 60 : 52), y = col ? p.y - 38 + Math.sin(a) * 30 : p.y - 40 + Math.sin(a) * 24; // the Colosseum's on its rim
        if (col && Math.sin(a) > 0.9) continue; // none in front, across the sand
        g.strokeStyle = '#5b3a1a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18); g.stroke();
        g.fillStyle = i % 2 ? '#a8322a' : '#e8b85a';
        const w = Math.sin(tt * 5 + i) * 3;
        g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 10, y - 15 + w); g.lineTo(x, y - 11); g.closePath(); g.fill();
      }
      if (b.k === 'colosseum' && this.cam.z > 0.7) this.drawArena(g, tt, p.x, p.y);
      for (let i = 0; i < 24; i++) {
        const f = ((tt * 0.35 + i * 0.137) % 1);
        const x = p.x + Math.sin(i * 7.3 + tt) * 50, y = p.y - 90 + f * 70;
        g.fillStyle = ['#e85a4a', '#f0d080', '#ffffff', '#c04070'][i % 4];
        g.globalAlpha = 1 - f; g.fillRect(x, y, 2.5, 2.5); g.globalAlpha = 1;
      }
    }
  }

  // On the Colosseum's sand: two pairs of gladiators (a murmillo with his big shield against a retiarius with net and trident),
  // a venator fleeing a lion round the arena, dust, and the emperor's purple box on the north rim
  drawArena(g, tt, cx, cy) {
    cy += 14; // the sprite's ground sits half a tile below the building's centre point
    const G = this.s.flags.games, naval = G && G.naval && this.s.t - G.from < 70; // the Hundred Days open with a sea fight on the flooded arena
    const RX = 61, RY = 30.5, H = 52, ax = cx, ay = cy - H + 24, rx = RX * 0.44, ry = RY * 0.44;
    g.save();
    g.beginPath(); g.ellipse(ax, ay, rx, ry, 0, 0, 7); g.clip();
    g.beginPath(); g.ellipse(cx, cy - H, RX, RY, 0, 0, 7); g.clip(); // nothing shows through the front wall
    const fig = (x, y, tunic, kind, dir, lunge) => {
      g.save(); g.translate(x, y); g.scale(1.5, 1.5); x = 0; y = 0;
      g.fillStyle = 'rgba(80,60,30,0.35)'; g.beginPath(); g.ellipse(x, y + 0.4, 2, 0.7, 0, 0, 7); g.fill();
      g.fillStyle = '#c08a64'; g.fillRect(x - 0.5, y - 2, 0.5, 2); g.fillRect(x + 0.2, y - 2, 0.5, 2); // legs
      g.fillStyle = tunic; g.fillRect(x - 1, y - 4.6, 2, 2.8);
      g.fillStyle = kind === 'murmillo' ? '#c9a24a' : '#c08a64'; g.beginPath(); g.arc(x, y - 5.6, 1, 0, 7); g.fill(); // bronze helmet, or bare head
      if (kind === 'murmillo') { g.fillStyle = '#a8322a'; g.fillRect(x - 0.3, y - 7.2, 0.6, 1); g.fillStyle = '#8a2a22'; g.fillRect(x + dir * 1, y - 5, 1.2, 3.6); // crest, tall shield
        g.strokeStyle = '#e8e8e8'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - dir * 0.5, y - 3.5); g.lineTo(x + dir * (2.5 + lunge * 2), y - 4.5); g.stroke(); }
      else if (kind === 'retiarius') { g.strokeStyle = '#7a5a30'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - dir, y - 1); g.lineTo(x + dir * (3 + lunge * 2), y - 7); g.stroke(); // trident
        g.strokeStyle = 'rgba(230,220,190,0.8)'; g.lineWidth = 0.35; g.beginPath(); g.arc(x - dir * 2, y - 3, 1.4 + lunge, 0, 7); g.stroke(); }
      else { g.strokeStyle = '#6a4a2a'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + dir * 3, y - 6.5); g.stroke(); } // venator's spear
      g.restore();
    };
    if (naval) {
      g.fillStyle = '#3f7f9a'; g.fillRect(ax - rx, ay - ry, rx * 2, ry * 2);
      g.strokeStyle = 'rgba(220,240,250,0.5)'; g.lineWidth = 0.5;
      for (let i = 0; i < 9; i++) { const wx = ax + Math.sin(i * 3.3 + tt * 0.5) * rx * 0.8, wy = ay + Math.cos(i * 2.1) * ry * 0.7; g.beginPath(); g.moveTo(wx - 2, wy); g.lineTo(wx + 2, wy); g.stroke(); }
      for (const [dir, ph, col] of [[1, 0, '#a8322a'], [-1, 1.7, '#3a5a8a']]) { // Corinthians against Corcyreans, as Dio says, in two little fleets
        const sx = ax - dir * (7 - Math.max(0, Math.sin(tt * 1.2 + ph)) * 5), sy = ay + dir * 2 + Math.sin(tt * 2 + ph) * 0.6;
        g.save(); g.translate(sx, sy); g.scale(dir * 1.4, 1.4);
        g.fillStyle = '#5a3a1a'; g.beginPath(); g.moveTo(-5, -1); g.lineTo(5, -1); g.lineTo(3.5, 1); g.lineTo(-4, 1); g.closePath(); g.fill(); // hull
        g.strokeStyle = '#3a2a1a'; g.lineWidth = 0.35; for (let o = -3; o <= 3; o += 1.5) { const sw = Math.sin(tt * 6 + o) * 0.8; g.beginPath(); g.moveTo(o, 0.2); g.lineTo(o - 1.6 + sw, 1.4); g.stroke(); } // oars sweeping the water
        g.fillStyle = 'rgba(230,245,250,0.5)'; g.fillRect(-5.5, 1, 10, 0.5); // the wash along the hull
        g.strokeStyle = '#4a3220'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -6); g.stroke();
        g.fillStyle = col; g.fillRect(-2, -5.6, 4, 3);
        g.restore();
      }
      g.restore();
    } else {
    // the dust kicked up
    for (let i = 0; i < 5; i++) { const f = (tt * 0.3 + i * 0.2) % 1; g.fillStyle = `rgba(220,195,140,${0.35 * (1 - f)})`; g.beginPath(); g.ellipse(ax + Math.sin(i * 2.1 + tt * 0.2) * rx * 0.6, ay + Math.cos(i * 1.7) * ry * 0.4 - f * 4, 2 + f * 4, 1 + f * 2, 0, 0, 7); g.fill(); }
    if (this.s.year < 404) for (const [ox, oy, ph] of [[-9, -3, 0], [9, 2, 2.1]]) { // two bouts (none after Honorius ends the gladiators' fights, c. 404: only the beast hunt is left)
      const l1 = Math.max(0, Math.sin(tt * 3.1 + ph)), l2 = Math.max(0, Math.sin(tt * 3.1 + ph + 2.4)), sway = Math.sin(tt * 0.9 + ph) * 2;
      fig(ax + ox - 3 + sway + l1, ay + oy, '#a8322a', 'murmillo', 1, l1);
      fig(ax + ox + 3 + sway - l2, ay + oy, '#e8e0cc', 'retiarius', -1, l2);
    }
    const a = tt * 0.7, vx = ax + Math.cos(a) * rx * 0.78, vy = ay + Math.sin(a) * ry * 0.7, dirV = -Math.sin(a) >= 0 ? 1 : -1;
    const la = a - 0.45, lx = ax + Math.cos(la) * rx * 0.78, ly = ay + Math.sin(la) * ry * 0.7, bound = Math.abs(Math.sin(tt * 9)) * 0.8;
    g.save(); g.translate(lx, ly); g.scale(1.5, 1.5); { const lx = 0, ly = 0;
    g.fillStyle = 'rgba(80,60,30,0.35)'; g.beginPath(); g.ellipse(lx, ly + 0.4, 3, 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#c8943e'; g.beginPath(); g.ellipse(lx, ly - 2.4 - bound, 3, 1.5, 0, 0, 7); g.fill(); // the lion
    g.fillStyle = '#8a5a22'; g.beginPath(); g.arc(lx + dirV * 2.8, ly - 3.2 - bound, 1.4, 0, 7); g.fill(); // mane
    g.fillStyle = '#c8943e'; g.fillRect(lx - 2, ly - 1.4 - bound, 0.6, 1.4); g.fillRect(lx + 1.6, ly - 1.4 - bound, 0.6, 1.4); }
    g.restore();
    fig(vx, vy, '#5a6a3a', 'venator', -dirV, 0);
    g.restore();
    }
    // the emperor's box, the pulvinar, on the far rim under a purple awning
    const bx = cx, by = cy - H - RY * 0.86;
    g.fillStyle = '#efe6d2'; g.fillRect(bx - 7, by - 2, 14, 4);
    g.fillStyle = '#5a1f4a'; g.beginPath(); g.moveTo(bx - 8, by - 2); g.lineTo(bx + 8, by - 2); g.lineTo(bx + 6, by - 7); g.lineTo(bx - 6, by - 7); g.closePath(); g.fill();
    g.fillStyle = '#d9a93e'; g.fillRect(bx - 8, by - 2.6, 16, 0.8);
    g.fillStyle = '#5a1f4a'; g.fillRect(bx - 0.8, by - 1.6, 1.6, 2.4); g.fillStyle = '#c08a64'; g.beginPath(); g.arc(bx, by - 2.2, 0.8, 0, 7); g.fill(); // the emperor himself
  }

  drawFlood(g, tt) {
    const s = this.s, f = s.flags && s.flags.flood;
    if (!f || f.until <= s.t - 6) { this.floodTiles = null; return; }
    if (!this.floodTiles || this.floodVer !== mapVersion(s)) {
      this.floodVer = mapVersion(s); this.floodTiles = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (isFloodplain(s, x, y)) this.floodTiles.push([x, y]);
    }
    // rise over 5 s, hold, recede over the last 6 s
    const a = clamp(Math.min((s.t - f.from) / 5, (f.until - s.t + 6) / 6), 0, 1);
    if (a <= 0) return;
    g.fillStyle = `rgba(78,118,128,${0.7 * a})`;
    g.beginPath();
    for (const [x, y] of this.floodTiles) {
      const p0 = this.gp(x, y), p1 = this.gp(x + 1, y), p2 = this.gp(x + 1, y + 1), p3 = this.gp(x, y + 1);
      g.moveTo(...p0); g.lineTo(...p1); g.lineTo(...p2); g.lineTo(...p3); g.closePath();
    }
    g.fill();
    g.strokeStyle = `rgba(220,235,225,${0.35 * a})`; g.lineWidth = 1;
    g.beginPath();
    for (const [x, y] of this.floodTiles) {
      if (hash2(x, y, 7) > 0.5) continue;
      const p = this.gp(x + 0.5, y + 0.5), o = ((tt * 0.6 + hash2(x, y, 3) * 6) % 6) * 2;
      g.moveTo(p[0] - 6 + o, p[1]); g.lineTo(p[0] + 2 + o, p[1]);
    }
    g.stroke();
  }

  omenFlight(good) {
    const n = good ? 12 : 6;
    this.flight = { t: 0, good, birds: Array.from({ length: n }, (_, i) => ({ dx: (i % 4) * 60 + Math.random() * 40, dy: Math.floor(i / 4) * 50 + Math.random() * 30, ph: Math.random() * 6 })) };
  }
  // The portent of Tullus's reign: for a few seconds pebbles fall like hail across the sky (screen space).
  // AD 79: the ash of Vesuvius dims the sun and drifts down over Rome, a hundred and forty miles away
  drawVesuvius(g, W, Hh) {
    const A = this.s.flags && this.s.flags.vesuvius; if (!A || this.s.t > A.until) return;
    const a = clamp(Math.min((this.s.t - A.from) / 4, (A.until - this.s.t) / 8), 0, 1); if (!a) return;
    const d = this.dpr, tt = performance.now() / 1000;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    // (the sky's dimming is folded into the light's multiply pass)
    g.globalAlpha = 0.85 * a;
    for (let c = 0; c < 4; c++) { // flakes in four shades of grey, each shade one fill colour
      g.fillStyle = `rgb(${170 + c * 14},${164 + c * 13},${156 + c * 12})`;
      for (let i = c; i < 140; i += 4) {
        const sp = 0.05 + hash2(i, 2, 7) * 0.06, y = ((hash2(i, 3, 7) + tt * sp) % 1) * Hh, x = ((hash2(i, 5, 7) * W + Math.sin(tt * 0.6 + i) * 14 * d + y * 0.25) % W + W) % W;
        const r = (2 + hash2(i, 9, 7) * 3) * d; g.fillRect(x, y, r, r * 0.8);
      }
    }
    g.restore();
  }
  drawStoneRain(g, W, Hh) {
    const t0 = this.s.flags && this.s.flags.stonerain; if (t0 === undefined) return;
    const k = this.s.t - t0; if (k < 0 || k > 7) return;
    if (this.stoneT !== t0) { this.stoneT = t0; if (k < 1) (this.events = this.events || []).push({ type: 'stones' }); }
    const d = this.dpr, a = Math.min(1, k / 0.6, (7 - k) / 1.5);
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 90; i++) {
      const sx = hash2(i, 3, 9) * W, sp = 0.5 + hash2(i, 5, 9) * 0.6, y = ((hash2(i, 7, 9) + k * sp) % 1) * Hh * 1.1 - 20 * d, x = sx - y * 0.12;
      const r = (2.6 + hash2(i, 11, 9) * 3.4) * d;
      g.strokeStyle = `rgba(60,52,44,${0.22 * a})`; g.lineWidth = r * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * d, y - 22 * d); g.stroke();
      g.fillStyle = `rgba(${70 + (i % 3) * 18},${64 + (i % 3) * 16},${58 + (i % 3) * 12},${0.95 * a})`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, i, 0, 7); g.fill();
      g.fillStyle = `rgba(200,190,170,${0.5 * a})`; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7); g.fill();
    }
  }
  // 716 BC: reviewing his army by the Goat's Marsh, Romulus is wrapped in a sudden storm and seen no more (Livy 1.16)
  drawStorm(g, dt, W, Hh) {
    const S = this.storm; if (!S) return;
    S.t += dt; if (S.t > S.len) { this.storm = null; return; }
    this.raining = true; this.rainT = Math.max(this.rainT, 20);
    const k = Math.min(1, S.t / 1.5, (S.len - S.t) / 3);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = `rgba(20,24,40,${0.42 * k})`; g.fillRect(0, 0, W, Hh); // the storm cloud
    if (!S.next) S.next = 0.8;
    if (S.t >= S.next) { S.next = S.t + 1.2 + Math.random() * 2.2; S.bolt = { t: 0, x: W * (0.25 + Math.random() * 0.5), seed: Math.random() * 1000 }; (this.events = this.events || []).push({ type: 'thunder' }); }
    const B = S.bolt;
    if (B && B.t < 0.35) {
      B.t += dt; const fl = B.t < 0.06 || (B.t > 0.12 && B.t < 0.17) ? 1 : 0.25;
      g.fillStyle = `rgba(235,240,255,${0.35 * fl * k})`; g.fillRect(0, 0, W, Hh);
      g.strokeStyle = `rgba(250,250,255,${0.95 * fl})`; g.lineWidth = 2.2 * this.dpr; g.shadowColor = 'rgba(200,210,255,0.9)'; g.shadowBlur = 12 * this.dpr;
      g.beginPath(); let x = B.x, y = 0; g.moveTo(x, y); const end = Hh * 0.55;
      for (let i = 1; i <= 12; i++) { x += (hash2(B.seed, i, 7) - 0.5) * 60 * this.dpr; y = end * i / 12; g.lineTo(x, y); if (i === 6) { g.moveTo(x, y); g.lineTo(x + 40 * this.dpr, y + 50 * this.dpr); g.moveTo(x, y); } }
      g.stroke(); g.shadowBlur = 0;
    }
  }

  drawFlight(g, dt, W, Hh) {
    const f = this.flight; if (!f) return;
    f.t += dt;
    if (f.t > 7) { this.flight = null; return; }
    const d = this.dpr, dir = f.good ? 1 : -1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(25,18,14,0.85)';
    for (const b of f.birds) {
      const x = f.good ? -200 * d + f.t * W / 5.5 - b.dx * d : W + 200 * d - f.t * W / 5.5 + b.dx * d;
      const y = Hh * 0.18 + b.dy * d + Math.sin(f.t * 1.5 + b.ph) * 18 * d;
      const flap = Math.sin(f.t * 7 + b.ph);
      const s = 1.6 * d;
      g.save(); g.translate(x, y); g.scale(s * dir, s);
      g.beginPath(); g.moveTo(-22, -flap * 9); g.quadraticCurveTo(-10, -6 - flap * 4, 0, 0); g.quadraticCurveTo(10, -6 - flap * 4, 22, -flap * 9);
      g.quadraticCurveTo(10, -2, 0, 4); g.quadraticCurveTo(-10, -2, -22, -flap * 9); g.fill();
      g.beginPath(); g.ellipse(4, 1, 5, 2.2, 0, 0, 7); g.fill();
      g.restore();
    }
  }

  dust(b) {
    const sz = BUILDINGS[b.k].size, m = mapOf(this.s);
    for (let i = 0; i < 8 + sz * 4; i++) {
      const p = iso(b.x + Math.random() * sz, b.y + Math.random() * sz, tileElev(m, b.x, b.y, sz));
      this.smoke.push({ x: p.x, y: p.y, a: 0.55, r: 3 + Math.random() * 3, vx: (Math.random() - 0.5) * 30, col: '200,175,130' });
    }
  }
  drawBirths(g, now) {
    if (!this.born.size) return;
    const inv = 1 / S, done = [];
    for (const o of this.objs) {
      if (!o.anim) continue;
      const t0 = this.born.get(o.b.id), B = BUILDINGS[o.b.k];
      const grand = B.cat === 'wonder' || (B.unique && B.size >= 2 && B.cost.stone >= 300); // monuments rise slowly, in scaffolding
      const f = t0 === undefined ? 1 : Math.min(1, (now - t0) / (grand ? 6500 : 650));
      if (f >= 1) { done.push(o); if (grand) this.completed(o); continue; }
      if (grand) { this.drawRising(g, o, f, now); continue; }
      const k = 1 + 2.2 * Math.pow(f - 1, 3) + 1.2 * Math.pow(f - 1, 2); // ease-out-back
      g.save(); g.translate(o.x, o.y); g.scale(1, Math.max(0.05, k)); g.globalAlpha = Math.min(1, f * 2);
      g.drawImage(o.sp.cv, -o.sp.ax, -o.sp.ay, o.sp.cv.width * inv, o.sp.cv.height * inv);
      g.restore();
    }
    if (done.length) {
      const rects = [];
      for (const o of done) { o.anim = false; this.born.delete(o.b.id); rects.push({ x0: o.x - o.sp.ax, x1: o.x - o.sp.ax + o.sp.w, y0: o.y - o.sp.ay, y1: o.y - o.sp.ay + o.sp.h }); }
      this.invalidate(rects);
    }
  }
  // A monument rises from its footings inside timber scaffolding, with dust and a treadwheel crane
  drawRising(g, o, f, now) {
    const inv = 1 / S, sp = o.sp, B = BUILDINGS[o.b.k], sz = B.size;
    const e = f < 0.9 ? f / 0.9 : 1; // the last tenth: the scaffolding comes down
    if (sp.top === undefined) { // the sprite's real top: its first row with paint, measured once
      const d = sp.cv.getContext('2d').getImageData(0, 0, sp.cv.width, sp.cv.height).data, w = sp.cv.width;
      let r = 0; scan: for (; r < sp.cv.height; r++) for (let x = 3; x < w * 4; x += 16) if (d[r * w * 4 + x] > 40) break scan;
      sp.top = r * inv;
    }
    const top = o.y - sp.ay, h = sp.h, real = top + sp.top, bottom = top + h - 24, cut = real + (bottom - real) * (1 - e);
    g.save(); g.beginPath(); g.rect(o.x - sp.ax, cut, sp.w, h); g.clip();
    g.drawImage(sp.cv, o.x - sp.ax, top, sp.cv.width * inv, sp.cv.height * inv);
    g.restore();
    // scaffolding: poles on the footprint's front edges, ledgers every few pixels up to just above the cut
    const m = mapOf(this.s), z = tileElev(m, o.b.x, o.b.y, sz);
    const a = 1 - Math.max(0, (f - 0.9) / 0.1);
    g.save(); g.globalAlpha = a; g.strokeStyle = '#8a6a40'; g.lineWidth = 1.2;
    const edge = Math.max(real, cut - 7); // the scaffold stands a little above the courses laid so far
    const pts = [];
    for (let i = 0; i <= sz * 2; i++) { pts.push(iso(o.b.x + i / 2, o.b.y + sz, z)); pts.push(iso(o.b.x + sz, o.b.y + i / 2, z)); }
    g.beginPath();
    for (const p of pts) { g.moveTo(p.x, p.y); g.lineTo(p.x, Math.min(p.y - 6, edge + (p.y - pts[0].y) * 0.35)); }
    const L0 = iso(o.b.x, o.b.y + sz, z), C0 = iso(o.b.x + sz, o.b.y + sz, z), R0 = iso(o.b.x + sz, o.b.y, z);
    for (let yy = 8; C0.y - yy > edge; yy += 9) { g.moveTo(L0.x, L0.y - yy); g.lineTo(C0.x, C0.y - yy); g.lineTo(R0.x, R0.y - yy); }
    g.stroke();
    // treadwheel crane at the back corner, its jib swinging
    const c = iso(o.b.x + 0.2, o.b.y + 0.2, z), jh = Math.max(30, c.y - edge + 22), sw = Math.sin(now / 700) * 0.5;
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(c.x - 4, c.y); g.lineTo(c.x, c.y - jh); g.lineTo(c.x + 4, c.y);
    g.moveTo(c.x, c.y - jh); g.lineTo(c.x + 30 * Math.cos(sw), c.y - jh + 8 + 6 * Math.sin(sw)); g.stroke();
    g.lineWidth = 0.7; g.beginPath(); g.moveTo(c.x + 30 * Math.cos(sw), c.y - jh + 8 + 6 * Math.sin(sw)); g.lineTo(c.x + 30 * Math.cos(sw), c.y - jh + 22 + 6 * Math.sin(sw)); g.stroke();
    g.fillStyle = '#d8c8a8'; g.fillRect(c.x + 30 * Math.cos(sw) - 3, c.y - jh + 22 + 6 * Math.sin(sw), 6, 4);
    g.restore();
    if (Math.random() < 0.08) { const p = iso(o.b.x + Math.random() * sz, o.b.y + sz, z); this.smoke.push({ x: p.x, y: p.y, a: 0.5, r: 3 + Math.random() * 3, vx: (Math.random() - 0.5) * 24, col: '200,175,130' }); }
  }
  completed(o) { // gold sparks, and word to the game for its fanfare
    const B = BUILDINGS[o.b.k], m = mapOf(this.s);
    for (let i = 0; i < 40; i++) {
      const p = iso(o.b.x + Math.random() * B.size, o.b.y + Math.random() * B.size, tileElev(m, o.b.x, o.b.y, B.size));
      this.smoke.push({ x: p.x, y: p.y - Math.random() * 40, a: 0.9, r: 1.5 + Math.random() * 2, vx: (Math.random() - 0.5) * 50, col: '255,214,110' });
    }
    (this.events = this.events || []).push({ type: 'monument', b: o.b });
  }

  drawFloaters(g, dt, view) {
    const s = this.s;
    if (this.cam.z > 0.65 && this.works && this.works.length && Math.random() < dt * 1.6) {
      const b = this.works[Math.floor(Math.random() * this.works.length)];
      const B = BUILDINGS[b.k];
      if (B.prod) {
        const r = Object.keys(B.prod)[0];
        const p = iso(b.x + B.size / 2, b.y + B.size / 2, tileElev(mapOf(s), b.x, b.y, B.size));
        if (p.x > view.x0 && p.x < view.x1 && p.y > view.y0 && p.y < view.y1) this.floaters.push({ x: p.x, y: p.y - 30, r, t: 0 });
      }
    }
    for (const f of this.floaters) {
      f.t += dt;
      const a = f.t < 0.3 ? f.t / 0.3 : Math.max(0, 1 - (f.t - 0.3) / 1.4);
      g.globalAlpha = a; resIcon(g, f.r, f.x, f.y - f.t * 18); g.globalAlpha = 1;
    }
    this.floaters = this.floaters.filter(f => f.t < 1.7);
  }

  drawBoats(g, dt, tt) {
    const s = this.s;
    // tribute and trade: each province with its goods flowing to Rome sends ships up the Tiber
    const port = s.b.some(b => b.k === 'port');
    const trade = s.world && port ? s.world.owned.length - 1 : 0;
    const fleet = s.flags.fleet && s.t < s.flags.fleet.until; // the Alexandrian grain fleet, paid to sail
    const vand = s.flags.vandals && s.t < s.flags.vandals.until && !fleet; // AD 455: Geiseric's ships come up from Portus, dark-sailed
    const want = Math.min(18, 2 + Math.min(6, s.age) + (port ? 3 : 0) + trade) + (fleet || vand ? 7 : 0);
    this.boats = this.boats || [];
    while (this.boats.length < want) this.boats.push({ y: Math.random() * N, dir: Math.random() < 0.5 ? 1 : -1, off: (Math.random() - 0.5) * 1.2, sp: 0.4 + Math.random() * 0.5, big: s.age >= 3 && (trade > 0 || Math.random() < 0.5), c: Math.floor(Math.random() * 4) });
    this.boats.length = want;
    if (fleet || vand) for (let i = want - 7; i < want; i++) { const b = this.boats[i]; b.big = true; b.c = vand ? 4 : 0; if (!b.fl) { b.fl = 1; b.dir = 1; b.y = -1 - (i - want + 7) * 1.2; b.sp = 0.9; b.off = 0; } } // in line, upstream
    const hid = this.occluder();
    for (const b of this.boats) {
      b.y += b.dir * b.sp * dt;
      if (b.y > N + 1) b.y = -1; if (b.y < -1 && b.dir < 0) b.y = N + 1; // (a convoy waiting upstream of the map keeps its place in line)
      if (b.y < -0.5) continue;
      const x = riverX(b.y) + b.off * (Math.abs(b.y - 28.5) < 2.5 ? 0.15 : 0.8);
      if (hid(x, b.y) || hid(x + 1, b.y) || hid(x, b.y + 1) || hid(x + 1, b.y + 1)) continue; // its sail would show through a riverside building in front
      const p = iso(x, b.y, -0.1 + Math.sin(tt * 2 + b.y) * 0.02);
      boat(g, p.x, p.y, b.dir, b.big, b.c, tt);
    }
    // ships moored at each port, rocking at the quay on the nearest water
    const m = mapOf(s);
    for (const pb of s.b) {
      if (pb.k !== 'port') continue;
      if (!pb._berths) { // find up to two water tiles next to the port, once
        const cand = [], out = [];
        for (let dy = -3; dy <= 4; dy++) for (let dx = -3; dx <= 4; dx++) {
          const x = pb.x + dx, y = pb.y + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
          if (m.terr[idx(x, y)] === T.WATER) cand.push([x, y, Math.hypot(x + 0.5 - pb.x - 1, y + 0.5 - pb.y - 1)]);
        }
        cand.sort((a, b) => a[2] - b[2]);
        for (const c of cand) if (out.length < 2 && out.every(o => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) > 1)) out.push(c);
        Object.defineProperty(pb, '_berths', { value: out, enumerable: false, writable: true });
      }
      pb._berths.forEach(([x, y], i) => { const p = iso(x + 0.5, y + 0.5, -0.1 + Math.sin(tt * 1.6 + i * 2) * 0.03); boat(g, p.x, p.y, i ? -1 : 1, true, (pb.id + i) % 4, tt); });
    }
  }
  // Winter ploughing (Founding to Republic), when the bare furrows are turned for the autumn-sown emmer: on a few
  // farms a ploughman follows a yoke of oxen up and down the front of the field, turning at each headland.
  drawPloughs(g, tt) {
    const s = this.s; if (s.age > 2 || seasonOf(s).i !== 3) return;
    const farms = s.b.filter(b => b.k === 'farm'); if (!farms.length) return;
    for (let n = 0; n < Math.min(5, farms.length); n++) {
      const b = farms[(n * 3) % farms.length], ph = tt * 0.12 + n * 0.31, lap = Math.floor(ph) % 2, f = ph % 1;
      const u = lap ? 0.85 - f * 0.7 : 0.15 + f * 0.7, v = 0.62 + (Math.floor(ph) % 3) * 0.1, dir = lap ? -1 : 1;
      const p = this.gp(b.x + u, b.y + v), q = this.gp(b.x + u + dir * 0.22, b.y + v);
      const sd = q[0] >= p[0] ? 1 : -1, bob = Math.abs(Math.sin(tt * 5 + n)) * 0.4;
      g.save(); g.translate(q[0], q[1]); g.scale(sd * 1.6, 1.6);
      g.fillStyle = 'rgba(60,40,20,0.25)'; g.beginPath(); g.ellipse(1, 0.8, 6, 1.6, 0, 0, 7); g.fill();
      for (const [ox, oy, c] of [[0, -0.6, '#7a6248'], [1, 0.6, '#8e765a']]) { // two oxen side by side
        g.fillStyle = c; g.beginPath(); g.ellipse(ox, oy - 3 - bob, 3, 1.7, 0, 0, 7); g.fill();
        g.fillRect(ox - 2, oy - 2, 0.7, 2.2); g.fillRect(ox + 1.6, oy - 2, 0.7, 2.2);
        g.beginPath(); g.ellipse(ox + 3.4, oy - 3.6 - bob, 1.2, 1, 0, 0, 7); g.fill();
      }
      g.strokeStyle = '#4a3220'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2.5, -3); g.lineTo(-7, -1.5); g.lineTo(-8, 0.5); g.stroke(); // the beam and share
      g.restore();
      const m = this.gp(b.x + u - dir * 0.06, b.y + v + 0.04); person(g, m[0] - sd * 4, m[1], 2 + n);
      // a dark furrow behind the plough
      const a0 = this.gp(b.x + (lap ? 0.85 : 0.15), b.y + v + 0.02);
      g.strokeStyle = 'rgba(70,45,25,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(p[0], p[1] + 0.5); g.stroke();
    }
  }
  drawSheep(g, dt, tt) {
    const farms = this.works ? this.works.filter(b => b.k === 'farm') : [];
    const want = Math.min(40, farms.length * 3);
    this.sheep = this.sheep || [];
    while (this.sheep.length < want && farms.length) {
      const f = farms[this.sheep.length % farms.length];
      // graze on open ground beside the farm, never on a neighbouring field
      const spots = [[1.4, 0.5], [0.5, 1.4], [-0.4, 0.5], [0.5, -0.4], [1.4, 1.4], [-0.4, -0.4]].map(([a, b]) => [f.x + a + (Math.random() - 0.5) * 0.4, f.y + b + (Math.random() - 0.5) * 0.4]);
      const sp = spots.find(([x, y]) => inBounds(x | 0, y | 0) && !buildingAt(this.s, x | 0, y | 0)) || spots[0];
      this.sheep.push({ fx: f.x, fy: f.y, x: sp[0], y: sp[1], tx: sp[0], ty: sp[1], t: 0 });
    }
    this.sheep.length = Math.min(this.sheep.length, want);
    const m = mapOf(this.s);
    for (const q of this.sheep) {
      q.t -= dt;
      if (q.t <= 0) { q.tx = q.fx - 0.6 + Math.random() * 2.2; q.ty = q.fy - 0.6 + Math.random() * 2.2; q.t = 3 + Math.random() * 5; }
      const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy);
      const ix = Math.floor(q.tx), iy = Math.floor(q.ty);
      const blocked = !inBounds(ix, iy) || m.terr[idx(ix, iy)] === T.WATER || buildingAt(this.s, ix, iy);
      if (d > 0.05 && !blocked) {
        const nx = q.x + dx / d * 0.15 * dt, ny = q.y + dy / d * 0.15 * dt;
        if (buildingAt(this.s, nx | 0, ny | 0)) q.t = 0; else { q.x = nx; q.y = ny; } // never wander over a field or a roof
      }
      if (buildingAt(this.s, q.x | 0, q.y | 0) || this.occluder()(q.x, q.y)) continue; // something was built where it stood, or it grazes behind a wall
      const p = this.gp(q.x, q.y);
      g.fillStyle = 'rgba(40,30,10,0.25)'; g.beginPath(); g.ellipse(p[0] + 1, p[1] + 0.5, 3, 1.2, 0, 0, 7); g.fill();
      g.fillStyle = '#efe9da'; g.beginPath(); g.ellipse(p[0], p[1] - 2.2, 2.8, 1.9, 0, 0, 7); g.fill();
      g.fillStyle = '#3a3028'; g.beginPath(); g.arc(p[0] + (dx > 0 ? 2.6 : -2.6), p[1] - 2.8, 1.1, 0, 7); g.fill();
    }
    // a shepherd keeps each of the first flocks, leaning on his crook a little behind them
    for (const f of farms.slice(0, 2)) {
      const fl = this.sheep.filter(q => q.fx === f.x && q.fy === f.y); if (!fl.length) continue;
      const cx = fl.reduce((a, q) => a + q.x, 0) / fl.length, cy = fl.reduce((a, q) => a + q.y, 0) / fl.length;
      const spot = [[-0.45, 0.35], [0.45, 0.35], [0.35, -0.45], [-0.35, -0.45], [0, 0]].map(([a, b]) => [cx + a, cy + b]).find(([x, y]) => inBounds(x | 0, y | 0) && !buildingAt(this.s, x | 0, y | 0) && m.terr[idx(x | 0, y | 0)] !== T.WATER);
      if (!spot) continue;
      const p = this.gp(spot[0], spot[1]);
      person(g, p[0], p[1], 3);
      g.strokeStyle = '#6a4a26'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p[0] + 2.2, p[1]); g.lineTo(p[0] + 2.2, p[1] - 9); g.arc(p[0] + 3.4, p[1] - 9, 1.2, Math.PI, 0); g.stroke();
    }
  }

  drawWater(g, tt) {
    // shimmer only where the cache cannot hold it (it is animated); drawn under objects when not cached
    g.strokeStyle = 'rgba(255,250,230,0.35)'; g.lineWidth = 1.2;
    g.beginPath();
    for (const [x, y] of this.water) {
      const ph = hash2(x, y, 9) * 6.28;
      if (Math.sin(tt * 1.3 + ph) < 0.3) continue;
      const p = iso(x + 0.5 + Math.sin(tt * 0.5 + ph) * 0.2, y + 0.5 + ((tt * 0.12 + hash2(y, x, 1)) % 1 - 0.5) * 0.8, -0.1);
      g.moveTo(p.x - 4, p.y); g.lineTo(p.x + 4, p.y + 2);
    }
    g.stroke();
  }

  // Static scene (ground + trees + buildings) baked into 512px chunks per zoom bucket; LRU; partial invalidation.
  drawChunks(g, view) {
    const want = this.cam.z * this.dpr;
    const B = [0.5, 0.75, 1, 1.5, 2, 2.6, 3.4];
    const sc = B.find(b => b >= want * 0.92) || 3.4;
    const CH = 512, cw = CH / sc;
    if (!this.chunks) this.chunks = new Map();
    const cx0 = Math.max(0, Math.floor(view.x0 / cw)), cy0 = Math.max(0, Math.floor(view.y0 / cw));
    const cx1 = Math.min(Math.floor(WORLD_W / cw), Math.floor(view.x1 / cw)), cy1 = Math.min(Math.floor(WORLD_H / cw), Math.floor(view.y1 / cw));
    this.tick = (this.tick || 0) + 1;
    let built = 0;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const key = sc + ':' + cx + ':' + cy;
      let c = this.chunks.get(key);
      if (!c) {
        // fall back to a coarser chunk while new ones are being painted (keeps frames smooth)
        if (built >= 3) { this.drawFallback(g, cx * cw, cy * cw, cw); continue; }
        c = this.paintChunk(sc, cx, cy, CH, cw); this.chunks.set(key, c); built++;
      }
      c.used = this.tick;
      g.drawImage(c.cv, cx * cw - 1 / sc, cy * cw - 1 / sc, cw + 2 / sc, cw + 2 / sc);
    }
    if (this.chunks.size > 48) {
      const old = [...this.chunks.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, this.chunks.size - 40);
      for (const [k, c] of old) { this.pool = this.pool || []; this.pool.push(c.cv); this.chunks.delete(k); }
    }
  }
  drawFallback(g, x, y, cw) { g.drawImage(this.ground, x, y, cw, cw, x, y, cw, cw); }
  paintChunk(sc, cx, cy, CH, cw) {
    const cv = (this.pool && this.pool.pop()) || makeCanvas(CH + 2, CH + 2);
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CH + 2, CH + 2);
    const ox = cx * cw - 1 / sc, oy = cy * cw - 1 / sc;
    g.setTransform(sc, 0, 0, sc, -ox * sc, -oy * sc);
    g.drawImage(this.ground, ox, oy, cw + 2 / sc, cw + 2 / sc, ox, oy, cw + 2 / sc, cw + 2 / sc);
    const inv = 1 / S, x1 = ox + cw + 2 / sc, y1 = oy + cw + 2 / sc;
    for (const o of this.objs) {
      if (o.anim) continue;
      const l = o.x - o.sp.ax, t = o.y - o.sp.ay;
      if (l > x1 || t > y1 || l + o.sp.w < ox || t + o.sp.h < oy) continue;
      g.drawImage(o.sp.cv, l, t, o.sp.cv.width * inv, o.sp.cv.height * inv);
    }
    return { cv, used: 0 };
  }
  invalidate(rects) {
    if (!this.chunks) return;
    if (!rects) { for (const c of this.chunks.values()) (this.pool = this.pool || []).push(c.cv); this.chunks.clear(); return; }
    for (const [k, c] of this.chunks) {
      const [sc, cx, cy] = k.split(':').map(Number), cw = 512 / sc;
      const x0 = cx * cw, y0 = cy * cw;
      if (rects.some(r => r.x0 < x0 + cw && r.x1 > x0 && r.y0 < y0 + cw && r.y1 > y0)) { (this.pool = this.pool || []).push(c.cv); this.chunks.delete(k); }
    }
  }

  viewRect() {
    const a = this.toWorld(0, 0), b = this.toWorld(this.cv.width / this.dpr, this.cv.height / this.dpr);
    return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  }

  drawOverlay(g) {
    const s = this.s, m = mapOf(s);
    const gh = this.ghost;
    if (gh && gh.k === 'wall') { // the land the walls already shelter
      const e = enclosure(s);
      g.fillStyle = 'rgba(255,225,140,0.16)'; g.beginPath();
      for (let i = 0; i < N * N; i++) if (e[i]) { const x = i % N, y = (i - x) / N; const p0 = this.gp(x, y), p1 = this.gp(x + 1, y), p2 = this.gp(x + 1, y + 1), p3 = this.gp(x, y + 1); g.moveTo(...p0); g.lineTo(...p1); g.lineTo(...p2); g.lineTo(...p3); g.closePath(); }
      g.fill();
    }
    const diamond = (x, y, sz, fill, stroke) => {
      const pts = [this.gp(x, y), this.gp(x + sz, y), this.gp(x + sz, y + sz), this.gp(x, y + sz)];
      g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath();
      g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke();
    };
    if (this.suggestLine && !(gh && gh.tiles && gh.tiles.length > 1)) { // a suggested first aqueduct: dashed gold, the start marked
      const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300), z = Math.max(1, 1 / this.cam.z);
      g.save(); g.setLineDash([5 * z, 3 * z]); g.lineWidth = 2 * z; g.strokeStyle = `rgba(255,215,110,${pulse})`; g.fillStyle = 'rgba(255,215,110,0.22)';
      for (const t of this.suggestLine) { const q = [this.gp(t.x + 0.12, t.y + 0.12), this.gp(t.x + 0.88, t.y + 0.12), this.gp(t.x + 0.88, t.y + 0.88), this.gp(t.x + 0.12, t.y + 0.88)]; g.beginPath(); g.moveTo(...q[0]); for (const p of q.slice(1)) g.lineTo(...p); g.closePath(); g.fill(); g.stroke(); }
      g.setLineDash([]);
      const a = this.suggestLine[0], p0 = this.gp(a.x + 0.5, a.y + 0.5), b = 6 * Math.sin(performance.now() / 250);
      g.translate(p0[0], p0[1]); g.scale(z, z); const p = [0, 0];
      g.fillStyle = '#ffd76e'; g.strokeStyle = 'rgba(60,40,10,0.8)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(p[0], p[1] - 8 + b); g.lineTo(p[0] - 7, p[1] - 20 + b); g.lineTo(p[0] - 2.5, p[1] - 20 + b); g.lineTo(p[0] - 2.5, p[1] - 30 + b); g.lineTo(p[0] + 2.5, p[1] - 30 + b); g.lineTo(p[0] + 2.5, p[1] - 20 + b); g.lineTo(p[0] + 7, p[1] - 20 + b); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    if (gh && gh.k === 'aqueduct' && gh.tiles) { // what the water will reach: homes within 3 tiles (+4), fields beside it (+15%)
      const src = gh.tiles.filter(t => t.ok).concat(s.b.filter(b => b.k === 'aqueduct'));
      if (src.length) for (const b of s.b) {
        const r = b.k === 'farm' ? 1 : (b.k === 'hut' || b.k === 'domus' || b.k === 'insula') ? 3 : -1; if (r < 0) continue;
        const sz = BUILDINGS[b.k].size;
        if (src.some(t => t.x >= b.x - r && t.x < b.x + sz + r && t.y >= b.y - r && t.y < b.y + sz + r)) diamond(b.x, b.y, sz, 'rgba(90,170,255,0.28)', 'rgba(170,215,255,0.85)');
      }
    }
    if (gh && gh.tiles) {
      for (const t of gh.tiles) {
        const sz = BUILDINGS[gh.k] ? BUILDINGS[gh.k].size : 1;
        if (!inBounds(t.x, t.y)) continue;
        diamond(t.x, t.y, sz, t.ok ? 'rgba(120,220,120,0.25)' : 'rgba(230,80,60,0.3)', t.ok ? 'rgba(220,255,200,0.9)' : 'rgba(255,120,100,0.9)');
        if (gh.k !== 'demolish' && t.ok) {
          const sp = sprite(gh.k, gh.k === 'farm' ? 10 * seasonOf(s).i : 0, gh.k === 'wall' || gh.k === 'aqueduct' ? (t.mask ?? 5) : 0);
          const e = tileElev(m, Math.min(N - sz, t.x), Math.min(N - sz, t.y), sz);
          const p = iso(t.x, t.y, e);
          g.globalAlpha = 0.65;
          g.drawImage(sp.cv, p.x - sp.ax, p.y - sp.ay, sp.cv.width / S, sp.cv.height / S);
          g.globalAlpha = 1;
        }
      }
    }
    if (gh && gh.label && gh.tiles.length > 1) { // a dragged line tells its length and price at its end
      const t = gh.tiles[gh.tiles.length - 1], p = this.gp(t.x + 0.5, t.y + 0.5), z = 1 / this.cam.z;
      g.save(); g.translate(p[0], p[1] - 26 * z); g.scale(z, z);
      g.font = '600 13px Georgia, serif'; const w = g.measureText(gh.label).width + 16;
      g.fillStyle = gh.poor ? 'rgba(120,30,20,0.92)' : 'rgba(40,26,14,0.9)'; g.beginPath(); g.roundRect(-w / 2, -12, w, 22, 6); g.fill();
      g.fillStyle = '#f5e6c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gh.label, 0, 0);
      g.restore();
    }
    if (this.selected) {
      const b = this.selected, sz = BUILDINGS[b.k].size;
      diamond(b.x, b.y, sz, 'rgba(255,230,150,0.18)', 'rgba(255,240,190,0.95)');
    }
    if (this.hover && !gh) diamond(this.hover.x, this.hover.y, 1, 'rgba(255,255,255,0.08)', 'rgba(255,250,230,0.5)');
  }
}

function resIcon(g, r, x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(30,20,10,0.45)'; g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fill();
  if (r === 'food') { g.fillStyle = '#e8c050'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.ellipse(i * 2.6, -1, 1.6, 3.6, i * 0.4, 0, 7); g.fill(); } g.strokeStyle = '#9a7426'; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, 6); g.stroke(); }
  else if (r === 'wood') { g.fillStyle = '#8a5a33'; g.fillRect(-5, -2.5, 9, 5); g.fillStyle = '#e0bc88'; g.beginPath(); g.ellipse(4, 0, 2, 2.5, 0, 0, 7); g.fill(); }
  else if (r === 'stone') { g.fillStyle = '#d0b483'; g.beginPath(); g.moveTo(-5, 3); g.lineTo(-3, -3); g.lineTo(3, -4); g.lineTo(5, 3); g.fill(); }
  else { g.fillStyle = '#f0c850'; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill(); g.strokeStyle = '#9a7426'; g.stroke(); }
  g.restore();
}

function softPuff(rgb) {
  const c = makeCanvas(64, 64), g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},0.9)`); r.addColorStop(0.5, `rgba(${rgb},0.45)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}

function boat(g, x, y, dir, big, c, tt) {
  g.save(); g.translate(x, y); g.scale(dir > 0 ? -1 : 1, 1);
  const L = big ? 16 : 9;
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(L * 0.7, 2 - L * 0.3, L * 0.9, 1.6, -0.46, 0, 7); g.fill();
  // hull along the river (screen diagonal)
  g.rotate(-0.46);
  g.fillStyle = '#6b4526'; g.beginPath(); g.moveTo(-L, -2); g.lineTo(L, -2); g.lineTo(L * 0.7, 2); g.lineTo(-L * 0.8, 2); g.closePath(); g.fill();
  g.fillStyle = '#8a5a33'; g.fillRect(-L, -3, L * 2, 1.2);
  g.rotate(0.46);
  if (big) {
    g.strokeStyle = '#4a3020'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -20); g.stroke();
    g.fillStyle = ['#f0e6cc', '#e8d4a8', '#c8503c', '#f4ecd8', '#3a3430'][c]; g.beginPath(); g.moveTo(-7, -18); g.quadraticCurveTo(0, -14 + Math.sin(tt * 2) * 1.2, 7, -18); g.lineTo(6, -6); g.quadraticCurveTo(0, -3, -6, -6); g.closePath(); g.fill();
  } else {
    g.fillStyle = '#d9a37a'; g.beginPath(); g.arc(-2, -4.5, 1.2, 0, 7); g.fill();
    g.fillStyle = ['#e8e0d0', '#b8433a', '#3f6f8f', '#c9a24a'][c]; g.fillRect(-3, -3.5, 2.2, 2.5);
    g.strokeStyle = '#4a3020'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-1, -3); g.lineTo(5, -8 + Math.sin(tt * 3 + c) * 1); g.stroke();
  }
  g.restore();
}

// A war elephant of Carthage, drawn small for the city: grey, a purple saddle-cloth, a tower-less mahout.
function elephantGlyph(g, x, y, dir, tt) {
  g.save(); g.translate(x, y); g.scale(dir * 1.5, 1.5);
  g.fillStyle = 'rgba(40,30,10,0.3)'; g.beginPath(); g.ellipse(0, 1, 8, 2, 0, 0, 7); g.fill();
  g.fillStyle = '#8a8580'; const sw = Math.sin(tt * 4) * 0.8;
  for (const [lx, ph] of [[-4.5, 1], [-2, -1], [2, 1], [4.5, -1]]) g.fillRect(lx - 0.9 + sw * ph * 0.3, -3, 1.9, 3.6);
  g.beginPath(); g.ellipse(0, -5.5, 6.5, 4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(6, -7, 2.8, 3.2, 0, 0, 7); g.fill();
  g.fillStyle = '#76716c'; g.beginPath(); g.ellipse(4.6, -7.2, 1.6, 2.4, 0, 0, 7); g.fill();
  g.strokeStyle = '#8a8580'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, -6); g.quadraticCurveTo(9.6, -3, 8.6, 0); g.stroke();
  g.strokeStyle = '#f4ecd8'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(7.6, -5.4); g.lineTo(9.6, -4.6); g.stroke();
  g.fillStyle = '#6a3a7a'; g.fillRect(-3, -9.4, 5, 2.4); g.fillStyle = '#c8a070'; g.beginPath(); g.arc(2, -11.5, 1.3, 0, 7); g.fill(); g.fillRect(1.2, -10.4, 1.6, 1.4); // the mahout
  g.restore();
}
