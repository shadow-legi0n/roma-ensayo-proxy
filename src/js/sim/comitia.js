// The Comitia: under the Republic the people elect the year's consul. Two candidates stand, each a real Roman
// of his own time with a trait that helps one thing and costs another; the city's choice rules until the next
// election. Pure and DOM-free: the trait joins the kings' and emperors' traits in empire.js (traitOf).

export const ELECTION_EVERY = 200; // seconds between elections
export const FIRST_ELECTION = 50;  // after the Republic is proclaimed, or a Republic city is opened

export const CONSULS = [
  { n: 'P. Valerius Publicola', y: -509, trait: 'c_people', epi: { en: 'the friend of the people, who lowered the fasces before the assembly', es: 'el amigo del pueblo, que inclinó las fasces ante la asamblea' } },
  { n: 'L. Quinctius Cincinnatus', y: -458, trait: 'c_plough', epi: { en: 'called from his plough to save Rome, and back to it in sixteen days', es: 'llamado desde su arado para salvar Roma, y de vuelta a él en dieciséis días' } },
  { n: 'M. Furius Camillus', y: -396, trait: 'c_camillus', epi: { en: 'the taker of Veii, proud enough to be exiled for it', es: 'el conquistador de Veyes, tan orgulloso que fue desterrado' } },
  { n: 'Ap. Claudius Caecus', y: -312, trait: 'c_censor', epi: { en: 'the blind censor of the Via Appia and the Aqua Appia, high-handed with the Senate', es: 'el censor ciego de la Vía Apia y el Aqua Appia, altivo con el Senado' } },
  { n: 'M\'. Curius Dentatus', y: -290, trait: 'c_turnips', epi: { en: 'who refused Samnite gold over a dish of turnips', es: 'que rechazó el oro samnita ante un plato de nabos' } },
  { n: 'C. Duilius', y: -260, trait: 'c_fleet', epi: { en: 'who built Rome a fleet and won her first sea battle at Mylae', es: 'que dio a Roma una flota y su primera victoria naval en Milas' } },
  { n: 'Q. Fabius Maximus', y: -233, trait: 'c_delayer', epi: { en: 'Cunctator, the Delayer, who wore Hannibal down by refusing battle', es: 'Cunctator, el que retrasa, que desgastó a Aníbal rehusando la batalla' } },
  { n: 'C. Flaminius', y: -223, trait: 'c_flaminius', epi: { en: 'the people\'s man, builder of the Via Flaminia and the Circus Flaminius', es: 'el hombre del pueblo, constructor de la Vía Flaminia y el Circo Flaminio' } },
  { n: 'P. Cornelius Scipio', y: -205, trait: 'c_scipio', epi: { en: 'who carried the war to Africa and beat Hannibal at Zama', es: 'que llevó la guerra a África y venció a Aníbal en Zama' } },
  { n: 'M. Porcius Cato', y: -195, trait: 'c_cato', epi: { en: 'the stern censor, scourge of luxury', es: 'el severo censor, azote del lujo' } },
  { n: 'C. Marius', y: -107, trait: 'c_marius', epi: { en: 'who opened the legions to the landless poor', es: 'que abrió las legiones a los pobres sin tierra' } },
  { n: 'L. Cornelius Sulla', y: -88, trait: 'c_sulla', epi: { en: 'who marched on Rome and posted the proscriptions', es: 'que marchó sobre Roma y publicó las proscripciones' } },
  { n: 'Cn. Pompeius Magnus', y: -70, trait: 'c_pompey', epi: { en: 'who swept the pirates from the sea in three months', es: 'que barrió a los piratas del mar en tres meses' } },
  { n: 'M. Tullius Cicero', y: -63, trait: 'c_cicero', epi: { en: 'the orator who unmasked Catiline', es: 'el orador que desenmascaró a Catilina' } },
  { n: 'C. Iulius Caesar', y: -59, trait: 'c_caesar', epi: { en: 'the general whose year in office the wits called "of Julius and Caesar"', es: 'el general cuyo año en el cargo los ingeniosos llamaron "de Julio y César"' } },
];

