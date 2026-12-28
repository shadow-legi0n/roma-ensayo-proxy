// The simulation: pure, deterministic, DOM-free. Runs in the browser and in node tests.
import { BUILDINGS, AGES, AGE_REQS, LEGACY_REQS, FOOD_PER_POP, RES } from './data.js';
import { generateMap, N, T, idx, inBounds, HILLS, riverX } from './map.js';
import { clamp, mulberry32 } from './util.js';
import { stepEvents, EVENTS, chapterReady, passed } from './events.js';
import { stepSenate, decreeEffects } from './senate.js';
import { stepWorld, worldIncome, grantItaly, grantHistory, conquestYear, ITALY, REGIONS } from './world.js';
import { stepComitia } from './comitia.js';
import { traitOf, stepFire, fireRisk, ignite, gamesOn } from './empire.js';
import { checkAchievements } from './achievements.js';

export const SAVE_VERSION = 1;
const derived = new WeakMap();

export function newGame(seed = 753) {
  const s = {
    v: SAVE_VERSION, seed, t: 0, age: 0, year: -753, yearF: 0,
    res: { food: 80, wood: 60, stone: 15, gold: 0 },
    pop: 5, happy: 60, b: [], nextId: 1, mods: {}, log: [], stats: { built: 0 }, flags: {},
    feed: [], ev: { next: 70, pending: null, seen: {} }, rng: seed * 7 + 1,
  };
  const m = mapOf(s);
  // Casa Romuli: the founder's hut on the Palatine.
  const p = HILLS.find(h => h.id === 'palatine');
  const spot = nearestFree(s, 'hut', Math.floor(p.x), Math.floor(p.y));
  if (spot) build(s, 'hut', spot.x, spot.y, { free: true });
  s.flags.casaRomuli = spot ? spot : null;
  const lup = nearestFree(s, 'lupercal', Math.floor(p.x - 2.5), Math.floor(p.y + 1.5), 6, (x, y) => mapOf(s).terr[idx(x, y)] !== T.FOREST);
  if (lup) build(s, 'lupercal', lup.x, lup.y, { free: true });
  const fic = nearestFree(s, 'ficus', Math.floor(p.x - 6), Math.floor(p.y), 6, (x, y) => mapOf(s).terr[idx(x, y)] === T.SAND || mapOf(s).terr[idx(x, y)] === T.MEADOW);
  if (fic) build(s, 'ficus', fic.x, fic.y, { free: true });
  void m;
  annal(s, 'founded');
  push(s, 'welcome');
  return s;
}

function D(s) {
  let d = derived.get(s);
  if (!d) {
    d = { map: generateMap(s.seed), occ: new Int32Array(N * N).fill(0), byId: new Map(), dirty: true, ver: 0 };
    for (const [k, v] of Object.entries(s.mods)) d.map.terr[+k] = v;
    for (const b of s.b) occupy(d, b, b.id);
    derived.set(s, d);
  }
  return d;
}
export function mapOf(s) { return D(s).map; }
export function occAt(s, x, y) { return inBounds(x, y) ? D(s).occ[idx(x, y)] : -1; }
export function buildingAt(s, x, y) { const id = occAt(s, x, y); return id > 0 ? D(s).byId.get(id) : null; }
export function mapVersion(s) { return D(s).ver; }

function occupy(d, b, val) {
  const sz = BUILDINGS[b.k].size;
  for (let dy = 0; dy < sz; dy++) for (let dx = 0; dx < sz; dx++) d.occ[idx(b.x + dx, b.y + dy)] = val;
  if (val) d.byId.set(b.id, b); else d.byId.delete(b.id);
}

export function push(s, key, args = {}) {
  s.feed.push({ t: s.t, key, args });
  if (s.feed.length > 60) s.feed.splice(0, s.feed.length - 60);
}

export function annal(s, key, args = {}) {
  (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key, args });
  if (s.annals.length > 400) s.annals.splice(1, s.annals.length - 400);
}

export function rand(s) {
  const r = mulberry32(s.rng)();
  s.rng = (s.rng + 0x9e3779b1) >>> 0;
  return r;
}

export function count(s, k) { let n = 0; for (const b of s.b) if (b.k === k) n++; return n; }
export function wonders(s) { let n = 0; for (const b of s.b) if (BUILDINGS[b.k].cat === 'wonder' && b.k !== 'arch') n++; return n; }

export function slopeAt(s, x, y, sz = 1) {
  const m = mapOf(s);
  let lo = 9, hi = -9;
  for (let dy = -1; dy <= sz; dy++) for (let dx = -1; dx <= sz; dx++) {
    const xx = x + dx, yy = y + dy;
    if (!inBounds(xx, yy)) continue;
    const e = m.elev[idx(xx, yy)];
    lo = Math.min(lo, e); hi = Math.max(hi, e);
  }
  return hi - lo;
}

