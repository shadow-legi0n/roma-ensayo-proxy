# ROMA — a city-builder in seven ages

**▶ Play: https://shadow-legi0n.github.io/roma-ensayo-proxy/** · **Tour of the ages: https://shadow-legi0n.github.io/roma-ensayo-proxy/?demo**

![ROMA — the Legacy in AD 330: the Baths of Caracalla, the Porta Appia in Aurelian's wall, the Basilica of Maxentius, a church of Constantine's day, the Colosseum and the Circus](docs/screenshot.png)

Raise a village on the Seven Hills (753 BC) into an empire, through seven ages:
I Founding · II Kingdom · III Republic · IV Expansion · V Empire · VI Golden Age · VII Legacy.

Everything — terrain, buildings, people, music, sound — is drawn and synthesized in code (canvas 2D + WebAudio).
No external assets, accounts or services. Works offline (service worker), Spanish and English.

## How to play
- **Found a new city**: build Huts (homes), Farms (food, flat meadow), a Woodcutter (beside forest), a Tuff Quarry (on a hill), a Shrine of Vesta.
- Meet the goals on the left panel, then **Proclaim** the next age. A newcomer reaches the Kingdom in a few minutes.
- Drag to pan, wheel/pinch to zoom, click a building for its history; right-click or Esc cancels a tool. Walls, roads and aqueducts are drawn by dragging; the line shows its length and price.
- Events from Roman history (the Sabine War, Lupercalia, Tiber floods, Numa and the Vestals) offer choices with tradeoffs.
- The title offers **Ready-made cities** of every age (point at one and that city rises behind the menu; the Kingdom leaves Jupiter's temple for you to raise) and a **Tour** (`?demo`). Autosaves every 10 s; *Continue* resumes.

## Run locally
```
npm install          # dev only: Playwright for tests
npm test             # simulation unit tests (incl. a newcomer bot that must reach Age II fast)
node build.mjs       # src/ -> dist/ with version-stamped URLs
npm run e2e          # raises one city through every age in a headless browser; fails on any console error
node serve.mjs dist 8080
./ship "message"     # test, build, e2e, commit, push (deploys to GitHub Pages)
```

## What works
- Painterly isometric Seven Hills with the Tiber, its island, the Janiculum and the Forum marsh (drained by the Cloaca Maxima).
- 30 building types across seven ages, each with Spanish/English history notes and real dates.
- Economy: food, wood, stone, gold, housing, workers, happiness; famine and growth.
- **First steps**: gold arrows point to the best spots for a newcomer's first buildings.
- **Seasons**: a six-minute year; summer harvests (+15%), winter rests and rains (−20%), and the land changes colour; fields sprout green in spring, ripen gold in summer, stand in stubble in autumn and lie in bare furrows in winter, when ploughmen drive their oxen.
- Day and night with lit windows, smoke, walking citizens, birds, drifting cloud shadows; 60 fps via chunked scene cache.
- Generated music per age (lyre, aulos, frame drum, drone in a modal scale), ambient river and cicadas, sound effects.
- Versioned saves with frozen fixtures: old saves keep loading.
- **Augury** (Kingdom): take the auspices; a flight of birds from the left (+25% work) or an ill omen.
- **The Kingdom**: each of the seven kings rules by a trait drawn from Livy (Numa's peace, Ancus's salt pans at Ostia, Tarquin the Proud's forced labour); the Roman Games bring chariot races each autumn; win a war and the victors hold a **triumph**, marching along your roads to the Temple of Jupiter (built Etruscan-style, on a tuff podium, until the Empire rebuilds it in marble); ox carts haul goods along the roads; from Ancus Marcius's reign the timber Pons Sublicius spans the Tiber, and when Lars Porsenna comes (508 BC) you may cut it down behind Horatius Cocles. An eagle lifts the cap of the Etruscan stranger Lucumo (Livy 1.34); the ruler walks the Via Sacra behind twelve lictors (axes in the fasces under the kings, laid aside by the Republic); building the Cloaca shows the Velabrum draining away. Welcoming the Etruscan's craftsmen is a lasting choice (civic works 15% cheaper for good). Hover the age badge for the seven kings and their dates.
- **Tiber floods**: riverside fields earn rich alluvial harvests but drown when the river rises.
- **Walls matter**: close a circuit of walls (the Tiber can be one side; roads through it become gates) and the homes inside gain room and happiness; raids from Veii and the Gauls of 390 BC hit harder without walls; choose to hold the walls and you watch the enemy column march on them, then fall back or break in.
- **The Senate** (Republic): eleven real Roman laws, each in its own time (Valerius's appeal, the Twelve Tables, Lex Canuleia, Lex Hortensia, Aqua Appia…), put to a vote of 60 senators, who are seen walking to the Curia before it sits; persuade with gold; decrees are lasting tradeoffs, listed in the Curia. **Elections**: the Comitia choose the consul from two real men of the era (Cincinnatus, Camillus, Appius Claudius, Scipio, Cato, Cicero, Caesar…), each with a trait that helps and costs, while a crowd fills the Forum. Republic events from Livy: the Secession of the Plebs (tribunes kept for good; the plebs walk back down the road), Cincinnatus at the plough, Manlius Torquatus, the Caudine Forks, Pyrrhus. Aqueducts carry visible water to a fountain, ride over the walls, and show while you draw them which homes and fields they will water; tombs line the roads outside the walls; the Rostra bear the rams of Antium; the Temple of Saturn keeps the treasury; every five years the censors lead the lustrum (a boar, a ram and a bull) round the city; a dashed gold route suggests the first aqueduct. In the Kingdom, Numa's Regia lets the auspices be taken again sooner, and Vestals in white walk round the shrine of Vesta. Proclaiming the Republic drives the Tarquins out of the city in a covered cart through jeering crowds; the Fasti name the consuls of famous years (Brutus and Collatinus, Paullus and Varro at Cannae, Cicero, Caesar) as the calendar passes them.
- **Mare Nostrum** (Expansion): a painted map of the Mediterranean, with mountains, rivers, deserts and the realms of 264 BC (Carthage, the Gauls, Macedon, Pergamon, the Seleucids, the Ptolemies), each tinted and named. Italy is already Roman when the age opens. Raise legions at the barracks (they drill beside it), conquer provinces in their historical order of adjacency, from Sicily to Egypt, and watch tribute arrive along trade routes (overseas ones need a port). Galleys sail to overseas wars, the legions march out behind their eagle, and **the calendar follows the wars**: the latest province won sets the year. **The Punic Wars** come in order: Hannibal's road over the Alps is drawn on the map with an elephant at its head, then Cannae, Hannibal at the gates of Rome (his men and an elephant come up to the walls), Scipio's crossing to Zama and *Carthago delenda est*, followed by the Gracchi, Marius, Spartacus and Pompey's war on the pirates. Some choices last, such as the Senate's resolve after Cannae, Marius's cheaper legions and the Lex Gabinia. The Columna Rostrata rises after the first sea war, captured elephants walk in the triumph over Carthage, and Carthage smokes as a ruin once Africa falls. Every triumph carries the spoils of its land: Greek statues, the gold of the East, a trophy of Gallic arms. Corinth's statues then stand around the Forum. The Senate weighs the laws of the age (Lex Oppia, Lex Calpurnia, the land law of Tiberius Gracchus, Lex Julia). Hovering a land shows your odds and the history of its realm, the panel can hasten a march, and Esc folds the map. On a phone the map opens on Rome and is dragged.
- **Empire**: its history comes as chapters in their own years, each a choice: the Teutoburg Forest (AD 9), Claudius in Britain (43, a triumph with elephants), Boudica's revolt (60–61, only where Rome holds Britain), the Great Fire (64: rebuild by a new code, or a Golden House for Nero whose lake later holds the Colosseum; the sky turns orange), the Year of the Four Emperors (69), Jerusalem (70, the menorah carried in triumph, its treasure paying for the Colosseum), Vespasian's latrine tax (c. 72, "money does not stink"), Vesuvius (79, ash dims the sky over Rome), plague under Titus (80, production −15% while it lingers) and the Hundred Days that open the Colosseum with a sea fight on the flooded arena. Each new emperor is proclaimed on a purple band with his aureus, how he came to the throne and what his character does (Nero the Artist: happier, but beware of fire). Games are fought on the Colosseum's sand: gladiators, a lion hunt, the emperor in his box. Fires spread through crowded insulae; the vigiles run from their posts and pass buckets hand to hand. Britannia waits in an inset on the map, to be crossed to from Gaul. Fortune brings the age's own troubles: an insula collapses in a cloud of dust, the Alexandrian grain fleet is late, Saturnalia comes each winter. The ready-made Empire opens under Nero (AD 62): the Great Fire, the Four Emperors and Jerusalem come first, and the Colosseum can be begun only in AD 70, as Vespasian began it. Esc closes Help, the Annals and the Laurels.
- **Golden Age**: Nerva adopts Trajan (AD 97) and the five good emperors follow, each hailed after his chapter: the Dacian Wars (101–106, won on Apollodorus' bridge, Dacia's gold halving the Column), Trajan at the Persian Gulf and Hadrian's frontier (117), Hadrian's Wall (122), Rome's 900th birthday (148), the Antonine Plague (165) and the Marcomanni at Aquileia (169). The wonders rise in their own years, each with a suggested site, and any three open the Legacy: the Circus Maximus (103), where four quadrigae of the factions race all day, Trajan's Column (113), with its painted frieze and gilded emperor, the Pantheon (118) and Hadrian's Mausoleum (134). The age is lived to Marcus Aurelius (AD 170); the Senate sits again under the emperors, with decrees in their reigns. Dacia is on the map; the ready-made Golden Age opens in AD 97 with its wonders still to raise.
- **Legacy** (AD 180–476): three centuries after Marcus, told in thirteen chapters, with the calendar waiting at each: the empire auctioned (193), Caracalla's citizenship for all (212), Rome's thousandth birthday (248), Valerian taken by Shapur (260), Aurelian's walls and Dacia given up (271), the Tetrarchy (293), the Milvian Bridge (312), Constantinople (330), the Altar of Victory (384), the court's flight to Ravenna (402), Alaric's sack, in which the houses by the Salarian Gate burn (410), Pope Leo and the Vandals (455), and the last emperor of the West (476). Twenty-six more emperors are hailed, each with his coin and trait (Soldier, Restorer, Christian, Weak…). Three wonders rise in their years: the Baths of Caracalla (212), the Aurelian Walls at the Porta Appia (271) and the Basilica of Maxentius (308). The last card offers to watch your city rise again from its first hut.
- **Laurels**: 42 achievements (Io Triumphe, Horatius at the Bridge…) from *Ab Urbe Condita* to *Roma Aeterna*, remembered across your cities.
- **Annals**: a dated chronicle of your city's deeds. **Legacy timelapse**: watch your own city rise again from its build log, captioned with its annals; close it at the end and a last triumph marches through your city.
- **Market trade**: sell a surplus or buy what is short; prices sag as the market fills. **Monuments** rise in timber scaffolding with a treadwheel crane.
- **Black-figure scenes**: every event, every new age and the founding open with a vase painting drawn in SVG (warriors, harvest, the Senate, Romulus behind his oxen). New kings are hailed with their epithets; ships moor at the port; shoppers fill the market.
- Latin hill names on the map; each emperor's aureus drawn in SVG; water running along the aqueducts; merchant ships grow with trade.
- Keyboard: 1–9 tools, Tab tabs, X demolish, L annals, H help, Space pause, +/− speed. Works offline (tested).
- Fits phones held upright or sideways, tablets and desktops (checked at 390×844, 844×390, 768×1024, 1024×768 and 1366×800); every release opens the saves frozen from each earlier visit.

## Not yet
- Small figures (walkers, carts, sheep) are drawn over the scene rather than depth-sorted; those that would stand inside or just behind a building are hidden instead, so one may vanish for a moment as it passes behind a house.
- Rome's enemies seldom strike at your provinces: Boudica in Britain, and the breakaway of 260 in the Legacy. The Marcomanni at Aquileia and the Goths are told in cards, not fought on the map.
- The Legacy's three wonders are goals, but the story reaches AD 476 whether or not they are raised.
- Three provinces open the way to the Empire, so a quick player may proclaim it in the 220s BC. The age card then tells of the two centuries that pass, but the wars of those years are not played.
- Aqueducts need no spring: any twelve arches count, and water shows wherever they run (the gold route only suggests a sensible line).
- The election crowd gathers in the Forum, not on the Campus Martius where the centuries really voted.

## Records
- [PLAN.md](PLAN.md): calendar, this visit's works, backlog per age.
- [DECISIONS.md](DECISIONS.md): every design choice and why.
- [CHRONICLE.md](CHRONICLE.md): a Roman historian's account of how the city, and its code, rose, visit by visit.
