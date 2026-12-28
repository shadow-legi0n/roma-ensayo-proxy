// The world beyond the walls (Age IV Expansion): provinces, legions, campaigns and trade routes.
// Pure and DOM-free. Coordinates are longitude/latitude, projected by the renderer.
import { traitOf } from './empire.js';

export const REGIONS = [
  { id: 'latium', lon: 12.6, lat: 41.9, str: 0, date: -753, sea: false, yield: {},
    name: { en: 'Latium', es: 'Lacio' }, hist: { en: 'Rome\'s own plain between the Tiber and the Alban Hills.', es: 'La llanura de Roma entre el Tíber y los montes Albanos.' } },
  { id: 'etruria', lon: 11.3, lat: 43.1, str: 2, date: -396, sea: false, yield: { wood: 0.8 },
    name: { en: 'Etruria', es: 'Etruria' }, hist: { en: 'Camillus took Veii in 396 BC after a ten-year siege; Etruria was Roman by 264 BC.', es: 'Camilo tomó Veyes en el 396 a. C. tras diez años de asedio; Etruria era romana hacia el 264 a. C.' } },
  { id: 'samnium', lon: 14.7, lat: 41.4, str: 3, date: -290, sea: false, yield: { food: 0.8 },
    name: { en: 'Samnium', es: 'Samnio' }, hist: { en: 'Three Samnite Wars (343–290 BC); the legions passed under the yoke at the Caudine Forks in 321 BC.', es: 'Tres guerras samnitas (343–290 a. C.); las legiones pasaron bajo el yugo en las Horcas Caudinas en el 321 a. C.' } },
  { id: 'magna', lon: 16.6, lat: 40.2, str: 3, date: -272, sea: false, yield: { gold: 0.8 },
    name: { en: 'Magna Graecia', es: 'Magna Grecia' }, hist: { en: 'Tarentum fell in 272 BC, after Pyrrhus\'s costly victories.', es: 'Tarento cayó en el 272 a. C., tras las costosas victorias de Pirro.' } },
  { id: 'sicilia', lon: 14.2, lat: 37.5, str: 4, date: -241, sea: true, yield: { food: 1.6 },
    name: { en: 'Sicily', es: 'Sicilia' }, hist: { en: 'Rome\'s first province, won from Carthage in 241 BC: "the granary of the Republic" (Cato).', es: 'La primera provincia de Roma, ganada a Cartago en el 241 a. C.: «el granero de la República» (Catón).' } },
  { id: 'sardinia', lon: 9.0, lat: 40.1, str: 3, date: -238, sea: true, yield: { food: 0.9 },
    name: { en: 'Sardinia', es: 'Cerdeña' }, hist: { en: 'Seized from Carthage in 238 BC; a province with Corsica from 227 BC.', es: 'Arrebatada a Cartago en el 238 a. C.; provincia con Córcega desde el 227 a. C.' } },
  { id: 'cisalpina', lon: 10.4, lat: 45.2, str: 4, date: -222, sea: false, yield: { wood: 1.2, food: 0.4 },
    name: { en: 'Cisalpine Gaul', es: 'Galia Cisalpina' }, hist: { en: 'The Po valley, taken from the Gauls after Clastidium in 222 BC.', es: 'El valle del Po, tomado a los galos tras Clastidio en el 222 a. C.' } },
  { id: 'hispania', lon: -4.0, lat: 39.6, str: 6, date: -206, sea: true, yield: { gold: 2.0 },
    name: { en: 'Hispania', es: 'Hispania' }, hist: { en: 'Scipio drove Carthage out at Ilipa in 206 BC; the silver mines of Carthago Nova paid for legions.', es: 'Escipión expulsó a Cartago en Ilipa en el 206 a. C.; las minas de plata de Cartago Nova pagaban legiones.' } },
  { id: 'africa', lon: 9.9, lat: 35.6, str: 7, date: -146, sea: true, yield: { food: 2.2 },
    name: { en: 'Africa', es: 'África' }, hist: { en: 'Carthage was razed in 146 BC. "Carthago delenda est."', es: 'Cartago fue arrasada en el 146 a. C. «Carthago delenda est».' } },
  { id: 'graecia', lon: 22.2, lat: 39.0, str: 6, date: -146, sea: true, yield: { stone: 1.8, gold: 0.4 },
    name: { en: 'Greece', es: 'Grecia' }, hist: { en: 'Corinth was sacked the same year as Carthage, 146 BC; Greek marble and art flowed to Rome.', es: 'Corinto fue saqueada el mismo año que Cartago, 146 a. C.; el mármol y el arte griegos llegaron a Roma.' } },
  { id: 'asia', lon: 28.6, lat: 38.6, str: 5, date: -133, sea: true, yield: { gold: 1.8 },
    name: { en: 'Asia', es: 'Asia' }, hist: { en: 'Attalus III of Pergamon bequeathed his kingdom to Rome in 133 BC.', es: 'Átalo III de Pérgamo legó su reino a Roma en el 133 a. C.' } },
  { id: 'gallia', lon: 3.2, lat: 45.6, str: 8, date: -50, sea: false, yield: { wood: 1.4, food: 1.0 },
    name: { en: 'Gaul', es: 'Galia' }, hist: { en: 'Caesar\'s Gallic Wars (58–50 BC) ended with Vercingetorix\'s surrender at Alesia, 52 BC.', es: 'Las guerras de las Galias de César (58–50 a. C.) acabaron con la rendición de Vercingétorix en Alesia, 52 a. C.' } },
  // Britain lies north of the map's edge: it is drawn in an inset over the Atlantic corner, its seat placed there (see worldmap.js)
  { id: 'britannia', lon: -4.95, lat: 44.52, str: 7, date: 43, minAge: 4, sea: true, yield: { gold: 0.8, stone: 0.8 },
    name: { en: 'Britannia', es: 'Britania' }, hist: { en: 'Claudius\' four legions landed in AD 43; Boudica burned Londinium in AD 60–61 before she was beaten.', es: 'Las cuatro legiones de Claudio desembarcaron en el 43 d. C.; Boudica quemó Londinium en el 60–61 antes de ser vencida.' } },
  { id: 'dacia', lon: 24.8, lat: 45.3, str: 8, date: 106, minAge: 5, sea: false, yield: { gold: 2.2 },
    name: { en: 'Dacia', es: 'Dacia' }, hist: { en: 'Trajan crossed the Danube on Apollodorus\' bridge and took Dacia in AD 106; Decebalus killed himself rather than walk in a triumph. Its gold mines paid for Trajan\'s Forum.', es: 'Trajano cruzó el Danubio por el puente de Apolodoro y tomó Dacia en el 106 d. C.; Decébalo se quitó la vida antes que desfilar en un triunfo. Sus minas de oro pagaron el Foro de Trajano.' } },
  { id: 'syria', lon: 36.6, lat: 34.8, str: 6, date: -64, sea: true, yield: { gold: 1.6 },
    name: { en: 'Syria', es: 'Siria' }, hist: { en: 'Pompey ended the Seleucid kingdom in 64 BC.', es: 'Pompeyo puso fin al reino seléucida en el 64 a. C.' } },
  { id: 'aegyptus', lon: 30.6, lat: 29.6, str: 7, date: -30, sea: true, yield: { food: 3.0 },
    name: { en: 'Egypt', es: 'Egipto' }, hist: { en: 'After Actium (31 BC) and Cleopatra\'s death, Egypt became Augustus\'s own province in 30 BC.', es: 'Tras Actium (31 a. C.) y la muerte de Cleopatra, Egipto fue provincia personal de Augusto en el 30 a. C.' } },
];