export function costOf(s, k) {
  const c = { ...BUILDINGS[k].cost };
  const ch = decreeEffects(s).cheaper[k];
  if (ch) for (const r in c) c[r] = Math.ceil(c[r] * ch);
  const tr = traitOf(s);
  if (tr && tr.cost) for (const r in c) c[r] = Math.ceil(c[r] * tr.cost);
  if (k === 'colosseum' && s.flags.keep && s.flags.keep.spoils) for (const r in c) c[r] = Math.ceil(c[r] * 0.67); // paid for with the treasure of Jerusalem (AD 71)
  if (k === 'colosseum' && s.flags.keep && s.flags.keep.aurea) for (const r in c) c[r] = Math.ceil(c[r] * 0.67); // Vespasian drains Nero's lake and raises the amphitheatre in its bed
  if (k === 'aurelian' && s.flags.keep && s.flags.keep.muri) for (const r in c) c[r] = Math.ceil(c[r] * 0.67); // the guilds already at work on the circuit (271)
  if (k === 'column' && s.flags.keep && s.flags.keep.dacica) for (const r in c) c[r] = Math.ceil(c[r] * 0.5); // the gold of Dacia (106) pays for Trajan's Forum and its Column
  if (k === 'woodcutter' && count(s, 'woodcutter') >= 2) c.wood = 8; // the first two are free, so no village is ever stuck without timber
  if (s.flags.etruscanArts && BUILDINGS[k].cat === 'civic') for (const r in c) c[r] = Math.ceil(c[r] * 0.85); // the eagle's choice, kept for good
  return c;
}
export function canAfford(s, k) {
  const c = costOf(s, k);
  return RES.every(r => (s.res[r] || 0) >= (c[r] || 0));
}

export function yearLocked(s, k) { const B = BUILDINGS[k]; return !!(B && B.yearFrom && s.age === B.age && s.year < B.yearFrom); } // a work waits for its year in its own age
export function canPlace(s, k, x, y) {
  const B = BUILDINGS[k];
  if (!B) return { ok: false, why: 'unknown' };
  if (B.age > s.age) return { ok: false, why: 'locked' };
  if (yearLocked(s, k)) return { ok: false, why: 'notYetY' }; // the Colosseum waits for Vespasian
  if (B.unique && count(s, k) > 0) return { ok: false, why: 'unique' };
  const m = mapOf(s);
  const sz = B.size;
  let shore = false, hill = false;
  for (let dy = 0; dy < sz; dy++) for (let dx = 0; dx < sz; dx++) {
    const xx = x + dx, yy = y + dy;
    if (!inBounds(xx, yy)) return { ok: false, why: 'bounds' };
    const i = idx(xx, yy);
    if (D(s).occ[i] && !(k === 'aqueduct' && (buildingAt(s, xx, yy) || {}).k === 'wall')) return { ok: false, why: 'occupied' }; // an aqueduct may ride over the wall, as at the Porta Maggiore
    const t = m.terr[i];
    if (t === T.WATER) return { ok: false, why: 'water' };
    if (t === T.MARSH && k !== 'cloaca') return { ok: false, why: 'marsh' };
    if (m.elev[i] > 1.05 || t === T.ROCK) hill = true;
  }
  if ((B.cat === 'wonder' || k === 'colosseum') && x + sz / 2 < riverX(y + sz / 2) + 0.5) return { ok: false, why: 'farBank' }; // the great works rise in the city, not across the Tiber in the fields
  if (B.cat === 'wonder' && s.b.some(b => b.k === 'road')) { // a great work joins the city: a street within three tiles of it, not a lone pile at the edge of the map
    let road = false;
    for (let dy = -3; dy < sz + 3 && !road; dy++) for (let dx = -3; dx < sz + 3; dx++) if (inBounds(x + dx, y + dy) && (buildingAt(s, x + dx, y + dy) || {}).k === 'road') { road = true; break; }
    if (!road) return { ok: false, why: 'farRoad' };
  }
  if (k === 'cloaca') {
    let nearMarsh = false;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++)
      if (inBounds(x + dx, y + dy) && m.terr[idx(x + dx, y + dy)] === T.MARSH) nearMarsh = true;
    if (!nearMarsh) return { ok: false, why: 'needMarsh' };
  }
  for (let dy = -1; dy <= sz; dy++) for (let dx = -1; dx <= sz; dx++) {
    const xx = x + dx, yy = y + dy;
    if (inBounds(xx, yy) && m.terr[idx(xx, yy)] === T.WATER) shore = true;
  }
  if (k === 'woodcutter') { // woodmen work by the trees: a shed in the open meadow would only take a farm's place
    let wood = false;
    for (let dy = -2; dy <= 2 && !wood; dy++) for (let dx = -2; dx <= 2; dx++) if (inBounds(x + dx, y + dy) && m.terr[idx(x + dx, y + dy)] === T.FOREST) { wood = true; break; }
    if (!wood) return { ok: false, why: 'needForest' };
  }
  if (B.place === 'flat' && slopeAt(s, x, y, sz) > 0.9) return { ok: false, why: 'steep' };
  if (B.place === 'hill' && !hill) return { ok: false, why: 'needHill' };
  if (B.place === 'shore' && !shore) return { ok: false, why: 'needShore' };
  if (!canAfford(s, k)) return { ok: false, why: 'cost' };
  return { ok: true };
}

