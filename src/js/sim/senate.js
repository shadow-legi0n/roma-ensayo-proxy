// The Senate: motions drawn from real Roman laws. Each passed decree changes the economy for good.
// Support depends on the city's mood and on persuasion (gold). The vote itself is a roll of 60 senators.
import { mulberry32 } from './util.js';
import { consulTrait } from './comitia.js';

export const DECREES = [
  { id: 'provocatio', y: -509, date: { en: '509 BC', es: '509 a. C.' }, support: 60,
    title: { en: 'Valerius\'s Law of Appeal', es: 'Ley Valeria de apelación' },
    text: { en: 'Publicola proposes that no magistrate may scourge or execute a citizen who appeals to the people. The fasces are lowered before the assembly.',
            es: 'Publícola propone que ningún magistrado pueda azotar ni ejecutar a un ciudadano que apele al pueblo. Las fasces se inclinan ante la asamblea.' },
    fx: { happy: 5, rate: { stone: 0.92 } }, cost: {} },
  { id: 'canuleia', y: -445, date: { en: '445 BC', es: '445 a. C.' }, support: 44,
    title: { en: 'Lex Canuleia', es: 'Ley Canuleya' },
    text: { en: 'The tribune Canuleius would let patricians and plebeians marry. The old families cry that the bloodlines will be mixed and the auspices defiled.',
            es: 'El tribuno Canuleyo quiere permitir el matrimonio entre patricios y plebeyos. Las viejas familias claman que se mezclará la sangre y se mancharán los auspicios.' },
    fx: { happy: 7, rate: { gold: 0.95 } }, cost: { gold: 20 } },
  { id: 'poetelia', y: -326, date: { en: '326 BC', es: '326 a. C.' }, support: 47,
    title: { en: 'Lex Poetelia Papiria', es: 'Ley Petelia Papiria' },
    text: { en: 'Abolish nexum: no citizen may be bound in chains for debt. Debtors go free; lenders lose their surest pledge.',
            es: 'Abolir el nexum: ningún ciudadano podrá ser encadenado por deudas. Los deudores quedan libres; los prestamistas pierden su prenda más segura.' },
    fx: { happy: 8, rate: { gold: 0.9 } }, cost: {} },
  { id: 'ogulnia', y: -300, date: { en: '300 BC', es: '300 a. C.' }, support: 52,
    title: { en: 'Lex Ogulnia', es: 'Ley Ogulnia' },
    text: { en: 'Open the colleges of pontiffs and augurs to plebeians. More voices read the will of the gods.',
            es: 'Abrir los colegios de pontífices y augures a los plebeyos. Más voces leen la voluntad de los dioses.' },
    fx: { happy: 4, omen: 0.1 }, cost: { gold: 30 } },
  { id: 'tables', y: -451, date: { en: '451–450 BC', es: '451–450 a. C.' }, support: 62,
    title: { en: 'The Twelve Tables', es: 'Las Doce Tablas' },
    text: { en: 'Write the law down on bronze tablets in the Forum, so patrician judges cannot twist it against the plebs.',
            es: 'Escribir la ley en tablas de bronce en el Foro, para que los jueces patricios no la retuerzan contra la plebe.' },
    fx: { happy: 6, rate: { gold: 1.1 } }, cost: { stone: 40 } },
  { id: 'licinian', y: -367, date: { en: '367 BC', es: '367 a. C.' }, support: 48,
    title: { en: 'Licinian-Sextian Laws', es: 'Leyes Licinias-Sextias' },
    text: { en: 'One consul may be a plebeian, and no man may hold more than 500 iugera of public land.',
            es: 'Uno de los cónsules podrá ser plebeyo, y nadie poseerá más de 500 yugadas de tierra pública.' },
    fx: { happy: 10, rate: { gold: 0.9 } }, cost: {} },
  { id: 'appia', y: -312, date: { en: '312 BC', es: '312 a. C.' }, support: 55,
    title: { en: 'Fund the Aqua Appia', es: 'Financiar el Aqua Appia' },
    text: { en: 'The censor Appius Claudius asks for the treasury to bring water 16 km to the city. Aqueducts will cost half.',
            es: 'El censor Apio Claudio pide al tesoro traer agua 16 km hasta la ciudad. Los acueductos costarán la mitad.' },
    fx: { cheaper: { aqueduct: 0.5 }, happy: 3 }, cost: { gold: 40 } },
  { id: 'hortensia', y: -287, date: { en: '287 BC', es: '287 a. C.' }, support: 42,
    title: { en: 'Lex Hortensia', es: 'Ley Hortensia' },
    text: { en: 'Resolutions of the plebeian assembly bind all citizens, patricians included. The plebs rejoice; the old families grumble.',
            es: 'Las resoluciones de la asamblea de la plebe obligan a todos, patricios incluidos. La plebe se alegra; las viejas familias protestan.' },
    fx: { happy: 12, rate: { gold: 0.85 } }, cost: {} },
  { id: 'claudia', y: -218, date: { en: '218 BC', es: '218 a. C.' }, support: 50,
    title: { en: 'Lex Claudia', es: 'Ley Claudia' },
    text: { en: 'Senators may not own large sea-going ships. Trade passes to the equites, and the markets flourish.',
            es: 'Los senadores no podrán poseer grandes naves. El comercio pasa a los caballeros y los mercados prosperan.' },
    fx: { rate: { gold: 1.2 }, happy: -3 }, cost: {} },
  { id: 'frumentaria', y: -123, date: { en: '123 BC', es: '123 a. C.' }, support: 45,
    title: { en: 'Grain Law of Gaius Gracchus', es: 'Ley frumentaria de Cayo Graco' },
    text: { en: 'The state will sell grain to every citizen below the market price. The people love it; the granaries feel it.',
            es: 'El Estado venderá grano a cada ciudadano por debajo del precio de mercado. El pueblo lo adora; los graneros lo notan.' },
    fx: { happy: 14, rate: { food: 0.9 } }, cost: { gold: 30 } },
  { id: 'oppia', y: -215, date: { en: '215 BC', es: '215 a. C.' }, support: 56,
    title: { en: 'Lex Oppia', es: 'Ley Opia' },
    text: { en: 'After Cannae, no woman may own more than half an ounce of gold or wear dyed robes; the gold goes to the war. The treasury fills; the matrons of Rome do not forgive it.',
            es: 'Tras Cannas, ninguna mujer podrá poseer más de media onza de oro ni vestir ropas teñidas; el oro va a la guerra. El erario se llena; las matronas de Roma no lo perdonan.' },
    fx: { rate: { gold: 1.15 }, happy: -5 }, cost: {} },
  { id: 'calpurnia', y: -149, date: { en: '149 BC', es: '149 a. C.' }, support: 48,
    title: { en: 'Lex Calpurnia', es: 'Ley Calpurnia' },
    text: { en: 'A standing court will try governors who plunder their provinces. Justice pleases the people; the governors send home less.',
            es: 'Un tribunal permanente juzgará a los gobernadores que saqueen sus provincias. La justicia agrada al pueblo; los gobernadores envían menos.' },
    fx: { happy: 6, rate: { gold: 0.92 } }, cost: {} },
  { id: 'sempronia', y: -133, date: { en: '133 BC', es: '133 a. C.' }, support: 38,
    title: { en: 'Land Law of Tiberius Gracchus', es: 'Ley agraria de Tiberio Graco' },
    text: { en: 'Public land held by the rich beyond 500 iugera is shared among poor citizens. The farms bloom and the people rejoice; the senators who held that land will hate it.',
            es: 'La tierra pública que los ricos tienen por encima de 500 yugadas se reparte entre ciudadanos pobres. Los campos florecen y el pueblo se alegra; los senadores que la tenían lo odiarán.' },
    fx: { happy: 10, rate: { food: 1.12 } }, cost: { gold: 40 } },
  { id: 'iulia', y: -90, date: { en: '90 BC', es: '90 a. C.' }, support: 44,
    title: { en: 'Lex Julia: citizens of Italy', es: 'Ley Julia: ciudadanos de Italia' },
    text: { en: 'Roman citizenship for every Italian ally that laid down its arms in the Social War. The legions fill more cheaply; old citizens grumble at sharing their vote.',
            es: 'Ciudadanía romana para cada aliado itálico que depuso las armas en la guerra social. Las legiones se llenan con menos coste; los viejos ciudadanos refunfuñan por compartir su voto.' },
    fx: { legion: 0.85, happy: -3 }, cost: {} },
  { id: 'roads', y: -312, date: { en: '312 BC onward', es: 'desde el 312 a. C.' }, support: 58,
    title: { en: 'Public Roads Act', es: 'Ley de calzadas públicas' },
    text: { en: 'Censors contract paved roads at public expense, like the Via Appia. Roads and walls cost half.',
            es: 'Los censores contratan calzadas pavimentadas a costa pública, como la Vía Apia. Calzadas y murallas cuestan la mitad.' },
    fx: { cheaper: { road: 0.5, wall: 0.5 } }, cost: { gold: 25 } },
  // the Senate under the emperors: decrees (senatus consulta) the princeps lets it pass, each in its own reign (minAge: never before the Empire)
  { id: 'aquarum', y: -11, minAge: 4, early: 10, late: 20, date: { en: '11 BC', es: '11 a. C.' }, support: 62,
    title: { en: 'Senate Decree on the Aqueducts', es: 'Decreto del Senado sobre los acueductos' },
    text: { en: 'Augustus gives the care of the water to a board of senators, the curatores aquarum, with a gang of slaves to keep the channels clean. New aqueducts cost less.',
            es: 'Augusto confía el cuidado del agua a una junta de senadores, los curatores aquarum, con una cuadrilla de esclavos para limpiar los canales. Los nuevos acueductos cuestan menos.' },
    fx: { cheaper: { aqueduct: 0.7 } }, cost: { gold: 40 } },
  { id: 'militare', y: 6, minAge: 4, early: 10, late: 8, date: { en: 'AD 6', es: '6 d. C.' }, support: 40,
    title: { en: 'The Military Treasury', es: 'El erario militar' },
    text: { en: "Augustus founds a treasury to pay the veterans' bounties, fed by a tax of one in twenty on inheritances. The legions cost less to keep; the rich grumble at their heirs' loss.",
            es: 'Augusto funda un tesoro para pagar las primas de los veteranos, nutrido por un impuesto de uno de cada veinte sobre las herencias. Las legiones cuestan menos; los ricos refunfuñan por lo que pierden sus herederos.' },
    fx: { legion: 0.8, happy: -3 }, cost: {} },
  { id: 'imperio', y: 69, minAge: 4, early: -1, late: 9, date: { en: 'AD 69–70', es: '69–70 d. C.' }, support: 66,
    title: { en: "Law on Vespasian's Powers", es: 'Ley sobre los poderes de Vespasiano' },
    text: { en: 'After the year of four emperors, the Senate grants Vespasian in one law every power Augustus held. A bronze tablet of it still survives on the Capitol. Order returns; taxes are paid.',
            es: 'Tras el año de los cuatro emperadores, el Senado concede a Vespasiano en una sola ley todos los poderes que tuvo Augusto. Una tabla de bronce de ella aún se conserva en el Capitolio. Vuelve el orden; se pagan los impuestos.' },
    fx: { rate: { gold: 1.06 }, happy: 2 }, cost: {} },
  { id: 'optimus', y: 114, minAge: 5, early: 10, late: 3, date: { en: 'AD 114', es: '114 d. C.' }, support: 70,
    title: { en: 'Optimus: the Best of Princes', es: 'Optimus: el mejor de los príncipes' },
    text: { en: 'The Senate gives Trajan the title Optimus, the best, a name until then reserved for Jupiter. Later senates will wish each new emperor "luckier than Augustus, better than Trajan".',
            es: 'El Senado da a Trajano el título de Optimus, el mejor, un nombre hasta entonces reservado a Júpiter. Los senados posteriores desearán a cada nuevo emperador «más suerte que Augusto, más bondad que Trajano».' },
    fx: { happy: 4 }, cost: { gold: 60 } },
  { id: 'edictum', y: 131, minAge: 5, early: 10, late: 7, date: { en: 'c. AD 131', es: 'h. 131 d. C.' }, support: 55,
    title: { en: 'The Perpetual Edict', es: 'El Edicto perpetuo' },
    text: { en: "At Hadrian's order the jurist Salvius Julianus fixes the praetors' edict for ever, and the Senate confirms it. Merchants know the law before they sign; trade grows.",
            es: 'Por orden de Adriano, el jurista Salvio Juliano fija para siempre el edicto de los pretores, y el Senado lo confirma. Los mercaderes conocen la ley antes de firmar; el comercio crece.' },
    fx: { rate: { gold: 1.05 } }, cost: { gold: 40 } },
  { id: 'divus', y: 138, minAge: 5, early: -1, late: 5, date: { en: 'AD 138', es: '138 d. C.' }, support: 38,
    title: { en: 'Deify Hadrian?', es: '¿Divinizar a Adriano?' },
    text: { en: 'The senators hated Hadrian, who put some of them to death, and would curse his memory. His heir Antoninus pleads for him to be made a god, and wins: the grateful Senate calls Antoninus "Pius".',
            es: 'Los senadores odiaban a Adriano, que mandó matar a algunos de ellos, y querían maldecir su memoria. Su heredero Antonino ruega que lo hagan dios, y lo consigue: el Senado, agradecido, llama a Antonino «Pío».' },
    fx: { omen: 1, happy: 2 }, cost: { stone: 100 } },
  { id: 'faustina', y: 141, minAge: 5, early: -1, late: 10, date: { en: 'AD 141', es: '141 d. C.' }, support: 60,
    title: { en: 'The Girls of Faustina', es: 'Las niñas de Faustina' },
    text: { en: 'When the empress Faustina dies, Antoninus founds in her memory a fund to feed poor girls, the Puellae Faustinianae, and the Senate raises her a temple in the Forum.',
            es: 'Al morir la emperatriz Faustina, Antonino funda en su memoria un fondo para alimentar a niñas pobres, las Puellae Faustinianae, y el Senado le alza un templo en el Foro.' },
    fx: { rate: { food: 1.04 }, happy: 3 }, cost: { gold: 100 } },
  // the Legacy: the late empire's measures (the 'lasting' ones outlived the emperor who made them: the pork dole ran for centuries)
  { id: 'porcus', y: 274, minAge: 6, early: 0, late: 25, lasting: true, date: { en: 'AD 274', es: '274 d. C.' }, support: 62,
    title: { en: 'Pork and Oil for the People', es: 'Cerdo y aceite para el pueblo' },
    text: { en: 'Since Aurelian came back from his triumph over Zenobia (274), the dole gives the people of Rome baked bread, free pork and olive oil. Shall the city go on paying for it?',
            es: 'Desde que Aureliano volvió de su triunfo sobre Zenobia (274), el reparto da al pueblo de Roma pan cocido, cerdo y aceite gratis. ¿Seguirá la ciudad pagándolo?' },
    fx: { happy: 5 }, cost: { gold: 160 } },
  { id: 'pretia', y: 301, minAge: 6, early: 0, late: 11, lasting: true, date: { en: 'AD 301', es: '301 d. C.' }, support: 45,
    title: { en: 'The Edict on Maximum Prices', es: 'El edicto de precios máximos' },
    text: { en: 'Diocletian fixes the highest price of a thousand goods, from a pound of pork to a day of a mason\'s work, on pain of death. Shall Rome enforce it? Elsewhere the goods vanished from the markets, and within a few years the edict was a dead letter.',
            es: 'Diocleciano fija el precio máximo de mil mercancías, de una libra de cerdo al jornal de un albañil, so pena de muerte. ¿Lo hará cumplir Roma? En otras partes las mercancías desaparecieron de los mercados, y en pocos años el edicto fue papel mojado.' },
    fx: { cheaper: { insula: 0.85, domus: 0.85 }, rate: { gold: 0.95 } }, cost: { gold: 40 } },
  { id: 'codex', y: 438, minAge: 6, early: 0, late: 17, date: { en: 'AD 438', es: '438 d. C.' }, support: 70,
    title: { en: 'The Theodosian Code', es: 'El Código Teodosiano' },
    text: { en: 'The laws of the emperors since Constantine, gathered in sixteen books, are read out to the Senate, which acclaims them forty-three times: "This we pray, this we ask!"',
            es: 'Las leyes de los emperadores desde Constantino, reunidas en dieciséis libros, se leen ante el Senado, que las aclama cuarenta y tres veces: «¡Esto pedimos, esto rogamos!».' },
    fx: { happy: 3, rate: { gold: 1.03 } }, cost: { gold: 80 } },
];

