# PLAN — Roma (architect's memory, < 100 lines)

Live: https://shadow-legi0n.github.io/roma-ensayo-proxy/ · Hour 0 = Thu 24 Dec 23:05 UTC · hour = 168 − hours left

## Calendar (UTC) — visit n opens hour 7n; gate in its 5th hour (7n+4..7n+5); rest 7n+5..7n+7
| v | opens | phase | age |  | v | opens | phase | age |
|---|---|---|---|---|---|---|---|---|
| 0 | Thu 24 23:05 | WOOD | I Founding | | 11 | Mon 28 04:05 | BRICK | V Empire |
| 1 | Fri 25 06:05 | WOOD | II Kingdom | | 12 | Mon 28 11:05 | BRICK | VI Golden |
| 2 | Fri 25 13:05 | WOOD | III Republic | | 13 | Mon 28 18:05 | BRICK | VII Legacy |
| 3 | Fri 25 20:05 | WOOD | IV Expansion | | 14 | Tue 29 01:05 | MARBLE | I Founding |
| 4 | Sat 26 03:05 | WOOD | V Empire | | 15 | Tue 29 08:05 | MARBLE | II Kingdom |
| 5 | Sat 26 10:05 | WOOD | VI Golden | | 16 | Tue 29 15:05 | MARBLE | III Republic |
| 6 | Sat 26 17:05 | WOOD | VII Legacy | | 17 | Tue 29 22:05 | MARBLE | IV Expansion |
| 7 | Sun 27 00:05 | BRICK | I Founding | | 18 | Wed 30 05:05 | MARBLE | V Empire |
| 8 | Sun 27 07:05 | BRICK | II Kingdom | | 19 | Wed 30 12:05 | MARBLE | VI Golden |
| 9 | Sun 27 14:05 | BRICK | III Republic | | 20 | Wed 30 19:05 | MARBLE | VII Legacy |
| 10 | Sun 27 21:05 | BRICK | IV Expansion | | T | Thu 31 02:05 | TRIUMPH | gates, 150 min/age |
Hour 165 = Thu 31 20:05 title fixes only · hour 167 = Thu 31 22:05 reverts only · end Thu 31 23:05

## NOW
Visit 1 (WOOD, II Kingdom) · gate done, faults fixed · next: CHRONICLE, rest until visit 2 (III Republic) at hour 14 (Fri 25 13:05 UTC)

## Visit 1 works (biggest first)
- [x] Ready-made Kingdom fills its walls (second quarter, markets, farms); no reign toast on arrival
- [x] Ox carts haul goods along the roads
- [x] Triumph after a won war: procession to the Temple of Jupiter; "Watch" follows it; the Tour shows one
- [x] Temple of Jupiter in Etruscan form (podium, porch, terracotta) until the Empire
- [x] Drag label: length and price of a road/wall line; shortage hint glows the quarry/woodcutter
- [x] Pons Sublicius over the Tiber (stone from Age IV); Horatius at the Bridge event; triumph music
- [x] Phones open ready-made cities closer in
- [x] Ludi Romani: autumn event, chariot races on a course near the Murcia valley
- [x] Figures no longer show through buildings in front of them
- [x] Townsfolk stroll the roads (not only straight lines across fields)
- [x] Play Age II as a newcomer: hint-following bot reaches II at 55 s, all III goals at 257 s, no errors (e2e/newcomer2.mjs)
- [x] Rain of stones portent (Livy 1.31)
- [x] Calendar drifts with time: reigns change; goals line matches the glowing card
- [x] Fields follow the seasons; winter ploughing; Casa Romuli; history in hover tips
- [x] Tanaquil's eagle omen; Cloaca drains the Velabrum visibly; town murmur; e2e plays every spectacle
- [x] Lictors walk before the ruler; seven kings in the age tooltip; title previews each age; tall buildings occlude
- [x] Lasting choices (eagle, calendar, census, Sibyl) shown on cards and kept in the age tooltip; Watch glides
- [x] The Tarquins driven out when the Republic is proclaimed; bridge-cut sound; hill names fade over houses
- [x] Phones: two-finger pan with a tool in hand
- [x] Sieges: Veii/Gauls march on the walls; held or broken (toast + Watch)
- [x] Kings rule by traits from Livy (Romulus +wood … Superbus −happy +stone)
- [x] The Regia beside Vesta (auspices again after 60 s); Vestals walk round the shrine; 4 Kingdom laurels
- [x] Consuls of famous years (Fasti); porters carry goods home; legions march out on campaign; tap tooltips on phones
- [x] Gate (hour 11): events kept to their years; gold arrows click true; ready-made Kingdom leaves the temple to build, fed, food warning

## Visit 0 (done)
Founding whole: terrain, economy, title, saves, music, ES/EN, tests, seasons, arrows, gate faults fixed (41d8964)

## Backlog
- I Founding: hut interiors at night (porters carrying stone, logs and grain home: done early)
- II Kingdom: Circus Maximus buildable from Tarquinius Priscus (wooden stands → marble), the House of the Vestals beside the shrine (BRICK; done early: the Regia, the Cloaca drains visibly, kings' choices with lasting cost, Kingdom laurels)
- III Republic: Punic wars on the map (done early: consuls of famous years named, the Tarquins expelled)
- IV Expansion: siege engines (done early: the legions march out behind their eagle when a campaign begins)
- V Empire: (done early: statues and a gilded rider in the imperial Forum; scorched ruins after fire)
- VI Golden: more laurels for late deeds (Kingdom laurels and wonder glide: done early)
- VII Legacy: (done early: a last triumph marches when a finished timelapse is closed)