export function build(s, k, x, y, opt = {}) {
  if (!opt.free) {
    const c = canPlace(s, k, x, y);
    if (!c.ok) return c;
    const cost = costOf(s, k);
    for (const r of RES) if (cost[r]) s.res[r] -= cost[r];
  }
  const d = D(s);
  const B = BUILDINGS[k];
  const b = { id: s.nextId++, k, x, y, at: Math.round(s.t) };
  if (k === 'aqueduct') { const w = buildingAt(s, x, y); if (w && w.k === 'wall') { destroy(s, w); b.w = 1; } } // its arch takes the wall's place and closes the circuit
  // Clearing forest yields timber.
  for (let dy = 0; dy < B.size; dy++) for (let dx = 0; dx < B.size; dx++) {
    const i = idx(x + dx, y + dy);
    if (d.map.terr[i] === T.FOREST) { setTerr(s, i, T.MEADOW); s.res.wood += 4; }
  }
  s.b.push(b);
  occupy(d, b, b.id);
  s.log.push([Math.round(s.t), 'b', k, x, y, Math.round(s.year)]);
  s.stats.built++;
  if (!opt.free || s.t > 0) {
    s.stats.first = s.stats.first || {};
    if (!s.stats.first[k] && !['road', 'wall', 'aqueduct', 'hut', 'farm', 'woodcutter'].includes(k)) { s.stats.first[k] = 1; annal(s, 'first', { k }); }
  }
  if (k === 'cloaca') drainMarsh(s, x, y);
  d.ver++;
  return { ok: true, b };
}

function setTerr(s, i, t) { D(s).map.terr[i] = t; s.mods[i] = t; D(s).ver++; }

function drainMarsh(s, x, y) {
  const m = mapOf(s);
  let n = 0; const tiles = [];
  for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
    const i = idx(xx, yy);
    if (m.terr[i] === T.MARSH && Math.hypot(xx - x, yy - y) < 7) { setTerr(s, i, T.MEADOW); n++; tiles.push(i); }
  }
  push(s, 'drained', { n });
  if (n) s.flags.drain = { t: s.t, x, y, tiles }; // for the eye: the water ebbing into the drain
}

// Removal without refund (fire); the replay sees it as a demolition.
export function destroy(s, b) {
  const d = D(s);
  occupy(d, b, 0);
  s.b.splice(s.b.indexOf(b), 1);
  s.log.push([Math.round(s.t), 'd', b.k, b.x, b.y, Math.round(s.year)]);
  d.ver++;
}

export function demolish(s, x, y) {
  const b = buildingAt(s, x, y);
  if (!b) return { ok: false };
  if (s.flags.casaRomuli && b.x === s.flags.casaRomuli.x && b.y === s.flags.casaRomuli.y && b.k === 'hut') return { ok: false, why: 'sacred' };
  if (BUILDINGS[b.k].cat === 'landmark') return { ok: false, why: 'sacred' };
  const d = D(s);
  occupy(d, b, 0);
  s.b.splice(s.b.indexOf(b), 1);
  const c = BUILDINGS[b.k].cost;
  for (const r of RES) if (c[r]) s.res[r] += Math.floor(c[r] / 2);
  s.log.push([Math.round(s.t), 'd', b.k, b.x, b.y, Math.round(s.year)]);
  d.ver++;
  if (b.k === 'aqueduct' && b.w) build(s, 'wall', b.x, b.y, { free: true }); // the arch comes down and the wall is mended: the circuit stays closed
  return { ok: true, b };
}

export function nearestFree(s, k, cx, cy, maxR = 20, pred) {
  for (let r = 0; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = cx + dx, y = cy + dy;
      const c = canPlace(s, k, x, y);
      if ((c.ok || c.why === 'cost' || c.why === 'notYetY' || (c.why === 'locked' && BUILDINGS[k].age === 99)) && (!pred || pred(x, y))) return { x, y };
    }
  }
  return null;
}

// --- Economy -------------------------------------------------------------
function near(s, b, r, test) {
  const m = mapOf(s); let n = 0;
  const sz = BUILDINGS[b.k].size;
  for (let dy = -r; dy < sz + r; dy++) for (let dx = -r; dx < sz + r; dx++) {
    const x = b.x + dx, y = b.y + dy;
    if (!inBounds(x, y)) continue;
    if (test(m.terr[idx(x, y)], x, y)) n++;
  }
  return n;
}
function nearB(s, b, r, k) {
  const sz = BUILDINGS[b.k].size;
  for (let dy = -r; dy < sz + r; dy++) for (let dx = -r; dx < sz + r; dx++) {
    const o = buildingAt(s, b.x + dx, b.y + dy);
    if (o && o.k === k && o !== b) return true;
  }
  return false;
}

