# DECISIONS

- 2026-12-24 · Hour 0 = 23:05 UTC Thu 24 Dec (goalcup reported 167h59m left at 23:06).
- No bundler, no dependencies at runtime: plain ES modules in `src/`, `build.mjs` copies to `dist/` and stamps a version into every module URL and the service worker, so a release is never served stale. Playwright is the only dev dependency (tests).
- Simulation (`src/js/sim/`) is pure and DOM-free so node unit tests drive the same code the browser runs.
- 48×48 isometric map of the real site: seven hills at their approximate positions, the Tiber with its bend and island, the Janiculum, the Velabrum marsh (drained by the Cloaca Maxima, as history did).
- Terrain is baked once: a per-pixel albedo+relief-light texture mapped triangle-by-triangle onto the heightfield, then brush strokes. Buildings and trees are vector drawings cached as 2× sprites; the frame just blits.
- Ages advance by meeting visible goals, then the player proclaims the new age (a ceremony moment). The year advances with progress through the age's historical span.
- A `newcomer bot` test enforces the five-minute rule: it must reach Age II in ≤180 s of game time (currently ~56 s).
- Service worker is network-first with cache fallback: offline works, and online is never stale.
- Woodcutter is free: a newcomer who spends all timber on huts must never be stuck with no way to earn wood.
- The hint system glows the tool the next goal needs, but switches to Woodcutter/Farm/Quarry when the matching resource is starving. A real-time UI bot (`e2e/newcomer.mjs`) that clicks only glowing buttons reached Age II in 83 s.
- The founding legend plays as a 17-second black-figure prologue before a new city; skippable by click/Space/Esc, and `?noprologue` disables it for tests.
- Landmarks (Lupercal, Ficus Ruminalis) are buildings with `age: 99` so the player cannot build or demolish them; they ride along in saves like any building.
- Map generation is now frozen in spirit: later changes to terrain would shift land under old saves. Tweak only rendering, not `generateMap`, from here on.
- Augury is a repeatable action, not a random event: the player chooses when to read the sky (cost, 90 s cooldown) and the result is a timed production modifier. The first sign is always favourable, echoing Romulus's twelve vultures, so a newcomer's first try teaches the reward. One auspice is a Kingdom goal.
- The Senate uses real laws (Twelve Tables, Licinian-Sextian, Aqua Appia, Lex Hortensia, Lex Claudia, Gracchan grain law, roads). Each decree is a lasting tradeoff (happiness vs. gold, food vs. mood, cheaper building types). The vote is 60 visible senators rolled at the shown support; gold buys persuasion. Two passed decrees are a Republic goal; planner/topUp pass them directly.
- The e2e answers modals (votes, events) the way a player does, instead of suppressing them.
- Floods give the river a price: floodplain farms (low land within 2 tiles of water) get +25% but yield nothing while a flood lasts; the Cloaca Maxima protects them. The flood is drawn as water over those tiles, rising and receding.
- Event choices may compute their effect from the city (`fxFn`): holding the walls against Veii or the Gauls depends on how many wall sections exist. This makes walls a decision, not a checkbox.
- The Legacy timelapse replays `s.log` into a fresh state (build/demolish/age lines carry the year since this hour; older lines fall back to the age's start). A unit test proves the replay rebuilds the exact same city.
- Loaded and ready-made cities get a moment of peace (no vote or event for ~45 s), so a visitor sees the city before a modal.
- The world map is a separate full-screen canvas (not a second isometric map): one parchment map of the Mediterranean, coasts as simplified lon/lat polygons cut out as seas. Provinces are nodes with adjacency; a campaign is a timed march with visible odds (2 per legion vs. defenders). Two provinces are an Expansion goal. Sim time keeps running while the map is open so campaigns resolve.
- Balance is measured by `tests/fullbot.mjs`, a competent bot playing with the real economy (no free buildings). Before: 11 min to Legacy, Empire in 6 s (gold piled up to 2000). After raising late population goals, monument costs (gold/stone), legion upkeep and pricier games: ~19 min bot time, every age after the Kingdom ≥ 1.5 min; a human should need ~45–60 min. Ages I–II were left untouched (newcomer pace). A test keeps this envelope.
- Wall circuits: enclosure is a flood fill from the map border blocked by walls and water; a road tile with wall on both opposite sides counts as a gate (porta) and blocks too. Homes inside get +1 room, and 6+ sheltered homes give +4 happiness. The planner's Kingdom uses an explicit Servian polygon from bank to bank so ready-made cities show a closed circuit.

## Seasons (visit 0)
A six-minute year (90 s a season) starting in spring. Farms ×1.0/1.15/1.05/0.8, which averages to exactly 1, so balance is untouched while the year gains rhythm. Winter brings more rain, summer the cicadas. Festivals (Robigalia, Consualia, Lupercalia) only fire in their season. The colour shift is a multiply tint at 50%, enough to read and too little to wash the palette out.

## First-step markers (visit 0)
Only in the Founding, only for a building with fewer than 3 copies: three bouncing gold arrows over the best free spots that are visible and not under a panel. They are scored by real production bonus (floodplain farms, forest woodcutters, rock quarries) and closeness to the Palatine. This teaches the bonus system without words, then gets out of the way.

## Market trade (visit 0, ahead for BRICK)
Late cities pile up food (14k in the fullbot) while stone runs dry. Four fixed lots at any market: sell food or wood, buy stone or wood. Each trade of a kind lowers its price by 12% (floor 40%), recovering over 20 s, so trading is a valve, not an exploit.

## The laws of Rome in the Curia
Passed decrees were invisible after their vote. Clicking the Curia now lists them with their dates and effects, plus the countdown to the next sitting.

## Vase scenes instead of pictures
Event and age cards were text only. Pictures would break the no-external-assets law, and full painted scenes in canvas are costly for 16 events. Attic black-figure painting suits the setting: flat silhouettes on terracotta, framed by a meander. A few SVG figures (man, warrior, ox, toga, king), recombined for each type of event, give every card an image for about 4 KB of code.

## Visit 1 — the Kingdom made visible (Fri 25 Dec, 06:00–)
- **Triumphs follow victories, not a button.** A won event war (Sabines, Veii, the Horatii, the spoils) or a won campaign sets a flag; the renderer walks a procession along the player's own road network (Forum paving counts, as the Via Sacra did) to the Temple of Jupiter. A victory older than 10 s (an old save) is not replayed. The toast offers "Watch" because the march is small at default zoom.
- **The temple changes form with history.** Etruscan (podium, front porch, terracotta, Vulca's quadriga) until Age V; the marble peripteral form after, as Sulla and Catulus rebuilt it. The sprite variant is keyed on age, and an age flip repaints the whole scene cache.
- **The bridge is a landmark, not a building.** It appears with Ancus Marcius (642 BC) at row 31, below the island, where the Sublicius stood; it can't be placed by the player because the sim has no building on water, and adding one would ripple through canPlace, saves and the planner for little play value.
- **Horatius's event needs the bridge.** Events gained an optional `minYear` so the bridge exists before anyone defends it.
- **Shortage hint.** When the next goal waits more than a minute on stone or wood, the goals line names the shortage and the producer glows — a newcomer stuck at "Servian Wall 3/10" learns that a second quarry, not patience, is the answer.
- **The calendar drifts with time as well as progress.** The year used to follow only the share of goals met, so a city waiting on one goal (or a ready-made one) froze under one king forever. It now also creeps forward at 2.5% of the age per minute (never past 97%), so reigns change and kings' traits are felt in a few minutes of play; progress still dominates.
- **Kings have traits, mild ones.** Each is drawn from Livy (Numa's peace, Ancus's salt at Ostia, Superbus's forced labour) and sized at 5–25% so no reign is a trap; the newcomer still reaches Age II in about 71 s.
- **Sieges, games and portents are shown, not only told.** Each event answer that has a visible consequence sets a short-lived flag the renderer acts out (a column at the walls, races on a course, stones from the sky), with a "Watch" toast because the default zoom shows the whole map.
- **Visual flags stay in the save, but cost nothing.** Short spectacles (drain, eagle, ash) are flags with a start time; the renderer ignores them once old, so a reload never replays them and the save grows by a few numbers at most (ash is capped at 24 plots).
- **Tall buildings hide what is behind them.** Figures are overlays drawn after the cached scene, so an insula three storeys high needs the occluder to cover the row of tiles behind it too; a figure that vanishes behind a block is better than one walking on its roof.
- **Lictors as a constant sign of who rules.** Twelve with axes under the kings, axes put away inside the city under the Republic (Publicola, 509 BC), the emperor in purple and laurel. They walk the last stretch of the triumph route, so they need no new pathing.
- **The title menu previews each age.** Hovering an age raises that ready-made city behind the menu (planned lazily, ~30 ms each, cached), so a visitor sees what each button opens before choosing.
- **Lasting choices.** Welcoming Tanaquil's Etruscan craftsmen (civic works −15%), adopting Numa's twelve months (harvests +5%), holding Servius's census (gold +5%) and buying the Sibylline books (kinder auspices) stay with the city for good; the immediate rewards were cut to pay for that. Each card says so in red, because a consequence the player cannot see is not a choice.
- **The Fasti name only years we are sure of.** Fourteen consul pairs from Brutus and Collatinus (509 BC) to Octavian and Messalla (31 BC), each tied to a deed; between them the HUD keeps "Consuls SPQR" rather than invent names. Because progress makes the calendar leap, the toast fires when the year *passes* an entry, and waits 2.5 s so a new age's burst of toasts does not swallow it.
- **The expulsion of the kings is the Republic's first sight.** Proclaiming the Republic sets a flag; the Tarquins' cart leaves down the triumph route reversed (Capitol to gate), so it needs no new pathing, and a ready-made Republic does not replay it (its flag is older than 10 s).
- **On phones a tooltip stays until the next tap.** A finger cannot hover; touch `pointerout` no longer hides the tip, a tap elsewhere does. The help says "hover or tap".