// Who held each land when Rome came: the realms of 264 BC (the map tints and names them)
export const REALMS = {
  carthage: { lands: ['sicilia', 'sardinia', 'hispania', 'africa'], rgb: [106, 58, 122], at: [6.0, 34.4], name: { en: 'CARTHAGO', es: 'CARTAGO' }, hist: { en: 'Founded by settlers from Tyre c. 814 BC; razed by Rome in 146 BC.', es: 'Fundada por colonos de Tiro hacia el 814 a. C.; arrasada por Roma en el 146 a. C.' } },
  gauls: { lands: ['cisalpina', 'gallia'], rgb: [74, 110, 52], at: [1.4, 45.2], name: { en: 'GALLI', es: 'GALOS' }, hist: { en: 'Celtic tribes; they sacked Rome after the Allia, 390 BC.', es: 'Tribus celtas; saquearon Roma tras el Alia, 390 a. C.' } },
  macedon: { lands: ['graecia'], rgb: [52, 88, 140], at: [22.6, 40.9], name: { en: 'MACEDONIA', es: 'MACEDONIA' }, hist: { en: 'The kingdom of Philip and Alexander; a Roman province from 146 BC.', es: 'El reino de Filipo y Alejandro; provincia romana desde el 146 a. C.' } },
  pergamon: { lands: ['asia'], rgb: [40, 112, 106], at: [29.6, 39.7], name: { en: 'PERGAMVM', es: 'PÉRGAMO' }, hist: { en: 'The Attalid kingdom, left to Rome by Attalus III in 133 BC.', es: 'El reino atálida, legado a Roma por Átalo III en el 133 a. C.' } },
  seleucids: { lands: ['syria'], rgb: [150, 104, 36], at: [36.5, 33.3], name: { en: 'SELEVCIDAE', es: 'SELÉUCIDAS' }, hist: { en: 'Heirs of Alexander in Asia; Pompey made Syria a province in 64 BC.', es: 'Herederos de Alejandro en Asia; Pompeyo hizo de Siria una provincia en el 64 a. C.' } },
  dacians: { lands: ['dacia'], rgb: [120, 84, 60], at: [27.0, 44.6], name: { en: 'DACIA', es: 'DACIA' }, hist: { en: 'The kingdom of Burebista and Decebalus, beyond the Danube; its capital Sarmizegetusa stood in the gold-bearing mountains.', es: 'El reino de Burebista y Decébalo, más allá del Danubio; su capital, Sarmizegetusa, estaba en los montes del oro.' } },
  ptolemies: { lands: ['aegyptus'], rgb: [176, 132, 44], at: [28.6, 28.2], name: { en: 'AEGYPTVS', es: 'EGIPTO' }, hist: { en: 'The kings of Alexandria; Egypt became Roman when Cleopatra died, 30 BC.', es: 'Los reyes de Alejandría; Egipto fue romano al morir Cleopatra, 30 a. C.' } },
};
export function realmOf(id) { for (const k in REALMS) if (REALMS[k].lands.includes(id)) return k; return null; }