// The arches that carry water: those joined, arch to arch, to the springs in the eastern hills (any arch at x >= SPRING_X),
// as the Aqua Appia drew its water from springs eight miles east of the city. An arch standing alone carries nothing;
// the channel leaps a gap of one tile (a road or a house it arches over).
export const SPRING_X = 42;
const wetCache = new WeakMap();
export function watered(s) {
  const v = mapVersion(s), c = wetCache.get(s); if (c && c.v === v) return c.set;
  const arch = new Map(); for (const b of s.b) if (b.k === 'aqueduct') arch.set(b.y * N + b.x, b);
  const set = new Set(), q = [];
  for (const [i, b] of arch) if (b.x >= SPRING_X) { set.add(i); q.push(i); }
  while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (y + dy) * N + x + dx; if (arch.has(j) && !set.has(j) && x + dx >= 0 && x + dx < N) { set.add(j); q.push(j); } } }
  wetCache.set(s, { v, set }); return set;
}
function nearWater(s, b, r) { // a home or field within reach of an arch that carries water
  const sz = BUILDINGS[b.k].size, wet = watered(s); if (!wet.size) return false;
  for (let dy = -r; dy < sz + r; dy++) for (let dx = -r; dx < sz + r; dx++) { const x = b.x + dx, y = b.y + dy; if (x >= 0 && y >= 0 && x < N && y < N && wet.has(y * N + x)) return true; }
  return false;
}

// Tiles sheltered by a closed circuit of walls (the Tiber may close one side), as a Uint8Array.
export function enclosure(s) {
  const d = D(s);
  if (d.encVer === d.ver && d.enc) return d.enc;
  const m = d.map, out = new Uint8Array(N * N).fill(1);
  const wall = new Uint8Array(N * N);
  for (const b of s.b) if (b.k === 'wall' || (b.k === 'aqueduct' && b.w)) wall[idx(b.x, b.y)] = 1;
  // a road through the wall is a gate (porta): it closes the circuit
  const W = (x, y) => inBounds(x, y) && wall[idx(x, y)] === 1;
  for (const b of s.b) if (b.k === 'road' && ((W(b.x - 1, b.y) && W(b.x + 1, b.y)) || (W(b.x, b.y - 1) && W(b.x, b.y + 1)))) wall[idx(b.x, b.y)] = 2;
  const q = [];
  const push = (x, y) => { const i = idx(x, y); if (!out[i] || wall[i] || m.terr[i] === T.WATER) return; out[i] = 0; q.push(i); };
  for (let i = 0; i < N; i++) { push(i, 0); push(i, N - 1); push(0, i); push(N - 1, i); }
  while (q.length) { const i = q.pop(), x = i % N, y = (i - x) / N; if (x > 0) push(x - 1, y); if (x < N - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < N - 1) push(x, y + 1); }
  for (let i = 0; i < N * N; i++) if (wall[i] === 1 || m.terr[i] === T.WATER) out[i] = 0;
  d.enc = out; d.encVer = d.ver; d.gates = wall;
  return out;
}
export function isGate(s, x, y) { enclosure(s); return D(s).gates[idx(x, y)] === 2; }
export function inWalls(s, b) { return !!enclosure(s)[idx(b.x, b.y)]; }
export function homesInWalls(s) { const e = enclosure(s); return s.b.filter(b => BUILDINGS[b.k].house && e[idx(b.x, b.y)]).length; }

export function houseCap(s, b) {
  const B = BUILDINGS[b.k];
  let cap = B.house || 0;
  if (!cap) return 0;
  if (inWalls(s, b)) cap += 1; // families settle where the walls keep them safe
  if (nearB(s, b, 1, 'road')) cap += 2;
  if (nearWater(s, b, 3)) cap += 4;
  return cap;
}

// Low land beside the Tiber: rich alluvial soil, but it floods.
export function isFloodplain(s, x, y) {
  const m = mapOf(s), i = idx(x, y);
  if (m.terr[i] === T.WATER || m.elev[i] > 0.9) return false;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inBounds(x + dx, y + dy) && m.terr[idx(x + dx, y + dy)] === T.WATER) return true;
  return false;
}
export function flooding(s) { return !!(s.flags.flood && s.flags.flood.until > s.t); }

// Production factors of a building, each a [key, multiplier]; bonusOf is their product. The keys name the reason
// (shown in the info panel), so the player can see why a farm by the river outyields one on the sand.
export function inCrisis(s) { return s.age === 6 && s.year >= 235 && s.year < 284; }
export function bonusParts(s, b) {
  const B = BUILDINGS[b.k], out = [];
  if (b.k === 'woodcutter') { const n = Math.min(1, near(s, b, 2, t => t === T.FOREST) / 3); if (n > 0) out.push(['forest', 1 + 0.6 * n]); }
  if (b.k === 'quarry' && near(s, b, 1, t => t === T.ROCK)) out.push(['rock', 1.4]);
  if (b.k === 'farm') {
    const t = mapOf(s).terr[idx(b.x, b.y)];
    if (t === T.SAND) out.push(['sand', 0.7]);
    if (isFloodplain(s, b.x, b.y)) out.push(flooding(s) && !s.b.some(c => c.k === 'cloaca') ? ['flooded', 0] : ['alluvial', 1.25]);
    if (nearB(s, b, 3, 'warehouse')) out.push(['horrea', 1.25]);
    if (nearWater(s, b, 1)) out.push(['irrigated', 1.15]);
    if (s.age > 0) out.push(['ploughs', 1 + 0.3 * s.age]); // better ploughs, villae rusticae, crop rotation
    const se = seasonOf(s).i; if (SEASON_FARM[se] !== 1) out.push(['season' + se, SEASON_FARM[se]]);
  }
  if (B.prod && B.prod.gold && b.k !== 'forum' && nearB(s, b, 2, 'road')) out.push(['road', 1.2]);
  return out;
}
export function bonusOf(s, b) {
  let f = 1;
  for (const [, m] of bonusParts(s, b)) f *= m;
  return f;
}

