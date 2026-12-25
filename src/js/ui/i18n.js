// Spanish and English. The language follows the browser, and the player can switch it.
export const STR = {
  en: {
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], seasonFx: ['farms as usual', 'harvest: farms +15%', 'vintage: farms +5%', 'the fields rest: farms −20%, rain'],
    title: 'ROMA', subtitle: 'Rome wasn\'t built in a day.', tag: 'Raise a village on the Seven Hills into an empire, in seven ages.',
    newGame: 'Found a new city', cont: 'Continue', tour: 'Tour of the ages', demos: 'Ready-made cities', back: 'Back',
    food: 'Food', wood: 'Wood', stone: 'Stone', gold: 'Gold', pop: 'Citizens', happy: 'Happiness', housing: 'housing',
    goals: 'To reach the', advance: 'Proclaim the', proclaim: ['', 'Proclaim the Kingdom', 'Proclaim the Republic', 'March beyond the walls', 'Proclaim the Empire', 'Open the Golden Age', 'Enter the Legacy'], ageWord: 'Age', progress: 'Progress', perSec: '/s',
    cats: { house: 'Homes', prod: 'Work', civic: 'Civic', infra: 'Ways', mil: 'Army', wonder: 'Wonders' },
    demolish: 'Demolish', cost: 'Cost', jobs: 'workers', houses: 'residents', amen: 'happiness', unlock: 'Unlocks in the', locked: 'Locked',
    why: { occupied: 'Something is already here', water: 'Cannot build on the Tiber', marsh: 'Marsh: drain it first (Cloaca Maxima)', steep: 'Too steep: needs flat ground',
      needHill: 'Must be on a hill', needShore: 'Must touch the river', cost: 'Not enough resources', locked: 'Not yet invented', unique: 'Only one can be built', bounds: 'Off the map', needMarsh: 'Must be near a marsh', sacred: 'This place is sacred', needShrine: 'Build a shrine or temple first', wait: 'Wait' },
    req: { pop: 'Citizens', wonders: 'Wonders', auspices: 'Auspices taken', decrees: 'Senate decrees', provinces: 'Provinces conquered', games: 'Games held' },
    feed: { circuit: 'The circuit of walls is closed: {n} homes now sleep safe (+room, +happiness).', fire: 'Fire! Build vigiles posts nearby to put fires out.', greatFire: 'AD 64: the Great Fire of Rome breaks out by the Circus Maximus!', welcome: 'Romulus has ploughed the sacred furrow on the Palatine. Build huts and farms!', newAge: 'A new age dawns: {age}', drained: 'The marsh is drained: {n} tiles of new land.', eventDone: '' },
    speed: 'Speed', paused: 'Paused', saved: 'Saved', sound: 'Sound', music: 'Music', lang: 'Español',
    help: 'Drag to pan · wheel to zoom · right-click to cancel',
    starving: 'Famine! Build farms.', homeless: 'No room: build homes.', laws: 'Laws of Rome', bonuses: 'Why', bp: { forest: 'forest', rock: 'rock face', sand: 'sandy soil', flooded: 'under water', alluvial: 'alluvial soil', horrea: 'granary near', irrigated: 'aqueduct', ploughs: 'better tools', season1: 'summer', season2: 'vintage', season3: 'winter', road: 'on a road' }, endCard: 'Save a keepsake of your Rome', cardStats: '{b} buildings · {p} citizens · {l}/{n} laurels · {m} minutes of rule', cardSaved: 'Your Rome is saved as roma.png.', monumentDone: 'The {n} stands complete. The people gather to marvel.', tlEnd: 'Roma Aeterna: {n} buildings, {p} citizens, raised by your hand.', trade: 'Trade', noLaws: 'No decree has passed yet.', nextSitting: 'The Senate sits again in {n} s.', needGold: 'The auspices cost gold: a market brings it in.', idle: 'Not enough workers.',
    tourCaption: 'Tour', next: 'Next', exitTour: 'Leave tour', playThis: 'Play this city', ofAge: 'Age',
    yearBC: '{y} BC', yearAD: 'AD {y}', menu: 'Menu', saveQuit: 'Save & title', close: 'Close', info: 'Info',
    advanceTitle: 'A new age', advanceBtn: 'Onward', choose: 'Choose', legacyTitle: 'The Eternal City',
    welcomeTitle: 'Ab Urbe Condita', welcomeText: '21 April 753 BC. Romulus has traced the sacred furrow around the Palatine. Your people need homes, food, timber and stone.',
    welcomeSteps: ['Build Huts so citizens can settle.', 'Build Farms on flat meadow to feed them.', 'A Woodcutter by the forest, a Quarry on a hill: gold arrows show the best spots.', 'Meet the goals on the left to reach the Kingdom.'],
    helpTitle: 'How to rule Rome', tipProd: 'Produced', tipEat: 'Eaten',
    tipHist: { food: 'Early Romans ate puls of emmer wheat (far); from 123 BC the Lex Frumentaria of Gaius Gracchus sold grain cheap to every citizen.', wood: 'The Pons Sublicius, Rome\'s first bridge (c. 642 BC, King Ancus Marcius), was built of timber without a single iron nail.', stone: 'The Servian Wall (6th–4th c. BC) was cut from grey tuff; travertine from Tibur crowned the Colosseum in AD 80.', gold: 'Rome struck its first silver coins c. 300 BC; the gold aureus became common under Julius Caesar (46 BC).', pop: 'The census of Servius Tullius (c. 566 BC) counted 80,000 citizens, says Livy; by AD 100 Rome held about a million souls.', happy: '"Panem et circenses": bread and circuses, the poet Juvenal sneered c. AD 100.' },
    tipRes: { food: 'Farms make food; every citizen eats. Famine shrinks the city.', wood: 'Woodcutters fell timber, better beside forest. Clearing forest also gives wood.', stone: 'Quarries cut tuff on the hills, better beside bare rock.', gold: 'From the Kingdom on, citizens pay taxes; markets, the Forum and ports earn more.', pop: 'Citizens settle while there is housing, food and good cheer. They work in farms and workshops.', happy: 'Shrines, temples, wells and public buildings raise happiness; crowds lower it. Happy cities grow faster.' },
    helpBody: '<p><b>Build</b>: pick a building below, then click the map (drag to place several). Roads, walls and aqueducts are drawn by dragging. Right-click or Esc cancels.</p><p><b>Move</b>: drag the map, wheel or pinch to zoom, arrow keys/WASD to pan. Space pauses; + and − set the speed.</p><p><b>Keys</b>: 1–9 pick a building of the open tab, Tab switches tabs, X demolishes, L opens the Annals, H this help.</p><p><b>Grow</b>: homes give housing, farms food, woodcutters timber, quarries stone. Citizens work the buildings: too few and production slows.</p><p><b>Ages</b>: meet the goals in the left panel, then proclaim the next age. A glowing button shows what to build next.</p><p><b>Seasons</b>: summer harvests (+15%), winter rests (−20%); the dial by the year shows the season. Gold arrows mark the best spots for your first buildings.</p><p><b>History</b>: hover anything for its story and dates. Events from Roman history ask you to choose.</p>',
    annals: 'Annals', annalsSub: 'Ab urbe condita: the deeds of your city', an: { founded: 'Romulus founds the city on the Palatine.', age: 'The {age} is proclaimed.', first: 'The first {b} is built.', pop: 'The city counts {n} citizens.', omenG: 'The auspices are favourable.', omenB: 'The auspices are ill-omened.' },
    auspices: 'Take the auspices', omenGood: 'Favourable sign: +25% work', omenBad: 'Ill omen: −15% work', omenGoodLong: 'The birds fly from the left: the gods approve! +25% production.', omenBadLong: 'Few birds, from the right: an ill omen. Work slows for a while.',
    omenTip: 'Watch the sky, as Romulus did. A sign from the left is favourable: +25% production for 90 s. An ill omen slows work. Temples and a happy city improve the odds.',
    omenHist: 'Romans read the will of the gods in the flight of birds. Romulus won the right to found the city when twelve vultures appeared to him, against Remus\'s six.',
    senateConvenes: 'The Senate convenes', support: 'Support', putToVote: 'Put it to the vote', persuade: 'Persuade senators', withdraw: 'Withdraw the motion', passed: 'The motion passes', rejected: 'The motion fails',
    floodFx: 'riverside fields flooded {n}s', alluvial: 'Alluvial soil by the Tiber: +25%, but floods drown it', flooded: 'Under the flood: no harvest',
    timelapse: 'Watch your city rise', again: 'Again', backToCity: 'Back to the city', tlCount: '{n} buildings', legacyText: 'Your city stands complete. Watch it rise again from the first hut, as the centuries pass in moments.',
    world: 'Mare Nostrum', legions: 'Legions', legionsShort: 'legions', onCampaign: 'on campaign', provinces: 'Provinces', tribute: 'Tribute', recruit: 'Raise a legion', men: 'citizens',
    histDate: 'Historically Roman', yields: 'Tribute', bySea: 'by sea: needs a port', isRoman: 'A Roman province', marching: 'The legions are marching', strength: 'Defenders', send: 'Send',
    odds: 'Odds', march: 'March!', worldHint: 'Click a province. Neighbours of Roman land can be conquered; overseas ones need a port.',
    w: { legRoman: 'Roman province', legFree: 'Free people', legRoute: 'Trade route', needBarracks: 'Build barracks to raise legions.', legionCap: 'Each barracks supports two legions.', cost: 'Not enough gold or food.', fewMen: 'Too few citizens to enlist.', owned: 'Already Roman.', busy: 'One campaign at a time.', notAdjacent: 'Conquer a neighbouring province first.', needPort: 'An overseas war needs a port.', noLegions: 'Raise a legion first.',
      won: '{p} is conquered! Its tribute flows to Rome.', lost: 'The legions are beaten back from {p}.' },
    emperor: 'Emperor', newEmperor: 'Hail, Emperor {n} ({tr})!', holdGames: 'Hold the games', gamesBegin: 'The games begin! Bread and circuses: +15 happiness.',
    gamesTip: 'Gladiators, beast hunts and chariot races in your arena: +15 happiness for 2 minutes.', gamesHist: '"Panem et circenses": Juvenal (c. AD 100) mocked a people who wanted only bread and games. Titus opened the Colosseum in AD 80 with 100 days of games.',
    laurels: 'Laurels', laurelsNote: 'Bright laurels were won by this city; faded ones by your other cities.',
    begin: 'Begin', free: 'free', pomerium: 'The sacred boundary Romulus ploughed with a bronze share, 21 April 753 BC. Remus leapt over it in scorn, and died for it.', resume: 'Resume', newCityConfirm: 'Start over? Your current city will be replaced.',
  },
  es: {
    seasons: ['Primavera', 'Verano', 'Otoño', 'Invierno'], seasonFx: ['granjas como siempre', 'cosecha: granjas +15%', 'vendimia: granjas +5%', 'los campos descansan: granjas −20%, lluvia'],
    title: 'ROMA', subtitle: 'Roma no se construyó en un día.', tag: 'Convierte una aldea de las Siete Colinas en un imperio, en siete edades.',
    newGame: 'Fundar una ciudad', cont: 'Continuar', tour: 'Recorrido por las edades', demos: 'Ciudades ya hechas', back: 'Volver',
    food: 'Comida', wood: 'Madera', stone: 'Piedra', gold: 'Oro', pop: 'Ciudadanos', happy: 'Felicidad', housing: 'vivienda',
    goals: 'Para llegar a la edad', advance: 'Proclamar la edad', proclaim: ['', 'Proclamar el Reino', 'Proclamar la República', 'Marchar más allá de las murallas', 'Proclamar el Imperio', 'Abrir la Edad de Oro', 'Entrar en el Legado'], ageWord: 'Edad', progress: 'Progreso', perSec: '/s',
    cats: { house: 'Casas', prod: 'Trabajo', civic: 'Cívico', infra: 'Vías', mil: 'Ejército', wonder: 'Maravillas' },
    demolish: 'Demoler', cost: 'Coste', jobs: 'trabajadores', houses: 'residentes', amen: 'felicidad', unlock: 'Se desbloquea en la edad', locked: 'Bloqueado',
    why: { occupied: 'Ya hay algo aquí', water: 'No se puede construir en el Tíber', marsh: 'Marisma: drénala antes (Cloaca Máxima)', steep: 'Demasiado empinado: necesita terreno llano',
      needHill: 'Debe estar en una colina', needShore: 'Debe tocar el río', cost: 'Faltan recursos', locked: 'Aún no inventado', unique: 'Solo se puede construir uno', bounds: 'Fuera del mapa', needMarsh: 'Debe estar cerca de una marisma', sacred: 'Este lugar es sagrado', needShrine: 'Construye antes un santuario o templo', wait: 'Espera' },
    req: { pop: 'Ciudadanos', wonders: 'Maravillas', auspices: 'Auspicios tomados', decrees: 'Decretos del Senado', provinces: 'Provincias conquistadas', games: 'Juegos celebrados' },
    feed: { circuit: 'The circuit of walls is closed: {n} homes now sleep safe (+room, +happiness).', fire: '¡Fuego! Construye puestos de vigiles cerca para apagar los incendios.', greatFire: '64 d. C.: ¡estalla el gran incendio de Roma junto al Circo Máximo!', welcome: 'Rómulo ha trazado el surco sagrado en el Palatino. ¡Construye chozas y granjas!', newAge: 'Amanece una nueva edad: {age}', drained: 'La marisma está drenada: {n} casillas de tierra nueva.', eventDone: '' },
    speed: 'Velocidad', paused: 'En pausa', saved: 'Guardado', sound: 'Sonido', music: 'Música', lang: 'English',
    help: 'Arrastra para mover · rueda para acercar · clic derecho para cancelar',
    starving: '¡Hambruna! Construye granjas.', homeless: 'No hay sitio: construye casas.', laws: 'Leyes de Roma', bonuses: 'Por qué', bp: { forest: 'bosque', rock: 'roca viva', sand: 'suelo arenoso', flooded: 'bajo el agua', alluvial: 'suelo aluvial', horrea: 'granero cerca', irrigated: 'acueducto', ploughs: 'mejores aperos', season1: 'verano', season2: 'vendimia', season3: 'invierno', road: 'junto a calzada' }, endCard: 'Guardar un recuerdo de tu Roma', cardStats: '{b} edificios · {p} ciudadanos · {l}/{n} laureles · {m} minutos de gobierno', cardSaved: 'Tu Roma se ha guardado como roma.png.', monumentDone: 'Obra terminada: {n}. El pueblo acude a admirarla.', tlEnd: 'Roma Aeterna: {n} edificios, {p} ciudadanos, alzados por tu mano.', trade: 'Comercio', noLaws: 'Aún no se ha aprobado ningún decreto.', nextSitting: 'El Senado vuelve a reunirse en {n} s.', needGold: 'Los auspicios cuestan oro: un mercado lo trae.', idle: 'Faltan trabajadores.',
    tourCaption: 'Recorrido', next: 'Siguiente', exitTour: 'Salir del recorrido', playThis: 'Jugar esta ciudad', ofAge: 'Edad',
    yearBC: '{y} a. C.', yearAD: '{y} d. C.', menu: 'Menú', saveQuit: 'Guardar y salir', close: 'Cerrar', info: 'Info',
    advanceTitle: 'Una nueva edad', advanceBtn: 'Adelante', choose: 'Elige', legacyTitle: 'La Ciudad Eterna',
    welcomeTitle: 'Ab Urbe Condita', welcomeText: '21 de abril del 753 a. C. Rómulo ha trazado el surco sagrado alrededor del Palatino. Tu pueblo necesita casas, comida, madera y piedra.',
    welcomeSteps: ['Construye Chozas para que se asienten los ciudadanos.', 'Construye Granjas en prado llano para alimentarlos.', 'Un Leñador junto al bosque, una Cantera en una colina: las flechas doradas señalan los mejores sitios.', 'Cumple los objetivos de la izquierda para llegar al Reino.'],
    helpTitle: 'Cómo gobernar Roma', tipProd: 'Producido', tipEat: 'Consumido',
    tipHist: { food: 'Los primeros romanos comían puls de escanda (far); desde 123 a. C. la Lex Frumentaria de Cayo Graco vendió grano barato a todo ciudadano.', wood: 'El Pons Sublicius, primer puente de Roma (c. 642 a. C., rey Anco Marcio), se hizo de madera sin un solo clavo de hierro.', stone: 'La Muralla Serviana (siglos VI–IV a. C.) se cortó en toba gris; el travertino de Tíbur coronó el Coliseo en 80 d. C.', gold: 'Roma acuñó sus primeras monedas de plata c. 300 a. C.; el áureo de oro se generalizó con Julio César (46 a. C.).', pop: 'El censo de Servio Tulio (c. 566 a. C.) contó 80.000 ciudadanos, según Livio; hacia 100 d. C. Roma tenía cerca de un millón de almas.', happy: '«Panem et circenses»: pan y circo, se burló el poeta Juvenal c. 100 d. C.' },
    tipRes: { food: 'Las granjas producen comida; cada ciudadano come. El hambre encoge la ciudad.', wood: 'Los leñadores talan madera, mejor junto al bosque. Talar bosque también da madera.', stone: 'Las canteras extraen toba en las colinas, mejor junto a la roca desnuda.', gold: 'Desde el Reino, los ciudadanos pagan impuestos; mercados, el Foro y los puertos ganan más.', pop: 'Los ciudadanos se asientan si hay vivienda, comida y alegría. Trabajan en granjas y talleres.', happy: 'Santuarios, templos, pozos y edificios públicos aumentan la felicidad; el hacinamiento la reduce. Las ciudades felices crecen más rápido.' },
    helpBody: '<p><b>Construir</b>: elige un edificio abajo y haz clic en el mapa (arrastra para colocar varios). Calzadas, murallas y acueductos se trazan arrastrando. Clic derecho o Esc cancela.</p><p><b>Moverse</b>: arrastra el mapa, rueda o pellizca para acercar, flechas/WASD para desplazarte. Espacio pausa; + y − cambian la velocidad.</p><p><b>Teclas</b>: 1–9 eligen un edificio de la pestaña abierta, Tab cambia de pestaña, X demuele, L abre los Anales, H esta ayuda.</p><p><b>Crecer</b>: las casas dan vivienda, las granjas comida, los leñadores madera, las canteras piedra. Los ciudadanos trabajan en los edificios: si faltan, la producción baja.</p><p><b>Edades</b>: cumple los objetivos del panel izquierdo y proclama la siguiente edad. Un botón brillante indica qué construir.</p><p><b>Estaciones</b>: el verano cosecha (+15%), el invierno descansa (−20%); el dial junto al año muestra la estación. Las flechas doradas señalan los mejores sitios para tus primeros edificios.</p><p><b>Historia</b>: pasa el cursor sobre cualquier cosa para ver su historia y fechas. Los sucesos de la historia romana te piden elegir.</p>',
    annals: 'Anales', annalsSub: 'Ab urbe condita: las hazañas de tu ciudad', an: { founded: 'Rómulo funda la ciudad en el Palatino.', age: 'Se proclama la edad: {age}.', first: 'Se construye el primer edificio: {b}.', pop: 'La ciudad cuenta {n} ciudadanos.', omenG: 'Los auspicios son favorables.', omenB: 'Los auspicios son funestos.' },
    auspices: 'Tomar los auspicios', omenGood: 'Señal favorable: +25% trabajo', omenBad: 'Mal augurio: −15% trabajo', omenGoodLong: 'Las aves vuelan por la izquierda: ¡los dioses aprueban! +25% de producción.', omenBadLong: 'Pocas aves, por la derecha: mal augurio. El trabajo se frena un tiempo.',
    omenTip: 'Observa el cielo, como Rómulo. Una señal por la izquierda es favorable: +25% de producción durante 90 s. Un mal augurio frena el trabajo. Los templos y una ciudad feliz mejoran las probabilidades.',
    omenHist: 'Los romanos leían la voluntad de los dioses en el vuelo de las aves. Rómulo ganó el derecho a fundar la ciudad cuando se le aparecieron doce buitres, frente a los seis de Remo.',
    senateConvenes: 'El Senado se reúne', support: 'Apoyo', putToVote: 'Someterla a votación', persuade: 'Persuadir a los senadores', withdraw: 'Retirar la moción', passed: 'La moción se aprueba', rejected: 'La moción fracasa',
    floodFx: 'campos ribereños anegados {n}s', alluvial: 'Suelo aluvial junto al Tíber: +25%, pero las crecidas lo anegan', flooded: 'Bajo las aguas: sin cosecha',
    timelapse: 'Ver crecer tu ciudad', again: 'Otra vez', backToCity: 'Volver a la ciudad', tlCount: '{n} edificios', legacyText: 'Tu ciudad está completa. Mírala alzarse de nuevo desde la primera choza, mientras los siglos pasan en instantes.',
    world: 'Mare Nostrum', legions: 'Legiones', legionsShort: 'legiones', onCampaign: 'en campaña', provinces: 'Provincias', tribute: 'Tributo', recruit: 'Reclutar una legión', men: 'ciudadanos',
    histDate: 'Romana en la historia', yields: 'Tributo', bySea: 'por mar: requiere puerto', isRoman: 'Provincia romana', marching: 'Las legiones marchan', strength: 'Defensores', send: 'Enviar',
    odds: 'Probabilidad', march: '¡En marcha!', worldHint: 'Haz clic en una provincia. Se pueden conquistar las vecinas de tierra romana; las de ultramar requieren puerto.',
    w: { legRoman: 'Provincia romana', legFree: 'Pueblo libre', legRoute: 'Ruta comercial', needBarracks: 'Construye cuarteles para reclutar legiones.', legionCap: 'Cada cuartel mantiene dos legiones.', cost: 'Falta oro o comida.', fewMen: 'Muy pocos ciudadanos para alistar.', owned: 'Ya es romana.', busy: 'Una campaña a la vez.', notAdjacent: 'Conquista antes una provincia vecina.', needPort: 'Una guerra de ultramar requiere puerto.', noLegions: 'Recluta antes una legión.',
      won: '¡{p} conquistada! Su tributo fluye a Roma.', lost: 'Las legiones son rechazadas en {p}.' },
    emperor: 'Emperador', newEmperor: '¡Salve, emperador {n} ({tr})!', holdGames: 'Celebrar juegos', gamesBegin: '¡Comienzan los juegos! Pan y circo: +15 felicidad.',
    gamesTip: 'Gladiadores, cacerías y carreras de carros en tu arena: +15 felicidad durante 2 minutos.', gamesHist: '«Panem et circenses»: Juvenal (c. 100 d. C.) se burlaba de un pueblo que solo quería pan y juegos. Tito inauguró el Coliseo en el 80 d. C. con 100 días de juegos.',
    laurels: 'Laureles', laurelsNote: 'Los laureles brillantes los ganó esta ciudad; los tenues, tus otras ciudades.',
    begin: 'Comenzar', free: 'gratis', pomerium: 'El límite sagrado que Rómulo trazó con un arado de bronce el 21 de abril del 753 a. C. Remo lo saltó con desprecio, y murió por ello.', resume: 'Reanudar', newCityConfirm: '¿Empezar de nuevo? Tu ciudad actual será reemplazada.',
  },
};