export const ADJ = [
  ['latium', 'etruria'], ['latium', 'samnium'], ['samnium', 'magna'], ['magna', 'sicilia'], ['etruria', 'cisalpina'],
  ['etruria', 'sardinia'], ['sicilia', 'sardinia'], ['sicilia', 'africa'], ['cisalpina', 'gallia'], ['gallia', 'hispania'],
  ['sardinia', 'hispania'], ['africa', 'hispania'], ['magna', 'graecia'], ['graecia', 'asia'], ['asia', 'syria'],
  ['syria', 'aegyptus'], ['africa', 'aegyptus'], ['gallia', 'britannia'], ['graecia', 'dacia'],
];

// By 264 BC Italy south of the Po was Roman: the Expansion opens with it held, and its wars are fought beyond
export const ITALY = ['etruria', 'samnium', 'magna'];
export function grantHistory(s, year) { const W = worldState(s); for (const R of REGIONS) if (R.date <= year && !W.owned.includes(R.id)) { W.owned.push(R.id); (W.given = W.given || []).push(R.id); } s.stats.provinces = Math.max(s.stats.provinces || 0, conquests(W)); return W; } // the lands Rome held by that year
export function grantItaly(s) { const W = worldState(s); for (const id of ITALY) if (!W.owned.includes(id)) W.owned.push(id); return W; }
export const conquests = W => W.owned.filter(id => id !== 'latium' && !ITALY.includes(id)).length; // the provinces won beyond Italy
// The Expansion's calendar follows its wars: the year of the latest province won, as history dated it
export function conquestYear(s) { const W = s.world; if (!W) return null; let y = null; for (const id of W.owned) { if (id === 'latium' || ITALY.includes(id)) continue; const R = regionById(id); if (R && (y === null || R.date > y)) y = R.date; } return y; }

