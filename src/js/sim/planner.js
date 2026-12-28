// A city planner: raises a handsome city up to a target age. Used by demo cities, the Tour and tests.
import { newGame, build, canPlace, nearestFree, step, advanceAge, reqProgress, economy, mapOf, count, takeAuspices, homesInWalls, demolish, reqValue } from './sim.js';
import { AGE_REQS, BUILDINGS, AGES } from './data.js';
import { senateState, DECREES } from './senate.js';
import { worldState, grantItaly, conquests, conquestYear } from './world.js';
import { checkAchievements } from './achievements.js';
import { EVENTS } from './events.js';
import { T, idx, inBounds, HILLS, riverX, riverW } from './map.js';

const H = id => HILLS.find(h => h.id === id);
export const SERVIAN = [[12, 9], [24, 8], [34, 13], [37, 22], [35, 32], [27, 39], [18, 39], [12, 37], [9, 34]];

function place(s, k, cx, cy, pred, r = 22) {
  const p = nearestFree(s, k, Math.round(cx), Math.round(cy), r, pred);
  if (!p) return null;
  const c = canPlace(s, k, p.x, p.y);
  if (!c.ok && c.why !== 'cost' && c.why !== 'notYetY') return null;
  s.t += 2;
  return build(s, k, p.x, p.y, { free: true }).b;
}

function line(s, k, pts) {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    let [x0, y0] = pts[i]; const [x1, y1] = pts[i + 1];
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      const c = canPlace(s, k, x0, y0);
      if (c.ok || c.why === 'cost') { s.t += 0.5; build(s, k, x0, y0, { free: true }); n++; }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy && x0 !== x1) { err -= dy; x0 += sx; }
      else if (y0 !== y1) { err += dx; y0 += sy; }
    }
  }
  return n;
}

function terr(s, x, y) { return inBounds(x, y) ? mapOf(s).terr[idx(x, y)] : -1; }
const nearForest = s => (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (terr(s, x + dx, y + dy) === T.FOREST) return true; return false; };
const flatMeadow = s => (x, y) => terr(s, x, y) === T.MEADOW && mapOf(s).elev[idx(x, y)] < 0.9;

function houses(s, k, n, cx, cy) {
  for (let i = 0; i < n; i++) place(s, k, cx, cy, (x, y) => (x + y) % 3 !== 0 || k === 'hut');
}