export function economy(s) {
  let housing = 0, jobs = 0, amen = 0;
  for (const b of s.b) {
    const B = BUILDINGS[b.k];
    housing += houseCap(s, b);
    jobs += B.jobs || 0;
    amen += B.amen || 0;
  }
  const workforce = s.pop * 0.8;
  const staff = jobs ? Math.min(1, workforce / jobs) : 1;
  // production, then lasting decrees and omens multiply it; consumption comes last
  const prod = { food: 0, wood: 0, stone: 0, gold: 0 };
  for (const b of s.b) {
    const B = BUILDINGS[b.k];
    if (!B.prod) continue;
    const f = bonusOf(s, b) * staff;
    for (const [r, v] of Object.entries(B.prod)) prod[r] += v * f;
  }
  if (s.age >= 1) prod.gold += s.pop * 0.004; // taxes
  const wi = worldIncome(s); for (const r of RES) prod[r] += wi[r]; // provinces
  const dfx = decreeEffects(s), om = omenFactor(s);
  const rate = {};
  const tr = traitOf(s) || {};
  const keep = s.flags.keep || {}; // lasting choices from the kings' events
  const kept = { food: (keep.julian ? 1.05 : 1) * (keep.calendar ? 1.05 : 1) * (keep.alimenta ? 1.05 : 1) * (keep.tatius ? 1.05 : 1) * (keep.veientanus ? 1.05 : 1) * (keep.portus ? 1.05 : 1) * (keep.oleum ? 1.05 : 1), gold: (keep.philippus ? 1.05 : 1) * (keep.civitas ? 1.1 : 1) * (keep.byzantium ? 1.05 : 1) * (keep.moneta ? 1.05 : 1) * (keep.census ? 1.05 : 1) * (keep.ostia ? 1.05 : 1) * (keep.tarentum ? 1.05 : 1) * (keep.vectigal ? 1.05 : 1), stone: (keep.torquatus ? 1.05 : 1) * (keep.luna ? 1.1 : 1) }; // Manlian discipline (340 BC) drives the quarry gangs
  const sick = s.flags.plague && s.t < s.flags.plague.until ? 0.85 : 1; // while the plague lingers, fewer hands come to work
  const crisis = inCrisis(s) ? 0.7 : 1; // the Crisis of the Third Century (235–284): the silver coin debased to a few per cent, taxes paid in kind
  for (const r of RES) rate[r] = prod[r] * dfx.rate[r] * om * ((tr.rate && tr.rate[r]) || 1) * (kept[r] || 1) * sick * (r === 'gold' ? crisis : 1);
  rate.food -= s.pop * FOOD_PER_POP;
  const safe = s.age >= 1 && homesInWalls(s) >= 6 ? 4 : 0;
  const fun = (tr.happy || 0) + (gamesOn(s) ? 15 : 0) + safe + (keep.tribunes ? 4 : 0) + (keep.agraria ? 3 : 0) + (keep.pax ? 3 : 0) + (keep.adoptio ? 3 : 0) + (keep.saeculum ? 2 : 0) + (keep.stilicho ? 2 : 0) + (keep.curiaIulia ? 2 : 0) + (keep.urbs ? 2 : 0); // the tribunes, kept since the Secession
  const happy = clamp(Math.min(100, 50 + 3 * amen - 0.33 * s.pop + dfx.happy + fun - (s.res.food <= 0 ? 25 : 0)) + (s.flags.happyMod || 0), 0, 100); // a card's mood (a sack, a debased coin) is felt even by a city brimming with temples and baths: it falls from the city's own content, capped at 100
  return { housing, jobs, workforce, staff, rate, amen, happy };
}

// --- Augury: watch the birds; a sign from the left is favourable to Romans.
export const AUSPICE_COOLDOWN = 90, AUSPICE_LEN = 90;
export function auspiceCost(s) { return s.age >= 1 ? { gold: 15 } : { food: 15 }; }
export function canAuspice(s) {
  if (!s.b.some(b => b.k === 'shrine' || b.k === 'temple')) return { ok: false, why: 'needShrine' };
  if ((s.flags.omenReady || 0) > s.t) return { ok: false, why: 'wait', left: Math.ceil(s.flags.omenReady - s.t) };
  const c = auspiceCost(s);
  for (const r in c) if ((s.res[r] || 0) < c[r]) return { ok: false, why: 'cost' };
  return { ok: true };
}
export function takeAuspices(s) {
  const c = canAuspice(s); if (!c.ok) return c;
  const cost = auspiceCost(s); for (const r in cost) s.res[r] -= cost[r];
  let p = 0.55 + (s.b.some(b => b.k === 'temple') ? 0.2 : 0) + (s.happy > 70 ? 0.1 : 0) + (s.flags.keep && s.flags.keep.sibyl ? 0.1 : 0) + (s.flags.keep && s.flags.keep.symmachus ? 0.1 : 0) + (s.flags.keep && s.flags.keep.divus ? 0.1 : 0) + (decreeEffects(s).omen || 0); // the Sibylline books; plebeian augurs (Lex Ogulnia)
  const good = !s.stats.auspices || rand(s) < p; // Romulus's twelve vultures: the first sign is always good
  s.flags.omen = { kind: good ? 'good' : 'bad', until: s.t + AUSPICE_LEN, birds: good ? 12 : 6 };
  if (good) s.stats.goodOmens = (s.stats.goodOmens || 0) + 1;
  s.flags.omenReady = s.t + (s.b.some(b => b.k === 'regia') ? 60 : AUSPICE_COOLDOWN); // the pontifex in the Regia keeps the calendar of signs
  if (!good) s.flags.happyMod = (s.flags.happyMod || 0) - 5;
  s.stats.auspices = (s.stats.auspices || 0) + 1;
  annal(s, 'omen', { good });
  return { ok: true, good };
}
export function omenFactor(s) {
  const o = s.flags.omen;
  if (!o || o.until <= s.t) return 1;
  return o.kind === 'good' ? 1.25 : 0.85;
}

