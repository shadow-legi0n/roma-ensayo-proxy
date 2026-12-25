// Age V–VI: emperors with traits, fires the vigiles must fight, and games in the arena. Pure and DOM-free.
import { BUILDINGS } from './data.js';

// Each emperor reigns over his real years; his trait shapes the city while he rules.
export const EMPERORS = [
  { n: 'Augustus', from: -27, to: 14, trait: 'builder' },
  { n: 'Tiberius', from: 14, to: 37, trait: 'frugal' },
  { n: 'Caligula', from: 37, to: 41, trait: 'mad' },
  { n: 'Claudius', from: 41, to: 54, trait: 'scholar' },
  { n: 'Nero', from: 54, to: 68, trait: 'artist' },
  { n: 'Vespasian', from: 69, to: 79, trait: 'frugal' },
  { n: 'Titus', from: 79, to: 81, trait: 'beloved' },
  { n: 'Domitian', from: 81, to: 96, trait: 'tyrant' },
  { n: 'Nerva', from: 96, to: 98, trait: 'beloved' },
  { n: 'Trajan', from: 98, to: 117, trait: 'conqueror' },
  { n: 'Hadrian', from: 117, to: 138, trait: 'builder' },
  { n: 'Antoninus Pius', from: 138, to: 161, trait: 'pious' },
  { n: 'Marcus Aurelius', from: 161, to: 180, trait: 'philosopher' },
  { n: 'Commodus', from: 180, to: 192, trait: 'mad' },
];
export const TRAITS = {
  builder: { cost: 0.85, name: { en: 'Builder', es: 'Constructor' }, desc: { en: 'Buildings cost 15% less.', es: 'Los edificios cuestan un 15% menos.' }, quote: { en: '"I found Rome a city of bricks and left it a city of marble." (Augustus)', es: '«Encontré una Roma de ladrillo y la dejé de mármol». (Augusto)' } },
  frugal: { rate: { gold: 1.2 }, happy: -3, name: { en: 'Frugal', es: 'Austero' }, desc: { en: '+20% gold, −3 happiness.', es: '+20% oro, −3 felicidad.' }, quote: { en: '"Pecunia non olet": money does not stink. (Vespasian)', es: '«Pecunia non olet»: el dinero no huele. (Vespasiano)' } },
  mad: { happy: -10, fire: 1.5, name: { en: 'Unhinged', es: 'Desquiciado' }, desc: { en: '−10 happiness; fires break out more often.', es: '−10 felicidad; los incendios son más frecuentes.' }, quote: { en: 'Caligula meant to make his horse Incitatus a consul. (Suetonius)', es: 'Calígula quiso hacer cónsul a su caballo Incitato. (Suetonio)' } },
  scholar: { rate: { food: 1.15 }, name: { en: 'Scholar', es: 'Erudito' }, desc: { en: '+15% food: Claudius built the harbour of Portus.', es: '+15% comida: Claudio construyó el puerto de Portus.' }, quote: { en: 'Claudius wrote histories of the Etruscans and Carthaginians.', es: 'Claudio escribió historias de etruscos y cartagineses.' } },
  artist: { happy: 4, fire: 2.5, name: { en: 'Artist', es: 'Artista' }, desc: { en: '+4 happiness, but beware of fire.', es: '+4 felicidad, pero cuidado con el fuego.' }, quote: { en: '"Qualis artifex pereo!" What an artist dies with me. (Nero)', es: '«¡Qualis artifex pereo!» ¡Qué artista muere conmigo! (Nerón)' } },
  beloved: { happy: 10, name: { en: 'Beloved', es: 'Amado' }, desc: { en: '+10 happiness.', es: '+10 felicidad.' }, quote: { en: '"Friends, I have lost a day." (Titus, on a day without a good deed)', es: '«Amigos, he perdido el día». (Tito, en un día sin buenas obras)' } },
  tyrant: { happy: -8, rate: { gold: 1.15, stone: 1.1 }, name: { en: 'Tyrant', es: 'Tirano' }, desc: { en: '−8 happiness, +15% gold, +10% stone.', es: '−8 felicidad, +15% oro, +10% piedra.' }, quote: { en: 'Domitian demanded to be called "dominus et deus".', es: 'Domiciano exigía que lo llamaran «dominus et deus».' } },
  conqueror: { odds: 0.15, rate: { gold: 1.1 }, name: { en: 'Conqueror', es: 'Conquistador' }, desc: { en: '+15% campaign odds, +10% gold.', es: '+15% de probabilidad en campaña, +10% oro.' }, quote: { en: 'Under Trajan the empire reached its greatest extent, AD 117.', es: 'Con Trajano el imperio alcanzó su máxima extensión, 117 d. C.' } },
  pious: { happy: 6, rate: { food: 1.1 }, name: { en: 'Pious', es: 'Piadoso' }, desc: { en: '+6 happiness, +10% food.', es: '+6 felicidad, +10% comida.' }, quote: { en: 'Antoninus Pius never left Italy in 23 years of peace.', es: 'Antonino Pío no salió de Italia en 23 años de paz.' } },
  philosopher: { happy: 5, plague: 0.5, name: { en: 'Philosopher', es: 'Filósofo' }, desc: { en: '+5 happiness; plague strikes softer.', es: '+5 felicidad; la peste golpea menos.' }, quote: { en: '"The happiness of your life depends on the quality of your thoughts." (Marcus Aurelius)', es: '«La felicidad de tu vida depende de la calidad de tus pensamientos». (Marco Aurelio)' } },
};