const RECIPES = [
  s => { // Founding
    const p = H('palatine');
    houses(s, 'hut', 9, p.x, p.y);
    for (let i = 0; i < 4; i++) place(s, 'farm', 24 + (i % 2), 32 + (i >> 1), flatMeadow(s));
    for (let i = 0; i < 3; i++) place(s, 'farm', 26 + i, 30, flatMeadow(s));
    place(s, 'woodcutter', 31, 41, nearForest(s));
    place(s, 'woodcutter', 6, 26, nearForest(s));
    place(s, 'quarry', H('capitoline').x - 1.5, H('capitoline').y + 3); // off the summit, which the Temple of Jupiter will crown
    place(s, 'quarry', H('aventine').x, H('aventine').y);
    place(s, 'shrine', 20, 25); place(s, 'well', 23, 27);
  },
  s => { // Kingdom
    // the Palatine village is rebuilt in timber and tile; five huts are kept, as the Romans kept the Hut of Romulus
    const huts = s.b.filter(b => b.k === 'hut');
    for (const h of huts.slice(5)) { const { x, y } = h; demolish(s, x, y); s.t += 1; place(s, 'domus', x, y, null, 3); }
    place(s, 'cloaca', 19, 25);
    place(s, 'forum', 19, 24);
    place(s, 'temple', H('capitoline').x - 1, H('capitoline').y - 1);
    line(s, 'road', [[21, 24], [26, 24], [31, 22], [36, 22], [41, 22]]); // out through the Porta Esquilina
    line(s, 'road', [[20, 26], [21, 30], [26, 34]]);
    line(s, 'road', [[18, 23], [20, 16], [22, 10]]);
    { const f = s.b.find(b => b.k === 'forum'); if (f) line(s, 'road', [[18, 22], [f.x - 1, f.y]]); } // the Via Sacra joins the Capitol road to the Forum
    // the Servian circuit: from the Tiber's bank north of the Capitoline round the hills to the bank below the Aventine
    line(s, 'wall', SERVIAN);
    place(s, 'market', 17, 28);
    houses(s, 'domus', 9, 25, 22);
    // the Kingdom fills its walls: a second quarter up the Quirinal road, the Esquiline gardens, wells and shrines
    houses(s, 'domus', 7, 21, 18);
    houses(s, 'domus', 5, 30, 25);
    place(s, 'market', 27, 23);
    place(s, 'well', 22, 19); place(s, 'well', 29, 26); place(s, 'shrine', 31, 19);
    for (let i = 0; i < 4; i++) place(s, 'farm', 29 + (i % 2), 33 + (i >> 1), flatMeadow(s));
    place(s, 'woodcutter', 33, 12, nearForest(s));
    place(s, 'regia', 21, 25, null, 4); // Numa's house, beside the shrine of Vesta, as in the Forum
  },
  s => { // Republic
    place(s, 'curia', 21, 23);
    // by 350 BC the thatch is gone but for the Hut of Romulus, kept on the Palatine
    for (const h of s.b.filter(b => b.k === 'hut').slice(1)) { const { x, y } = h; demolish(s, x, y); s.t += 1; place(s, 'domus', x, y, null, 3); }
    line(s, 'aqueduct', [[47, 21], [37, 21], [37, 25], [33, 25]]);
    houses(s, 'insula', 7, 27, 25);
    place(s, 'baths', 30, 27);
    houses(s, 'domus', 4, 26, 18);
    houses(s, 'domus', 6, 35, 17); place(s, 'well', 34, 19); // the Esquiline fills
  },
  s => { // Expansion
    place(s, 'saturn', 18, 23, null, 4); // the treasury at the Forum's Capitol end (the Republic's player builds it; later cities have it)
    place(s, 'port', riverX(33) + 2, 33);
    place(s, 'barracks', 15, 14);
    place(s, 'warehouse', 14, 31);
    place(s, 'warehouse', 28, 38);
    houses(s, 'insula', 6, 28, 20);
  },
  s => { // Empire
    place(s, 'colosseum', 25, 27);
    place(s, 'palace', H('palatine').x - 1, H('palatine').y - 1);
    place(s, 'vigiles', 24, 22); place(s, 'vigiles', 30, 30);
    houses(s, 'insula', 7, 31, 18);
  },
  s => { // Golden Age
    place(s, 'pantheon', 14, 18);
    place(s, 'column', 21, 21);
    place(s, 'circus', 17, 30);
    place(s, 'library', 22, 20);
    place(s, 'mausoleum', 10, 28); // Hadrian's tomb on the Tiber's bank, by the bridge
    houses(s, 'insula', 6, 34, 26);
  },
  s => { // Legacy
    place(s, 'arch', 23, 25); place(s, 'arch', 22, 31);
  },
];

export function feed(s) {
  let guard = 0;
  while (economy(s).rate.food < 0.5 && guard++ < 40) {
    if (!place(s, 'farm', 30 + (guard % 8), 40 - (guard >> 3), flatMeadow(s), 30)) break;
  }
}