// Seasons: a year of six minutes (90 s a season), starting in spring. Farms swing with them; the mean is 1.
export const SEASON_LEN = 90;
export const SEASON_FARM = [1.0, 1.15, 1.05, 0.8];
export function seasonOf(s) {
  const y = (s.t || 0) / SEASON_LEN;
  return { i: Math.floor(y) % 4, f: y - Math.floor(y) };
}

export function step(s, dt) {
  const e = economy(s);
  s.t += dt;
  for (const r of RES) s.res[r] = Math.max(0, (s.res[r] || 0) + e.rate[r] * dt);
  s.happy += (e.happy - s.happy) * Math.min(1, dt * 0.5);
  // Population
  if (s.res.food <= 0) s.pop = Math.max(2, s.pop - 0.25 * dt);
  else if (s.pop < e.housing) {
    const g = (0.25 + s.pop * 0.014) * (s.happy / 60) * dt;
    s.pop = Math.min(e.housing, s.pop + g);
  } else if (s.pop > e.housing) s.pop = Math.max(e.housing, s.pop - 0.5 * dt);
  if (s.happy < 20) s.pop = Math.max(2, s.pop - 0.1 * dt);
  for (const m of [50, 100, 250, 500, 1000]) if (s.pop >= m && !(s.stats.popM >= m)) { s.stats.popM = m; annal(s, 'pop', { n: m }); }
  // Year advances with progress toward the next age.
  const A = AGES[s.age];
  if (s.age >= 3 && s.world && !ITALY.every(id => s.world.owned.includes(id))) grantItaly(s); // a save from before the Expansion opened with Italy held
  if (s.age >= 4 && s.world && !s.flags.secession && !(s.ev && s.ev.seen && s.ev.seen.valerian) && s.world.owned.length < REGIONS.filter(R => R.date <= AGES[4].start).length) grantHistory(s, AGES[4].start); /* (not once the provinces have broken away, AD 260) */ // an Empire saved before it was granted its provinces
  if (s.flags.sabineHuts) { // Titus Tatius' people settle the Quirinal: their huts stand there, free, as Rome's own
    const n = s.flags.sabineHuts; delete s.flags.sabineHuts;
    for (let i = 0; i < n; i++) { const p = nearestFree(s, 'hut', 21, 14, 7, (x, y) => { const c = canPlace(s, 'hut', x, y); return c.ok || c.why === 'cost'; }); if (p) { build(s, 'hut', p.x, p.y, { free: true }); s.b[s.b.length - 1].sab = 1; } }
  }
  if (s.flags.albaHomes) { // the Albans settle the Caelian: their homes stand there, free
    const n = s.flags.albaHomes; delete s.flags.albaHomes;
    for (let i = 0; i < n; i++) { const p = nearestFree(s, 'domus', 28, 32, 8, (x, y) => { const c = canPlace(s, 'domus', x, y); return c.ok || c.why === 'cost'; }); if (p) { build(s, 'domus', p.x, p.y, { free: true }); s.b[s.b.length - 1].alba = 1; } }
  }
  const yf0 = s.yearF;
  let p = s.age < AGE_REQS.length ? reqProgress(s).frac : 1 / 0.97; // the Legacy's years simply walk on, through its chapters, to AD 476 itself
  if (s.age === 3) { const cy = conquestYear(s); p = cy === null ? 0 : clamp((cy - A.start) / (A.end - A.start), 0, 1) / 0.97; } // the Expansion's years are its wars: the latest province won sets the date
  if (p * 0.97 > s.yearF) s.yearF = Math.min(p * 0.97, s.yearF + dt * Math.min(0.02, (s.age === 4 || s.age === 5 ? 0.4 : s.age === 6 ? 1.2 : 1.5) / Math.max(1, Math.abs(A.end - A.start)))); // (the Empire's years walk, between its chapters) // the years run forward, a year and a half each second at most, never in a rush
  const waitOnly = (s.age === 4 || s.age === 5) && (() => { const open = reqProgress(s).list.filter(q => !q.done); return open.length > 0 && open.every(q => (q.k === 'count' && yearLocked(s, q.b)) || (q.k === 'stat' && q.s === 'games' && !s.b.some(b => b.k === 'colosseum')) || q.k === 'year' || (q.k === 'wonders' && !Object.values(BUILDINGS).some((B, i) => B.cat === 'wonder' && B.age === s.age && B.yearFrom && !yearLocked(s, Object.keys(BUILDINGS)[i]) && !s.b.some(b => b.k === Object.keys(BUILDINGS)[i])))); })(); // all that is left waits for its year: the years hurry, the city has nothing to do but grow
  if (s.yearF < 0.97) s.yearF = Math.min(0.97, s.yearF + dt * (s.age === 4 ? 0.05 : s.age === 5 ? 0.08 : 0.025) * (waitOnly ? 3 : 1) / 60); // (in the Empire about ten seconds a year, so Vespasian's Colosseum comes within minutes) // and time passes on its own, so reigns change even while the goals wait
  if (s.age >= 2 && !s.flags.noEvents) { // the Republic's, the Empire's (and the Golden Age's) calendar waits at each chapter until its card is read: no AD 64 announced in AD 78
    const ch = EVENTS.filter(e => e.story && e.y !== undefined && chapterReady(s, e) && s.year <= e.y + 35 && (e.until === undefined || s.year <= e.until)) // a lapsed chapter never holds the calendar
      .reduce((m, e) => Math.min(m, e.y), Infinity);
    if (ch < Infinity) s.yearF = Math.min(s.yearF, Math.max(yf0, (ch + 0.4 - A.start) / (A.end - A.start))); // never backwards
  }
  if (s.age <= 1 && !s.flags.noEvents) { // Romulus' reign waits at each of its chapters (asylum 752, Consus 750, Tarpeia and the women 749) until it is read: no "c. 750 BC" in 724
    const ch = EVENTS.filter(e => e.story && e.age[0] === s.age && e.y !== undefined && s.year <= e.y + 35 && (!e.need || s.b.some(b => b.k === e.need)) && (!e.keepReq || (s.flags.keep && s.flags.keep[e.keepReq])) && !(s.ev.seen && s.ev.seen[e.id]) && (!e.seen || passed(s, e.seen))).reduce((m, e) => Math.min(m, e.y), Infinity);
    if (ch < Infinity) s.yearF = Math.min(s.yearF, Math.max(yf0, (ch + 0.4 - A.start) / (A.end - A.start)));
  }
  s.year = Math.round(A.start + (A.end - A.start) * s.yearF);
  stepEvents(s, dt);
  stepSenate(s);
  stepComitia(s);
  stepWorld(s);
  if (Math.floor(s.t) !== Math.floor(s.t - dt)) {
    for (const id of checkAchievements(s)) push(s, 'ach', { id });
    if (!s.flags.circuit && s.b.some(b => b.k === 'wall')) { const n = homesInWalls(s); if (n >= 3) { s.flags.circuit = true; push(s, 'circuit', { n }); annal(s, 'circuit', { n }); } }
  }
  // fire: a spark now and then in the crowded imperial city; AD 64 brings the Great Fire
  if (s.age >= 4) {
    if (s.flags.greatFire && s.ev && s.ev.seen && !s.ev.seen.greatfire) s.ev.seen.greatfire = 1; // a save that burned before AD 64 was a chapter
    if (s.flags.blaze && !s.flags.greatFire) { // the Great Fire's chapter was read: now the city burns
      s.flags.greatFire = true; s.flags.blaze = false; s.flags.greatFireAt = s.t;
      const homes = s.b.filter(b => b.k === 'insula' || b.k === 'domus'), C = s.b.find(b => b.k === 'circus' || b.k === 'forum') || homes[0]; // it began in the shops by the Circus Maximus
      const fuel = C ? homes.sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y) - Math.hypot(b.x - C.x, b.y - C.y)).slice(0, 7) : [];
      for (const b of fuel) ignite(s, b);
      if (fuel.length) { annal(s, 'greatFire'); push(s, 'greatFire'); }
    } else if (s.flags.sack) { // AD 410: the Goths come in by the Salarian Gate, in the north-east, and fire the houses nearest it
      s.flags.sack = false;
      const homes = s.b.filter(b => b.k === 'insula' || b.k === 'domus'), N = s.b.reduce((m, b) => (b.x - b.y > m.x - m.y ? b : m), s.b[0] || { x: 0, y: 0 });
      const fuel = homes.sort((a, b) => Math.hypot(a.x - N.x, a.y - N.y) - Math.hypot(b.x - N.x, b.y - N.y)).slice(0, 6);
      for (const b of fuel) ignite(s, b);
      if (fuel.length) { annal(s, 'sack'); push(s, 'sack'); }
      s.flags.goths = { from: s.t }; // for the eye: Alaric's column comes in along the triumph's road
    } else if (rand(s) < fireRisk(s) * dt) {
      const fuel = s.b.filter(b => ['insula', 'domus', 'hut', 'warehouse', 'market'].includes(b.k));
      if (fuel.length && ignite(s, fuel[Math.floor(rand(s) * fuel.length)])) push(s, 'fire');
    }
    if (s.flags.collapse) { // an insula left to fall: it comes down, its plot stays rubble for a while
      s.flags.collapse = false;
      const all = s.b.filter(b => b.k === 'insula'), open = all.filter(b => !buildingAt(s, b.x + 1, b.y) && !buildingAt(s, b.x, b.y + 1) && !buildingAt(s, b.x + 1, b.y + 1));
      const ins = open.length ? open : all; // one with open ground in front, so its rubble is seen
      const b = ins[Math.floor(rand(s) * ins.length)];
      if (b) { destroy(s, b); (s.flags.ash = s.flags.ash || []).push([b.x, b.y, BUILDINGS[b.k].size, Math.round(s.t), 'r']); if (s.flags.ash.length > 24) s.flags.ash.shift(); push(s, 'collapse'); }
    }
    for (const id of stepFire(s, dt, () => rand(s))) {
      const b = s.b.find(b => b.id === id);
      if (b) {
        destroy(s, b); s.stats.burnt = (s.stats.burnt || 0) + 1;
        // the blackened plot stays marked until it is built over or the ashes weather away (for the eye only)
        const sz = BUILDINGS[b.k].size; (s.flags.ash = s.flags.ash || []).push([b.x, b.y, sz, Math.round(s.t)]);
        if (s.flags.ash.length > 24) s.flags.ash.shift();
      }
    }
  }
  return e;
}