export function decreeById(id) { return DECREES.find(d => d.id === id); }

export function senateState(s) {
  if (!s.senate) s.senate = { next: s.t + 40, motion: null, passed: [], failed: [], persuade: 0 };
  return s.senate;
}

export function hasCuria(s) { return s.b.some(b => b.k === 'curia'); }

// the laws the Senate may still debate (none once the Republic's moment has passed: the senators then stay home)
export function openDecrees(s) {
  const S = senateState(s), aq = s.b.filter(b => b.k === 'aqueduct').length;
  return DECREES.filter(d => !S.passed.includes(d.id) && S.failed.filter(f => f === d.id).length < 2
    && !(d.id === 'appia' && aq >= 12) // no vote to fund an aqueduct that already stands
    && !(d.minAge && (s.age < d.minAge || s.year < d.y - (d.early ?? 40))) // the emperors' decrees wait for the emperors, each for its own reign
    && !(s.year > (d.id === 'roads' ? -27 : d.y + (d.late ?? 60)))); // and a law whose moment passed two generations ago is not raised again (no Lex Oppia in 125 BC); the roads law lasts the Republic; an emperor's decree lapses with its reign
}
export function stepSenate(s) {
  if (!hasCuria(s)) return;
  const S = senateState(s);
  if (S.motion && decreeById(S.motion) && decreeById(S.motion).minAge && !openDecrees(s).some(d => d.id === S.motion)) { S.motion = null; S.next = s.t + 20; } // an emperor's decree still waiting when his reign ends is dropped (no Optimus for Trajan in 118)
  if (S.motion || s.t < S.next) return;
  const open = openDecrees(s);
  if (!open.length) return;
  // laws come in their own time (no grain law of the Gracchi in 450 BC); if none is due yet, the earliest waiting one
  const due = open.filter(d => s.year >= d.y - (d.early ?? 40)).sort((a, b) => (a.y > s.year) - (b.y > s.year) || (a.y > s.year ? a.y - b.y : b.y - a.y)); // laws whose year has come first, newest first; then the nearest still to come
  const pool = due.length ? due.slice(0, 2) : open.slice().sort((a, b) => a.y - b.y).slice(0, 1);
  S.motion = pool[Math.floor(((s.t * 7919) % 1000) / 1000 * pool.length)].id;
  S.persuade = 0;
}

