// A plausible newcomer: builds only what it can afford, near the Palatine, one action per second.
import { build, canPlace, nearestFree, step, economy, reqProgress, advanceAge, count, mapOf } from '../src/js/sim/sim.js';
import { chooseEvent } from '../src/js/sim/events.js';
import { T, idx } from '../src/js/sim/map.js';

export function newcomerTurn(s) {
  const e = economy(s);
  const try_ = (k, pred) => {
    const p = nearestFree(s, k, 21, 28, 16, (x, y) => canPlace(s, k, x, y).ok && (!pred || pred(x, y)));
    return p ? build(s, k, p.x, p.y).ok : false;
  };
  const flat = (x, y) => mapOf(s).terr[idx(x, y)] === T.MEADOW;
  const forest = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = idx(Math.min(47, Math.max(0, x + dx)), Math.min(47, Math.max(0, y + dy))); if (mapOf(s).terr[i] === T.FOREST) return true; } return false; };
  if (e.rate.food < 0.4 || count(s, 'farm') < 1) return try_('farm', flat);
  if (count(s, 'woodcutter') < 1 || (e.rate.wood < 0.8 && count(s, 'woodcutter') < 3)) return try_('woodcutter', forest);
  if (e.housing - s.pop < 4) return try_('hut');
  if (count(s, 'quarry') < 1) return try_('quarry');
  if (count(s, 'shrine') < 1) return try_('shrine');
  for (const q of reqProgress(s).list) if (!q.done && q.k === 'count') return try_(q.b);
  return try_('hut');
}

export function runNewcomer(s, seconds) {
  for (let t = 0; t < seconds; t++) {
    newcomerTurn(s);
    for (let k = 0; k < 4; k++) { step(s, 0.25); if (s.ev.pending) chooseEvent(s, 0); }
    if (reqProgress(s).ready) { advanceAge(s); return t; }
  }
  return -1;
}
