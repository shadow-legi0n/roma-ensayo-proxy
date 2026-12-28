// Balance probe: a competent player plays the whole game with the real economy (no free buildings).
// Prints seconds per age. Usage: node tests/fullbot.mjs [maxMinutes]
import { newGame, build, canPlace, nearestFree, step, economy, reqProgress, advanceAge, count, mapOf, costOf, canAfford, takeAuspices, canAuspice } from '../src/js/sim/sim.js';
import { chooseEvent, eventById, choiceFx } from '../src/js/sim/events.js';
import { senateState, supportOf, persuade, vote, persuadeCost } from '../src/js/sim/senate.js';
import { worldState, canRecruit, recruit, canAttack, attack, odds, REGIONS } from '../src/js/sim/world.js';
import { canHoldGames, holdGames } from '../src/js/sim/empire.js';
import { BUILDINGS, RES } from '../src/js/sim/data.js';
import { T, idx, inBounds } from '../src/js/sim/map.js';

const C = { x: 22, y: 27 };
const terr = (s, x, y) => (inBounds(x, y) ? mapOf(s).terr[idx(x, y)] : -1);
const near = (s, x, y, t, r = 1) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (terr(s, x + dx, y + dy) === t) return true; return false; };
const adjSame = (s, k) => (x, y) => s.b.some(b => b.k === k && Math.abs(b.x - x) + Math.abs(b.y - y) === 1);

function tryBuild(s, k, pred, r = 20) {
  if (!canAfford(s, k)) return false;
  const p = nearestFree(s, k, C.x, C.y, r, (x, y) => canPlace(s, k, x, y).ok && (!pred || pred(x, y)));
  return p ? build(s, k, p.x, p.y).ok : false;
}
const AQ_ROUTE = (() => { const pts = [[44, 21], [37, 21], [37, 25], [33, 25]], out = []; // the gold route the game shows, from the springs
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = i ? 1 : 0; k <= n; k++) out.push([Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n)]); }
  return out; })();
function tryLine(s, k) {
  if (!canAfford(s, k)) return false;
  if (k === 'aqueduct') for (const [x, y] of AQ_ROUTE) if (canPlace(s, k, x, y).ok && build(s, k, x, y).ok) return true;
  if (count(s, k) && tryBuild(s, k, adjSame(s, k), 24)) return true;
  return tryBuild(s, k, null, 24);
}

export function playerTurn(s) {
  const e = economy(s);
  const houseK = ['insula', 'domus', 'hut'].find(k => BUILDINGS[k].age <= s.age && canAfford(s, k));
  if (e.rate.food < 0.3 + s.age * 0.2) return tryBuild(s, 'farm', (x, y) => terr(s, x, y) === T.MEADOW);
  if ((e.rate.wood < 0.6 + s.age * 0.4 || s.res.wood < 25) && count(s, 'woodcutter') < 3 + s.age * 2) return tryBuild(s, 'woodcutter', (x, y) => near(s, x, y, T.FOREST, 2), 26);
  if (count(s, 'quarry') < 1 + s.age * 2 && (e.rate.stone < 0.5 + s.age * 0.4 || s.res.stone < 40) && tryBuild(s, 'quarry', null, 26)) return true;
  if (s.age >= 1 && count(s, 'market') < s.age * 2 && e.rate.gold < 1 + s.age && tryBuild(s, 'market')) return true;
  const popReq = reqProgress(s).list.find(q => q.k === 'pop');
  const needPeople = !popReq || !popReq.done;
  if (needPeople && e.housing - s.pop < 5 && houseK && tryBuild(s, houseK)) return true;
  if (e.staff < 0.6 && houseK && tryBuild(s, houseK)) return true;
  // goals
  for (const q of reqProgress(s).list) {
    if (q.done) continue;
    if (q.k === 'count') { if (['road', 'wall', 'aqueduct'].includes(q.b) ? tryLine(s, q.b) : tryBuild(s, q.b, null, 24)) return true; }
    if (q.k === 'stat' && q.s === 'auspices' && canAuspice(s).ok) { takeAuspices(s); return true; }
    if (q.k === 'stat' && q.s === 'provinces') {
      const W = worldState(s);
      if (canRecruit(s).ok) { recruit(s); return true; }
      if (!W.campaign && W.legions) {
        const tgt = REGIONS.filter(R => canAttack(s, R.id).ok).sort((a, b) => a.str - b.str)[0];
        if (tgt) { attack(s, tgt.id, W.legions); return true; }
      }
    }
    if (q.k === 'stat' && q.s === 'games' && canHoldGames(s).ok) { holdGames(s); return true; }
    if (q.k === 'wonders') for (const k of ['pantheon', 'column', 'circus', 'arch']) if (BUILDINGS[k].age <= s.age && !count(s, k) && tryBuild(s, k, null, 24)) return true;
    if (q.k === 'pop' && houseK && tryBuild(s, houseK)) return true;
  }
  if (canHoldGames(s).ok && s.happy < 60) holdGames(s);
  const pending = reqProgress(s).list.some(q => !q.done && q.k !== 'pop');
  if (!pending && houseK && s.res.wood > 150 && s.res.stone > 150) return tryBuild(s, houseK);
  if (s.happy < 45) for (const k of ['temple', 'baths', 'shrine', 'well']) if (BUILDINGS[k].age <= s.age && tryBuild(s, k)) return true;
  return false;
}

export function answer(s) {
  if (s.ev.pending) {
    const e = eventById(s.ev.pending);
    const ok = e.choices.findIndex(c => { const fx = choiceFx(s, c); return RES.every(r => !(fx[r] < 0) || s.res[r] >= -fx[r]); });
    chooseEvent(s, Math.max(0, ok));
  }
  if (s.senate && s.senate.motion) {
    while (supportOf(s) < 65 && s.res.gold > persuadeCost(s) + 50 && persuade(s));
    vote(s);
  }
}

export function playAll(maxSeconds = 7200) {
  const s = newGame();
  const out = [];
  let last = 0;
  for (let t = 0; t < maxSeconds; t++) {
    playerTurn(s);
    for (let k = 0; k < 4; k++) { step(s, 0.25); answer(s); }
    if (s.age < 6 && reqProgress(s).ready) { advanceAge(s); out.push({ age: s.age, at: t, took: t - last, pop: Math.round(s.pop), b: s.b.length, res: Object.fromEntries(Object.entries(s.res).map(([k, v]) => [k, Math.round(v)])), rate: Object.fromEntries(Object.entries(economy(s).rate).map(([k, v]) => [k, +v.toFixed(1)])) }); last = t; }
    if (s.age >= 6) break;
  }
  return { s, out };
}

if (process.argv[1] && process.argv[1].endsWith('fullbot.mjs')) {
  const max = +(process.argv[2] || 120) * 60;
  const { s, out } = playAll(max);
  for (const o of out) console.log(`age ${o.age} at ${(o.at / 60).toFixed(1)} min (took ${(o.took / 60).toFixed(1)}), pop ${o.pop}, ${o.b} buildings`, JSON.stringify(o.res), JSON.stringify(o.rate));
  if (s.age < 6) {
    console.log('STUCK at age', s.age, 'pop', Math.round(s.pop), JSON.stringify(s.res, (k, v) => typeof v === 'number' ? Math.round(v) : v));
    console.log(reqProgress(s).list.map(q => `${q.k}:${q.b || q.s || ''} ${q.have}/${q.n}`).join(' | '));
    console.log(JSON.stringify(economy(s).rate, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v), 'staff', economy(s).staff.toFixed(2), 'housing', economy(s).housing, 'happy', Math.round(s.happy));
  }
}
