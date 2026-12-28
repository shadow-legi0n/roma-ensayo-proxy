// Achievements: laurels for deeds, checked against the city. Pure and DOM-free.
const n = (s, k) => s.b.reduce((c, b) => c + (b.k === k), 0);
const seen = (s, id) => !!(s.ev && s.ev.seen && s.ev.seen[id]);

const won = (s, id) => !!(s.world && s.world.owned.includes(id) && !(s.world.given || []).includes(id)); // conquered, not handed over by the years that passed
export const ACHIEVEMENTS = [
  { id: 'founder', test: s => n(s, 'hut') >= 2, name: { en: 'Ab Urbe Condita', es: 'Ab Urbe Condita' }, desc: { en: 'Build your first hut on the Palatine.', es: 'Construye tu primera choza en el Palatino.' } },
  { id: 'swift', test: s => s.age >= 1 && s.stats.kingdomAt !== undefined && s.stats.kingdomAt <= 300 && !(s.flags && s.flags.readyMade), name: { en: 'Veni, Vidi', es: 'Veni, vidi' }, desc: { en: 'Proclaim the Kingdom within 5 minutes.', es: 'Proclama el Reino en menos de 5 minutos.' } },
  { id: 'vultures', test: s => (s.stats.goodOmens || 0) >= 1, name: { en: 'Twelve Vultures', es: 'Doce buitres' }, desc: { en: 'Receive a favourable auspice.', es: 'Recibe un auspicio favorable.' } },
  { id: 'sabines', test: s => seen(s, 'sabines'), name: { en: 'Peace with the Sabines', es: 'Paz con los sabinos' }, desc: { en: 'Resolve the Sabine war.', es: 'Resuelve la guerra sabina.' } },
  { id: 'quirites', test: s => !!(s.flags && s.flags.keep && s.flags.keep.tatius) && s.b.some(b => b.sab), name: { en: 'Quirites', es: 'Quirites' }, desc: { en: 'Share the throne with Titus Tatius, and the Sabines settle the Quirinal.', es: 'Comparte el trono con Tito Tacio, y los sabinos se asientan en el Quirinal.' } },
  { id: 'opima', test: s => !!(s.flags && s.flags.marks && s.flags.marks.feretrius) && s.t > 0 && seen(s, 'spolia'), name: { en: 'Spolia Opima', es: 'Spolia opima' }, desc: { en: 'Hang King Acron\'s armour on the oak of Jupiter Feretrius.', es: 'Cuelga la armadura del rey Acrón en el roble de Júpiter Feretrio.' } },
  { id: 'tiber', test: s => seen(s, 'flood'), name: { en: 'Pater Tiberinus', es: 'Padre Tíber' }, desc: { en: 'Weather a flood of the Tiber.', es: 'Resiste una crecida del Tíber.' } },
  { id: 'annus', test: s => (s.t || 0) >= 360, name: { en: 'Annus Primus', es: 'Annus primus' }, desc: { en: 'See your city through a full year of seasons.', es: 'Acompaña a tu ciudad durante un año entero de estaciones.' } },
  { id: 'robigus', test: s => seen(s, 'robigalia'), name: { en: 'Robigalia', es: 'Robigalia' }, desc: { en: 'Keep the rust from the spring wheat.', es: 'Protege de la roya el trigo de primavera.' } },
  { id: 'kingdom', test: s => s.age >= 1, name: { en: 'Rex', es: 'Rex' }, desc: { en: 'Reach the Kingdom.', es: 'Llega al Reino.' } },
  { id: 'moenia', test: s => !!(s.flags && s.flags.circuit), name: { en: 'Moenia', es: 'Moenia' }, desc: { en: 'Close a circuit of walls around your homes.', es: 'Cierra un recinto de murallas en torno a tus casas.' } },
  { id: 'triumphe', test: s => !!(s.flags && s.flags.triumph && s.flags.triumph.by !== 'legacy'), name: { en: 'Io Triumphe', es: 'Io triumphe' }, desc: { en: 'Win a war and lead a triumph to the Capitol.', es: 'Gana una guerra y lleva un triunfo al Capitolio.' } },
  { id: 'cocles', test: s => !!(s.flags && s.flags.bridgeCut), name: { en: 'Horatius at the Bridge', es: 'Horacio en el puente' }, desc: { en: 'Cut down the Pons Sublicius before Porsenna.', es: 'Derriba el Pons Sublicius ante Porsena.' } },
  { id: 'velabrum', test: s => n(s, 'cloaca') >= 1, name: { en: 'Cloaca Maxima', es: 'Cloaca Máxima' }, desc: { en: 'Drain the marsh of the Velabrum.', es: 'Drena la marisma del Velabro.' } },
  { id: 'mos', test: s => Object.keys((s.flags && s.flags.keep) || {}).length + (s.flags && s.flags.etruscanArts ? 1 : 0) >= 2, name: { en: 'Mos Maiorum', es: 'Mos maiorum' }, desc: { en: 'Keep two lasting choices: the ways of the ancestors.', es: 'Conserva dos decisiones duraderas: la costumbre de los antepasados.' } },
  { id: 'republic', test: s => s.age >= 2, name: { en: 'Res Publica', es: 'Res publica' }, desc: { en: 'Expel the kings: reach the Republic.', es: 'Expulsa a los reyes: llega a la República.' } },
  { id: 'aerarium', test: s => s.b.some(b => b.k === 'saturn'), name: { en: 'Aerarium', es: 'Erario' }, desc: { en: 'Raise the Temple of Saturn, the treasury of the Republic.', es: 'Alza el templo de Saturno, el tesoro de la República.' } },
  { id: 'comitia', test: s => !!(s.comitia && s.comitia.held >= 3), name: { en: 'Comitia Centuriata', es: 'Comicios centuriados' }, desc: { en: 'Elect three consuls.', es: 'Elige a tres cónsules.' } },
  { id: 'tribunes', test: s => !!(s.flags && s.flags.keep && s.flags.keep.tribunes), name: { en: 'Sacrosanct', es: 'Sacrosanto' }, desc: { en: 'Grant the plebs their tribunes.', es: 'Concede a la plebe sus tribunos.' } },
  { id: 'dictator', test: s => !!(s.flags && s.flags.triumph && s.flags.triumph.by === 'cincinnatus') || !!(s.ach && s.ach.dictator), name: { en: 'Back to the Plough', es: 'De vuelta al arado' }, desc: { en: 'Name Cincinnatus dictator.', es: 'Nombra dictador a Cincinato.' } },
  { id: 'senate', test: s => (s.stats.decrees || 0) >= 3, name: { en: 'Senatus Consultum', es: 'Senatus consultum' }, desc: { en: 'Pass three decrees in the Senate.', es: 'Aprueba tres decretos en el Senado.' } },
  { id: 'walls', test: s => n(s, 'wall') >= 30, name: { en: 'Servian Circuit', es: 'Recinto serviano' }, desc: { en: 'Raise 30 sections of wall.', es: 'Levanta 30 tramos de muralla.' } },
  { id: 'water', test: s => n(s, 'aqueduct') >= 20, name: { en: 'Aqua Appia', es: 'Aqua Appia' }, desc: { en: 'Build 20 arches of aqueduct.', es: 'Construye 20 arcos de acueducto.' } },
  { id: 'granary', test: s => won(s, 'sicilia'), name: { en: 'Granary of the Republic', es: 'Granero de la República' }, desc: { en: 'Make Sicily a province.', es: 'Haz de Sicilia una provincia.' } },
  { id: 'resolve', test: s => !!(s.flags && s.flags.keep && s.flags.keep.resolve), name: { en: 'Neither Ransom nor Peace', es: 'Ni rescate ni paz' }, desc: { en: 'Fight on after Cannae.', es: 'Sigue luchando tras Cannas.' } },
  { id: 'africanus', test: s => !!(s.ev && s.ev.seen && s.ev.seen.zama), name: { en: 'Africanus', es: 'El Africano' }, desc: { en: 'See Scipio defeat Hannibal at Zama.', es: 'Ve a Escipión vencer a Aníbal en Zama.' } },
  { id: 'legiones', test: s => !!(s.world && s.world.legions + (s.world.campaign ? s.world.campaign.k : 0) >= 4), name: { en: 'Four Legions', es: 'Cuatro legiones' }, desc: { en: 'Have four legions under arms, as in a consular year.', es: 'Ten cuatro legiones en armas, como en un año consular.' } },
  { id: 'britannicus', test: s => !!(s.world && s.world.owned.includes('britannia')), name: { en: 'Britannicus', es: 'Británico' }, desc: { en: 'Cross the Ocean and win Britain, as Claudius did in AD 43.', es: 'Cruza el Océano y gana Britania, como Claudio en el 43 d. C.' } },
  { id: 'naumachia', test: s => !!(s.flags && s.flags.games && s.flags.games.naval), name: { en: 'Naumachia', es: 'Naumaquia' }, desc: { en: 'Open the Hundred Days with a sea fight on the flooded arena (AD 80).', es: 'Abre los cien días con una batalla naval en la arena inundada (80 d. C.).' } },
  { id: 'carthage', test: s => won(s, 'africa'), name: { en: 'Carthago Delenda Est', es: 'Carthago delenda est' }, desc: { en: 'Conquer Africa.', es: 'Conquista África.' } },
  { id: 'mare', test: s => !!(s.world && s.world.owned.filter(id => !(s.world.given || []).includes(id)).length >= 9), name: { en: 'Mare Nostrum', es: 'Mare Nostrum' }, desc: { en: 'Rule eight provinces.', es: 'Gobierna ocho provincias.' } },
  { id: 'mercator', test: s => (s.stats.trades || 0) >= 10, name: { en: 'Mercator', es: 'Mercator' }, desc: { en: 'Strike ten bargains at the market.', es: 'Cierra diez tratos en el mercado.' } },
  { id: 'empire', test: s => s.age >= 4, name: { en: 'Imperator', es: 'Imperator' }, desc: { en: 'Reach the Empire.', es: 'Llega al Imperio.' } },
  { id: 'pax', test: s => !!(s.flags && s.flags.keep && s.flags.keep.pax), name: { en: 'Pax Augusta', es: 'Pax augusta' }, desc: { en: 'Carve the Altar of Augustan Peace (13 BC).', es: 'Labra el Altar de la Paz Augusta (13 a. C.).' } },
  { id: 'divus', test: s => !!(s.flags && s.flags.keep && s.flags.keep.divus), name: { en: 'Divus Augustus', es: 'Divus augustus' }, desc: { en: 'Make Augustus a god, and watch the eagle rise from his pyre (AD 14).', es: 'Haz dios a Augusto y mira el águila subir de su pira (14 d. C.).' } },
  { id: 'britannicus', test: s => !!(s.world && s.world.owned.includes('britannia') && s.ev && s.ev.seen && s.ev.seen.boudica), name: { en: 'Britannicus', es: 'Británico' }, desc: { en: 'Hold Britain through Boudica\'s revolt (AD 60).', es: 'Conserva Britania tras la rebelión de Boudica (60 d. C.).' } },
  { id: 'vigiles', test: s => (s.stats.firesOut || 0) >= 3, name: { en: 'Vigiles Urbani', es: 'Vigiles urbani' }, desc: { en: 'Put out three fires.', es: 'Apaga tres incendios.' } },
  { id: 'games', test: s => (s.stats.games || 0) >= 3, name: { en: 'Panem et Circenses', es: 'Pan y circo' }, desc: { en: 'Hold the games three times.', es: 'Celebra juegos tres veces.' } },
  { id: 'marble', test: s => s.b.filter(b => ['pantheon', 'column', 'circus', 'colosseum', 'mausoleum'].includes(b.k)).length >= 3, name: { en: 'City of Marble', es: 'Ciudad de mármol' }, desc: { en: 'Raise three great monuments.', es: 'Levanta tres grandes monumentos.' } },
  { id: 'golden', test: s => s.age >= 5, name: { en: 'Felicitas Temporum', es: 'Felicitas temporum' }, desc: { en: 'Reach the Golden Age, "the happiness of the times" on its coins.', es: 'Llega a la Edad de Oro, «la felicidad de los tiempos» de sus monedas.' } },
  { id: 'optimus', test: s => !!(s.flags && s.flags.keep && s.flags.keep.adoptio), name: { en: 'Optimus Princeps', es: 'Optimus princeps' }, desc: { en: 'Choose the best man, not a son, as Nerva chose Trajan (AD 97).', es: 'Elige al mejor, no a un hijo, como Nerva eligió a Trajano (97 d. C.).' } },
  { id: 'italica', test: s => !!(s.flags && s.flags.keep && s.flags.keep.italica), name: { en: 'Legiones Italicae', es: 'Legiones itálicas' }, desc: { en: 'Raise II and III Italica from the palace auction to hold the Danube, as Marcus Aurelius did (AD 165).', es: 'Alista la II y la III Itálica con la subasta de palacio para guardar el Danubio, como Marco Aurelio (165 d. C.).' } },
  { id: 'saeculum', test: s => !!(s.flags && s.flags.keep && s.flags.keep.saeculum), name: { en: 'Saeculum Novum', es: 'Saeculum novum' }, desc: { en: "Hold games for Rome's nine hundredth birthday, as Antoninus Pius did (AD 148).", es: 'Celebra juegos por los novecientos años de Roma, como Antonino Pío (148 d. C.).' } },
  { id: 'medicus', test: s => !!(s.flags && s.flags.keep && s.flags.keep.galen), name: { en: 'Medicus Caesaris', es: 'Medicus Caesaris' }, desc: { en: 'Take Galen of Pergamum into the palace before the plague (AD 162).', es: 'Lleva a Galeno de Pérgamo a palacio antes de la peste (162 d. C.).' } },
  { id: 'dacicus', test: s => !!(s.world && s.world.owned.includes('dacia')), name: { en: 'Dacicus', es: 'Dácico' }, desc: { en: 'Cross the Danube and win Dacia, as Trajan did in AD 106.', es: 'Cruza el Danubio y gana Dacia, como Trajano en el 106 d. C.' } },
  { id: 'dome', test: s => s.b.some(b => b.k === 'pantheon'), name: { en: 'The Dome of Heaven', es: 'La cúpula del cielo' }, desc: { en: "Raise Hadrian's Pantheon (c. AD 126).", es: 'Levanta el Panteón de Adriano (h. 126 d. C.).' } },
  { id: 'scrolls', test: s => s.b.filter(b => b.k === 'library').length >= 2, name: { en: 'Greek and Latin', es: 'Griego y latín' }, desc: { en: "Keep two libraries, as Trajan's Forum had (AD 112).", es: 'Ten dos bibliotecas, como el Foro de Trajano (112 d. C.).' } },
  { id: 'crowd', test: s => s.pop >= 750, name: { en: 'Caput Mundi', es: 'Caput mundi' }, desc: { en: 'Reach 750 citizens.', es: 'Alcanza 750 ciudadanos.' } },
  { id: 'joy', test: s => s.pop >= 300 && s.happy >= 95, name: { en: 'Felicitas', es: 'Felicitas' }, desc: { en: 'Keep 300 citizens perfectly happy.', es: 'Mantén a 300 ciudadanos plenamente felices.' } },
  { id: 'legacy', test: s => s.age >= 6, name: { en: 'Roma Aeterna', es: 'Roma aeterna' }, desc: { en: 'Reach the Legacy.', es: 'Llega al Legado.' } },
  { id: 'civitas', test: s => !!(s.flags && s.flags.keep && s.flags.keep.civitas), name: { en: 'Civis Romanus Sum', es: 'Civis romanus sum' }, desc: { en: 'Make every free man a citizen, as Caracalla did in AD 212.', es: 'Haz ciudadano a todo hombre libre, como Caracalla en el 212 d. C.' } },
  { id: 'restitutor', test: s => !!(s.flags && s.flags.secession && s.world && s.flags.secession.every(id => s.world.owned.includes(id))), name: { en: 'Restitutor Orbis', es: 'Restitutor orbis' }, desc: { en: 'Win back every province that broke away in 260, as Aurelian did by 274.', es: 'Recupera todas las provincias que se separaron en el 260, como Aureliano hacia el 274.' } },
  { id: 'muri', test: s => s.b.some(b => b.k === 'aurelian'), name: { en: 'Murus Aurelianus', es: 'Murus Aurelianus' }, desc: { en: "Raise Aurelian's walls round the city (AD 271).", es: 'Levanta las murallas de Aureliano alrededor de la ciudad (271 d. C.).' } },
  { id: 'chiRho', test: s => !!(s.flags && s.flags.keep && s.flags.keep.chiRho), name: { en: 'In Hoc Signo', es: 'In hoc signo' }, desc: { en: 'Paint the sign on the shields at the Milvian Bridge (AD 312).', es: 'Pinta el signo en los escudos en el puente Milvio (312 d. C.).' } },
  { id: 'aeterna', test: s => !!(s.flags && s.flags.storyDone), name: { en: 'The Eternal City', es: 'La Ciudad Eterna' }, desc: { en: 'Live the story to AD 476, and keep the city standing.', es: 'Vive la historia hasta el 476 y mantén la ciudad en pie.' } },
];

// Returns the ids newly earned.
export function checkAchievements(s) {
  s.ach = s.ach || {};
  const out = [];
  for (const a of ACHIEVEMENTS) if (!s.ach[a.id] && a.test(s)) { s.ach[a.id] = Math.round(s.t); out.push(a.id); }
  return out;
}
export function achById(id) { return ACHIEVEMENTS.find(a => a.id === id); }