export function topUp(s) {
  // Ensure requirements of the current age are met (counts first, then population).
  const reqs = AGE_REQS[s.age] || [];
  for (const q of reqs) {
    if (q.k === 'count') {
      let guard = 0;
      const have = () => reqValue(s, q); // (for aqueducts: the arches that carry water)
      if (q.b === 'aqueduct' && have() < q.n) line(s, 'aqueduct', [[47, 21], [37, 21], [37, 25], [33, 25]]); // from the springs, as the planner draws it
      while (have() < q.n && guard++ < 40) {
        const B = BUILDINGS[q.b];
        if (B.line) { const y = 8 + ((guard * 7) % 34), x = 14 + ((guard * 5) % 20); line(s, q.b, [[x, y], [Math.min(46, x + 8), y]]); }
        else if (!place(s, q.b, 24, 24)) break;
      }
    }
    if (q.k === 'stat' && q.s === 'auspices') {
      while ((s.stats.auspices || 0) < q.n) { s.flags.omenReady = 0; s.res.gold += 50; s.res.food += 50; if (!takeAuspices(s).ok) break; }
    }
    if (q.k === 'stat' && q.s === 'decrees') {
      const S = senateState(s);
      for (const d of DECREES) { if ((s.stats.decrees || 0) >= q.n) break; if (!S.passed.includes(d.id)) { S.passed.push(d.id); s.stats.decrees = S.passed.length; } }
    }
    if (q.k === 'stat' && q.s === 'provinces') {
      const W = worldState(s);
      grantItaly(s);
      for (const id of ['sicilia', 'sardinia', 'cisalpina', 'hispania']) { if ((s.stats.provinces || 0) >= q.n) break; if (!W.owned.includes(id)) { W.owned.push(id); W.won++; s.stats.provinces = conquests(W); } }
      W.legions = Math.max(W.legions, 2);
    }
    if (q.k === 'stat' && q.s === 'games') { s.stats.games = Math.max(s.stats.games || 0, q.n); }
    if (q.k === 'year') { const A = AGES[s.age]; s.yearF = Math.max(s.yearF || 0, (q.y - A.start) / (A.end - A.start)); s.year = Math.max(s.year, q.y); } // the years lived
    if (q.k === 'wonders') {
      for (const k of ['pantheon', 'column', 'circus']) if (!count(s, k)) place(s, k, 24, 24);
    }
  }
  for (const q of reqs) if (q.k === 'pop') {
    let guard = 0;
    while (economy(s).housing < q.n + 2 && guard++ < 60) place(s, s.age >= 2 ? 'insula' : s.age >= 1 ? 'domus' : 'hut', 26, 24);
    s.pop = Math.max(s.pop, Math.min(economy(s).housing, q.n + 2));
  }
  feed(s);
}