export const LEGION_COST = { gold: 40, food: 40 };
export function legionCost(s) { const m = (s.flags && s.flags.keep && s.flags.keep.marius ? 0.75 : 1) * (s.senate && s.senate.passed.includes('iulia') ? 0.85 : 1); return { gold: Math.round(LEGION_COST.gold * m), food: Math.round(LEGION_COST.food * m) }; } // Marius's head-count legions
export const LEGION_MEN = 8; // citizens enlisted per legion
export const CAMPAIGN_TIME = 30; // seconds of game time

export function regionById(id) { return REGIONS.find(r => r.id === id); }
export function neighbours(id) { return ADJ.filter(e => e.includes(id)).map(e => (e[0] === id ? e[1] : e[0])); }

export function worldState(s) {
  if (!s.world) { s.world = { owned: ['latium'], legions: 0, campaign: null, lost: 0, won: 0 }; if (s.age >= 3) for (const id of ITALY) s.world.owned.push(id); }
  return s.world;
}
const count = (s, k) => s.b.reduce((n, b) => n + (b.k === k), 0);
export function legionCap(s) { return 2 * count(s, 'barracks'); }
export function hasPort(s) { return count(s, 'port') > 0; }

export function canRecruit(s) {
  const W = worldState(s);
  if (!count(s, 'barracks')) return { ok: false, why: 'needBarracks' };
  if (W.legions + (W.campaign ? W.campaign.k : 0) >= legionCap(s)) return { ok: false, why: 'legionCap' };
  const lc = legionCost(s); for (const r in lc) if ((s.res[r] || 0) < lc[r]) return { ok: false, why: 'cost' };
  if (s.pop < LEGION_MEN + 10) return { ok: false, why: 'fewMen' };
  return { ok: true };
}
export function recruit(s) {
  const c = canRecruit(s); if (!c.ok) return c;
  const lc = legionCost(s); for (const r in lc) s.res[r] -= lc[r];
  s.pop -= LEGION_MEN;
  worldState(s).legions++;
  return { ok: true };
}

export function canAttack(s, id) {
  const W = worldState(s), R = regionById(id);
  if (!R || W.owned.includes(id)) return { ok: false, why: 'owned' };
  if (W.campaign) return { ok: false, why: 'busy' };
  if (R.minAge && s.age < R.minAge) return { ok: false, why: R.id === 'dacia' ? 'notYetDacia' : 'notYet' }; // Britain waits for Claudius, Dacia for Trajan
  if (!neighbours(id).some(n => W.owned.includes(n))) return { ok: false, why: 'notAdjacent' };
  if (R.sea && !hasPort(s)) return { ok: false, why: 'needPort' };
  if (W.legions < 1) return { ok: false, why: 'noLegions' };
  return { ok: true };
}
export function odds(s, id, k) {
  const R = regionById(id); const power = 2.5 * k + (worldState(s).won * 0.25); // (two legions against four defenders: better than even)
  const tr = traitOf(s);
  const resolve = s.flags && s.flags.keep && s.flags.keep.resolve ? 0.08 : 0; const sign = s.flags && s.flags.keep && s.flags.keep.chiRho ? 0.05 : 0; // the legions fight under the sign (312) // after Cannae: no ransom, no peace
  return Math.max(0.1, Math.min(0.95, power / (power + R.str) + ((tr && tr.odds) || 0) + resolve + sign));
}
export function attack(s, id, k) {
  const c = canAttack(s, id); if (!c.ok) return c;
  const W = worldState(s);
  k = Math.max(1, Math.min(k, W.legions));
  W.legions -= k;
  W.campaign = { id, k, t0: s.t, t1: s.t + CAMPAIGN_TIME, p: odds(s, id, k) };
  s.flags = s.flags || {}; s.flags.march = { from: s.t, k, to: id }; // for the eye: the legions march out of the city
  return { ok: true };
}