export function reqValue(s, q) {
  if (q.k === 'pop') return Math.floor(s.pop);
  if (q.k === 'count') return q.b === 'aqueduct' ? watered(s).size : count(s, q.b); // only arches that carry water count
  if (q.k === 'wonders') return wonders(s);
  if (q.k === 'stat') return s.stats[q.s] || 0;
  if (q.k === 'year') return Math.max(0, s.year - AGES[s.age].start); // the years lived in the age
  return 0;
}

export function reqProgress(s) {
  const reqs = AGE_REQS[s.age] || (s.age === 6 ? LEGACY_REQS : []); // the Legacy's goals end the story
  const list = reqs.map(q => { const n = q.k === 'year' ? q.y - AGES[s.age].start : q.n, have = reqValue(s, q); return { ...q, n, have, done: have >= n }; });
  const frac = list.length ? list.reduce((a, q) => a + Math.min(1, q.have / q.n), 0) / list.length : 1;
  return { list, frac, ready: list.length > 0 && list.every(q => q.done) };
}

export function advanceAge(s) {
  if (s.age >= AGE_REQS.length || !reqProgress(s).ready) return false; // there is no eighth age
  s.age++;
  if (s.age === 1) s.stats.kingdomAt = Math.round(s.t);
  s.yearF = 0;
  s.year = AGES[s.age].start;
  s.log.push([Math.round(s.t), 'a', s.age, 0, 0, Math.round(s.year)]);
  { const pe = s.ev && s.ev.pending && EVENTS.find(e => e.id === s.ev.pending); // a card waiting from the age before that no longer fits (the Spolia of 752 BC in 716) is dropped unread
    if (pe && (s.age > pe.age[1] || (pe.y !== undefined && s.year > pe.y + 35))) s.ev.pending = null; }
  if (s.age === 6) s.flags.legacyAt = s.t;
  if (s.age === 2) s.flags.exile = s.t; // 509 BC: the Tarquins are driven out of the city (for the eye)
  if (s.age === 3) grantItaly(s); // 264 BC: Italy is Roman; the wars now are beyond it
  if (s.age === 4) grantHistory(s, AGES[4].start); // 27 BC: the provinces of the years that passed (Carthage, Spain, Greece, Gaul, Egypt…) are Roman, as the age card tells
  push(s, 'newAge', { age: s.age });
  annal(s, 'age', { age: s.age });
  return true;
}

