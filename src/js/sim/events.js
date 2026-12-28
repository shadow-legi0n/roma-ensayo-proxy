// Events and omens drawn from Roman history. Each offers choices with real tradeoffs.
import { RES } from './data.js';
import { odds } from './world.js';

const SECEDE = ['gallia', 'hispania', 'britannia', 'syria', 'aegyptus']; // AD 260: the Gallic Empire of Postumus and Zenobia's Palmyra
export const EVENTS = [
  { id: 'sabines', story: true, y: -749, early: 30, age: [0, 0], once: true, minPop: 18, seen: 'tarpeia', date: { en: 'c. 749 BC', es: 'c. 749 a. C.' },
    title: { en: 'The Sabine Women Part the Armies', es: 'Las sabinas separan a los ejércitos' },
    text: { en: 'The Sabines come down from the Capitol and the Romans up from the Palatine, and they fight in the marsh between. Then the Sabine women, Roman wives now, run between the spears with their children in their arms: let them not be made widows or orphans. Livy says the leaders made peace on the spot.',
            es: 'Los sabinos bajan del Capitolio y los romanos suben del Palatino, y luchan en el pantano de en medio. Entonces las sabinas, ya esposas romanas, corren entre las lanzas con sus hijos en brazos: que no las dejen viudas ni huérfanos. Tito Livio dice que los jefes hicieron la paz allí mismo.' },
    choices: [
      { label: { en: 'One city: share the throne with Titus Tatius', es: 'Una sola ciudad: compartir el trono con Tito Tacio' }, keep: 'tatius', fx: { pop: 8, happy: -7 },
        lasting: { en: 'Sabine farmers settle the Quirinal: harvests +5%', es: 'los campesinos sabinos pueblan el Quirinal: cosechas +5%' } },
      { label: { en: 'Buy peace with grain', es: 'Comprar la paz con grano' }, fx: { food: -40 } },
      { label: { en: 'Fight it out in the Forum valley', es: 'Decidirlo en el valle del Foro' }, triumph: true, fx: { pop: -6, wood: 15, happy: 8 } },
    ] },
  { id: 'lupercalia', age: [0, 3], minPop: 10, season: [3], date: { en: '15 February', es: '15 de febrero' },
    title: { en: 'Lupercalia', es: 'Lupercales' },
    text: { en: 'At the cave where the she-wolf nursed Romulus and Remus, the Luperci run the bounds of the Palatine.',
            es: 'En la cueva donde la loba amamantó a Rómulo y Remo, los lupercos recorren los límites del Palatino.' },
    choices: [
      { label: { en: 'Hold a great feast', es: 'Celebrar un gran festín' }, fx: { food: -25, happy: 14 } },
      { label: { en: 'A modest rite', es: 'Un rito modesto' }, fx: { happy: 3 } },
    ] },
  { id: 'tatius', story: true, y: -745, early: 0, age: [0, 0], once: true, minPop: 18, seen: 'sabines', keepReq: 'tatius', date: { en: 'c. 745 BC (Livy 1.14)', es: 'c. 745 a. C. (Tito Livio 1.14)' },
    title: { en: 'Titus Tatius Is Killed at Lavinium', es: 'Tito Tacio muere en Lavinio' },
    text: { en: 'Kinsmen of Tatius struck envoys from Laurentum, and when Tatius would not give them up, the Laurentines killed him at the yearly sacrifice in Lavinium. The Sabines of the Quirinal mourn their king and look to Romulus. Livy says he renewed the treaty with Lavinium rather than go to war, perhaps thinking the death deserved.',
            es: 'Unos parientes de Tacio golpearon a los embajadores de Laurento, y como Tacio no quiso entregarlos, los laurentinos lo mataron durante el sacrificio anual en Lavinio. Los sabinos del Quirinal lloran a su rey y miran a Rómulo. Tito Livio dice que renovó el tratado con Lavinio en vez de ir a la guerra, quizá porque juzgó merecida aquella muerte.' },
    choices: [
      { label: { en: 'Renew the treaty with Lavinium, as Romulus did', es: 'Renovar el tratado con Lavinio, como hizo Rómulo' }, fx: { happy: -8 } },
      { label: { en: 'Avenge Tatius with war on Laurentum', es: 'Vengar a Tacio con la guerra contra Laurento' }, fx: { pop: -4, wood: -15, happy: 6 } },
    ] },
  { id: 'flood', age: [0, 6], minPop: 12, date: { en: 'the Tiber rose most winters (great floods in 414 BC, 54 BC, AD 15)', es: 'el Tíber crecía casi cada invierno (grandes crecidas en el 414 a. C., 54 a. C., 15 d. C.)' },
    title: { en: 'The Tiber floods', es: 'El Tíber se desborda' },
    text: { en: 'Pater Tiberinus rises over his banks and the lowlands are under water.',
            es: 'El padre Tíber sale de su cauce y las tierras bajas quedan anegadas.' },
    choices: [
      { label: { en: 'Raise dykes and save the granaries (−wood)', es: 'Levantar diques y salvar los graneros (−madera)' }, fx: { wood: -20, food: -10, flood: 25 } },
      { label: { en: 'Let the waters pass', es: 'Dejar pasar las aguas' }, fx: { food: -45, happy: -4, flood: 45 } },
    ] },
  { id: 'harvest', age: [0, 6], minPop: 8, season: [1, 2], date: { en: 'Consualia, 21 August', es: 'Consualia, 21 de agosto' },
    title: { en: 'A bountiful harvest', es: 'Una cosecha abundante' },
    text: { en: 'Consus, god of the stored grain, has blessed the fields.',
            es: 'Conso, dios del grano almacenado, ha bendecido los campos.' },
    choices: [
      { label: { en: 'Store it all', es: 'Guardarlo todo' }, fx: { food: 50 } },
      { label: { en: 'Trade the surplus for timber', es: 'Cambiar el excedente por madera' }, fx: { food: 15, wood: 30 } },
    ] },
  { id: 'robigalia', age: [0, 4], minPop: 10, season: [0], need: 'farm', date: { en: 'Robigalia, 25 April', es: 'Robigalia, 25 de abril' },
    title: { en: 'Robigalia', es: 'Robigalia' },
    text: { en: 'Rust creeps over the young wheat. At the fifth milestone of the Via Claudia the flamen of Quirinus may offer a red dog to Robigus, that he spare the crop.',
            es: 'La roya avanza sobre el trigo joven. En el quinto miliario de la Vía Claudia el flamen de Quirino puede ofrecer un perro rojo a Robigo para que perdone la cosecha.' },
    choices: [
      { label: { en: 'Make the offering', es: 'Hacer la ofrenda' }, fxFn: s => s.age >= 1 ? { food: -10, gold: -20, happy: 3 } : { food: -20, wood: -10, happy: 3 } },
      { label: { en: 'Trust to the weather (the rust takes its share)', es: 'Confiar en el tiempo (la roya se lleva su parte)' }, fx: { food: -35 } },
    ] },
  { id: 'raid', age: [4, 6], minPop: 200, cond: s => !!raidTarget(s), date: { en: 'The frontier, AD 1–476: raids across the Rhine, the Danube and the desert', es: 'La frontera, 1–476 d. C.: incursiones por el Rin, el Danubio y el desierto' },
    title: { en: 'Raiders in {p}', es: 'Saqueadores en {p}' },
    text: { en: 'Word comes by the imperial post: war bands have crossed the frontier into {p}, burning villas and driving off the herds. The governor asks what Rome will do.',
            es: 'Llega la noticia por el correo imperial: bandas de guerreros han cruzado la frontera de {p}, quemando villas y llevándose los rebaños. El gobernador pregunta qué hará Roma.' },
    choices: [
      { label: { en: 'Send a legion to drive them out ({o}% to hold)', es: 'Enviar una legión a expulsarlos ({o}% de resistir)' }, defend: true, fx: {},
        lasting: { en: 'if beaten, the legion and {p} are lost', es: 'si es derrotada, se pierden la legión y {p}' } },
      { label: { en: 'Pay them to go home', es: 'Pagarles para que se vayan' }, fx: { gold: -200, happy: -2 } },
      { label: { en: 'Let the frontier burn: {p} is lost until retaken', es: 'Dejar arder la frontera: {p} se pierde hasta recuperarla' }, fx: { happy: -4 }, abandon: true },
    ] },
  { id: 'insula', age: [4, 6], minPop: 150, need: 'insula', date: { en: 'Imperial Rome: the 4th-century registers count 46,602 insulae', es: 'La Roma imperial: los registros del siglo IV cuentan 46.602 ínsulas' },
    title: { en: 'An Insula Falls', es: 'Se derrumba una ínsula' },
    text: { en: 'With a roar and a cloud of dust a six-storey tenement folds into the street. "We live in a city held up by thin props," Juvenal grumbles; Augustus capped new houses at seventy feet, and landlords build to the very limit, on the cheap.',
            es: 'Con un estruendo y una nube de polvo, una casa de vecinos de seis pisos se desploma sobre la calle. «Vivimos en una ciudad sostenida por puntales finos», refunfuña Juvenal; Augusto limitó las casas nuevas a setenta pies, y los caseros construyen hasta el límite, y barato.' },
    choices: [
      { label: { en: 'Rebuild it in brick and concrete', es: 'Reconstruirla en ladrillo y hormigón' }, fx: { stone: -60, gold: -30, happy: 2 } },
      { label: { en: 'Clear the rubble and move on', es: 'Retirar los escombros y seguir' }, collapse: true, fx: { pop: -12, happy: -4 } },
    ] },
  { id: 'annona', age: [4, 6], minPop: 150, need: 'port', date: { en: 'The sailing season (the grain dole ran from 58 BC into the 5th century)', es: 'La temporada de navegación (el reparto de grano duró del 58 a. C. al siglo V)' },
    title: { en: 'The Grain Fleet Is Late', es: 'La flota del grano se retrasa' },
    text: { en: 'Storms hold the Alexandrian grain ships at sea, and Rome eats Egypt\'s wheat. In AD 51 Claudius, pelted with crusts in the Forum, had promised merchants a bounty for winter sailings and insured their losses himself.',
            es: 'Las tormentas retienen en el mar a los barcos del grano de Alejandría, y Roma come el trigo de Egipto. En el 51 d. C. Claudio, al que tiraron mendrugos en el Foro, había prometido a los mercaderes una prima por navegar en invierno y asegurado él mismo sus pérdidas.' },
    choices: [
      { label: { en: 'Pay the merchants a bounty', es: 'Pagar una prima a los mercaderes' }, fleet: true, fx: { gold: -70, food: 120 } },
      { label: { en: 'Ration the dole until they come', es: 'Racionar el reparto hasta que lleguen' }, fx: { food: -40, happy: -5 } },
    ] },
  { id: 'saturnalia', age: [3, 6], minPop: 60, season: [3], date: { en: 'Saturnalia, 17 December', es: 'Saturnales, 17 de diciembre' },
    title: { en: 'Io, Saturnalia!', es: '¡Io, Saturnalia!' },
    text: { en: 'For the best of days, as Catullus called them, togas give way to tunics and felt caps, masters serve their slaves at table, dice are played in the open and friends trade candles and little clay figures.',
            es: 'En los mejores días, como los llamó Catulo, las togas dejan paso a las túnicas y los gorros de fieltro, los amos sirven la mesa a sus esclavos, se juega a los dados en público y los amigos se regalan velas y figurillas de barro.' },
    choices: [
      { label: { en: 'Feast for a week', es: 'Una semana de banquetes' }, sat: true, fx: { food: -40, gold: -20, happy: 7 } },
      { label: { en: 'Three days are enough, as Augustus ruled', es: 'Bastan tres días, como mandó Augusto' }, fx: { happy: 2 } },
    ] },
  { id: 'parilia', age: [0, 6], minPop: 8, season: [0], date: { en: 'Parilia, 21 April', es: 'Parilia, 21 de abril' },
    title: { en: 'The Parilia: Rome\'s birthday', es: 'Las Parilia: el cumpleaños de Roma' },
    text: { en: 'On the feast of Pales, the day Romulus founded the city, shepherds purify their flocks with smoke and leap three times over fires of straw.',
            es: 'En la fiesta de Pales, el día en que Rómulo fundó la ciudad, los pastores purifican sus rebaños con humo y saltan tres veces sobre hogueras de paja.' },
    choices: [
      { label: { en: 'Light the bonfires for all the city', es: 'Encender hogueras para toda la ciudad' }, fx: { wood: -15, happy: 5 } },
      { label: { en: 'Only purify the flocks', es: 'Solo purificar los rebaños' }, fx: { food: 12 } },
    ] },
  { id: 'quirinus', story: true, y: -716, early: 0, age: [1, 1], once: true, date: { en: '716 BC', es: '716 a. C.' },
    title: { en: 'Romulus Vanishes in the Storm', es: 'Rómulo desaparece en la tormenta' },
    text: { en: 'Reviewing his army by the Goat\'s Marsh, Romulus is wrapped in a sudden storm cloud and is seen no more. The senators who stood nearest say he was taken up to heaven; some whisper that they tore him apart. Then Proculus Julius swears that Romulus came down to him as the god Quirinus: let Rome be the capital of the world.',
            es: 'Pasando revista a su ejército junto a la Laguna de la Cabra, Rómulo queda envuelto en una nube de tormenta y no se le vuelve a ver. Los senadores que estaban más cerca dicen que subió al cielo; algunos murmuran que lo despedazaron. Entonces Próculo Julio jura que Rómulo bajó a él como el dios Quirino: que Roma sea la capital del mundo.' },
    choices: [
      { label: { en: 'Worship Quirinus on his hill', es: 'Venerar a Quirino en su colina' }, mark: 'quirinus', fx: { stone: -25, happy: 8 } },
      { label: { en: 'Search the senators\' houses', es: 'Registrar las casas de los senadores' }, fx: { food: 40, wood: 30, happy: -6 } },
    ] },
  { id: 'vestal', story: true, y: -715, early: 0, age: [1, 1], once: true, seen: 'quirinus', need: 'shrine', date: { en: 'c. 715 BC', es: 'c. 715 a. C.' },
    title: { en: 'Numa and the Vestals', es: 'Numa y las vestales' },
    text: { en: 'Numa Pompilius, the Sabine chosen king for his justice, would turn a warlike people to the gods. He asks for virgins to keep the hearth of Vesta burning for ever, paid from the treasury, sworn for thirty years, honoured above all women (Livy 1.20). If the fire goes out, Rome is in danger.',
            es: 'Numa Pompilio, el sabino elegido rey por su justicia, quiere volver hacia los dioses a un pueblo guerrero. Pide vírgenes que mantengan encendido para siempre el hogar de Vesta, pagadas por el tesoro, consagradas treinta años y honradas por encima de todas las mujeres (Tito Livio 1.20). Si el fuego se apaga, Roma corre peligro.' },
    choices: [
      { label: { en: 'Endow the order', es: 'Dotar la orden' }, fx: { stone: -20, happy: 12 } },
      { label: { en: 'Not yet: let the households keep the fire', es: 'Todavía no: que cada casa guarde el fuego' }, fx: { happy: -7 } },
    ] },
  { id: 'asylum', story: true, y: -752, early: 30, age: [0, 0], once: true, minPop: 10, date: { en: 'c. 752 BC', es: 'c. 752 a. C.' },
    title: { en: 'The Asylum of Romulus', es: 'El Asilo de Rómulo' },
    text: { en: 'Between the two summits of the Capitoline, Romulus may open a sanctuary for outlaws and runaways, so the empty city fills with men.',
            es: 'Entre las dos cumbres del Capitolio, Rómulo puede abrir un santuario para proscritos y fugitivos, y así llenar de hombres la ciudad vacía.' },
    choices: [
      { label: { en: 'Open the Asylum', es: 'Abrir el Asilo' }, mark: 'asylum', fx: { pop: 6, happy: -6 } },
      { label: { en: 'Keep the city for its founders', es: 'Reservar la ciudad a sus fundadores' }, fx: { happy: 5 } },
    ] },
  { id: 'spolia', story: true, y: -752, early: 30, age: [0, 1], once: true, minPop: 12, seen: 'asylum', date: { en: 'c. 752 BC', es: 'c. 752 a. C.' },
    title: { en: 'The Spolia Opima', es: 'Los spolia opima' },
    text: { en: 'Romulus has slain King Acron of Caenina in single combat. He may hang the armour on an oak for Jupiter Feretrius, the first temple of Rome.',
            es: 'Rómulo ha matado en combate singular al rey Acrón de Caenina. Puede colgar su armadura en un roble para Júpiter Feretrio: el primer templo de Roma.' },
    choices: [
      { label: { en: 'Dedicate the spoils', es: 'Consagrar los despojos' }, mark: 'feretrius', triumph: true, fx: { wood: -15, happy: 10 } },
      { label: { en: 'Melt the bronze for tools', es: 'Fundir el bronce para herramientas' }, fx: { stone: 15, happy: -3 } },
    ] },
  { id: 'sabinae', story: true, y: -750, early: 30, age: [0, 0], once: true, minPop: 15, seen: 'spolia', date: { en: 'the Consualia, 21 August, c. 750 BC', es: 'las Consualia, 21 de agosto, c. 750 a. C.' },
    title: { en: 'The Feast of Consus', es: 'La fiesta de Conso' },
    text: { en: 'A city of men has no future, and the neighbours will not give their daughters to outlaws. So Romulus proclaims games for the god Consus and invites the Sabines with their families. At his signal, the young men are to seize the Sabine girls. The fathers will come back with spears.',
            es: 'Una ciudad de hombres no tiene futuro, y los vecinos no dan sus hijas a proscritos. Así que Rómulo proclama juegos en honor del dios Conso e invita a los sabinos con sus familias. A su señal, los jóvenes raptarán a las muchachas sabinas. Los padres volverán con lanzas.' },
    choices: [
      { label: { en: 'Give the signal', es: 'Dar la señal' }, ludi: true, fx: { pop: 10, happy: -4 } },
      { label: { en: 'Ask for brides by treaty, with gifts', es: 'Pedir esposas por tratado, con regalos' }, ludi: true, fx: { food: -30, wood: -25, pop: 4, happy: 3 } },
    ] },
  { id: 'tarpeia', story: true, y: -749, early: 30, age: [0, 0], once: true, minPop: 15, seen: 'sabinae', date: { en: 'c. 749 BC', es: 'c. 749 a. C.' },
    title: { en: 'Tarpeia Opens the Citadel', es: 'Tarpeya abre la ciudadela' },
    text: { en: 'King Titus Tatius brings the Sabines down on Rome. Tarpeia, daughter of the Capitol\'s commander, opens a gate at night for what the Sabines wear on their left arms. She means their gold bracelets; they crush her under their shields. The Sabines hold the Capitol, and the cliff where she died will be called the Tarpeian Rock.',
            es: 'El rey Tito Tacio lanza a los sabinos contra Roma. Tarpeya, hija del comandante del Capitolio, abre de noche una puerta a cambio de lo que los sabinos llevan en el brazo izquierdo. Ella quiere sus brazaletes de oro; ellos la aplastan bajo sus escudos. Los sabinos toman el Capitolio, y la roca donde murió se llamará la Roca Tarpeya.' },
    choices: [
      { label: { en: 'Storm the Capitol at once', es: 'Asaltar el Capitolio de inmediato' }, siege: true, fx: { pop: -6, happy: 3 } },
      { label: { en: 'Hold the Palatine and let them come', es: 'Defender el Palatino y esperarlos' }, siege: true, fx: { food: -35, happy: -4 } },
    ] },
  { id: 'veii', age: [0, 2], until: -396, minPop: 25, date: { en: 'wars of 8th–5th c. BC; Veii fell 396 BC', es: 'guerras de los siglos VIII–V a. C.; Veyes cayó en el 396 a. C.' },
    title: { en: 'War with Veii', es: 'Guerra con Veyes' },
    text: { en: 'The Etruscan city of Veii, across the Tiber, raids the salt-beds at the river mouth.',
            es: 'La ciudad etrusca de Veyes, al otro lado del Tíber, asalta las salinas de la desembocadura.' },
    choices: [
      { label: { en: 'March out', es: 'Salir a luchar' }, triumph: true, fx: { pop: -5, wood: 30, stone: 20 } },
      { label: { en: 'Buy a truce', es: 'Comprar una tregua' }, fx: { food: -30 } },
      { label: { en: 'Hold the walls (better with 10+ wall sections)', es: 'Defender las murallas (mejor con 10+ tramos)' }, siege: true, fx: { food: -10, happy: -6 },
        fxFn: s => wallCount(s) >= 10 ? { happy: 4 } : { food: -10 - 2 * (10 - wallCount(s)), happy: -6 } },
    ] },
  { id: 'tarquin', gate: true, y: -509, age: [1, 1], once: true, date: { en: '509 BC (Livy 1.57–2.5)', es: '509 a. C. (Tito Livio 1.57–2.5)' },
    title: { en: 'Lucretia, Brutus and the End of the Kings', es: 'Lucrecia, Bruto y el fin de los reyes' },
    text: { en: 'Sextus, the king\'s son, has outraged Lucretia; she has named him to her father and husband and died by her own hand. Lucius Junius Brutus drew the dagger from her wound and swore that no king would rule Rome again. While Tarquin the Proud besieges Ardea, the people shut the gates against him, and two consuls, chosen each year, will rule in his place. What becomes of the king\'s property?',
            es: 'Sexto, el hijo del rey, ha ultrajado a Lucrecia; ella lo ha denunciado ante su padre y su esposo y se ha dado muerte. Lucio Junio Bruto sacó el puñal de la herida y juró que ningún rey volvería a gobernar Roma. Mientras Tarquinio el Soberbio asedia Ardea, el pueblo le cierra las puertas, y dos cónsules, elegidos cada año, gobernarán en su lugar. ¿Qué se hace con los bienes del rey?' },
    choices: [
      { label: { en: 'Give the king\'s goods to the people to plunder', es: 'Entregar los bienes del rey al saqueo del pueblo' }, fx: { gold: -25, happy: 12 } },
      { label: { en: 'Reap his field by the Tiber and throw the grain into the river (the tale says it grew into the Tiber Island; his field becomes the Campus Martius)', es: 'Segar su campo junto al Tíber y arrojar el grano al río (dicen que de él nació la isla Tiberina; su campo será el Campo de Marte)' }, mark: 'campus', fx: { food: -40, happy: 6 } },
      { label: { en: 'Return his goods to his envoys, as the Senate first voted', es: 'Devolver sus bienes a sus enviados, como votó primero el Senado' }, fx: { gold: 30, happy: -12 } },
    ] },
  { id: 'camillus', story: true, early: 0, seen: 'cincinnatus', y: -396, age: [2, 2], once: true, minPop: 80, date: { en: '396 BC (Livy 5.19–22)', es: '396 a. C. (Tito Livio 5.19–22)' },
    title: { en: 'Camillus Takes Veii', es: 'Camilo toma Veyes' },
    text: { en: 'For ten summers and winters, like the Greeks at Troy, Rome has besieged Veii, the great Etruscan city across the Tiber; for the first time her soldiers are paid to stay in the field. The dictator Marcus Furius Camillus proposes a tunnel under the walls, up into the temple of Juno on Veii\'s citadel.',
            es: 'Durante diez veranos e inviernos, como los griegos ante Troya, Roma ha asediado Veyes, la gran ciudad etrusca al otro lado del Tíber; por primera vez sus soldados cobran por seguir en campaña. El dictador Marco Furio Camilo propone un túnel bajo las murallas hasta el templo de Juno en la ciudadela de Veyes.' },
    choices: [
      { label: { en: 'Dig the tunnel and share out Veii\'s land among the people', es: 'Cavar el túnel y repartir la tierra de Veyes entre el pueblo' }, keep: 'veientanus', triumph: true, lasting: { en: 'Veii\'s fields: harvests +5%', es: 'los campos de Veyes: cosechas +5%' }, fx: { wood: -40, pop: -4, happy: 8 } },
      { label: { en: 'Pay the army through another winter and wait for hunger to open the gates', es: 'Pagar al ejército otro invierno y esperar a que el hambre abra las puertas' }, fx: { gold: -40, happy: -3 } },
      { label: { en: 'Make peace with Veii and bring the legions home', es: 'Hacer la paz con Veyes y traer a casa las legiones' }, fx: { happy: -8 } },
    ] },
  { id: 'gauls', story: true, early: 0, seen: 'camillus', y: -390, age: [2, 2], once: true, minPop: 120, date: { en: '18 July 390 BC (Allia)', es: '18 de julio del 390 a. C. (Alia)' },
    title: { en: 'Brennus and the Gauls', es: 'Breno y los galos' },
    text: { en: 'The Senones under Brennus have routed the legions at the Allia, and the survivors fled to Veii. The city lies open: the old senators wait in their chairs in the Forum, the young hold the Capitol. One night the Gauls climb the cliff, and only the sacred geese of Juno, spared in the famine, wake Marcus Manlius in time (Livy 5.38–47).',
            es: 'Los senones de Breno han derrotado a las legiones en el Alia, y los supervivientes han huido a Veyes. La ciudad queda abierta: los viejos senadores esperan en sus sillas en el Foro, los jóvenes defienden el Capitolio. Una noche los galos trepan por el acantilado, y solo las ocas sagradas de Juno, respetadas en la hambruna, despiertan a tiempo a Marco Manlio (Tito Livio 5.38–47).' },
    choices: [
      { label: { en: 'Pay the ransom (−gold). "Vae victis!"', es: 'Pagar el rescate (−oro). «¡Ay de los vencidos!»' }, fx: { gold: -80, happy: -5 } },
      { label: { en: 'Hold the walls (stronger with 20+ sections)', es: 'Defender las murallas (más fuerte con 20+ tramos)' }, siege: true, fx: { pop: -20, happy: 2 }, keep: 'moneta',
        lasting: { en: 'Juno\'s geese are honoured: her temple as Moneta (344 BC) becomes Rome\'s mint, gold +5%', es: 'Se honra a los gansos de Juno: su templo como Moneta (344 a. C.) será la ceca de Roma, oro +5%' },
        fxFn: s => wallCount(s) >= 20 ? { pop: -3, happy: 8 } : { pop: -25, happy: -8 } },
    ] },

  { id: 'secession', story: true, early: 0, seen: 'cocles', y: -494, age: [2, 2], once: true, minPop: 90, date: { en: '494 BC', es: '494 a. C.' },
    title: { en: 'The Secession of the Plebs', es: 'La secesión de la plebe' },
    text: { en: 'Crushed by debt, and sold into bondage when they cannot pay, the plebs march out of the city to the Sacred Mount, three miles away, and will neither work nor fight. The Senate sends Menenius Agrippa, who tells them a fable: once the limbs refused to feed the idle belly, and the whole body wasted away (Livy 2.32).',
            es: 'Aplastada por las deudas, y vendida como esclava cuando no puede pagar, la plebe sale de la ciudad hasta el Monte Sacro, a tres millas, y no quiere trabajar ni combatir. El Senado envía a Menenio Agripa, que les cuenta una fábula: una vez los miembros se negaron a alimentar al vientre ocioso, y todo el cuerpo se consumió (Tito Livio 2.32).' },
    choices: [
      { label: { en: 'Grant them tribunes of the plebs, sacred and inviolable', es: 'Concederles tribunos de la plebe, sagrados e inviolables' }, keep: 'tribunes', fx: { gold: -40, happy: 4 },
        lasting: { en: 'for good: +4 happiness', es: 'para siempre: +4 felicidad' } },
      { label: { en: 'Send Menenius and his fable; they come back grumbling', es: 'Enviar a Menenio con su fábula; vuelven refunfuñando' }, fx: { happy: -10 } },
    ] },
  { id: 'coriolanus', story: true, early: 0, seen: 'secession', y: -491, age: [2, 2], once: true, minPop: 60, date: { en: '491–488 BC (Livy 2.39–40)', es: '491–488 a. C. (Tito Livio 2.39–40)' },
    title: { en: 'Coriolanus at the Gates', es: 'Coriolano ante las puertas' },
    text: { en: 'Gnaeus Marcius, called Coriolanus for the town he took, would have sold the people grain only if they gave up their tribunes. Exiled for it, he has gone over to the Volsci and leads their army to the Cluilian Ditch, five miles from Rome. The Senate\'s envoys and the priests have been turned away.',
            es: 'Cneo Marcio, llamado Coriolano por la ciudad que tomó, solo quería vender grano al pueblo si renunciaba a sus tribunos. Desterrado por ello, se ha pasado a los volscos y lleva su ejército hasta la fosa Cluilia, a cinco millas de Roma. Los enviados del Senado y los sacerdotes han sido rechazados.' },
    choices: [
      { label: { en: 'Send his mother Veturia and his wife to plead, and raise a temple to Fortuna Muliebris where he turned back', es: 'Enviar a su madre Veturia y a su esposa a suplicar, y alzar un templo a la Fortuna Muliebris donde él se volvió' }, fx: { stone: -20, happy: 8 } },
      { label: { en: 'Meet the Volsci at the walls', es: 'Esperar a los volscos en las murallas' }, siege: true, fx: { pop: -8, happy: 3 } },
    ] },
  { id: 'cincinnatus', story: true, early: 0, seen: 'coriolanus', y: -458, age: [2, 2], once: true, minPop: 110, date: { en: '458 BC', es: '458 a. C.' },
    title: { en: 'Cincinnatus at the Plough', es: 'Cincinato en el arado' },
    text: { en: 'The Aequi have trapped a consul and his army in a valley on Mount Algidus. The Senate\'s envoys cross the Tiber and find Lucius Quinctius Cincinnatus at work on his four acres, digging or ploughing. His wife brings his toga from the hut; he wipes off the dust and is hailed dictator (Livy 3.26).',
            es: 'Los ecuos han encerrado a un cónsul y a su ejército en un valle del monte Álgido. Los enviados del Senado cruzan el Tíber y encuentran a Lucio Quincio Cincinato trabajando sus cuatro yugadas, cavando o arando. Su esposa le trae la toga de la cabaña; él se sacude el polvo y es aclamado dictador (Tito Livio 3.26).' },
    choices: [
      { label: { en: 'Name him dictator: he wins in sixteen days and goes home to his plough', es: 'Nombrarlo dictador: vence en dieciséis días y vuelve a su arado' }, triumph: true, fx: { food: -25, happy: 6, gold: 25 } },
      { label: { en: 'Let the consul fight his own way out', es: 'Que el cónsul se abra paso él solo' }, fx: { pop: -12, happy: -4 } },
    ] },
  { id: 'caudine', story: true, early: 0, seen: 'torquatus', y: -321, age: [2, 3], once: true, minPop: 140, date: { en: '321 BC', es: '321 a. C.' },
    title: { en: 'The Caudine Forks', es: 'Las Horcas Caudinas' },
    text: { en: 'Tricked by false shepherds, both consular armies march into a narrow wooded pass near Caudium, and find both ends blocked. The Samnite general Gavius Pontius offers the Romans their lives, if they lay down their arms and pass, one by one, under a yoke of spears (Livy 9.2–6).',
            es: 'Engañados por falsos pastores, los dos ejércitos consulares entran en un estrecho desfiladero boscoso cerca de Caudio, y encuentran cerradas ambas salidas. El general samnita Gavio Poncio ofrece a los romanos la vida si dejan las armas y pasan, uno a uno, bajo un yugo de lanzas (Tito Livio 9.2–6).' },
    choices: [
      { label: { en: 'Pass under the yoke: shame, but the men come home', es: 'Pasar bajo el yugo: vergüenza, pero los hombres vuelven' }, fx: { happy: -10 } },
      { label: { en: 'Refuse and try to break out', es: 'Negarse e intentar romper el cerco' }, fx: { pop: -28, gold: -20, happy: 2 } },
    ] },
  { id: 'torquatus', story: true, early: 0, seen: 'gauls', y: -340, age: [2, 2], once: true, minPop: 120, date: { en: '340 BC', es: '340 a. C.' },
    title: { en: 'The Son of Manlius Torquatus', es: 'El hijo de Manlio Torcuato' },
    text: { en: 'In the war with the Latins the consuls forbid any man to leave the ranks. A Latin horseman taunts the young Titus Manlius, son of the consul; he rides out, kills him and brings the spoils to his father\'s tent. The consul is Titus Manlius Torquatus himself, and the army waits to see what he will do (Livy 8.7).',
            es: 'En la guerra con los latinos los cónsules prohíben a todos salir de las filas. Un jinete latino provoca al joven Tito Manlio, hijo del cónsul; él sale, lo mata y lleva los despojos a la tienda de su padre. El cónsul es el propio Tito Manlio Torcuato, y el ejército espera a ver qué hará (Tito Livio 8.7).' },
    choices: [
      { label: { en: 'Order is order: the lictors bind him (iron discipline)', es: 'La orden es la orden: los lictores lo atan (disciplina de hierro)' }, keep: 'torquatus', fx: { happy: -8 },
        lasting: { en: 'for good: +5% stone', es: 'para siempre: +5% piedra' } },
      { label: { en: 'Crown him for his courage and forgive', es: 'Coronarlo por su valor y perdonar' }, fx: { happy: 5, gold: -15 } },
    ] },
  { id: 'pyrrhus', story: true, early: 0, seen: 'caudine', y: -280, age: [2, 3], once: true, minPop: 150, date: { en: '280–275 BC', es: '280–275 a. C.' },
    title: { en: 'Pyrrhus and his Elephants', es: 'Pirro y sus elefantes' },
    text: { en: 'King Pyrrhus of Epirus, cousin of Alexander, has crossed to Italy with elephants the Romans have never seen, and beaten them at Heraclea and Asculum, at a cost that made him say: another such victory and I am lost. His envoy Cineas offers peace; old blind Appius Claudius is carried into the Senate to speak against it (Plutarch, Pyrrhus 19–21).',
            es: 'El rey Pirro del Epiro, primo de Alejandro, ha cruzado a Italia con elefantes que los romanos nunca habían visto, y los ha vencido en Heraclea y Ásculo, a un precio que le hizo decir: otra victoria así y estoy perdido. Su enviado Cineas ofrece la paz; el viejo y ciego Apio Claudio se hace llevar al Senado para hablar en contra (Plutarco, Pirro 19–21).' },
    choices: [
      { label: { en: 'No peace while he stands in Italy: fight on to Beneventum', es: 'Ninguna paz mientras pise Italia: luchar hasta Benevento' }, triumph: true, keep: 'tarentum', lasting: { en: 'Tarentum and the Greek south pay tribute: gold +5%', es: 'Tarento y el sur griego pagan tributo: oro +5%' }, fx: { pop: -10, gold: 50, happy: 5 } },
      { label: { en: 'Accept Cineas\'s terms', es: 'Aceptar las condiciones de Cineas' }, fx: { gold: -30, happy: -5 } },
    ] },

  // The Expansion (264–27 BC): the wars with Carthage, then the Republic's long crisis
  { id: 'hannibal', story: true, seen: 'mylae', early: 6, y: -218, age: [3, 3], once: true, minPop: 150, date: { en: '218 BC', es: '218 a. C.' },
    title: { en: 'Hannibal Crosses the Alps', es: 'Aníbal cruza los Alpes' },
    text: { en: 'From New Carthage in Spain, Hannibal marches over the Pyrenees, across the Rhône and through the snows of the Alps with some 26,000 men and his elephants, and comes down into the Po valley. The Senate must answer.',
            es: 'Desde Cartago Nova, en Hispania, Aníbal cruza los Pirineos, el Ródano y las nieves de los Alpes con unos 26 000 hombres y sus elefantes, y baja al valle del Po. El Senado debe responder.' },
    choices: [
      { label: { en: 'Levy a new legion at once', es: 'Reclutar de inmediato una nueva legión' }, legion: 1, fx: { gold: -40, food: -30, pop: -8 } },
      { label: { en: 'Trust the allies and the walls', es: 'Confiar en los aliados y en las murallas' }, fx: { happy: -6 } },
    ] },
  { id: 'cannae', story: true, early: 6, y: -216, after: -232, seen: 'hannibal', age: [3, 3], once: true, minPop: 150, date: { en: '2 August 216 BC', es: '2 de agosto del 216 a. C.' },
    title: { en: 'Cannae', es: 'Cannas' },
    text: { en: 'The consul Varro gives battle at Cannae. Hannibal\'s centre gives way, his wings close, and some 50,000 Romans fall in a single afternoon. Maharbal urges him to march on Rome; Hannibal waits. In the city, the Senate meets.',
            es: 'El cónsul Varrón presenta batalla en Cannas. El centro de Aníbal cede, sus alas se cierran y unos 50 000 romanos caen en una sola tarde. Maharbal le insta a marchar sobre Roma; Aníbal espera. En la ciudad, se reúne el Senado.' },
    choices: [
      { label: { en: 'No ransom, no talk of peace: the war goes on', es: 'Ni rescate ni paz: la guerra continúa' }, keep: 'resolve', fx: { pop: -20, happy: -8 },
        lasting: { en: 'for good: +8% odds in every campaign', es: 'para siempre: +8% de probabilidad en cada campaña' } },
      { label: { en: 'Ransom the prisoners and seek terms', es: 'Rescatar a los prisioneros y pedir la paz' }, fx: { gold: -60, happy: -3 } },
    ] },
  { id: 'adportas', story: true, early: 4, y: -211, seen: 'cannae', age: [3, 3], once: true, minPop: 150, date: { en: '211 BC', es: '211 a. C.' },
    title: { en: 'Hannibal ad Portas', es: 'Aníbal a las puertas' },
    text: { en: 'To draw the legions away from Capua, Hannibal marches on Rome and camps three miles from the Colline Gate with his cavalry. Mothers sweep the temple floors with their hair. Livy says the very field he camped on was sold in the Forum that week, at full price.',
            es: 'Para apartar a las legiones de Capua, Aníbal marcha sobre Roma y acampa a tres millas de la puerta Colina con su caballería. Las madres barren con sus cabellos el suelo de los templos. Tito Livio cuenta que el campo mismo donde acampó se vendió esa semana en el Foro, a precio entero.' },
    choices: [
      { label: { en: 'Man the walls, and sell his camp at full price', es: 'Guarnecer las murallas y vender su campamento a precio entero' }, siege: true, fx: { food: -40, happy: 4 } },
      { label: { en: 'Recall a legion from Capua to guard the city', es: 'Traer una legión de Capua para guardar la ciudad' }, legion: 1, fx: { happy: -4 } },
    ] },
  { id: 'zama', story: true, early: 6, y: -202, seen: 'cannae', age: [3, 3], once: true, minPop: 150, date: { en: '202 BC', es: '202 a. C.' },
    title: { en: 'Scipio at Zama', es: 'Escipión en Zama' },
    text: { en: 'Young Publius Cornelius Scipio has taken New Carthage and carried the war to Africa. Recalled to defend his city, Hannibal meets him at Zama; Scipio opens lanes in his lines and the elephants run harmlessly through.',
            es: 'El joven Publio Cornelio Escipión ha tomado Cartago Nova y ha llevado la guerra a África. Llamado a defender su ciudad, Aníbal se enfrenta a él en Zama; Escipión abre pasillos en sus filas y los elefantes los cruzan sin daño.' },
    choices: [
      { label: { en: 'A triumph for Scipio Africanus', es: 'Un triunfo para Escipión el Africano' }, triumph: true, fx: { gold: 90, happy: 8 } },
      { label: { en: 'Demand a crushing indemnity', es: 'Exigir una indemnización aplastante' }, fx: { gold: 160, happy: -2 } },
    ] },
  { id: 'delenda', story: true, seen: 'zama', early: 6, y: -150, age: [3, 3], once: true, minPop: 180, date: { en: '150 BC', es: '150 a. C.' },
    title: { en: 'Carthago Delenda Est', es: 'Carthago delenda est' },
    text: { en: 'Old Cato drops fresh figs from Carthage on the Senate floor: they were picked three days ago, so close is the enemy. Every speech he makes, on any subject, ends the same way: "Carthage must be destroyed."',
            es: 'El viejo Catón deja caer en el Senado higos frescos de Cartago: fueron cogidos hace tres días, tan cerca está el enemigo. Cada discurso suyo, sobre cualquier asunto, termina igual: «Cartago debe ser destruida».' },
    choices: [
      { label: { en: 'Agree with Cato: a third war', es: 'Dar la razón a Catón: una tercera guerra' }, triumph: true, fx: { gold: 70, pop: -12, happy: 4 } },
      { label: { en: 'Side with Scipio Nasica: a rival keeps Rome sharp', es: 'Ponerse de parte de Escipión Nasica: un rival mantiene alerta a Roma' }, fx: { gold: 30, happy: -3 } },
    ] },
  { id: 'gracchi', story: true, seen: 'delenda', early: 6, y: -133, age: [3, 3], once: true, minPop: 200, date: { en: '133 BC', es: '133 a. C.' },
    title: { en: 'The Law of Tiberius Gracchus', es: 'La ley de Tiberio Graco' },
    text: { en: 'The tribune Tiberius Gracchus would give the public land, grabbed by the rich, back to landless farmers who once filled the legions. Senators with clubs are already gathering on the Capitol.',
            es: 'El tribuno Tiberio Graco quiere devolver la tierra pública, acaparada por los ricos, a los campesinos sin tierra que antes llenaban las legiones. Senadores armados con garrotes se reúnen ya en el Capitolio.' },
    choices: [
      { label: { en: 'Pass the land law', es: 'Aprobar la ley agraria' }, keep: 'agraria', fx: { happy: 9, gold: -40, food: 30 },
        lasting: { en: 'for good: the poor farm the public land, +3 happiness', es: 'para siempre: los pobres cultivan la tierra pública, +3 felicidad' } },
      { label: { en: 'Stand with the Senate', es: 'Ponerse del lado del Senado' }, fx: { happy: -8, gold: 30 } },
    ] },
  { id: 'mylae', story: true, early: 6, y: -260, age: [3, 3], once: true, minPop: 150, date: { en: '260 BC (Polybius 1.20–23)', es: '260 a. C. (Polibio 1.20–23)' },
    title: { en: 'Duilius at Mylae', es: 'Duilio en Milas' },
    text: { en: 'Rome has never had a war fleet. A Carthaginian quinquereme runs aground, and the Romans copy it plank by plank: a hundred and twenty ships in sixty days, rowers trained on benches set up on the beach. The consul Gaius Duilius fits the prows with the corvus, a boarding bridge with an iron spike, and meets Carthage off Mylae.',
            es: 'Roma nunca ha tenido una flota de guerra. Una quinquerreme cartaginesa encalla, y los romanos la copian tabla a tabla: ciento veinte naves en sesenta días, con los remeros entrenándose en bancos montados en la playa. El cónsul Cayo Duilio arma las proas con el corvus, un puente de abordaje con un garfio de hierro, y sale al encuentro de Cartago frente a Milas.' },
    choices: [
      { label: { en: 'Build the fleet and board them: the first sea triumph', es: 'Construir la flota y abordarlos: el primer triunfo naval' }, triumph: true, mark: 'rostrata', fx: { wood: -60, gold: -20, happy: 7 } },
      { label: { en: 'Stay a land power and fight on in Sicily', es: 'Seguir siendo una potencia de tierra y luchar en Sicilia' }, fx: { pop: -12, happy: -3 } },
    ] },
  { id: 'mithridates', story: true, seen: 'marius', early: 6, y: -88, age: [3, 3], once: true, minPop: 220, date: { en: '88 BC (Appian, Mithridatic Wars 22–23)', es: '88 a. C. (Apiano, Guerras mitridáticas 22–23)' },
    title: { en: 'The Asian Vespers', es: 'Las Vísperas asiáticas' },
    text: { en: 'Mithridates VI of Pontus sends secret letters to every city of Asia: on the thirtieth day, kill every Roman and Italian, women and children too. Some eighty thousand die in a day. Greece goes over to him, and Athens opens its gates. The Senate gives the war to Sulla; the people give it to Marius. Sulla marches his legions on Rome, the first Roman ever to do so.',
            es: 'Mitrídates VI del Ponto envía cartas secretas a todas las ciudades de Asia: el trigésimo día, matad a todo romano e itálico, también a mujeres y niños. Unos ochenta mil mueren en un solo día. Grecia se pasa a su lado, y Atenas le abre las puertas. El Senado da la guerra a Sula; el pueblo, a Mario. Sula marcha con sus legiones sobre Roma, el primer romano que lo hace.' },
    choices: [
      { label: { en: 'Send Sulla east, even at the cost of civil war', es: 'Enviar a Sula a Oriente, aunque cueste una guerra civil' }, fx: { pop: -18, gold: -60, happy: -6 } },
      { label: { en: 'Buy peace from the king (Asia and Greece are lost until your legions retake them)', es: 'Comprar la paz al rey (Asia y Grecia se pierden hasta que tus legiones las recuperen)' }, loseLand: ['asia', 'graecia'], fx: { gold: -20, happy: -4 } },
    ] },
  { id: 'rubicon', story: true, seen: 'pirates', early: 6, y: -49, age: [3, 3], once: true, minPop: 250, date: { en: '10 January 49 BC (Suetonius, Caesar 31–33)', es: '10 de enero del 49 a. C. (Suetonio, César 31–33)' },
    title: { en: 'The Die Is Cast', es: 'La suerte está echada' },
    text: { en: 'Gaul is conquered after eight years of war. The Senate orders Caesar to give up his army; to lead it out of his province is treason. At night, at the little river Rubicon, he hesitates, then crosses with a single legion: "Let the die be cast." Pompey and most of the Senate flee Rome.',
            es: 'La Galia está conquistada tras ocho años de guerra. El Senado ordena a César que renuncie a su ejército; sacarlo de su provincia es traición. De noche, ante el riachuelo Rubicón, duda, y luego cruza con una sola legión: «Que la suerte quede echada». Pompeyo y casi todo el Senado huyen de Roma.' },
    choices: [
      { label: { en: 'Open the gates to Caesar: four triumphs, and a new calendar (46 BC)', es: 'Abrir las puertas a César: cuatro triunfos y un calendario nuevo (46 a. C.)' }, keep: 'julian', triumph: true, fx: { gold: -40, happy: 5 },
        lasting: { en: 'for good: the Julian calendar, harvests +5%', es: 'para siempre: el calendario juliano, cosechas +5%' } },
      { label: { en: 'Stand with Pompey and the Senate', es: 'Ponerse del lado de Pompeyo y el Senado' }, fx: { pop: -20, gold: 30, happy: -6 } },
    ] },
  { id: 'ides', story: true, seen: 'rubicon', early: 4, y: -44, age: [3, 3], once: true, minPop: 250, date: { en: '15 March 44 BC (Suetonius, Caesar 80–82)', es: '15 de marzo del 44 a. C. (Suetonio, César 80–82)' },
    title: { en: 'The Ides of March', es: 'Los idus de marzo' },
    text: { en: 'Dictator for life, Caesar goes to the Senate meeting in Pompey\'s theatre, though a seer warned him of this day. Some sixty senators, Brutus and Cassius among them, close around him; he falls, with twenty-three wounds, at the foot of Pompey\'s statue. The people, reading his will, find he has left each of them three hundred sesterces.',
            es: 'Dictador perpetuo, César acude a la sesión del Senado en el teatro de Pompeyo, aunque un adivino le advirtió de este día. Unos sesenta senadores, entre ellos Bruto y Casio, lo rodean; cae con veintitrés heridas al pie de la estatua de Pompeyo. El pueblo, al leer su testamento, descubre que ha dejado a cada uno trescientos sestercios.' },
    choices: [
      { label: { en: 'Burn his body in the Forum and raise a temple to the Deified Julius (29 BC)', es: 'Quemar su cuerpo en el Foro y alzar un templo al Divino Julio (29 a. C.)' }, fx: { stone: -40, gold: -30, happy: 8 } },
      { label: { en: 'An amnesty for the assassins, as Cicero urges', es: 'Una amnistía para los asesinos, como pide Cicerón' }, fx: { gold: 20, happy: -6 } },
    ] },
  { id: 'marius', story: true, seen: 'gracchi', early: 6, y: -107, age: [3, 3], once: true, minPop: 200, date: { en: '107 BC', es: '107 a. C.' },
    title: { en: 'Marius Opens the Legions', es: 'Mario abre las legiones' },
    text: { en: 'Gaius Marius, consul and a new man, enlists the head-count: citizens with no property, armed and paid by the state, each carrying his own kit on a forked pole. "Marius\'s mules", the soldiers call themselves.',
            es: 'Cayo Mario, cónsul y hombre nuevo, recluta a los proletarios: ciudadanos sin propiedad, armados y pagados por el Estado, cada uno con su equipo a cuestas en una pértiga. «Mulas de Mario», se llaman a sí mismos.' },
    choices: [
      { label: { en: 'Enlist the landless', es: 'Alistar a los que no tienen tierra' }, keep: 'marius', fx: { happy: 4 },
        lasting: { en: 'for good: legions cost a quarter less', es: 'para siempre: las legiones cuestan un cuarto menos' } },
      { label: { en: 'Keep the old property rule', es: 'Mantener el requisito de propiedad' }, fx: { gold: 20, happy: -3 } },
    ] },
  { id: 'pirates', story: true, seen: 'spartacus', early: 6, y: -67, age: [3, 3], once: true, minPop: 220, date: { en: '67 BC', es: '67 a. C.' },
    title: { en: 'Pompey and the Pirates', es: 'Pompeyo y los piratas' },
    text: { en: 'Cilician pirates seize grain ships and kidnap senators; young Caesar himself was once held for ransom. The Lex Gabinia would give Pompey command of every sea and coast for three years. He needs three months.',
            es: 'Los piratas cilicios capturan barcos de grano y secuestran a senadores; el propio joven César fue retenido por rescate. La ley Gabinia daría a Pompeyo el mando de todos los mares y costas durante tres años. Le bastan tres meses.' },
    choices: [
      { label: { en: 'Pass the Lex Gabinia', es: 'Aprobar la ley Gabinia' }, keep: 'gabinia', fx: { gold: -50 },
        lasting: { en: 'for good: +15% tribute from the provinces', es: 'para siempre: +15% de tributo de las provincias' } },
      { label: { en: 'One man must not hold so much power', es: 'Un solo hombre no debe tener tanto poder' }, fx: { food: -50, happy: -4 } },
    ] },
  { id: 'spartacus', story: true, seen: 'mithridates', early: 6, y: -73, age: [3, 3], once: true, minPop: 220, date: { en: '73–71 BC', es: '73–71 a. C.' },
    title: { en: 'Spartacus', es: 'Espartaco' },
    text: { en: 'Seventy gladiators break out of a school at Capua, led by the Thracian Spartacus. Two years later 70,000 runaway slaves have beaten consular armies the length of Italy.',
            es: 'Setenta gladiadores escapan de una escuela de Capua, guiados por el tracio Espartaco. Dos años después, 70 000 esclavos fugitivos han vencido a ejércitos consulares a lo largo de Italia.' },
    choices: [
      { label: { en: 'Give Crassus eight legions', es: 'Dar a Craso ocho legiones' }, fx: { gold: -60, pop: -10, happy: 3 } },
      { label: { en: 'Recall Pompey from Spain', es: 'Llamar a Pompeyo desde Hispania' }, fx: { gold: -30, happy: -6 } },
    ] },

  // ---- The Empire, 27 BC – AD 96: its chapters come in their years, as the Punic Wars do
  { id: 'marmor', story: true, early: 2, y: -28, age: [4, 4], once: true, minPop: 200, date: { en: '28 BC (Res Gestae 20; Suetonius, Augustus 28)', es: '28 a. C. (Res gestae 20; Suetonio, Augusto 28)' },
    title: { en: 'A City of Marble', es: 'Una ciudad de mármol' },
    text: { en: 'In a single year Octavian restores eighty-two temples of the gods, and the white quarries of Luna, above the Ligurian sea, are opened for Rome. He will boast that he found a city of brick and left it a city of marble.',
            es: 'En un solo año Octavio restaura ochenta y dos templos de los dioses, y se abren para Roma las canteras blancas de Luna, sobre el mar de Liguria. Se jactará de haber encontrado una ciudad de ladrillo y de dejarla de mármol.' },
    choices: [
      { label: { en: 'Open the quarries of Luna', es: 'Abrir las canteras de Luna' }, keep: 'luna', fx: { gold: -60, wood: -40 },
        lasting: { en: 'for good: marble from Luna, stone +10%', es: 'para siempre: mármol de Luna, piedra +10 %' } },
      { label: { en: 'Brick and tufa are Roman enough', es: 'El ladrillo y la toba ya son bastante romanos' }, fx: { gold: 20, happy: -2 } },
    ] },
  { id: 'arapacis', story: true, early: 2, y: -13, age: [4, 4], once: true, minPop: 200, date: { en: '13–9 BC (Res Gestae 12)', es: '13–9 a. C. (Res gestae 12)' },
    title: { en: 'The Altar of Augustan Peace', es: 'El Altar de la Paz Augusta' },
    text: { en: 'Augustus comes home from Spain and Gaul with the provinces quiet, and the Senate votes an altar to Peace on the Campus Martius, carved with the emperor\'s family walking in procession. The gates of Janus are shut, for only the third time since Numa.',
            es: 'Augusto vuelve de Hispania y la Galia con las provincias en calma, y el Senado vota un altar a la Paz en el Campo de Marte, labrado con la familia del emperador en procesión. Se cierran las puertas de Jano, solo por tercera vez desde Numa.' },
    choices: [
      { label: { en: 'Carve the altar in marble', es: 'Labrar el altar en mármol' }, keep: 'pax', fx: { stone: -70, gold: -30 },
        lasting: { en: 'for good: the Augustan peace, +3 happiness', es: 'para siempre: la paz augusta, +3 felicidad' } },
      { label: { en: 'A vote of thanks is enough', es: 'Basta con un voto de gracias' }, fx: { happy: -2 } },
    ] },
  { id: 'divus', story: true, early: 2, y: 14, age: [4, 4], once: true, minPop: 200, date: { en: '19 August AD 14 (Suetonius, Augustus 99–100)', es: '19 de agosto del 14 d. C. (Suetonio, Augusto 99–100)' },
    title: { en: 'Have I Played My Part Well?', es: '¿He representado bien mi papel?' },
    text: { en: 'At Nola, in the room where his father died, Augustus asks for a mirror, has his hair combed, and asks his friends whether he has played the comedy of life well: "then clap, and send me off with applause." A senator swears he saw his spirit rise to heaven from the pyre on the Campus Martius.',
            es: 'En Nola, en la habitación donde murió su padre, Augusto pide un espejo, se hace peinar y pregunta a sus amigos si ha representado bien la comedia de la vida: «entonces aplaudid y despedidme con aplausos». Un senador jura que vio su alma subir al cielo desde la pira del Campo de Marte.' },
    choices: [
      { label: { en: 'Make him a god, with a temple and priests', es: 'Hacerlo dios, con templo y sacerdotes' }, keep: 'divus', fx: { stone: -60, gold: -60 },
        lasting: { en: 'for good: the cult of Divus Augustus, omens +10%', es: 'para siempre: el culto al Divino Augusto, presagios +10 %' } },
      { label: { en: 'A great funeral is honour enough', es: 'Un gran funeral ya es honor suficiente' }, fx: { gold: -20, happy: -2 } },
    ] },
  { id: 'incitatus', story: true, early: 2, y: 39, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 37–41 (Suetonius, Caligula 55; Cassius Dio 59.14)', es: '37–41 d. C. (Suetonio, Calígula 55; Dion Casio 59.14)' },
    title: { en: 'A Horse for Consul', es: 'Un caballo para cónsul' },
    text: { en: 'Caligula gives his racehorse Incitatus a marble stable, an ivory manger, purple blankets and a house with slaves, and invites guests to dine in his name. It is said he meant to make him consul. The Senate laughs only behind closed doors.',
            es: 'Calígula da a su caballo de carreras Incitato un establo de mármol, un pesebre de marfil, mantas de púrpura y una casa con esclavos, e invita a cenar en su nombre. Se dice que pensaba hacerlo cónsul. El Senado solo se ríe a puerta cerrada.' },
    choices: [
      { label: { en: 'Humour the emperor: pay for the stable', es: 'Seguirle la corriente al emperador: pagar el establo' }, fx: { gold: -90, happy: 2 } },
      { label: { en: 'Let the Praetorians grumble', es: 'Dejar que murmuren los pretorianos' }, fx: { happy: -5 } },
    ] },
  { id: 'sejanus', story: true, early: 2, y: 31, age: [4, 4], once: true, minPop: 200, date: { en: '18 October AD 31 (Tacitus, Annals 4; Cassius Dio 58)', es: '18 de octubre del 31 d. C. (Tácito, Anales 4; Dion Casio 58)' },
    title: { en: 'The Fall of Sejanus', es: 'La caída de Sejano' },
    text: { en: 'Tiberius has left Rome for Capri, and Sejanus, prefect of the Praetorians, rules in his name. Now a long letter from the island is read to the Senate: it praises Sejanus at length, then, at the end, orders his arrest. By night he is strangled and his statues dragged through the streets.',
            es: 'Tiberio ha dejado Roma por Capri, y Sejano, prefecto del pretorio, gobierna en su nombre. Ahora se lee al Senado una larga carta de la isla: alaba a Sejano extensamente y, al final, ordena su arresto. Esa noche lo estrangulan y arrastran sus estatuas por las calles.' },
    choices: [
      { label: { en: 'Pay the Praetorians a bounty for their loyalty', es: 'Pagar a los pretorianos una recompensa por su lealtad' }, fx: { gold: -80, happy: 3 } },
      { label: { en: 'Let the trials for treason run on', es: 'Dejar que sigan los juicios por traición' }, fx: { pop: -12, gold: 50, happy: -7 } },
    ] },
  { id: 'portus', story: true, early: 2, y: 42, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 42–64 (Suetonius, Claudius 20)', es: '42–64 d. C. (Suetonio, Claudio 20)' },
    title: { en: 'Claudius\' Harbour', es: 'El puerto de Claudio' },
    text: { en: 'Grain ships from Egypt ride out the winter gales off the Tiber\'s mouth, and Rome goes hungry. Claudius digs a great harbour two miles north of Ostia, with moles reaching out to sea and a lighthouse on the hull of the ship that brought Caligula\'s obelisk, sunk full of concrete.',
            es: 'Los barcos de grano de Egipto capean los temporales de invierno frente a la desembocadura del Tíber, y Roma pasa hambre. Claudio excava un gran puerto dos millas al norte de Ostia, con escolleras que se adentran en el mar y un faro sobre el casco de la nave que trajo el obelisco de Calígula, hundida llena de hormigón.' },
    choices: [
      { label: { en: 'Dig the harbour of Portus', es: 'Excavar el puerto de Portus' }, keep: 'portus', fx: { gold: -100, stone: -60 },
        lasting: { en: 'for good: the grain fleet docks safely, food +5%', es: 'para siempre: la flota del grano atraca segura, comida +5 %' } },
      { label: { en: 'The river mouth has served for centuries', es: 'La desembocadura del río ha servido durante siglos' }, fx: { food: -40 } },
    ] },
  { id: 'teutoburg', story: true, early: 4, y: 9, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 9', es: '9 d. C.' },
    title: { en: 'The Teutoburg Forest', es: 'El bosque de Teutoburgo' },
    text: { en: 'Arminius, a German prince who served in the legions, leads Varus and three legions into the forest and destroys them in three days of rain. For months Augustus beats his head against a door, crying "Quintilius Varus, give me back my legions!"',
            es: 'Arminio, un príncipe germano que sirvió en las legiones, lleva a Varo y a tres legiones al bosque y las destruye en tres días de lluvia. Durante meses Augusto se golpea la cabeza contra una puerta gritando: «¡Quintilio Varo, devuélveme mis legiones!»' },
    choices: [
      { label: { en: 'Raise new legions and avenge them', es: 'Levantar nuevas legiones y vengarlas' }, legion: 1, fx: { gold: -90, pop: -15 } },
      { label: { en: 'Hold the Rhine: let Germania go', es: 'Defender el Rin: renunciar a Germania' }, keep: 'rhenus', fx: { happy: -6 },
        lasting: { en: 'for good: the empire kept within its bounds (Tacitus, Annals 1.11), legions\' upkeep −25%', es: 'para siempre: el imperio dentro de sus límites (Tácito, Anales 1.11), mantenimiento de las legiones −25 %' } },
    ] },
  { id: 'britannia', story: true, early: 4, y: 43, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 43', es: '43 d. C.' },
    title: { en: 'Claudius in Britain', es: 'Claudio en Britania' },
    text: { en: 'Four legions cross the Ocean to Britain. Claudius joins them for sixteen days with war elephants, takes the surrender of eleven kings at Camulodunum, and comes home to be hailed Britannicus.',
            es: 'Cuatro legiones cruzan el Océano hasta Britania. Claudio se une a ellas dieciséis días con elefantes de guerra, recibe la rendición de once reyes en Camuloduno y vuelve a Roma aclamado como Británico.' },
    choices: [
      { label: { en: 'A triumph, elephants and all', es: 'Un triunfo, con elefantes y todo' }, gainLand: 'britannia', triumph: true, fx: { gold: -40, happy: 10 } },
      { label: { en: 'Tin and slaves for the treasury', es: 'Estaño y esclavos para el erario' }, gainLand: 'britannia', fx: { gold: 90, stone: 40, happy: -2 } },
    ] },
  { id: 'greatfire', story: true, early: 0, y: 64, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 64', es: '64 d. C.' },
    title: { en: 'The Great Fire', es: 'El gran incendio' },
    text: { en: 'On the night of 18 July fire breaks out in the shops by the Circus Maximus. It burns for six days; of the fourteen districts only four stand whole. Nero hurries back from Antium and opens his gardens to the homeless. Rumour says he sang of the fall of Troy as Rome burned.',
            es: 'La noche del 18 de julio estalla un fuego en las tiendas junto al Circo Máximo. Arde seis días; de los catorce distritos solo cuatro quedan enteros. Nerón vuelve deprisa de Ancio y abre sus jardines a los sin techo. Se rumorea que cantó la caída de Troya mientras Roma ardía.' },
    choices: [
      { label: { en: 'Rebuild by a new code: wide streets, stone fronts, porticoes', es: 'Reconstruir con un nuevo código: calles anchas, fachadas de piedra, pórticos' }, keep: 'firecode', fx: { stone: -80, gold: -40 },
        lasting: { en: 'for good: fires break out half as often', es: 'para siempre: la mitad de incendios' } },
      { label: { en: 'Build Nero a Golden House on the ashes', es: 'Construir a Nerón una Casa Dorada sobre las cenizas' }, keep: 'aurea', fx: { gold: -120, happy: -8 },
        lasting: { en: 'its lake will one day hold the Colosseum: a third off its price', es: 'su lago acogerá un día el Coliseo: un tercio menos de coste' } },
    ] },
  { id: 'boudica', story: true, early: 0, y: 60, until: 62, land: 'britannia', age: [4, 4], once: true, minPop: 200, date: { en: 'AD 60–61', es: '60–61 d. C.' },
    title: { en: 'Boudica\'s Revolt', es: 'La rebelión de Boudica' },
    text: { en: 'Flogged by Roman officials, her daughters outraged, Boudica, queen of the Iceni, raises the tribes of Britain. Camulodunum, Londinium and Verulamium burn while the governor Suetonius Paulinus is away in the far west, on the island of Mona.',
            es: 'Azotada por funcionarios romanos y ultrajadas sus hijas, Boudica, reina de los icenos, levanta a las tribus de Britania. Camuloduno, Londinium y Verulamio arden mientras el gobernador Suetonio Paulino está lejos, al oeste, en la isla de Mona.' },
    choices: [
      { label: { en: 'Paulinus marches back and gives battle', es: 'Paulino vuelve y presenta batalla' }, fx: { gold: -80, happy: 4 } },
      { label: { en: 'Give up the island', es: 'Abandonar la isla' }, fx: { happy: -8 }, loseLand: 'britannia' },
    ] },
  { id: 'fouremperors', story: true, early: 0, y: 69, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 69', es: '69 d. C.' },
    title: { en: 'The Year of the Four Emperors', es: 'El año de los cuatro emperadores' },
    text: { en: 'Nero is dead and the armies make emperors. Galba is cut down in the Forum, Otho stabs himself after Bedriacum, Vitellius is dragged through the streets. In the East the legions hail Vespasian, a muleteer\'s grandson.',
            es: 'Nerón ha muerto y los ejércitos hacen emperadores. Galba cae asesinado en el Foro, Otón se apuñala tras Bedriaco, Vitelio es arrastrado por las calles. En Oriente las legiones aclaman a Vespasiano, nieto de un arriero.' },
    choices: [
      { label: { en: 'Declare for Vespasian early', es: 'Declararse pronto por Vespasiano' }, fx: { gold: -50, happy: 5 } },
      { label: { en: 'Bar the gates and wait for the winner', es: 'Cerrar las puertas y esperar al vencedor' }, fx: { food: -60, happy: -6 } },
    ] },
  { id: 'jerusalem', story: true, early: 0, y: 70, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 70–71', es: '70–71 d. C.' },
    title: { en: 'Titus Takes Jerusalem', es: 'Tito toma Jerusalén' },
    text: { en: 'After a five-month siege Titus takes Jerusalem and the Temple burns. In 71 he and Vespasian ride in triumph with the golden menorah and the Temple treasure, which will pay for a great amphitheatre where Nero\'s lake stood.',
            es: 'Tras cinco meses de asedio Tito toma Jerusalén y el Templo arde. En el 71 él y Vespasiano desfilan en triunfo con la menorá de oro y el tesoro del Templo, que pagará un gran anfiteatro donde estaba el lago de Nerón.' },
    choices: [
      { label: { en: 'Pay for the amphitheatre with the spoils', es: 'Pagar el anfiteatro con el botín' }, keep: 'spoils', triumph: true, fx: { happy: 4 },
        lasting: { en: 'the Colosseum costs a third less', es: 'el Coliseo cuesta un tercio menos' } },
      { label: { en: 'Into the treasury', es: 'Al erario' }, triumph: true, fx: { gold: 140 } },
    ] },
  { id: 'pecunia', story: true, early: 0, y: 72, age: [4, 4], once: true, minPop: 200, date: { en: 'c. AD 72', es: 'h. 72 d. C.' },
    title: { en: 'Money Does Not Stink', es: 'El dinero no huele' },
    text: { en: 'Civil war has emptied the treasury. Vespasian taxes even the urine that fullers collect from the public latrines to bleach their wool. When his son Titus objects, the emperor holds a coin under his nose: "Pecunia non olet."',
            es: 'La guerra civil ha vaciado el tesoro. Vespasiano grava incluso la orina que los bataneros recogen de las letrinas públicas para blanquear la lana. Cuando su hijo Tito protesta, el emperador le acerca una moneda a la nariz: «Pecunia non olet».' },
    choices: [
      { label: { en: 'Tax the latrines', es: 'Gravar las letrinas' }, keep: 'vectigal', fx: { gold: 60, happy: -4 },
        lasting: { en: 'for good: "money does not stink", gold +5%', es: 'para siempre: «el dinero no huele», oro +5 %' } },
      { label: { en: 'Spare the fullers: Titus is right', es: 'Perdonar a los bataneros: Tito tiene razón' }, fx: { happy: 3 } },
    ] },
  { id: 'vesuvius', story: true, early: 0, y: 79, age: [4, 4], once: true, minPop: 200, date: { en: '24 August AD 79', es: '24 de agosto del 79 d. C.' },
    title: { en: 'Vesuvius', es: 'El Vesubio' },
    text: { en: 'A cloud shaped like a pine rises over Vesuvius; ash and pumice bury Pompeii and Herculaneum. Pliny the Elder sails from Misenum with the fleet to rescue friends and dies on the shore at Stabiae. Ash falls as far as Rome.',
            es: 'Una nube con forma de pino se alza sobre el Vesubio; la ceniza y la piedra pómez sepultan Pompeya y Herculano. Plinio el Viejo zarpa de Miseno con la flota para salvar a sus amigos y muere en la playa de Estabia. La ceniza cae hasta en Roma.' },
    choices: [
      { label: { en: 'Take in the refugees from Campania', es: 'Acoger a los refugiados de Campania' }, fx: { pop: 30, food: -80 } },
      { label: { en: 'Send gold and grain south', es: 'Enviar oro y grano al sur' }, fx: { gold: -60, food: -40, happy: 5 } },
    ] },
  { id: 'plague80', story: true, early: 0, y: 80, age: [4, 4], once: true, minPop: 200, date: { en: 'AD 80', es: '80 d. C.' },
    title: { en: 'Plague under Titus', es: 'La peste bajo Tito' },
    text: { en: 'A second fire burns the Capitol and the Pantheon, and a plague "such as had hardly ever been known" follows. Titus, Suetonius says, tried every remedy, human and divine, and comforted the people like a father.',
            es: 'Un segundo incendio quema el Capitolio y el Panteón, y le sigue una peste «como apenas se había conocido». Tito, cuenta Suetonio, probó todo remedio, humano y divino, y consoló al pueblo como un padre.' },
    choices: [
      { label: { en: 'Physicians, sacrifices and the emperor\'s purse', es: 'Médicos, sacrificios y la bolsa del emperador' }, fxFn: s => ({ gold: -70, pop: -Math.round(s.pop * 0.04) }) },
      { label: { en: 'Close the baths and the markets', es: 'Cerrar las termas y los mercados' }, fxFn: s => ({ pop: -Math.round(s.pop * 0.08), happy: -5 }) },
    ] },
  { id: 'hundreddays', story: true, early: 0, y: 80, need: 'colosseum', age: [4, 4], once: true, minPop: 200, date: { en: 'AD 80', es: '80 d. C.' },
    title: { en: 'The Hundred Days', es: 'Los cien días' },
    text: { en: 'Titus dedicates the Flavian Amphitheatre with a hundred days of games: nine thousand beasts are killed, gladiators fight, and the arena is flooded for a sea battle. Tokens thrown to the crowd are good for food, clothes and even slaves.',
            es: 'Tito inaugura el Anfiteatro Flavio con cien días de juegos: mueren nueve mil fieras, luchan los gladiadores y la arena se inunda para una batalla naval. A la multitud se le arrojan fichas que valen comida, ropa e incluso esclavos.' },
    choices: [
      { label: { en: 'Open the games', es: 'Abrir los juegos' }, games: true, fx: { gold: -100, food: -100, happy: 12 } },
      { label: { en: 'Keep the dedication modest', es: 'Una inauguración modesta' }, fx: { happy: -3 } },
    ] },
  // fortune in the Golden Age: Trajan's alimenta, Hadrian's grief for Antinous, Galen in Rome
  { id: 'alimenta', y: 101, until: 117, age: [5, 5], once: true, minPop: 150, date: { en: 'AD 101–117', es: '101–117 d. C.' },
    title: { en: "Trajan's Alimenta", es: 'Los alimenta de Trajano' },
    text: { en: 'Trajan lends money to the landowners of Italy at low interest, and the interest feeds the poor children of their towns. A relief in the Forum shows the emperor among grateful mothers.',
            es: 'Trajano presta dinero a los terratenientes de Italia a bajo interés, y los intereses alimentan a los niños pobres de sus ciudades. Un relieve en el Foro muestra al emperador entre madres agradecidas.' },
    choices: [
      { label: { en: 'Fund the scheme', es: 'Financiar el plan' }, keep: 'alimenta', fx: { gold: -150, happy: 4 },
        lasting: { en: 'farms +5%', es: 'granjas +5 %' } },
      { label: { en: 'The treasury has other needs', es: 'El tesoro tiene otras necesidades' }, fx: { happy: -2 } },
    ] },
  { id: 'antinous', y: 130, until: 140, age: [5, 5], once: true, minPop: 150, date: { en: 'AD 130', es: '130 d. C.' },
    title: { en: 'Antinous Drowns in the Nile', es: 'Antínoo se ahoga en el Nilo' },
    text: { en: "Hadrian's beloved companion, the young Bithynian Antinous, drowns in the Nile. The grieving emperor founds a city on its bank, Antinoopolis, and has him honoured as a god. His statues fill the empire.",
            es: 'El amado compañero de Adriano, el joven bitinio Antínoo, se ahoga en el Nilo. El emperador, afligido, funda una ciudad en su orilla, Antinoópolis, y hace que lo honren como a un dios. Sus estatuas llenan el imperio.' },
    choices: [
      { label: { en: 'Raise his statues in the city', es: 'Alzar sus estatuas en la ciudad' }, fx: { stone: -80, happy: 3 } },
      { label: { en: 'Mourn in private', es: 'Llorarlo en privado' }, fx: { happy: -1 } },
    ] },
  { id: 'galen', story: true, early: 0, y: 162, age: [5, 5], once: true, minPop: 150, date: { en: 'AD 162', es: '162 d. C.' },
    title: { en: 'Galen Comes to Rome', es: 'Galeno llega a Roma' },
    text: { en: 'A physician from Pergamum, who learned his trade on wounded gladiators, dissects animals before crowds of senators and wins every debate. Marcus Aurelius will make him the doctor of his household.',
            es: 'Un médico de Pérgamo, que aprendió su oficio con gladiadores heridos, diseca animales ante multitudes de senadores y gana todos los debates. Marco Aurelio lo hará médico de su casa.' },
    choices: [
      { label: { en: 'Take him into the palace', es: 'Llevarlo a palacio' }, keep: 'galen', fx: { gold: -80 },
        lasting: { en: 'the plague takes fewer', es: 'la peste se lleva a menos' } },
      { label: { en: 'Let him lecture in the Forum', es: 'Que dé lecciones en el Foro' }, fx: { happy: 1 } },
    ] },
  // the Golden Age's story, from Nerva's adoption to the Marcomanni: the calendar waits at each chapter (see sim.js)
  { id: 'nerva', story: true, early: 0, y: 97, age: [5, 5], once: true, minPop: 200, date: { en: 'AD 97', es: '97 d. C.' },
    title: { en: 'Nerva Adopts Trajan', es: 'Nerva adopta a Trajano' },
    text: { en: "The Praetorian Guard has besieged the palace and forced old Nerva to hand over Domitian's murderers. To steady his throne he climbs the Capitol and, before Jupiter, adopts not a son but the best man he can find: Trajan, governor of Upper Germany.",
            es: 'La guardia pretoriana ha asediado el palacio y obligado al viejo Nerva a entregar a los asesinos de Domiciano. Para afianzar su trono sube al Capitolio y, ante Júpiter, adopta no a un hijo sino al mejor hombre que encuentra: Trajano, gobernador de la Germania Superior.' },
    choices: [
      { label: { en: 'Adopt the best man', es: 'Adoptar al mejor' }, keep: 'adoptio', fx: { happy: 2 },
        lasting: { en: 'emperors chosen for merit: +3 happiness', es: 'emperadores elegidos por su valía: +3 de felicidad' } },
      { label: { en: 'Pay the guard to keep quiet', es: 'Pagar a la guardia para que calle' }, fx: { gold: -150, happy: 8 } },
    ] },
  { id: 'dacia', story: true, early: 0, y: 101, age: [5, 5], once: true, minPop: 200, date: { en: 'AD 101–106', es: '101–106 d. C.' },
    title: { en: 'The Dacian Wars', es: 'Las guerras dacias' },
    text: { en: "Decebalus, king of the Dacians, has taken Domitian's yearly payments and still raids across the Danube. Trajan's architect, Apollodorus of Damascus, can bridge the river on twenty stone piers. Beyond the mountains lie the gold mines of Transylvania.",
            es: 'Decébalo, rey de los dacios, ha cobrado los pagos anuales de Domiciano y aún saquea al otro lado del Danubio. El arquitecto de Trajano, Apolodoro de Damasco, puede tender un puente sobre el río con veinte pilares de piedra. Tras las montañas están las minas de oro de Transilvania.' },
    choices: [
      { label: { en: 'Cross the Danube: Dacia and its gold', es: 'Cruzar el Danubio: Dacia y su oro' }, gainLand: 'dacia', keep: 'dacica', triumph: true, fx: { gold: 300, food: -200, pop: -20, happy: 4 },
        lasting: { en: "Trajan's Column costs half", es: 'la Columna de Trajano cuesta la mitad' } },
      { label: { en: 'Keep paying Decebalus', es: 'Seguir pagando a Decébalo' }, fx: { gold: -150, happy: -2 } },
    ] },
  { id: 'parthia', story: true, early: 0, y: 116, age: [5, 5], once: true, minPop: 200, date: { en: 'AD 114–117', es: '114–117 d. C.' },
    title: { en: 'To the Persian Gulf', es: 'Hasta el golfo Pérsico' },
    text: { en: 'Trajan has taken Armenia and Mesopotamia and stood on the shore of the Persian Gulf, wishing he were young enough to follow Alexander to India. Behind him the new provinces rise in revolt. In 117 he dies on the way home, and his heir Hadrian must choose.',
            es: 'Trajano ha tomado Armenia y Mesopotamia y ha llegado a la orilla del golfo Pérsico, lamentando no ser joven para seguir a Alejandro hasta la India. A sus espaldas las nuevas provincias se sublevan. En el 117 muere de regreso, y su heredero Adriano debe decidir.' },
    choices: [
      { label: { en: 'Give them back and hold the old frontier', es: 'Devolverlas y guardar la vieja frontera' }, keep: 'limes', fx: { happy: 3 },
        lasting: { en: 'legions cost a third less to keep', es: 'las legiones cuestan un tercio menos' } },
      { label: { en: 'Hold Mesopotamia by force', es: 'Retener Mesopotamia por la fuerza' }, fx: { gold: 200, happy: -8 } },
    ] },
  { id: 'vallum', story: true, early: 0, y: 122, land: 'britannia', age: [5, 5], once: true, minPop: 200, date: { en: 'AD 122', es: '122 d. C.' },
    title: { en: "Hadrian's Wall", es: 'El muro de Adriano' },
    text: { en: 'Hadrian travels the empire on foot at the head of his legions. In Britain he orders a wall of stone from sea to sea, eighty Roman miles long, with a fort at every mile, "to separate the Romans from the barbarians".',
            es: 'Adriano recorre el imperio a pie al frente de sus legiones. En Britania ordena un muro de piedra de mar a mar, de ochenta millas romanas, con un fortín en cada milla, «para separar a los romanos de los bárbaros».' },
    choices: [
      { label: { en: 'Build the wall', es: 'Construir el muro' }, keep: 'vallum', fx: { stone: -200 },
        lasting: { en: "Britannia's tribute +50%", es: 'el tributo de Britania +50 %' } },
      { label: { en: 'Leave the north open', es: 'Dejar abierto el norte' }, fx: { happy: -2 } },
    ] },
  { id: 'antonina', story: true, early: 0, y: 142, land: 'britannia', age: [5, 5], once: true, minPop: 200, date: { en: 'AD 142 (Historia Augusta, Antoninus 5)', es: '142 d. C. (Historia Augusta, Antonino 5)' },
    title: { en: 'The Wall of Antoninus', es: 'El muro de Antonino' },
    text: { en: 'Antoninus Pius never leaves Italy in twenty-three years; his governor in Britain, Lollius Urbicus, drives the Britons back a hundred miles beyond Hadrian\'s Wall and raises a new rampart of turf on stone footings between the Forth and the Clyde. The emperor takes the title Imperator for it, the only victory of his reign.',
            es: 'Antonino Pío no sale de Italia en veintitrés años; su gobernador en Britania, Lolio Urbico, hace retroceder a los britanos cien millas más allá del muro de Adriano y levanta una nueva muralla de tepe sobre cimientos de piedra entre el Forth y el Clyde. El emperador toma por ello el título de imperator, la única victoria de su reinado.' },
    choices: [
      { label: { en: 'Push north and raise the turf wall', es: 'Avanzar al norte y alzar el muro de tepe' }, keep: 'antonina', fx: { wood: -150, gold: -120, happy: 2 },
        lasting: { en: 'for good: the Lowlands farmed, Britannia\'s tribute +25%', es: 'para siempre: las tierras bajas cultivadas, el tributo de Britania +25 %' } },
      { label: { en: 'Keep to Hadrian\'s line and spend on the city', es: 'Quedarse en la línea de Adriano y gastar en la ciudad' }, fx: { gold: 60, happy: -1 } },
    ] },
  { id: 'roma900', story: true, early: 0, y: 148, age: [5, 5], once: true, minPop: 200, date: { en: 'AD 148', es: '148 d. C.' },
    title: { en: "Rome's Nine Hundredth Birthday", es: 'Los novecientos años de Roma' },
    text: { en: 'On the Parilia of AD 148, Antoninus Pius celebrates nine hundred years since Romulus ploughed his furrow round the Palatine. His coins show the she-wolf and the twins, and Aeneas carrying his father out of Troy. His reign is so peaceful that its historians find little to write.',
            es: 'En las Parilia del 148 d. C., Antonino Pío celebra novecientos años desde que Rómulo trazó su surco alrededor del Palatino. Sus monedas muestran a la loba y los gemelos, y a Eneas sacando a su padre de Troya. Su reinado es tan pacífico que sus historiadores apenas hallan qué escribir.' },
    choices: [
      { label: { en: 'Games for the nine hundredth year', es: 'Juegos por los novecientos años' }, keep: 'saeculum', games: true, fx: { gold: -200, food: -100, happy: 6 },
        lasting: { en: 'for good: the new age is hailed on the coins, +2 happiness', es: 'para siempre: la nueva era se celebra en las monedas, +2 felicidad' } },
      { label: { en: 'Coins and a quiet sacrifice', es: 'Monedas y un sacrificio sencillo' }, fx: { gold: -40, happy: 4 } },
    ] },
  { id: 'marcomanni', story: true, early: 0, y: 169, age: [5, 5], once: true, minPop: 200, date: { en: 'AD 166–180', es: '166–180 d. C.' },
    title: { en: 'The Marcomanni at Aquileia', es: 'Los marcomanos en Aquilea' },
    text: { en: "While the plague empties the camps, Germanic tribes cross the Danube and besiege Aquileia, the first enemy in Italy for nearly three centuries. Rather than tax the provinces again, Marcus Aurelius sells the palace's treasures in Trajan's Forum for two months: gold cups, silk robes, the empress's jewels.",
            es: 'Mientras la peste vacía los campamentos, tribus germanas cruzan el Danubio y asedian Aquilea, el primer enemigo en Italia en casi tres siglos. En vez de volver a gravar a las provincias, Marco Aurelio vende durante dos meses los tesoros de palacio en el Foro de Trajano: copas de oro, túnicas de seda, las joyas de la emperatriz.' },
    choices: [
      { label: { en: "Auction the palace's treasures and raise two new legions, II and III Italica", es: 'Subastar los tesoros de palacio y alistar dos legiones nuevas, la II y la III Itálica' }, legion: 2, keep: 'italica', fx: { gold: 40, happy: 3 },
        lasting: { en: 'for good: the two Italian legions guard the Danube; Dacia yields +50%', es: 'para siempre: las dos legiones itálicas guardan el Danubio; Dacia rinde +50 %' } },
      { label: { en: 'A new war tax, and one legion', es: 'Un nuevo impuesto de guerra, y una legión' }, legion: 1, fx: { gold: 200, happy: -8 } },
      { label: { en: 'Buy peace and pull back across the Danube (Dacia is lost until retaken)', es: 'Comprar la paz y replegarse tras el Danubio (Dacia se pierde hasta recuperarla)' }, loseLand: 'dacia', fx: { gold: -100, happy: -4 } },
    ] },
  // ---- VII Legacy: the long afternoon of Rome, from Commodus' death to the last emperor of the West (told in chapters, each in its year)
  { id: 'pertinax', story: true, early: 0, y: 193, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 193', es: '193 d. C.' },
    title: { en: 'The Empire for Sale', es: 'El imperio en subasta' },
    text: { en: 'Commodus is strangled in his bath on the last night of AD 192. His successor Pertinax lasts eighty-seven days before the Praetorians kill him. Then they sell the empire from the walls of their camp to the highest bidder, the senator Didius Julianus. On the Danube, Septimius Severus hears the news and marches on Rome.',
            es: 'Cómodo es estrangulado en el baño la última noche del 192 d. C. Su sucesor Pertinax dura ochenta y siete días antes de que los pretorianos lo maten. Después venden el imperio desde los muros de su campamento al mejor postor, el senador Didio Juliano. En el Danubio, Septimio Severo oye la noticia y marcha sobre Roma.' },
    choices: [
      { label: { en: 'Open the gates to Severus', es: 'Abrir las puertas a Severo' }, keep: 'oleum', fx: { gold: -100, happy: 4 },
        lasting: { en: 'for good: Severus adds African oil to the dole, food +5%', es: 'para siempre: Severo añade aceite africano al reparto, comida +5 %' } },
      { label: { en: "Honour Julianus' bid: his silver fills the markets", es: 'Respetar la puja de Juliano: su plata llena los mercados' }, fx: { gold: 250, happy: -6 } },
    ] },
  { id: 'antoniniana', story: true, early: 0, y: 212, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 212', es: '212 d. C.' },
    title: { en: 'Every Free Man a Roman', es: 'Todo hombre libre, romano' },
    text: { en: 'By the Constitutio Antoniniana, Caracalla makes every free man of the empire a Roman citizen, from Britain to Syria. Cassius Dio says he did it to make them all pay the inheritance tax, which only citizens owed.',
            es: 'Por la Constitutio Antoniniana, Caracalla hace ciudadano romano a todo hombre libre del imperio, de Britania a Siria. Casio Dión dice que lo hizo para que todos pagaran el impuesto de herencias, que solo debían los ciudadanos.' },
    choices: [
      { label: { en: 'Citizens all, and taxpayers all', es: 'Todos ciudadanos, y todos contribuyentes' }, keep: 'civitas', fx: { gold: 200, happy: -2 },
        lasting: { en: 'for good: every Roman pays the inheritance tax, gold +10%', es: 'para siempre: todo romano paga el impuesto de herencias, oro +10%' } },
      { label: { en: 'Keep the old privileges', es: 'Conservar los viejos privilegios' }, fx: { happy: 4 } },
    ] },
  { id: 'millennium', story: true, early: 0, y: 248, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 248', es: '248 d. C.' },
    title: { en: "Rome's Thousandth Year", es: 'El milenario de Roma' },
    text: { en: 'Philip the Arab keeps the thousandth birthday of the city with three days and nights of games. Elephants, elks, tigers and hippopotamuses brought for Gordian die in the arena, and a thousand pairs of gladiators fight. His coins read SAECVLVM NOVVM, a new age.',
            es: 'Filipo el Árabe celebra el milésimo cumpleaños de la ciudad con tres días y tres noches de juegos. Elefantes, alces, tigres e hipopótamos traídos para Gordiano mueren en la arena, y combaten mil parejas de gladiadores. Sus monedas dicen SAECVLVM NOVVM, una nueva era.' },
    choices: [
      { label: { en: 'Three days and nights of games', es: 'Tres días y noches de juegos' }, keep: 'philippus', games: true, fx: { gold: -300, food: -200, happy: 10 },
        lasting: { en: 'for good: the millennium coinage, SAECULUM NOVUM, gold +5%', es: 'para siempre: la moneda del milenio, SAECULUM NOVUM, oro +5 %' } },
      { label: { en: 'A sacrifice on the Palatine', es: 'Un sacrificio en el Palatino' }, fx: { gold: -50, happy: 4 } },
    ] },
  { id: 'abritus', story: true, early: 0, y: 251, age: [6, 6], once: true, minPop: 200, date: { en: 'June AD 251', es: 'junio del 251 d. C.' },
    title: { en: 'The Goths at Abritus', es: 'Los godos en Abrito' },
    text: { en: 'The Goths of Cniva have crossed the Danube and sacked Philippopolis. The emperor Decius catches them in the marshes of Abritus, and there he and his son are killed: the first emperor to fall in battle against a foreign enemy. The raiders go home with their loot and their captives, and next year their ships are in the Aegean.',
            es: 'Los godos de Cniva han cruzado el Danubio y saqueado Filipópolis. El emperador Decio los alcanza en los pantanos de Abrito, y allí mueren él y su hijo: el primer emperador caído en batalla ante un enemigo extranjero. Los saqueadores vuelven a casa con su botín y sus cautivos, y al año siguiente sus naves están en el Egeo.' },
    choices: [
      { label: { en: 'Pay the Goths a yearly tribute to go home', es: 'Pagar a los godos un tributo anual para que se vayan' }, fx: { gold: -250, happy: -4 },
        lasting: { en: 'Greece is spared', es: 'Grecia se salva' } },
      { label: { en: 'Refuse: the legions will hold the passes', es: 'Negarse: las legiones defenderán los pasos' }, loseLand: 'graecia', fx: { happy: 2 },
        lasting: { en: 'the Goths take to their ships: Greece is lost until retaken', es: 'los godos se hacen a la mar: Grecia se pierde hasta recuperarla' } },
    ] },
  { id: 'valerian', story: true, early: 0, y: 260, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 260', es: '260 d. C.' },
    title: { en: 'An Emperor in Chains', es: 'Un emperador encadenado' },
    text: { en: 'Shapur of Persia takes the emperor Valerian alive at Edessa. Later Christians will say Shapur used him as a footstool to mount his horse. Gaul, Spain and Britain break away under Postumus, Palmyra rules the East, and the coins are now barely silver. (Send the legions to win them back, as Aurelian did by 274: lands won back pay their tribute to the city.)',
            es: 'Sapor de Persia captura vivo al emperador Valeriano en Edesa. Los cristianos dirán después que Sapor lo usaba de escabel para montar a caballo. La Galia, Hispania y Britania se separan con Póstumo, Palmira gobierna Oriente, y las monedas ya apenas tienen plata. (Envía a las legiones a recuperarlas, como hizo Aureliano hacia el 274: las tierras recuperadas pagan su tributo a la ciudad.)' },
    choices: [
      { label: { en: 'Melt the silver plate for the legions', es: 'Fundir la plata para las legiones' }, loseLand: SECEDE, secede: true, fx: { gold: 150, happy: -4 } },
      { label: { en: 'Debase the coin again', es: 'Volver a rebajar la moneda' }, loseLand: SECEDE, secede: true, fx: { gold: 300, happy: -9 } },
    ] },
  { id: 'aurelian', story: true, early: 0, y: 271, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 271', es: '271 d. C.' },
    title: { en: 'The Walls of Aurelian', es: 'Las murallas de Aureliano' },
    text: { en: 'The Juthungi have reached Italy, and Rome has no wall worth the name: the city long ago outgrew the old Servian ring. Aurelian sets the guilds to build a new one, nineteen kilometres of brick with a tower every hundred Roman feet. He also gives up Dacia beyond the Danube, Trajan\'s province, which can no longer be held.',
            es: 'Los yutungos han llegado a Italia, y Roma no tiene muralla digna de ese nombre: hace mucho que la ciudad desbordó el viejo cerco serviano. Aureliano pone a los gremios a construir uno nuevo, diecinueve kilómetros de ladrillo con una torre cada cien pies romanos. También abandona Dacia, al otro lado del Danubio, la provincia de Trajano, que ya no puede defenderse.' },
    choices: [
      { label: { en: 'Brick by brick, all the guilds at work', es: 'Ladrillo a ladrillo, todos los gremios a la obra' }, keep: 'muri', loseLand: 'dacia', fx: { stone: -150, happy: 3 },
        lasting: { en: 'for good: the Aurelian Walls cost a third less', es: 'para siempre: la Muralla Aureliana cuesta un tercio menos' } },
      { label: { en: 'Trust the legions on the frontier', es: 'Confiar en las legiones de la frontera' }, loseLand: 'dacia', fx: { happy: -3 } },
    ] },
  { id: 'tetrarchy', story: true, early: 0, y: 293, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 293', es: '293 d. C.' },
    title: { en: 'Four Emperors, and None in Rome', es: 'Cuatro emperadores, y ninguno en Roma' },
    text: { en: 'Diocletian divides the empire among two Augusti and two Caesars, who rule from Nicomedia, Milan, Trier and Sirmium. Rome is still the eternal city, but emperors now come only for triumphs. When Diocletian at last visits in 303, he finds the people so insolent that he leaves before the year is out.',
            es: 'Diocleciano divide el imperio entre dos Augustos y dos Césares, que gobiernan desde Nicomedia, Milán, Tréveris y Sirmio. Roma sigue siendo la ciudad eterna, pero los emperadores ya solo vienen para los triunfos. Cuando Diocleciano la visita por fin en el 303, encuentra al pueblo tan insolente que se marcha antes de acabar el año.' },
    choices: [
      { label: { en: 'The Senate keeps its dignity', es: 'El Senado conserva su dignidad' }, keep: 'curiaIulia', fx: { gold: -100, happy: 2 },
        lasting: { en: 'for good: Diocletian rebuilds the Curia (it stands today), +2 happiness', es: 'para siempre: Diocleciano reconstruye la Curia (sigue en pie), +2 felicidad' } },
      { label: { en: "Follow the court's money", es: 'Seguir el dinero de la corte' }, fx: { gold: 200, happy: -4 } },
    ] },
  { id: 'milvian', story: true, early: 0, y: 312, age: [6, 6], once: true, minPop: 200, date: { en: '28 October AD 312', es: '28 de octubre del 312 d. C.' },
    title: { en: 'The Milvian Bridge', es: 'El puente Milvio' },
    text: { en: 'Constantine marches on Rome against Maxentius. Lactantius says he was told in a dream to paint the sign of Christ on his soldiers\' shields. At the Milvian Bridge, Maxentius\' army breaks, and Maxentius drowns in the Tiber. Constantine enters Rome and completes his rival\'s great basilica in his own name.',
            es: 'Constantino marcha sobre Roma contra Majencio. Lactancio dice que en un sueño se le ordenó pintar el signo de Cristo en los escudos de sus soldados. En el puente Milvio, el ejército de Majencio se rompe y Majencio se ahoga en el Tíber. Constantino entra en Roma y termina en su propio nombre la gran basílica de su rival.' },
    choices: [
      { label: { en: 'In hoc signo vinces', es: 'In hoc signo vinces' }, keep: 'chiRho', fx: { happy: 5 },
        lasting: { en: 'for good: the legions fight under the sign, campaign odds +5%', es: 'para siempre: las legiones luchan bajo el signo, +5% en campaña' } },
      { label: { en: 'A sacrifice to Sol Invictus', es: 'Un sacrificio al Sol Invicto' }, fx: { happy: 2, gold: 120 } },
    ] },
  { id: 'constantinople', story: true, early: 0, y: 330, age: [6, 6], once: true, minPop: 200, date: { en: '11 May AD 330', es: '11 de mayo del 330 d. C.' },
    title: { en: 'New Rome on the Bosporus', es: 'La nueva Roma en el Bósforo' },
    text: { en: 'Constantine dedicates Constantinople, a second Rome with its own senate and its own grain dole. Statues are carried off from all the cities of the empire to adorn it, and the Egyptian grain fleet now sails to the Bosporus instead of the Tiber.',
            es: 'Constantino consagra Constantinopla, una segunda Roma con su propio senado y su propio reparto de grano. Se llevan estatuas de todas las ciudades del imperio para adornarla, y la flota de grano de Egipto navega ahora al Bósforo en vez de al Tíber.' },
    choices: [
      { label: { en: 'Send her statues, keep the peace', es: 'Enviarle estatuas, guardar la paz' }, keep: 'byzantium', fx: { gold: 100, happy: -5 },
        lasting: { en: 'for good: trade with the new capital, gold +5%', es: 'para siempre: comercio con la nueva capital, oro +5 %' } },
      { label: { en: "Keep Rome's treasures at home", es: 'Guardar en casa los tesoros de Roma' }, keep: 'urbs', fx: { gold: -150, happy: 2 },
        lasting: { en: 'for good: Rome keeps its statues, +2 happiness', es: 'para siempre: Roma conserva sus estatuas, +2 felicidad' } },
    ] },
  { id: 'altar', story: true, early: 0, y: 384, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 384', es: '384 d. C.' },
    title: { en: 'The Altar of Victory', es: 'El altar de la Victoria' },
    text: { en: 'The altar of Victory that Augustus set in the Senate house has been removed by imperial order. The prefect Symmachus pleads for it: "We cannot reach so great a mystery by one road alone." Bishop Ambrose of Milan answers him, and the emperor sides with the bishop.',
            es: 'El altar de la Victoria que Augusto colocó en la curia ha sido retirado por orden imperial. El prefecto Símaco suplica por él: «No se puede llegar a un misterio tan grande por un solo camino». El obispo Ambrosio de Milán le responde, y el emperador se pone del lado del obispo.' },
    choices: [
      { label: { en: 'With Symmachus: by many roads', es: 'Con Símaco: por muchos caminos' }, keep: 'symmachus', fx: { happy: 2, gold: -80 },
        lasting: { en: 'for good: the old rites go on, omens +10%', es: 'para siempre: los ritos antiguos siguen, presagios +10 %' } },
      { label: { en: 'With Ambrose: the altar stays out', es: 'Con Ambrosio: el altar no vuelve' }, fx: { happy: 2, gold: 100 } },
    ] },
  { id: 'ravenna', story: true, early: 0, y: 402, age: [6, 6], once: true, minPop: 200, date: { en: 'AD 402', es: '402 d. C.' },
    title: { en: 'The Court Flees to Ravenna', es: 'La corte huye a Rávena' },
    text: { en: 'With Alaric\'s Goths loose in Italy, the boy emperor Honorius moves his court from Milan to Ravenna, safe behind its marshes and open to the sea. Rome is left with its Senate, its walls, which Stilicho has just raised to twice their height, and its people.',
            es: 'Con los godos de Alarico sueltos por Italia, el joven emperador Honorio traslada su corte de Milán a Rávena, a salvo tras sus pantanos y abierta al mar. A Roma le quedan su Senado, sus murallas, que Estilicón acaba de elevar al doble, y su pueblo.' },
    choices: [
      { label: { en: 'Rome stands by her walls', es: 'Roma se queda tras sus murallas' }, keep: 'stilicho', fx: { stone: -100, happy: 4 },
        lasting: { en: 'for good: the walls at twice their height, +2 happiness', es: 'para siempre: las murallas al doble de altura, +2 felicidad' } },
      { label: { en: 'Pay Stilicho for a legion to guard Italy', es: 'Pagar a Estilicón una legión que guarde Italia' }, legion: 1, fx: { gold: -200, happy: -3 } },
    ] },
  { id: 'alaric', story: true, early: 0, y: 410, age: [6, 6], once: true, minPop: 200, date: { en: '24 August AD 410', es: '24 de agosto del 410 d. C.' },
    title: { en: 'Alaric at the Salarian Gate', es: 'Alarico en la puerta Salaria' },
    text: { en: 'For the first time in eight hundred years an enemy takes Rome. Alaric\'s Goths enter by the Salarian Gate at night and sack the city for three days; they spare the churches of the apostles. In Bethlehem, Jerome writes: "The city that took the whole world is itself taken." That same year Honorius tells the cities of Britain to look to their own defence.',
            es: 'Por primera vez en ochocientos años, un enemigo toma Roma. Los godos de Alarico entran de noche por la puerta Salaria y saquean la ciudad durante tres días; respetan las iglesias de los apóstoles. En Belén, Jerónimo escribe: «La ciudad que tomó el mundo entero es ella misma tomada». Ese mismo año Honorio dice a las ciudades de Britania que se defiendan solas.' },
    choices: [
      { label: { en: 'Hide the gold and wait for dawn', es: 'Esconder el oro y esperar al alba' }, loseLand: 'britannia', fx: { gold: -300, happy: -8 } },
      { label: { en: 'Fight at the gates', es: 'Luchar en las puertas' }, loseLand: 'britannia', fx: { gold: -100, food: -200, happy: -12 } },
    ] },
  { id: 'carthago', story: true, early: 0, y: 439, age: [6, 6], once: true, minPop: 150, date: { en: '19 October AD 439', es: '19 de octubre del 439 d. C.' },
    title: { en: 'The Vandals Take Carthage', es: 'Los vándalos toman Cartago' },
    text: { en: 'Gaiseric and his Vandals, who crossed from Spain ten years ago, walk into Carthage while its people are at the races. The richest province of the West is gone, and with it the grain ships that fed Rome since the Punic Wars. The Vandal fleet now rules the sea between Africa and Italy.',
            es: 'Genserico y sus vándalos, que cruzaron desde Hispania hace diez años, entran en Cartago mientras su pueblo está en las carreras. La provincia más rica de Occidente se pierde, y con ella los barcos de grano que alimentaban a Roma desde las guerras púnicas. La flota vándala domina ahora el mar entre África e Italia.' },
    choices: [
      { label: { en: 'Buy grain from Egypt and the East, at any price', es: 'Comprar grano a Egipto y Oriente, a cualquier precio' }, loseLand: 'africa', fx: { gold: -250, happy: -2 } },
      { label: { en: 'Cut the dole and ration the bread', es: 'Recortar el reparto y racionar el pan' }, loseLand: 'africa', fx: { food: -150, happy: -10 } },
    ] },
  { id: 'vandals', story: true, early: 0, y: 455, age: [6, 6], once: true, minPop: 150, date: { en: 'June AD 455', es: 'junio del 455 d. C.' },
    title: { en: 'Pope Leo Meets the Vandals', es: 'El papa León ante los vándalos' },
    text: { en: 'Geiseric\'s Vandals sail from Carthage and land at Portus. Pope Leo goes out to meet him at the gates and begs him to spare the people. The city is plundered for fourteen days, but it is not burned, and its people are not slaughtered. The gilded tiles of Jupiter\'s temple and the treasures Titus brought from Jerusalem sail away to Africa.',
            es: 'Los vándalos de Genserico zarpan de Cartago y desembarcan en Portus. El papa León sale a recibirlo a las puertas y le ruega que perdone al pueblo. La ciudad es saqueada durante catorce días, pero no la queman ni degüellan a sus gentes. Las tejas doradas del templo de Júpiter y los tesoros que Tito trajo de Jerusalén zarpan hacia África.' },
    choices: [
      { label: { en: 'Walk out with the Pope', es: 'Salir con el papa' }, keep: 'leo', fx: { gold: -200, happy: 3 },
        lasting: { en: 'for good: Gaiseric spares the city fire, fires break out half as often', es: 'para siempre: Genserico perdona el fuego a la ciudad, la mitad de incendios' } },
      { label: { en: 'Bury the treasures in the Tiber', es: 'Enterrar los tesoros en el Tíber' }, fx: { gold: -50, happy: -4 } },
    ] },
  { id: 'fall', story: true, early: 0, y: 476, age: [6, 6], once: true, minPop: 0, date: { en: '4 September AD 476', es: '4 de septiembre del 476 d. C.' },
    title: { en: 'The Last Emperor of the West', es: 'El último emperador de Occidente' },
    text: { en: 'Odoacer, a Germanic general, deposes the boy Romulus Augustulus and pensions him off to a villa near Naples. He sends the imperial regalia to Constantinople: the West, he says, needs no emperor of its own. No one in Rome thinks the world has ended. The Senate still meets, the games still run, and the city you built still stands, as it will for fifteen centuries more.',
            es: 'Odoacro, un general germano, depone al muchacho Rómulo Augústulo y lo retira con una pensión a una villa cerca de Nápoles. Envía las insignias imperiales a Constantinopla: Occidente, dice, no necesita emperador propio. Nadie en Roma cree que el mundo ha terminado. El Senado sigue reuniéndose, los juegos siguen, y la ciudad que construiste sigue en pie, como lo estará quince siglos más.' },
    choices: [
      { label: { en: 'Watch your city rise, from its first hut', es: 'Ver alzarse tu ciudad, desde su primera choza' }, timelapse: true, fx: { happy: 10 } },
      { label: { en: 'Roma aeterna: stay in the city', es: 'Roma aeterna: quedarse en la ciudad' }, fx: { happy: 10 } },
    ] },
  { id: 'plague', story: true, early: 0, y: 165, age: [5, 6], once: true, minPop: 250, date: { en: 'AD 165–180', es: '165–180 d. C.' },
    title: { en: 'The Antonine Plague', es: 'La peste antonina' },
    text: { en: 'Legions returning from Parthia carry a pestilence. Galen describes fever, pustules and death; millions perish across the empire.',
            es: 'Las legiones que vuelven de Partia traen una pestilencia. Galeno describe fiebre, pústulas y muerte; mueren millones en el imperio.' },
    choices: [
      { label: { en: 'Close the baths and markets (−gold, fewer deaths)', es: 'Cerrar termas y mercados (−oro, menos muertes)' }, fx: { gold: -80, pop: -30, happy: -6 },
        fxFn: s => ({ gold: -80, pop: -Math.round(s.pop * 0.06 * plagueSoft(s)), happy: -6 }) },
      { label: { en: 'Pray to Apollo the Healer', es: 'Rezar a Apolo Sanador' }, fx: { pop: -60, happy: 2 },
        fxFn: s => ({ pop: -Math.round(s.pop * 0.15 * plagueSoft(s)), happy: 2 }) },
    ] },
  { id: 'calendar', story: true, y: -713, early: 0, age: [1, 1], once: true, seen: 'vestal', date: { en: 'c. 713 BC', es: 'c. 713 a. C.' },
    title: { en: 'Numa\'s Calendar', es: 'El calendario de Numa' },
    text: { en: 'Romulus\' year had ten months and left the winter uncounted, so that feasts wandered from their seasons. Numa divides the year by the course of the moon into twelve months, adding January and February, and marks the days when public business may and may not be done (Livy 1.19).',
            es: 'El año de Rómulo tenía diez meses y dejaba sin contar el invierno, de modo que las fiestas se apartaban de sus estaciones. Numa divide el año según el curso de la luna en doce meses, añade enero y febrero, y señala los días en que se pueden tratar o no los asuntos públicos (Tito Livio 1.19).' },
    choices: [
      { label: { en: 'Adopt the twelve months', es: 'Adoptar los doce meses' }, keep: 'calendar', fx: { gold: -20, happy: 2 },
        lasting: { en: 'for good: harvests +5%', es: 'para siempre: cosechas +5%' } },
      { label: { en: 'Keep the old ten months (the seasons drift from the months; no better harvests)', es: 'Mantener los diez meses (las estaciones se desfasan de los meses; sin mejores cosechas)' }, fx: { happy: -5 } },
    ] },
  { id: 'horatii', story: true, early: 0, seen: 'calendar', y: -670, age: [1, 1], once: true, minPop: 30, date: { en: 'c. 670 BC', es: 'c. 670 a. C.' },
    title: { en: 'The Horatii and the Curiatii', es: 'Los Horacios y los Curiacios' },
    text: { en: 'King Tullus Hostilius and Alba Longa, Rome\'s mother city, are at war, and both fear the Etruscans watching. Each side has a set of triplets, the Horatii for Rome and the Curiatii for Alba. Let the six fight, and let the city whose champions win rule the other (Livy 1.24).',
            es: 'El rey Tulo Hostilio y Alba Longa, la ciudad madre de Roma, están en guerra, y ambos temen a los etruscos que los vigilan. Cada bando tiene unos trillizos, los Horacios por Roma y los Curiacios por Alba. Que luchen los seis, y que la ciudad cuyos campeones venzan gobierne a la otra (Tito Livio 1.24).' },
    choices: [
      { label: { en: 'Trust the Horatii (Alba is absorbed, its people settle the Caelian)', es: 'Confiar en los Horacios (Alba es absorbida y su pueblo se asienta en el Celio)' }, triumph: true, albans: true, fx: { pop: 12, happy: 6, food: -20 } },
      { label: { en: 'Make a treaty with Alba instead: no duel, no glory', es: 'Pactar con Alba: sin duelo y sin gloria' }, fx: { happy: -6 } },
    ] },
  { id: 'sibyl', story: true, early: 0, seen: 'census', y: -520, age: [1, 1], once: true, minPop: 40, date: { en: 'c. 520 BC (Dionysius 4.62)', es: 'c. 520 a. C. (Dionisio 4.62)' },
    title: { en: 'The Sibylline Books', es: 'Los Libros Sibilinos' },
    text: { en: 'A stranger, an old woman, offers King Tarquin nine books of the Sibyl\'s prophecies for a vast price. When he laughs, she burns three before him and asks the same price for six; when he laughs again, she burns three more and asks it still for the last three. The augurs say: buy them. Kept in a stone chest beneath the Capitol, they will be read only when the gods are angry.',
            es: 'Una forastera, una anciana, ofrece al rey Tarquinio nueve libros de profecías de la Sibila por un precio enorme. Cuando él se ríe, quema tres ante sus ojos y pide lo mismo por seis; cuando vuelve a reírse, quema otros tres y sigue pidiendo lo mismo por los tres últimos. Los augures dicen: cómpralos. Guardados en un arca de piedra bajo el Capitolio, solo se leerán cuando los dioses estén airados.' },
    choices: [
      { label: { en: 'Buy the last three at the full price (−60 gold)', es: 'Comprar los tres últimos al precio entero (−60 oro)' }, keep: 'sibyl', fx: { gold: -60, happy: 6 },
        lasting: { en: 'for good: kinder auspices', es: 'para siempre: auspicios más propicios' } },
      { label: { en: 'Pay her price and appoint two priests to guard them (the duumviri sacris faciundis)', es: 'Pagar su precio y nombrar dos sacerdotes que los custodien (los duumviri sacris faciundis)' }, keep: 'sibyl', fx: { gold: -90, happy: 14 },
        lasting: { en: 'for good: kinder auspices', es: 'para siempre: auspicios más propicios' } },
      { label: { en: 'Send her away', es: 'Despedirla' }, fx: { happy: -6 } },
    ] },
  { id: 'census', story: true, early: 0, seen: 'eagle', y: -566, age: [1, 2], once: true, minPop: 50, date: { en: 'c. 566 BC', es: 'c. 566 a. C.' },
    title: { en: 'The Census of Servius Tullius', es: 'El censo de Servio Tulio' },
    text: { en: 'King Servius Tullius orders every citizen to declare his property on oath. By wealth he ranks them into five classes and 193 centuries: the rich serve in heavy armour and vote first, the poor serve least and vote last, if at all (Livy 1.42–43). Rome\'s first census counts 80,000 citizens.',
            es: 'El rey Servio Tulio ordena a cada ciudadano declarar sus bienes bajo juramento. Según su riqueza los reparte en cinco clases y 193 centurias: los ricos sirven con armadura pesada y votan primero, los pobres sirven menos y votan los últimos, si llegan a votar (Tito Livio 1.42–43). El primer censo de Roma cuenta 80 000 ciudadanos.' },
    choices: [
      { label: { en: 'Hold the census (taxes rise)', es: 'Hacer el censo (suben los impuestos)' }, keep: 'census', fx: { gold: 30, happy: -4 },
        lasting: { en: 'for good: gold +5%', es: 'para siempre: oro +5%' } },
      { label: { en: 'Postpone it (no new taxes, and no census to raise them later)', es: 'Aplazarlo (sin nuevos impuestos ni censo para subirlos después)' }, fx: {} },
    ] },
  { id: 'stones', story: true, early: 0, seen: 'horatii', y: -660, age: [1, 1], once: true, minPop: 30, date: { en: 'c. 660 BC (Tullus Hostilius)', es: 'c. 660 a. C. (Tulo Hostilio)' },
    title: { en: 'A Rain of Stones', es: 'Una lluvia de piedras' },
    text: { en: 'Word comes from the Alban Mount: stones have fallen from the sky like hail, and a great voice from the grove on the summit demanded the old Alban rites. The king\'s warlike reign has neglected the gods; the pontiffs call for nine days of sacrifice (Livy 1.31).',
            es: 'Llegan noticias del monte Albano: han caído piedras del cielo como granizo, y una gran voz desde el bosque de la cumbre ha reclamado los viejos ritos albanos. El belicoso reinado del rey ha descuidado a los dioses; los pontífices piden nueve días de sacrificios (Tito Livio 1.31).' },
    choices: [
      { label: { en: 'Hold a nine-day rite (novendiale sacrum)', es: 'Celebrar un rito de nueve días (novendiale sacrum)' }, fx: { food: -20, happy: 6 } },
      { label: { en: 'Gather the stones for building', es: 'Recoger las piedras para construir' }, portent: true, fx: { stone: 25, happy: -6 } },
    ] },
  { id: 'ludi', after: -600, age: [1, 2], minPop: 40, season: [2], date: { en: 'from c. 600 BC, every September', es: 'desde c. 600 a. C., cada septiembre' },
    title: { en: 'The Roman Games', es: 'Los Juegos Romanos' },
    text: { en: 'Tarquinius Priscus marked out a racecourse in the valley of the Murcia, between the Palatine and the Aventine. The people ask for the games.',
            es: 'Tarquinio Prisco trazó una pista en el valle de la Murcia, entre el Palatino y el Aventino. El pueblo pide los juegos.' },
    choices: [
      { label: { en: 'Hold the chariot races', es: 'Celebrar las carreras de carros' }, ludi: true, fx: { food: -25, gold: -15, happy: 10 } },
      { label: { en: 'Keep the grain for winter', es: 'Guardar el grano para el invierno' }, fx: { happy: -3 } },
    ] },
  { id: 'ostia', story: true, early: 0, seen: 'stones', y: -640, age: [1, 1], once: true, minPop: 35, date: { en: 'c. 640 BC (Ancus Marcius; Livy 1.33)', es: 'c. 640 a. C. (Anco Marcio; Tito Livio 1.33)' },
    title: { en: 'Ancus Marcius Founds Ostia', es: 'Anco Marcio funda Ostia' },
    text: { en: 'King Ancus has carried Rome\'s rule down the Tiber to the sea. At the river\'s mouth lie salt pans, and salt is worth its weight in silver to every shepherd in Latium. He would found a colony there, Ostia, "the mouth", but it must be built and guarded far from the walls.',
            es: 'El rey Anco ha llevado el dominio de Roma Tíber abajo hasta el mar. En la desembocadura hay salinas, y la sal vale su peso en plata para cada pastor del Lacio. Quiere fundar allí una colonia, Ostia, «la boca», pero hay que construirla y defenderla lejos de las murallas.' },
    choices: [
      { label: { en: 'Found Ostia and work the salt pans', es: 'Fundar Ostia y explotar las salinas' }, keep: 'ostia', lasting: { en: 'salt: +5% gold for good', es: 'sal: +5% de oro para siempre' }, fx: { wood: -30, stone: -20, pop: -4 } },
      { label: { en: 'Leave the coast to the Etruscans of Veii', es: 'Dejar la costa a los etruscos de Veyes' }, fx: { happy: -5 } },
    ] },
  { id: 'eagle', story: true, early: 0, seen: 'ostia', y: -616, age: [1, 1], once: true, minPop: 35, date: { en: 'c. 616 BC', es: 'c. 616 a. C.' },
    title: { en: 'The Eagle and the Cap', es: 'El águila y el gorro' },
    text: { en: 'A rich Etruscan, Lucumo, comes up the road from Tarquinii with his wife Tanaquil. On the Janiculum an eagle swoops, lifts the cap from his head, and sets it back again. Tanaquil, skilled in omens, embraces him: he will rise high.',
            es: 'Un etrusco rico, Lucumón, sube por el camino desde Tarquinia con su esposa Tanaquil. En el Janículo un águila desciende, le quita el gorro de la cabeza y se lo vuelve a poner. Tanaquil, experta en presagios, lo abraza: llegará alto.' },
    choices: [
      { label: { en: 'Welcome him and his Etruscan craftsmen', es: 'Acogerlo a él y a sus artesanos etruscos' }, arts: true, fx: { gold: -20, happy: -3 },
        lasting: { en: 'for good: civic buildings cost 15% less', es: 'para siempre: los edificios cívicos cuestan un 15% menos' } },
      { label: { en: 'Let him settle quietly as a citizen', es: 'Dejarlo asentarse tranquilo como ciudadano' }, fx: { pop: 3, happy: 3 } },
    ] },
  { id: 'cocles', story: true, y: -508, early: 0, age: [2, 2], once: true, minPop: 55, date: { en: '508 BC', es: '508 a. C.' },
    title: { en: 'Horatius at the Bridge', es: 'Horacio en el puente' },
    text: { en: 'Lars Porsenna, king of Clusium, has come to restore the Tarquins. His Etruscans storm the Janiculum and rush down for the Pons Sublicius, the only bridge into the city. One man, Horatius Cocles, stands at its far end and holds them, calling to the Romans behind him to break the bridge (Livy 2.10).',
            es: 'Lars Porsena, rey de Clusio, ha venido a devolver el trono a los Tarquinios. Sus etruscos toman el Janículo y bajan corriendo hacia el puente Sublicio, el único que entra en la ciudad. Un hombre, Horacio Cocles, se planta en su extremo y los contiene mientras grita a los romanos que derriben el puente (Tito Livio 2.10).' },
    choices: [
      { label: { en: 'Cut the bridge down behind him', es: 'Derribar el puente tras él' }, cut: true, fx: { wood: -25, happy: 10 } },
      { label: { en: 'Send Mucius Scaevola into the Etruscan camp', es: 'Enviar a Mucio Escévola al campamento etrusco' }, fx: { pop: -1, happy: 6, gold: 10 } },
      { label: { en: 'Give Porsenna hostages for peace', es: 'Dar rehenes a Porsena por la paz' }, fx: { gold: -30, happy: -4 } },
    ] },
];