export function planCity(target, seed = 753, opts = {}) { // opts.show: the Tour's city, with each age's crowning work standing
  const s = newGame(seed);
  s.flags.noEvents = true;
  for (let a = 0; a <= target; a++) {
    RECIPES[a](s);
    if (a < target) { topUp(s); s.res.food += 200; for (let i = 0; i < 20; i++) step(s, 0.5); topUp(s); advanceAge(s); }
  }
  if (target === 1 && !opts.show) { // the ready-made Kingdom still has its last work to do: Jupiter's temple on the Capitol, dedicated in 509 BC
    const tp = s.b.find(b => b.k === 'temple'); if (tp) demolish(s, tp.x, tp.y);
  }
  if (target === 4 && !opts.show) { // the ready-made Empire leaves the Colosseum to the player: Vespasian began it in AD 72 on the site of Nero's lake
    for (const a of s.b.filter(b => b.k === 'colosseum')) demolish(s, a.x, a.y);
    if (s.stats.first) delete s.stats.first.colosseum; s.annals = (s.annals || []).filter(a => !(a.key === 'first' && a.args && a.args.k === 'colosseum')); s.log = s.log.filter(e => e[2] !== 'colosseum'); // the annals and the timelapse keep its first raising for the player
    s.res.stone = Math.max(s.res.stone, 800); s.res.gold = Math.max(s.res.gold, 1000);
  }
  if (target >= 5) { const W = worldState(s); if (!W.owned.includes('britannia')) { W.owned.push('britannia'); W.won++; } } // Britain, Roman since Claudius (AD 43)
  if (target >= 6) { const W = worldState(s); if (!W.owned.includes('dacia')) { W.owned.push('dacia'); W.won++; } } // Dacia, Trajan's province from AD 106 until Aurelian gives it up in 271
  if (target === 6 && !opts.show) for (const a of s.b.filter(b => b.k === 'arch')) { // the ready-made Legacy leaves its arches to raise, from Severus' year (203)
    demolish(s, a.x, a.y);
    if (s.stats.first) delete s.stats.first.arch; s.annals = (s.annals || []).filter(z => !(z.key === 'first' && z.args && z.args.k === 'arch')); s.log = s.log.filter(e => e[2] !== 'arch');
  }
  if (target === 5 && !opts.show) { // the ready-made Golden Age opens with Nerva in AD 97: the Circus (103), the Column (113) and the Pantheon (118) wait to be raised in their years
    for (const k of ['circus', 'column', 'pantheon', 'mausoleum']) for (const a of s.b.filter(b => b.k === k)) {
      demolish(s, a.x, a.y);
      if (s.stats.first) delete s.stats.first[k]; s.annals = (s.annals || []).filter(z => !(z.key === 'first' && z.args && z.args.k === k)); s.log = s.log.filter(e => e[2] !== k);
    }
  }
  if (target === 2 && !opts.show) { // the ready-made Republic waits for Appius Claudius: its first aqueduct (312 BC) is the player's to draw
    for (const a of s.b.filter(b => b.k === 'aqueduct')) demolish(s, a.x, a.y);
  }
  if (target === 3 && opts.show) { // the Tour's Expansion is at war: Sicily and Sardinia won from Carthage, two legions at drill, a triumph on the way
    const W = grantItaly(s); for (const id of ['sicilia', 'sardinia']) if (!W.owned.includes(id)) { W.owned.push(id); W.won++; }
    s.stats.provinces = conquests(W); W.legions = Math.max(W.legions, 2);
  }
  // enough fields that the city, grown to its full housing, still eats through a winter (harvests −20%)
  for (let i = 0; i < 30; i++) {
    const p0 = s.pop, t0 = s.t; s.pop = economy(s).housing; let worst = Infinity; // measured at full housing, at the leanest moment of the year
    for (let k = 0; k < 8; k++) { s.t = Math.floor(t0 / 360) * 360 + k * 45; worst = Math.min(worst, economy(s).rate.food); }
    s.pop = p0; s.t = t0;
    if (worst >= 1.5) break;
    if (!place(s, 'farm', 29 + (i % 3), 34 + (i >> 1), flatMeadow(s), 16) && !place(s, 'farm', 15, 33, flatMeadow(s), 18) && !place(s, 'farm', 24, 24, (x, y) => terr(s, x, y) === T.MEADOW, 24)) break;
  }
  s.pop = economy(s).housing * 0.96;
  feed(s);
  const e = economy(s);
  s.res = { food: 400 + target * 200, wood: 300 + target * 150, stone: 250 + target * 200, gold: target * 250 };
  if (target === 5 && !opts.show) s.res.stone = 1500; // the Golden Age's three wonders want stone (a second library still asks for trade or quarries)
  s.happy = e.happy;
  if (homesInWalls(s) >= 3) s.flags.circuit = true; // its walls stand without a toast
  s.flags.readyMade = true; // a city the player did not found: no laurel for founding it fast
  checkAchievements(s); // and it keeps its laurels quietly
  s.feed = [];
  delete s.flags.noEvents;
  s.ev.next = 90; s.ev.pending = null;
  if (target >= 2) senateState(s);
  if (s.senate) { s.senate.motion = null; s.senate.next = s.t + (target === 2 ? 20 : 60); } // the Republic's Senate sits soon after you arrive
  { const m = [50, 100, 250, 500, 1000].filter(n => s.pop >= n).pop(); // the census it has passed, dated with the age's works, not once each on arrival
    if (m && !(s.stats.popM >= m)) { s.stats.popM = m; (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key: 'pop', args: { n: m } }); } }
  if (s.age < AGE_REQS.length) { // a ready-made city stands at the date its works have reached (in play the years run there gradually)
    const A = AGES[s.age];
    if (s.age === 3) { grantItaly(s); const cy = conquestYear(s); s.yearF = cy === null ? 0.01 : Math.max(0, (cy - A.start) / (A.end - A.start)); } // the Expansion is dated by its wars
    else s.yearF = Math.max(s.yearF || 0, reqProgress(s).frac * 0.97);
    if (target === 5 && s.age === 5 && !opts.show) s.yearF = (97 - A.start) / (A.end - A.start); // Nerva's last year: the adoption of Trajan is the first chapter
    if (target === 4 && s.age === 4 && !opts.show) s.yearF = Math.max(s.yearF, (62 - A.start) / (A.end - A.start)); // the ready-made Empire opens under Nero in AD 62: the Fire, the Four Emperors and Jerusalem lie ahead, and the Colosseum after them
    s.year = Math.round(A.start + (A.end - A.start) * s.yearF);
  }
  if (target === 6 && !opts.show && s.age === 6) { s.yearF = 1.5 / (AGES[6].end - AGES[6].start); s.year = 181; } // the ready-made Legacy opens under Commodus (Marcus died in March 180): one hail, not two
  if (target === 6 && opts.show) { place(s, 'caracalla', 26, 34); place(s, 'basilica', 24, 22); { const WL = s.b.filter(b => b.k === 'wall').sort((a, b) => (b.x + b.y) - (a.x + a.y))[0]; place(s, 'aurelian', WL ? WL.x - 1 : 31, WL ? WL.y - 1 : 27, null, 4); } /* the Porta Appia on the city's southern wall, as suggested in play */ place(s, 'ecclesia', 18, 22); for (const b of s.b) b.at = Math.min(b.at || 0, s.t - 60); s.yearF = (330 - AGES[6].start) / (AGES[6].end - AGES[6].start); s.year = 330; } // the Tour's Legacy: the late wonders stand, under Constantine
  s.flags.marks = target >= 1 ? { asylum: 1, feretrius: 1, quirinus: 1 } : { asylum: 1, feretrius: 1 }; (s.flags.keep = s.flags.keep || {}).tatius = true; // Romulus' reign as Livy tells it: the Asylum opened, Acron's spoils on the oak, Tatius' Sabines on the Quirinal
  if (target === 0) for (let i = 0; i < 3; i++) { const p = nearestFree(s, 'hut', 21, 14, 7, (x, y) => { const c = canPlace(s, 'hut', x, y); return c.ok || c.why === 'cost'; }); if (p) { build(s, 'hut', p.x, p.y, { free: true }); s.b[s.b.length - 1].sab = 1; } } // Tatius' Sabines on the Quirinal, standing from the first frame
  for (const e of EVENTS) if (e.story && e.y !== undefined && e.y < s.year - 3 && target >= e.age[0]) s.ev.seen[e.id] = s.ev.seen[e.id] || 1; // a ready-made city has lived the chapters before its date
  if (s.age < AGE_REQS.length && s.age > 0) { // the works of its last age are spread over the years it has lived, not all dated to the age's first year
    const A0 = AGES[s.age].start, live = (s.annals || []).filter(a => a.y === A0 && a.key !== 'age'), span = s.year - A0;
    if (span > 4) live.forEach((a, i) => { a.y = Math.round(A0 + span * (i + 1) / (live.length + 1)); });
    if (span > 8) s.flags.readyAt = s.year; // and the player is told the year the city is handed over (when it is not the age's first years)
  }
  if (target >= 4) { // the Empire's chapters as history answered them: Luna's marble, the Altar of Peace, Augustus deified, Claudius' harbour, and Britain a province since 43
    const K = s.flags.keep; for (const [id, k] of [['marmor', 'luna'], ['arapacis', 'pax'], ['divus', 'divus'], ['portus', 'portus']]) if (s.ev.seen[id]) K[k] = true;
    if (s.world && s.ev.seen.britannia && !s.world.owned.includes('britannia')) s.world.owned.push('britannia');
  }
  checkAchievements(s); // and keeps, quietly, the laurels those chapters bring
  if (target === 3 && opts.show) s.flags.triumph = { from: s.t, by: 'sicilia' }; // set last, so the Tour finds it fresh and marches it
  return s;
}

export function readyToAdvance(s) { return reqProgress(s).ready; }
