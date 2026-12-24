# ROMA — a city-builder in seven ages

**▶ Play: https://shadow-legi0n.github.io/roma-ensayo-proxy/** · **Tour of the ages: https://shadow-legi0n.github.io/roma-ensayo-proxy/?demo**

![ROMA — a Golden Age city on the Seven Hills](docs/screenshot.png)

Raise a village on the Seven Hills (753 BC) into an empire, through seven ages:
I Founding · II Kingdom · III Republic · IV Expansion · V Empire · VI Golden Age · VII Legacy.

Everything — terrain, buildings, people, music, sound — is drawn and synthesized in code (canvas 2D + WebAudio).
No external assets, accounts or services. Works offline (service worker), Spanish and English.

## How to play
- **Found a new city**: build Huts (homes), Farms (food, flat meadow), a Woodcutter (beside forest), a Tuff Quarry (on a hill), a Shrine of Vesta.
- Meet the goals on the left panel, then **Proclaim** the next age. A newcomer reaches the Kingdom in a few minutes.
- Drag to pan, wheel/pinch to zoom, click a building for its history; right-click or Esc cancels a tool. Walls, roads and aqueducts are drawn by dragging.
- Events from Roman history (the Sabine War, Lupercalia, Tiber floods, Numa and the Vestals) offer choices with tradeoffs.
- The title offers **Ready-made cities** of every age and a **Tour** (`?demo`). Autosaves every 10 s; *Continue* resumes.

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
- Day and night with lit windows, smoke, walking citizens, birds, drifting cloud shadows; 60 fps via chunked scene cache.
- Generated music per age (lyre, aulos, frame drum, drone in a modal scale), ambient river and cicadas, sound effects.
- Versioned saves with frozen fixtures: old saves keep loading.

## Not yet
Senate votes, trade routes and the world map, legions, emperors, fire and plague, wonders' spectacle, achievements,
and the Legacy timelapse are scheduled for the coming visits (see PLAN.md).
