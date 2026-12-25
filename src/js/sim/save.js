// Versioned saves. Every old version must keep loading: add a migration, never break one.
import { SAVE_VERSION } from './sim.js';
import { BUILDINGS } from './data.js';

export const SAVE_KEY = 'roma.save';

export function serialize(s) {
  const o = { ...s, feed: s.feed.slice(-10) };
  return JSON.stringify(o);
}

const MIGRATIONS = {
  // 1 -> 2: example shape; add real ones as the format evolves.
};

export function deserialize(json) {
  let o = typeof json === 'string' ? JSON.parse(json) : json;
  if (!o || typeof o !== 'object' || !Array.isArray(o.b)) throw new Error('bad save');
  let v = o.v || 1;
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (m) o = m(o);
    v++;
    o.v = v;
  }
  // Fill fields added after a save was written.
  o.res = { food: 0, wood: 0, stone: 0, gold: 0, ...(o.res || {}) };
  o.mods = o.mods || {};
  o.log = o.log || [];
  o.stats = o.stats || { built: o.b.length };
  o.flags = o.flags || {};
  o.feed = o.feed || [];
  o.ev = o.ev || { next: 60, pending: null, seen: {} };
  o.ev.seen = o.ev.seen || {};
  o.yearF = o.yearF || 0;
  o.annals = o.annals || [];
  o.ach = o.ach || {};
  o.rng = o.rng || 12345;
  o.b = o.b.filter(b => BUILDINGS[b.k]);
  o.nextId = Math.max(o.nextId || 1, ...o.b.map(b => b.id + 1), 1);
  return o;
}

export function saveTo(storage, s) {
  try { storage.setItem(SAVE_KEY, serialize(s)); return true; } catch { return false; }
}
export function loadFrom(storage) {
  try {
    const j = storage.getItem(SAVE_KEY);
    return j ? deserialize(j) : null;
  } catch { return null; }
}