// Each trait helps and costs: rate multipliers, happiness, building costs, campaign odds.
export const CONSUL_TRAITS = {
  c_people: { happy: 8, rate: { gold: 0.9 }, senate: -5, name: { en: 'Friend of the people', es: 'Amigo del pueblo' }, desc: { en: '+8 happiness, −10% gold, −5 Senate support.', es: '+8 felicidad, −10% oro, −5 de apoyo en el Senado.' } },
  c_plough: { rate: { food: 1.15, gold: 0.92 }, name: { en: 'Farmer', es: 'Labrador' }, desc: { en: '+15% food, −8% gold.', es: '+15% comida, −8% oro.' } },
  c_camillus: { odds: 0.15, rate: { stone: 1.1 }, happy: -4, name: { en: 'Proud general', es: 'General orgulloso' }, desc: { en: '+15% campaign odds, +10% stone, −4 happiness.', es: '+15% en campaña, +10% piedra, −4 felicidad.' } },
  c_censor: { cost: 0.8, happy: -4, senate: -5, name: { en: 'Builder censor', es: 'Censor constructor' }, desc: { en: 'Buildings cost 20% less, −4 happiness, −5 Senate support (he packed it with freedmen\'s sons).', es: 'Los edificios cuestan un 20% menos, −4 felicidad, −5 de apoyo en el Senado (lo llenó de hijos de libertos).' } },
  c_turnips: { rate: { gold: 1.2 }, happy: -3, name: { en: 'Incorruptible', es: 'Incorruptible' }, desc: { en: '+20% gold, −3 happiness.', es: '+20% oro, −3 felicidad.' } },
  c_fleet: { rate: { gold: 1.15, wood: 0.88 }, name: { en: 'Admiral', es: 'Almirante' }, desc: { en: '+15% gold from the sea, −12% wood for the ships.', es: '+15% oro del mar, −12% madera para las naves.' } },
  c_delayer: { happy: 3, odds: -0.1, rate: { food: 1.05 }, name: { en: 'The Delayer', es: 'El que retrasa' }, desc: { en: '+3 happiness, +5% food, −10% campaign odds.', es: '+3 felicidad, +5% comida, −10% en campaña.' } },
  c_flaminius: { happy: 6, rate: { stone: 0.9 }, senate: -10, name: { en: 'Popular', es: 'Popular' }, desc: { en: '+6 happiness, −10% stone, −10 Senate support (he defied it).', es: '+6 felicidad, −10% piedra, −10 de apoyo en el Senado (lo desafió).' } },
  c_scipio: { odds: 0.2, rate: { gold: 0.9 }, name: { en: 'Conqueror', es: 'Conquistador' }, desc: { en: '+20% campaign odds, −10% gold.', es: '+20% en campaña, −10% oro.' } },
  c_cato: { rate: { gold: 1.15 }, happy: -6, senate: 8, name: { en: 'Stern', es: 'Severo' }, desc: { en: '+15% gold, −6 happiness, +8 Senate support.', es: '+15% oro, −6 felicidad, +8 de apoyo en el Senado.' } },
  c_marius: { odds: 0.15, happy: 2, rate: { gold: 0.9 }, name: { en: 'Reformer', es: 'Reformador' }, desc: { en: '+15% campaign odds, +2 happiness, −10% gold.', es: '+15% en campaña, +2 felicidad, −10% oro.' } },
  c_sulla: { rate: { gold: 1.1, stone: 1.15 }, happy: -8, senate: 12, name: { en: 'Dictator', es: 'Dictador' }, desc: { en: '+10% gold, +15% stone, −8 happiness, +12 Senate support (he restored its power).', es: '+10% oro, +15% piedra, −8 felicidad, +12 de apoyo en el Senado (le devolvió el poder).' } },
  c_pompey: { rate: { gold: 1.15 }, odds: 0.1, happy: -2, name: { en: 'The Great', es: 'El Grande' }, desc: { en: '+15% gold, +10% campaign odds, −2 happiness.', es: '+15% oro, +10% en campaña, −2 felicidad.' } },
  c_cicero: { happy: 2, rate: { gold: 0.95 }, senate: 15, name: { en: 'Orator', es: 'Orador' }, desc: { en: '+15 Senate support, +2 happiness, −5% gold.', es: '+15 de apoyo en el Senado, +2 felicidad, −5% oro.' } },
  c_caesar: { odds: 0.2, happy: 4, rate: { gold: 0.85 }, senate: -10, name: { en: 'Ambitious', es: 'Ambicioso' }, desc: { en: '+20% campaign odds, +4 happiness, −15% gold, −10 Senate support.', es: '+20% en campaña, +4 felicidad, −15% oro, −10 de apoyo en el Senado.' } },
};

