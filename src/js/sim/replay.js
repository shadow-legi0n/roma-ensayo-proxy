// Replays a city's build log into a fresh state, step by step: the Legacy timelapse.
import { newGame, build, demolish } from './sim.js';
import { AGES } from './data.js';

export function makeReplay(log) {
  const s = newGame();
  s.flags.noEvents = true;
  const base = new Set(s.b.map(b => `${b.k}@${b.x},${b.y}`));
  // the founding buildings are already there; skip their log lines
  const steps = log.filter(e => !(e[1] === 'b' && e[0] === 0 && base.has(`${e[2]}@${e[3]},${e[4]}`)));
  let i = 0;
  const r = {
    s, steps, get i() { return i; }, total: steps.length,
    done: () => i >= steps.length,
    // apply the next n log lines
    advance(n = 1) {
      for (let k = 0; k < n && i < steps.length; k++) apply(s, steps[i++]);
      return i;
    },
    year() {
      for (let k = i - 1; k >= 0; k--) if (steps[k][5] !== undefined) return steps[k][5];
      return AGES[s.age].start;
    },
  };
  return r;
}

function apply(s, e) {
  const [, op, k, x, y, year] = e;
  if (op === 'b') build(s, k, x, y, { free: true });
  else if (op === 'd') demolish(s, x, y);
  else if (op === 'a') s.age = k;
  if (year !== undefined) s.year = year;
}