// The chapter before is behind us when it was read, or when its time has gone by (35 years after its date): a Kingdom whose shrine
// was pulled down misses Numa's Vestals, but the Horatii still fight.
export function passed(s, id) {
  if (s.ev && s.ev.seen && s.ev.seen[id]) return true;
  const p = EVENTS.find(e => e.id === id);
  return !!(p && p.y !== undefined && s.year > p.y + 35);
}
// A dated deed comes in its own time (from 30 years before its date to 35 after): no Romulus under Servius, no Gauls in 485 BC.
// may this story chapter come now? (the Empire's calendar waits only for chapters that can)
export function chapterReady(s, e) {
  return !e.gate && s.age >= e.age[0] && s.age <= e.age[1] && !(s.ev.seen && s.ev.seen[e.id]) && s.pop >= (e.minPop || 0)
    && (!e.need || s.b.some(b => b.k === e.need)) && (!e.keepReq || !!(s.flags.keep && s.flags.keep[e.keepReq])) && (!e.land || !!(s.world && s.world.owned.includes(e.land)))
    && (!e.seen || passed(s, e.seen));
}
// The Kingdom ends as it ended in 509 BC: proclaiming the Republic first opens the Sibyl's books (if they were never offered) and Tarquin's fall
export function endOfKings(s) {
  if (s.age < 1 || s.age > 3) return []; // the Kingdom's last pages before the Republic; the Republic's wars before the legions march out; the Republic's fall before the Empire
  const seen = id => s.ev.seen && s.ev.seen[id];
  const late = EVENTS.filter(e => e.story && e.age[0] === s.age && !e.gate && e.id !== 'sibyl' && e.y !== undefined && e.y > s.year - 35 && !seen(e.id) && (!e.keepReq || (s.flags.keep && s.flags.keep[e.keepReq])))
    .sort((a, b) => a.y - b.y).map(e => e.id); // the reigns a quick city has outrun are read before the end, in order (Ostia, Tanaquil's eagle, the census)
  return s.age === 1 ? [...late, ...['sibyl', 'tarquin'].filter(id => !seen(id))] : late;
}
export function inItsTime(s, e) {
  return (e.y === undefined || (s.year >= e.y - (e.early ?? 30) && s.year <= e.y + 35)) && (e.after === undefined || s.year >= e.after) && (e.until === undefined || s.year <= e.until)
    && (!e.seen || passed(s, e.seen)); // one chapter after another: no Cannae before Hannibal
}
export function stepEvents(s, dt) {
  if (s.flags.happyMod) {
    s.flags.happyMod *= Math.pow(0.5, dt / 90);
    if (Math.abs(s.flags.happyMod) < 0.3) s.flags.happyMod = 0;
  }
  if (s.ev.pending || s.flags.noEvents) return;
  // the chapters of a story come as soon as their year does, a little after the last card, not when fortune's wheel happens to stop
  { // the Founding is short (a newcomer proclaims the Kingdom in two or three minutes), so Romulus' chapters come closer together, and fortune waits for them
    const st = EVENTS.filter(e => e.story && chapterReady(s, e) && inItsTime(s, e)).sort((a, b) => (a.y ?? 0) - (b.y ?? 0))[0]; // the earliest chapter first
    if (st && s.t - (s.ev.lastAt ?? -1e9) > (s.age === 0 ? 18 : st.y !== undefined && s.age >= 2 && s.year >= st.y ? 8 : 25)) { /* (once the calendar stands waiting at the chapter's year, it comes soon: the years must not seem stuck) */ s.ev.pending = st.id; return; }
    if (st && s.age === 0) return;
  }
  s.ev.next -= dt;
  if (s.ev.next > 0) return;
  const r = mulberryLike(s);
  const pool = EVENTS.filter(e => s.age >= e.age[0] && s.age <= e.age[1]
    && (!e.once || !s.ev.seen[e.id]) && s.pop >= (e.minPop || 0)
    && !e.gate && !(s.ev.at && s.ev.at[e.id] !== undefined && s.t - s.ev.at[e.id] < 300 && s.t >= s.ev.at[e.id]) && (!e.need || s.b.some(b => b.k === e.need)) && (!e.keepReq || !!(s.flags.keep && s.flags.keep[e.keepReq])) && s.ev.last !== e.id
    && (!e.season || e.season.includes(Math.floor((s.t || 0) / 90) % 4)) // festivals keep their season (see seasonOf)
    && inItsTime(s, e) && (!e.cond || e.cond(s)));
  s.ev.next = (75 + r * 60) * (s.age === 2 || s.age === 3 ? 1.4 : 1); // where the Senate and the Comitia also call, fortune calls less often
  if (!pool.length) return;
  const e = pool[Math.floor(mulberryLike(s) * pool.length)];
  if (e.id === 'raid') s.ev.raidOn = raidTarget(s); // which frontier burns
  s.ev.pending = e.id; (s.ev.at = s.ev.at || {})[e.id] = s.t; // the same fortune (the Tiber in flood) not twice within five minutes
}