export function comitiaState(s) {
  if (!s.comitia) s.comitia = { next: s.t + FIRST_ELECTION, cand: null, consul: null, at: -1e9, held: 0 };
  return s.comitia;
}

// The two candidates nearest the current year (not the sitting consul).
export function candidatesFor(s) {
  const cur = s.comitia && s.comitia.consul;
  let pool = CONSULS.map((c, i) => ({ i, d: Math.abs(c.y - s.year), y: c.y })).filter(c => c.i !== cur);
  const past = pool.filter(c => c.y <= s.year + 3); // no Scipio 'who beat Hannibal at Zama' standing in 222 BC: a man stands once his deeds are done
  if (past.length >= 2) pool = past;
  pool.sort((a, b) => a.d - b.d || a.i - b.i);
  const near = pool.filter(c => c.d <= 60);
  const pick = (near.length >= 2 ? near : pool).slice(0, 3);
  // of the nearest three, alternate which two stand, so successive elections differ
  const k = (s.comitia ? s.comitia.held : 0) % 3;
  const two = pick.length >= 3 ? [pick[[0, 0, 1][k]], pick[[1, 2, 2][k]]] : pick.slice(0, 2);
  return two.map(c => c.i);
}

export function republican(s) { return (s.age === 2 || s.age === 3) && s.b.some(b => b.k === 'forum'); }

export const LUSTRUM_EVERY = 300; // the censors close the census every five years: in play, every five minutes
export function stepComitia(s) {
  if (!republican(s) || (s.flags && s.flags.noEvents)) return;
  const C = comitiaState(s);
  if (C.lustrum === undefined) C.lustrum = s.t + 120;
  if (s.t >= C.lustrum) { C.lustrum = s.t + LUSTRUM_EVERY; s.flags.lustrum = { from: s.t }; } // the suovetaurilia: a boar, a ram and a bull led round the city
  if (C.cand || s.t < C.next || (s.senate && s.senate.motion) || (s.ev && s.ev.pending)) return;
  C.cand = candidatesFor(s);
}

// The city casts its vote; the chosen candidate takes office until the next election.
export function elect(s, which) {
  const C = comitiaState(s);
  if (!C.cand) return null;
  const i = C.cand[which ? 1 : 0]; if (i === undefined) return null;
  C.consul = i; C.cand = null; C.at = s.t; C.held++; C.next = s.t + ELECTION_EVERY;
  (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key: 'consul', args: { n: CONSULS[i].n } });
  return CONSULS[i];
}

export function consulOf(s) {
  if (!(s.age === 2 || s.age === 3) || !s.comitia || s.comitia.consul == null) return null;
  return CONSULS[s.comitia.consul] || null;
}
export function consulTrait(s) { const c = consulOf(s); return c ? CONSUL_TRAITS[c.trait] : null; }