export function emperorAt(year) {
  if (year < -27) return null;
  return EMPERORS.find(e => year < e.to) || EMPERORS[EMPERORS.length - 1];
}
export function traitOf(s) {
  if (s.age < 4) return null;
  const e = emperorAt(s.year);
  return e ? TRAITS[e.trait] : null;
}

// ---- Fire: houses burn, the flames spread, vigiles put them out.
const FLAMMABLE = { hut: 1, domus: 0.8, insula: 1.3, farm: 0.9, woodcutter: 1, market: 0.8, warehouse: 1, port: 0.6 };
export const BURN_TIME = 10;

export function vigilesNear(s, b, r = 7) {
  return s.b.some(v => v.k === 'vigiles' && Math.abs(v.x - b.x) <= r && Math.abs(v.y - b.y) <= r);
}

export function ignite(s, b) {
  if (!b || !FLAMMABLE[b.k]) return false;
  const F = s.fire || (s.fire = {});
  if (F[b.id]) return false;
  F[b.id] = 0;
  return true;
}

// Advance burning; returns ids destroyed this step.
export function stepFire(s, dt, rnd) {
  const F = s.fire; const gone = [];
  if (F && Object.keys(F).length) {
    const byId = new Map(s.b.map(b => [b.id, b]));
    for (const id of Object.keys(F)) {
      const b = byId.get(+id);
      if (!b) { delete F[id]; continue; }
      const guarded = vigilesNear(s, b);
      F[id] += dt;
      if (guarded && F[id] > 3) { delete F[id]; s.stats.firesOut = (s.stats.firesOut || 0) + 1; continue; }
      // spread to neighbours
      const p = (guarded ? 0.01 : 0.06) * dt * (FLAMMABLE[b.k] || 0.5);
      for (const n of s.b) {
        if (n === b || F[n.id] !== undefined || !FLAMMABLE[n.k]) continue;
        const B = BUILDINGS[n.k];
        if (n.x > b.x + BUILDINGS[b.k].size || n.x + B.size < b.x - 1 || n.y > b.y + BUILDINGS[b.k].size || n.y + B.size < b.y - 1) continue;
        if (rnd() < p * FLAMMABLE[n.k]) F[n.id] = 0;
      }
      if (F[id] >= BURN_TIME) { delete F[id]; gone.push(+id); }
    }
  }
  return gone;
}

// Chance per second that a fire starts somewhere (Empire onward; more insulae, more fires).
export function fireRisk(s) {
  if (s.age < 4 || s.flags.noEvents) return 0;
  const tr = traitOf(s);
  const insulae = s.b.reduce((n, b) => n + (b.k === 'insula'), 0);
  return (0.002 + insulae * 0.0006) * (tr && tr.fire || 1);
}

// ---- Games: bread and circuses.
export const GAMES_COST = { gold: 150, food: 200 };
export const GAMES_LEN = 120;
export function canHoldGames(s) {
  if (!s.b.some(b => b.k === 'colosseum' || b.k === 'circus')) return { ok: false, why: 'needArena' };
  if (s.flags.games && s.flags.games.until > s.t) return { ok: false, why: 'running' };
  for (const r in GAMES_COST) if ((s.res[r] || 0) < GAMES_COST[r]) return { ok: false, why: 'cost' };
  return { ok: true };
}
export function holdGames(s) {
  const c = canHoldGames(s); if (!c.ok) return c;
  for (const r in GAMES_COST) s.res[r] -= GAMES_COST[r];
  s.flags.games = { from: s.t, until: s.t + GAMES_LEN };
  s.stats.games = (s.stats.games || 0) + 1;
  return { ok: true };
}
export function gamesOn(s) { return !!(s.flags.games && s.flags.games.until > s.t); }