let lang = (() => {
  try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'es' || q === 'en') return q; } catch {}
  try { const l = localStorage.getItem('roma.lang'); if (l) return l; } catch {}
  return (typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '')) ? 'es' : 'en';
})();

export function getLang() { return lang; }
export function setLang(l) { lang = l; try { localStorage.setItem('roma.lang', l); } catch {} document.documentElement.lang = l; }
export function t(path, args) {
  let v = path.split('.').reduce((o, k) => (o ? o[k] : undefined), STR[lang]);
  if (v === undefined) v = path.split('.').reduce((o, k) => (o ? o[k] : undefined), STR.en);
  if (typeof v === 'string' && args) v = v.replace(/\{(\w+)\}/g, (_, k) => args[k] ?? '');
  return v ?? path;
}
export function L(obj) { return obj ? (obj[lang] || obj.en) : ''; }
export function fmtYear(y) { return y < 0 ? t('yearBC', { y: -y }) : t('yearAD', { y }); }
// Proper names of kings and emperors, as Spanish writes them
const PN_ES = {
  Romulus: 'Rómulo', 'Numa Pompilius': 'Numa Pompilio', 'Tullus Hostilius': 'Tulo Hostilio', 'Ancus Marcius': 'Anco Marcio',
  'Tarquinius Priscus': 'Tarquinio Prisco', 'Servius Tullius': 'Servio Tulio', 'Tarquinius Superbus': 'Tarquinio el Soberbio',
  Augustus: 'Augusto', Tiberius: 'Tiberio', Caligula: 'Calígula', Claudius: 'Claudio', Nero: 'Nerón', Vespasian: 'Vespasiano',
  Titus: 'Tito', Domitian: 'Domiciano', Nerva: 'Nerva', Trajan: 'Trajano', Hadrian: 'Adriano', 'Antoninus Pius': 'Antonino Pío',
  'Marcus Aurelius': 'Marco Aurelio', Commodus: 'Cómodo',
};
export function PN(n) { return lang === 'es' ? (PN_ES[n] || n) : n; }
