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