// Trade at the market: lots of a surplus sold for gold, or gold spent on what is short. Prices fall with each
// trade of the same kind in a short while (the market fills), and recover with time.
export const TRADES = [
  { id: 'sellFood', give: { food: 100 }, get: { gold: 20 } },
  { id: 'sellWood', give: { wood: 50 }, get: { gold: 18 } },
  { id: 'buyStone', give: { gold: 30 }, get: { stone: 25 } },
  { id: 'buyWood', give: { gold: 20 }, get: { wood: 25 } },
];
export function tradeFactor(s, id) {
  const m = (s.flags.market || {})[id]; if (!m) return 1;
  const glut = Math.max(0, m.n - (s.t - m.t) / 20); // each trade fades over 20 s
  return Math.max(0.4, 1 - 0.12 * glut);
}
export function canTrade(s, id) {
  const T0 = TRADES.find(x => x.id === id);
  if (!T0 || !s.b.some(b => b.k === 'market')) return false;
  return Object.entries(T0.give).every(([r, v]) => (s.res[r] || 0) >= v);
}
export function trade(s, id) {
  if (!canTrade(s, id)) return false;
  const T0 = TRADES.find(x => x.id === id), f = tradeFactor(s, id);
  for (const [r, v] of Object.entries(T0.give)) s.res[r] -= v;
  for (const [r, v] of Object.entries(T0.get)) s.res[r] = (s.res[r] || 0) + Math.round(v * f);
  const mk = s.flags.market = s.flags.market || {};
  const glut = mk[id] ? Math.max(0, mk[id].n - (s.t - mk[id].t) / 20) : 0;
  mk[id] = { n: glut + 1, t: s.t };
  s.stats.trades = (s.stats.trades || 0) + 1;
  return true;
}
