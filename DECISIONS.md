# DECISIONS

- 2026-12-24 · Hour 0 = 23:05 UTC Thu 24 Dec (goalcup reported 167h59m left at 23:06).
- No bundler, no dependencies at runtime: plain ES modules in `src/`, `build.mjs` copies to `dist/` and stamps a version into every module URL and the service worker, so a release is never served stale. Playwright is the only dev dependency (tests).
- Simulation (`src/js/sim/`) is pure and DOM-free so node unit tests drive the same code the browser runs.
- 48×48 isometric map of the real site: seven hills at their approximate positions, the Tiber with its bend and island, the Janiculum, the Velabrum marsh (drained by the Cloaca Maxima, as history did).
- Terrain is baked once: a per-pixel albedo+relief-light texture mapped triangle-by-triangle onto the heightfield, then brush strokes. Buildings and trees are vector drawings cached as 2× sprites; the frame just blits.
- Ages advance by meeting visible goals, then the player proclaims the new age (a ceremony moment). The year advances with progress through the age's historical span.
- A `newcomer bot` test enforces the five-minute rule: it must reach Age II in ≤180 s of game time (currently ~56 s).
- Service worker is network-first with cache fallback: offline works, and online is never stale.