// Resolves a finished campaign; returns the result once, for the UI.
export function stepWorld(s) {
  const W = s.world; if (!W) return null;
  if (s.age >= 3 && s.stats) { const n = conquests(W); if (n > (s.stats.provinces || 0)) s.stats.provinces = n; } // lands held count, however they were won
  if (W.campaign && W.owned.includes(W.campaign.id)) { W.legions += W.campaign.k; W.campaign = null; if (s.flags) s.flags.march = null; return null; } // the land was won in the telling while the legions marched (the Dacian Wars card): they come home
  if (!W.campaign || s.t < W.campaign.t1) return null;
  const c = W.campaign; W.campaign = null;
  s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
  const won = s.rng / 4294967296 < c.p;
  if (won) { W.owned.push(c.id); W.legions += c.k; W.won++; s.stats.provinces = Math.max(s.stats.provinces || 0, conquests(W)); } // an old save's Italian conquests are not taken back
  else { const lost = Math.ceil(c.k / 2); W.legions += c.k - lost; W.lost += lost; }
  (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key: 'campaign', args: { id: c.id, won } });
  W.result = { id: c.id, won, k: c.k };
  W.flash = { id: c.id, won, at: s.t }; // for the map: the moment the news arrives
  if (won) { s.flags = s.flags || {}; s.flags.triumph = { from: s.t, by: c.id }; }
  return W.result;
}

// Tribute and trade from the provinces. Overseas provinces need a port for their goods to reach Rome.
export function worldIncome(s) {
  const out = { food: 0, wood: 0, stone: 0, gold: 0 };
  const W = s.world; if (!W) return out;
  const port = hasPort(s);
  const army = W.legions + (W.campaign ? W.campaign.k : 0); // upkeep of the legions
  const lim = (s.flags && s.flags.keep && s.flags.keep.limes ? 0.67 : 1) * (s.flags && s.flags.keep && s.flags.keep.rhenus ? 0.75 : 1); // (and the Rhine held after Varus, AD 9) // Hadrian's frontier, held instead of widened (117)
  out.gold -= 0.25 * army * lim; out.food -= 0.3 * army * lim;
  for (const id of W.owned) {
    const R = regionById(id); if (!R) continue;
    if (R.sea && !port) continue;
    const gab = s.flags && s.flags.keep && s.flags.keep.gabinia ? 1.15 : 1; // the seas cleared of pirates (Lex Gabinia)
    const given = W.given && W.given.includes(id) ? 0 : 1; // lands history handed over in 27 BC pay into the emperor's own fiscus, not the city's treasury: the Empire's wealth must still be built at home
    const wall = id === 'britannia' && s.flags && s.flags.keep && s.flags.keep.vallum ? 1.5 : 1; // Hadrian's Wall (122) keeps the north quiet
    const ital = (id === 'britannia' && s.flags && s.flags.keep && s.flags.keep.antonina ? 1.25 : 1) * (id === 'dacia' && s.flags && s.flags.keep && s.flags.keep.italica ? 1.5 : 1); // (and the Antonine Wall, 142, farms the Lowlands) // and the two Italian legions (II and III Italica, 165) guard Dacia's gold mines
    for (const r in R.yield) out[r] += R.yield[r] * gab * given * wall * ital;
  }
  return out;
}
