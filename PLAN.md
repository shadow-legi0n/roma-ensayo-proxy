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
Visit 0 (WOOD, I Founding) done: gate passed, 3 faults fixed, chronicle written · next: rest; visit 1 (WOOD, II Kingdom) opens at hour 7 (Fri 25 06:05 UTC)

## Visit 0 works (biggest first)
- [x] Painterly isometric terrain: Seven Hills, Tiber, warm light, day/night
- [x] Huts, farms, woodcutters, quarries, shrine, well; food/wood/stone/pop economy
- [x] Title: Continue / New / Ready-made cities / Tour (?demo)
- [x] Autosave + load (versioned, frozen fixture)
- [x] Music & sound in code; ES/EN; history tooltips with dates
- [x] Pages workflow, service worker; unit tests + e2e through all ages
- [x] 60 fps (chunk cache); construction animation; floaters; goal hints; mobile layout
- [x] Placement bonus preview; Annals; splash; reigning king in HUD
- [x] Ahead of time: augury (II), Kingdom events, Senate votes with real laws (III)
- [x] Keyboard shortcuts (1–9 tools, Tab tabs, X, L, H, +/−)
- [x] Ahead: Tiber floods, walls vs raids, Mare Nostrum (IV), emperors/fire/plague/games (V), laurels (VI), timelapse (VII)
- [x] Balance probe: full-game bot (tests/fullbot.mjs) + envelope test; offline test in e2e
- [x] Servian circuit + gates, aqueduct water, emperor coins, Latin hill names, bilingual test
- [x] Seasons + dial, festivals in season, first-step arrows, market trade, laws panel, monuments rise, timelapse captions
- [x] Moorings, history in resource tips, kings hailed, vase scenes, market shoppers, province borders, Latin dispatches, Parilia, embers
- [x] Gate (hour 4): faults were wrong-tile picking on hills, cards toggling tools off, buried phone HUD. All fixed (41d8964)

## Backlog
- I Founding: hut interiors at night, a cart on the road to the quarry
- II Kingdom: Circus Maximus with chariot races, Etruscan temple roofs, triumph of a king
- III Republic: Punic wars on the map, consuls named each year
- IV Expansion: legion banners in the city, siege engines
- V Empire: emperor busts in the Forum, scorched ruins after fire
- VI Golden: camera glide to a finished wonder, more laurels
- VII Legacy: a final triumph procession through the city
