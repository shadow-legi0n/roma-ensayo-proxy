import { consulTrait } from './comitia.js';
// Age V–VI: emperors with traits, fires the vigiles must fight, and games in the arena. Pure and DOM-free.
import { BUILDINGS, KINGS } from './data.js';

// Each emperor reigns over his real years; his trait shapes the city while he rules.
export const EMPERORS = [
  { n: 'Augustus', from: -27, to: 14, trait: 'builder' , how: { en: 'The Senate names Octavian Augustus, the revered, and he rules as first citizen.', es: 'El Senado nombra a Octavio Augusto, el venerable, y gobierna como primer ciudadano.' } },
  { n: 'Tiberius', from: 14, to: 37, trait: 'frugal' , how: { en: "Augustus' stepson, adopted as his heir, takes up the burden unwillingly.", es: 'El hijastro de Augusto, adoptado como heredero, asume la carga a disgusto.' } },
  { n: 'Caligula', from: 37, to: 41, trait: 'mad' , how: { en: "The Praetorians hail Germanicus' son, the darling of the legions.", es: 'Los pretorianos aclaman al hijo de Germánico, el favorito de las legiones.' } },
  { n: 'Claudius', from: 41, to: 54, trait: 'scholar' , how: { en: "Found hiding behind a curtain after Caligula's murder, he is made emperor by the guard.", es: 'Hallado escondido tras una cortina tras el asesinato de Calígula, la guardia lo hace emperador.' } },
  { n: 'Nero', from: 54, to: 68, trait: 'artist' , how: { en: "Agrippina's son, sixteen years old, adopted by Claudius over his own son.", es: 'El hijo de Agripina, de dieciséis años, adoptado por Claudio por delante de su propio hijo.' } },
  { n: 'Vespasian', from: 69, to: 79, trait: 'frugal', after: 'fouremperors', how: { en: 'After the year of four emperors, the general from Judaea brings peace.', es: 'Tras el año de los cuatro emperadores, el general de Judea trae la paz.' } },
  { n: 'Titus', from: 79, to: 81, trait: 'beloved' , how: { en: "Vespasian's son, the conqueror of Jerusalem, succeeds his father.", es: 'El hijo de Vespasiano, conquistador de Jerusalén, sucede a su padre.' } },
  { n: 'Domitian', from: 81, to: 96, trait: 'tyrant' , how: { en: "Titus' younger brother, who rules alone and suspects everyone.", es: 'El hermano menor de Tito, que gobierna solo y desconfía de todos.' } },
  { n: 'Nerva', from: 96, to: 98, trait: 'beloved' , how: { en: 'An old senator chosen the day Domitian is stabbed.', es: 'Un viejo senador elegido el día en que apuñalan a Domiciano.' } },
  { n: 'Trajan', from: 98, to: 117, trait: 'conqueror', after: 'nerva', how: { en: 'A Spaniard, the first emperor born outside Italy, adopted by Nerva.', es: 'Un hispano, el primer emperador nacido fuera de Italia, adoptado por Nerva.' } },
  { n: 'Hadrian', from: 117, to: 138, trait: 'builder', after: 'parthia', how: { en: "Trajan's cousin from Italica, adopted, it is said, on his deathbed.", es: 'El primo de Trajano, de Itálica, adoptado, se dice, en su lecho de muerte.' } },
  { n: 'Antoninus Pius', from: 138, to: 161, trait: 'pious' , how: { en: 'Adopted by Hadrian on condition he adopt Marcus in turn.', es: 'Adoptado por Adriano con la condición de adoptar a su vez a Marco.' } },
  { n: 'Marcus Aurelius', from: 161, to: 180, trait: 'philosopher' , how: { en: 'The philosopher, trained for the throne from boyhood.', es: 'El filósofo, preparado para el trono desde niño.' } },
  { n: 'Commodus', from: 180, to: 192, trait: 'mad' , how: { en: "Born in the purple, the first emperor's son to succeed since Titus.", es: 'Nacido en la púrpura, el primer hijo de emperador que sucede desde Tito.' } },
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

// The seven kings rule by traits too: mild ones, each from what Livy tells of the reign.
Object.assign(TRAITS, {
  founder: { rate: { wood: 1.1 }, name: { en: 'Founder', es: 'Fundador' }, desc: { en: '+10% wood: the Palatine is walled.', es: '+10% madera: se amuralla el Palatino.' }, quote: { en: 'Romulus first fortified the Palatine, where he had been raised. (Livy 1.7)', es: 'Rómulo fortificó primero el Palatino, donde se había criado. (Livio 1.7)' } },
  numa: { happy: 5, name: { en: 'Peaceful', es: 'Pacífico' }, desc: { en: '+5 happiness: forty-three years of peace.', es: '+5 felicidad: cuarenta y tres años de paz.' }, quote: { en: 'Numa built the shrine of Janus, whose doors stood shut in peace; in his reign they never opened. (Livy 1.19)', es: 'Numa erigió el templo de Jano, cerrado en tiempo de paz; en su reinado nunca se abrió. (Livio 1.19)' } },
  warlike: { rate: { stone: 1.1 }, happy: -2, name: { en: 'Warlike', es: 'Belicoso' }, desc: { en: '+10% stone, −2 happiness: levies for war.', es: '+10% piedra, −2 felicidad: levas para la guerra.' }, quote: { en: 'Tullus thought the state grew old in idleness, and looked everywhere for war. (Livy 1.22)', es: 'Tulo creía que la ciudad envejecía en el ocio y buscaba la guerra por doquier. (Livio 1.22)' } },
  ostia: { rate: { gold: 1.25 }, name: { en: 'Builder of Ostia', es: 'Fundador de Ostia' }, desc: { en: '+25% gold: the salt pans at the Tiber\'s mouth.', es: '+25% oro: las salinas de la desembocadura del Tíber.' }, quote: { en: 'Ancus founded Ostia at the mouth of the Tiber and opened salt works around it. (Livy 1.33)', es: 'Anco fundó Ostia en la desembocadura del Tíber y abrió salinas a su alrededor. (Livio 1.33)' } },
  etruscan: { cost: 0.9, name: { en: 'Etruscan engineer', es: 'Ingeniero etrusco' }, desc: { en: 'Buildings cost 10% less.', es: 'Los edificios cuestan un 10% menos.' }, quote: { en: 'Tarquin laid out the Circus and drained the low ground of the Forum by sewers. (Livy 1.35–38)', es: 'Tarquinio trazó el Circo y desecó la hondonada del Foro con cloacas. (Livio 1.35–38)' } },
  census: { rate: { gold: 1.1, food: 1.05 }, name: { en: 'Lawgiver', es: 'Legislador' }, desc: { en: '+10% gold, +5% food: every citizen counted and ranked.', es: '+10% oro, +5% comida: cada ciudadano contado y clasificado.' }, quote: { en: 'Servius held the first census and ranked the citizens in classes by wealth. (Livy 1.42)', es: 'Servio celebró el primer censo y ordenó a los ciudadanos en clases por su riqueza. (Livio 1.42)' } },
  proud: { happy: -6, rate: { stone: 1.15, gold: 1.1 }, name: { en: 'Proud', es: 'Soberbio' }, desc: { en: '−6 happiness; +15% stone, +10% gold: forced labour on the Capitol.', es: '−6 felicidad; +15% piedra, +10% oro: trabajos forzados en el Capitolio.' }, quote: { en: 'Walking in his garden, Tarquin silently struck off the heads of the tallest poppies. (Livy 1.54)', es: 'Paseando por su jardín, Tarquinio cortó en silencio las cabezas de las amapolas más altas. (Livio 1.54)' } },
});

export function emperorAt(year) {
  if (year < -27) return null;
  return EMPERORS.find(e => year <= e.to) || EMPERORS[EMPERORS.length - 1]; // an emperor reigns through the year he dies (Nero in AD 68)
}
export function traitOf(s) {
  if (s.age <= 1 && s.year < -509) { const k = KINGS.find(k => s.year <= k.to) || KINGS[KINGS.length - 1]; return TRAITS[k.trait] || null; }
  if (s.age < 4) return consulTrait(s); // under the Republic, the elected consul's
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
      const guarded = vigilesNear(s, b) && !(s.flags.greatFireAt !== undefined && s.t - s.flags.greatFireAt < 40); // the Great Fire outruns the vigiles' buckets for its first forty seconds
      F[id] += dt;
      if (guarded && F[id] > 4.5) { delete F[id]; s.stats.firesOut = (s.stats.firesOut || 0) + 1; continue; }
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
  return (0.002 + insulae * 0.0006) * (tr && tr.fire || 1) * (s.flags.keep && s.flags.keep.firecode ? 0.5 : 1); // Nero's building code after AD 64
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
