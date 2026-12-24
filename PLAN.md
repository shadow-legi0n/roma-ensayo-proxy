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
Visit 0 (WOOD, I Founding) · doing: ./ship, scaffold, core sim + renderer · next: huts/farms/resources, autosave, Pages deploy

## Visit 0 works (biggest first)
- [ ] Painterly isometric terrain: Seven Hills, Tiber, warm light, day/night
- [ ] Build huts, farms, woodcutters, quarries; food/wood/stone/pop economy
- [ ] Title screen: New city / Continue / Demo cities / Tour (?demo)
- [ ] Autosave + load (versioned, migratable)
- [ ] Sound & music made in code (WebAudio)
- [ ] ES/EN, history tooltips with real dates
- [ ] Pages workflow, service worker (offline, never stale)
- [ ] Unit tests (sim) + e2e (raises a city through all ages)

## Backlog
- I Founding: Romulus & Remus intro, she-wolf, flood events of Tiber
- II Kingdom: roads, walls (Servian), Forum, omens (augury), events
- III Republic: Senate votes with tradeoffs, aqueducts (Aqua Appia 312 BC)
- IV Expansion: world map, trade routes, legions, provinces
- V Empire: Colosseum (80 AD), games, emperors w/ traits, fire (64 AD), plague (165 AD)
- VI Golden: wonders (Pantheon, Trajan's column), achievements, balance pass
- VII Legacy: timelapse replay of the player's city from first hut