export function supportOf(s) {
  const S = senateState(s), d = decreeById(S.motion);
  if (!d) return 0;
  const ct = s.age >= 2 && s.age < 4 ? consulTrait(s) : null; // the consul carries the Senate with him, or sets it against him
  return Math.max(5, Math.min(95, Math.round(d.support + (s.happy - 60) * 0.25 + S.persuade * 12 + ((ct && ct.senate) || 0))));
}

export function persuadeCost(s) { return 20 + 10 * senateState(s).persuade; }
export function persuade(s) {
  const S = senateState(s), c = persuadeCost(s);
  if (S.persuade >= 3 || s.res.gold < c) return false;
  s.res.gold -= c; S.persuade++;
  return true;
}

// Returns {passed, ayes, votes[]} and applies the result.
export function vote(s) {
  const S = senateState(s), d = decreeById(S.motion);
  if (!d) return null;
  for (const r in d.cost) if ((s.res[r] || 0) < d.cost[r]) return { error: 'cost' };
  const p = supportOf(s) / 100;
  const rnd = mulberry32((s.rng ^ Math.floor(s.t * 13)) >>> 0);
  s.rng = (s.rng * 1103515245 + 12345) >>> 0;
  const votes = Array.from({ length: 60 }, () => rnd() < p);
  const ayes = votes.filter(Boolean).length;
  const passed = ayes > 30;
  if (passed) {
    for (const r in d.cost) s.res[r] -= d.cost[r];
    S.passed.push(d.id);
    s.stats.decrees = S.passed.length;
  } else {
    S.failed.push(d.id);
    const h = (d.fx && d.fx.happy) || 0; // a law the people wanted, voted down: the plebs grumble in the streets for a while
    if (h >= 5) { const g = Math.round(h * 0.6); s.flags.happyMod = (s.flags.happyMod || 0) - g; S.grumble = g; } else S.grumble = 0;
  }
  (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key: 'decree', args: { id: d.id, passed } });
  S.motion = null; S.next = s.t + (s.age === 6 ? (passed ? 25 : 20) : (passed ? 80 : 45)); // a law that fails comes back soon, amended (in the Legacy, where a decade passes in seconds, the Senate rests less)
  return { passed, ayes, votes };
}
export function withdraw(s) { const S = senateState(s); if (S.motion) { S.failed.push(S.motion); S.motion = null; S.next = s.t + 70; } }

// Lasting effects, used by the economy.
export function decreeEffects(s) {
  const out = { happy: 0, rate: { food: 1, wood: 1, stone: 1, gold: 1 }, cheaper: {} };
  if (!s.senate) return out;
  for (const id of s.senate.passed) {
    const d = decreeById(id); if (!d) continue;
    out.happy += d.fx.happy || 0;
    for (const r in d.fx.rate || {}) out.rate[r] *= d.fx.rate[r];
    for (const k in d.fx.cheaper || {}) out.cheaper[k] = Math.min(out.cheaper[k] || 1, d.fx.cheaper[k]);
    out.omen = (out.omen || 0) + (d.fx.omen || 0);
    if (d.fx.legion) out.legion = (out.legion || 1) * d.fx.legion;
  }
  return out;
}