function mulberryLike(s) {
  s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
  return s.rng / 4294967296;
}

// Frontier raids (Empire to Legacy): a province of the city's on an open frontier
const FRONTIER = ['britannia', 'gallia', 'dacia', 'syria', 'africa', 'aegyptus', 'asia'];
export function raidTarget(s) { const W = s.world; if (!W || !W.owned) return null; const L = FRONTIER.filter(id => W.owned.includes(id) && !(W.campaign && W.campaign.id === id)); return L.length ? L[(s.rng >>> 3) % L.length] : null; }
export function raidOdds(s, id) { return Math.min(0.9, odds(s, id, 1) + 0.25); } // defending a province is easier than taking one
export function eventById(id) { return EVENTS.find(e => e.id === id); }

function plagueSoft(s) { return (s.year >= 161 && s.year < 180 ? 0.5 : 1) * (s.flags && s.flags.keep && s.flags.keep.galen ? 0.7 : 1); } // Marcus Aurelius, the philosopher; and Galen at his side
export function wallCount(s) { return s.b.reduce((n, b) => n + (b.k === 'wall'), 0); }
export function choiceFx(s, c) { return c.fxFn ? c.fxFn(s) : c.fx; }

export function chooseEvent(s, i) {
  const e = eventById(s.ev.pending);
  if (!e) { s.ev.pending = null; return false; }
  const c = e.choices[i] || e.choices[0];
  const fx = choiceFx(s, c);
  applyFx(s, fx);
  if (c.siege) s.flags.siege = { from: s.t, by: e.id, held: (fx.happy || 0) > 0 }; // the enemy comes up to the walls
  if (c.portent || e.id === 'stones') s.flags.stonerain = s.t; // the portent seen, whichever answer
  if (c.sat) s.flags.saturnalia = { until: s.t + 90 }; // candles in every window, for the eye
  if (c.fleet) s.flags.fleet = { until: s.t + 45 }; // the grain ships come up the Tiber, for the eye
  if (c.collapse) s.flags.collapse = true; // the sim takes one insula down (see step)
  if (c.keep) (s.flags.keep = s.flags.keep || {})[c.keep] = true;
  if (c.mark) (s.flags.marks = s.flags.marks || {})[c.mark] = 1; if (c.mark === 'asylum') s.flags.asylumIn = s.t; // and the outlaws come walking in // a choice that leaves a mark on the city's ground (the oak of Feretrius, the grove of the Asylum)
  if (e.id === 'ides' && c.fx && c.fx.stone) s.flags.pyre = { from: s.t }; // Caesar burned in the Forum (44 BC)
  if (e.id === 'divus') s.flags.pyre = { from: s.t, campus: true, eagle: c.keep === 'divus' }; // Augustus burned on the Campus Martius (AD 14)
  if (e.id === 'sejanus') s.flags.sejanus = { from: s.t }; // his statues dragged to the river (AD 31)
  if (e.id === 'coriolanus' && !c.siege) s.flags.matres = { from: s.t }; // Veturia and Volumnia go out to him (491 BC)
  if (e.id === 'cincinnatus' && c.triumph) s.flags.plough = { from: s.t + 24 }; // sixteen days a dictator, then back to his four acres (after his triumph)
  if (e.id === 'horatii') s.flags.duel = { from: s.t, won: !!c.albans }; // the triplets fight on the field between the cities
  if (c.albans) s.flags.albaHomes = 3; // Tullus pulls down Alba Longa and brings its people to the Caelian (Livy 1.30)
  if (c.keep === 'tatius') s.flags.sabineHuts = 3; // the Sabines come to live on the Quirinal // a choice that stays with the city
  if (c.arts) s.flags.etruscanArts = true; // Etruscan builders stay: Vulca's school made the Capitol's statues
  if (e.id === 'eagle') s.flags.eagle = s.t; // the omen plays out over the city, whichever answer
  if (c.ludi) s.flags.ludi = { from: s.t, until: s.t + 45, consus: e.id === 'sabinae' }; // (the Consualia: the races by the altar of Consus where the brides were seized)
  if (c.cut) s.flags.bridgeCut = s.t + 150; // the timber span lies in the river until it is rebuilt
  if (c.triumph) s.flags.triumph = { from: s.t, by: e.id }; // the victors march to the Capitol
  if (e.id === 'secession') s.flags.plebs = { from: s.t }; // the plebs come down from the Sacred Mount
  if (e.id === 'plague' || e.id === 'plague80') { s.flags.plague = { from: s.t, until: s.t + 60 }; (s.feed = s.feed || []).push({ t: s.t, key: 'plagueOn', args: {} }); } // the sickness lingers in the streets
  if (c.gainLand && s.world && !s.world.owned.includes(c.gainLand)) { s.world.owned.push(c.gainLand); s.world.won = (s.world.won || 0) + 1; } // a province won in the telling (Dacia, 106)
  if (c.loseLand && s.world) { // provinces given up or broken away in the telling (the Gallic Empire and Palmyra, 260; Dacia, 271)
    const gone = [].concat(c.loseLand).filter(id => s.world.owned.includes(id));
    s.world.owned = s.world.owned.filter(id => !gone.includes(id));
    if (s.world.given) s.world.given = s.world.given.filter(id => !gone.includes(id)); // won back by the city's own legions, they will pay the city, not the emperor's fiscus
    if (s.world.campaign && gone.includes(s.world.campaign.id)) { s.world.legions += s.world.campaign.k; s.world.campaign = null; }
    if (c.secede && gone.length) s.flags.secession = gone; // to be won back, as Aurelian did by 274
    if (gone.length) s.flags.raid = { from: s.t, lands: gone, by: e.id }; if (gone.length) (s.flags.raid0 = s.flags.raid0 || {})[e.id] = gone; /* what each chapter took, for the laurels of winning it back */ // the enemy's thrust is drawn on the map for a minute
  }
  const raidAt = e.id === 'raid' ? s.ev.raidOn : null; // (for the annals: which province)
  if (e.id === 'raid' && s.world) { // the frontier: hold it with a legion, buy the raiders off, or let it go
    const id = s.ev.raidOn && s.world.owned.includes(s.ev.raidOn) ? s.ev.raidOn : null, W = s.world;
    if (id && c.defend && W.legions >= 1) {
      const won = mulberryLike(s) < raidOdds(s, id);
      if (won) { applyFx(s, { happy: 3 }); s.flags.held = { from: s.t, id }; (s.feed = s.feed || []).push({ t: s.t, key: 'raidHeld', args: { id } }); }
      else { W.legions -= 1; W.lost = (W.lost || 0) + 1; W.owned = W.owned.filter(x => x !== id); s.flags.raid = { from: s.t, lands: [id], by: 'raid' }; } // (the city's news says the land is lost, with the map a click away)
    } else if (id && (c.abandon || (c.defend && W.legions < 1))) { W.owned = W.owned.filter(x => x !== id); s.flags.raid = { from: s.t, lands: [id], by: 'raid' }; }
    s.ev.raidOn = null;
  }
  if (e.id === 'alaric') s.flags.sack = true; // the Goths' torches: the houses by the Salarian Gate burn
  if (e.id === 'vandals') s.flags.vandals = { until: s.t + 45 }; // for the eye: the Vandal ships come up the Tiber
  if (e.id === 'fall') s.flags.storyDone = s.t; // AD 476: the story is told
  if (e.id === 'greatfire') s.flags.blaze = true; // whichever answer, the fire has already broken out
  if (e.id === 'vesuvius') s.flags.vesuvius = { from: s.t, until: s.t + 40 }; // ash falls as far as Rome
  if (c.games) s.flags.games = { from: s.t, until: s.t + 120, naval: e.id === 'hundreddays' }; // the arena is full (not counted as the city's own games)
  if (c.legion && s.world) s.world.legions += c.legion; // a legion levied at once
  if (c.games && s.b.some(b => b.k === 'colosseum') && !(s.flags.games && s.flags.games.until > s.t)) { s.flags.games = { from: s.t, until: s.t + 120 }; s.stats.games = (s.stats.games || 0) + 1; } // the games the chapter pays for are held at once, in the arena (GAMES_LEN)
  if (e.id === 'hannibal') s.flags.hannibal = { from: s.t }; // his march is drawn on the map of Mare Nostrum
  if (e.id === 'zama') s.flags.scipio = { from: s.t }; // and Scipio's crossing to Africa, 204–202 BC
  s.ev.seen[e.id] = (s.ev.seen[e.id] || 0) + 1;
  s.ev.last = e.id;
  s.ev.lastAt = s.t;
  s.ev.pending = null;
  s.feed.push({ t: s.t, key: 'eventDone', args: { id: e.id, i } });
  (s.annals = s.annals || []).push({ y: s.year, t: Math.round(s.t), key: 'event', args: { id: e.id, i, ...(raidAt ? { p: raidAt } : {}) } });
  return true;
}

export function applyFx(s, fx) {
  for (const r of RES) if (fx[r]) s.res[r] = Math.max(0, s.res[r] + fx[r]);
  if (fx.pop) s.pop = Math.max(2, s.pop + fx.pop);
  if (fx.happy) s.flags.happyMod = (s.flags.happyMod || 0) + fx.happy;
  if (fx.flood) s.flags.flood = { from: s.t, until: s.t + fx.flood };
}
