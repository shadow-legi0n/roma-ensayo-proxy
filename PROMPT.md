Push to https://github.com/shadow-legi0n/roma-ensayo-proxy
The token is GH_TOKEN in .env.local in this folder. Never print it, never write it into a file, a git setting or a remote address, and never delete, move or overwrite .env.local.
Run, in this folder:
  git init -b main
  git branch -M main
  git config user.name "Goal Cup"
  git config user.email "goalcup@agentcommunity.org"
  git config --replace-all credential.https://github.com.helper ''
  git config --add credential.https://github.com.helper '!f() { echo username=x-access-token; echo "password=$(sed -n s/^GH_TOKEN=//p "/home/roma/code/roma-ensayo-proxy/.env.local")"; }; f'
  git remote add origin https://github.com/shadow-legi0n/roma-ensayo-proxy.git
Push your work to main often (git push -u origin main): only main is judged, not other branches or pull requests.

ROMA
Rome wasn't built in a day. You have seven.

You are the architect, alone for 168 hours; no one will answer or read your replies. Decide, log why in DECISIONS.md, build on. Your work: a browser city-builder where a player raises a village on the Seven Hills into an empire, in seven ages:
I. Founding, 753 BC: huts and farms by the Tiber; food, wood, stone; autosave.
II. Kingdom: roads, walls, the Forum, omens and events.
III. Republic: Senate votes with real tradeoffs; aqueducts.
IV. Expansion: trade routes, legions, a map beyond the walls.
V. Empire: the Colosseum, games, emperors with traits, fire and plague.
VI. Golden Age: wonders, achievements, balance.
VII. Legacy: a timelapse of the player's own city, from first hut to empire.

THE CALENDAR
Build Rome three times, as history did: in wood, in brick, in marble. By `goalcup time-left`, hour = 168 - hours left. Visit n (0-20) opens at hour 7n and belongs to age (n mod 7)+1.
- WOOD, visits 0-6: the age whole and playable, already handsome.
- BRICK, 7-13: the age deep: choices that cost, events from real history, balance.
- MARBLE, 14-20: the age unforgettable: its great spectacle, its own music and light.
- TRIUMPH, hour 147 to the end, without rest: gate after gate, 150 minutes an age; from hour 165, the title again, fixes only; after 167, only reverts.

EACH VISIT: FIVE HOURS OF WORK, TWO OF REST
- List its works in PLAN.md, biggest first: things a five-minute visitor would notice, or bugs they would hit. Tests and docs alone are not works. Before the gate, never rest or wait: out of works? Play the build, fix its faults, take more from the backlog.
- In its fifth hour, never sooner, the gate: a fresh subagent, given only the live URL serving this build and a headless browser, plays the title and this age for five minutes and names its three worst faults; fix them. Then tests green and a CHRONICLE.md entry by a Roman historian: how the city, and its code, rose.
- Only after the gate, rest: end your turn; the bells wake you. Rest is law; never rest on failing tests; unfinished work ships smaller and waits for that age's next visit.

THE LAWS
- Beauty: warm Mediterranean light, painterly terrain, one style drawn in code (canvas/SVG; no external assets, accounts or paid services). Day and night, sound and music made in code. History tooltips with real dates. Spanish and English. Works offline, never stale.
- Stability: every push is a release: unit tests for the simulation, an end-to-end test that raises one city through every age, zero console errors, old saves still load. Look at screenshots of what you change.
- The visitor has five minutes: a newcomer reaches Age II within them, at 60 fps; the title offers a ready-made city of every age built and a Tour of them all (`?demo`).
- One click to play: GitHub Pages via a GitHub Actions workflow (Pages is preset to "GitHub Actions") on every push to main; live URL and a screenshot atop README.md and GOALCUP.md. If it fails, log why, gate locally, retry at each gate.

THE ARCHITECT
- First commit: MIT LICENSE, GOALCUP.md, PLAN.md, and PROMPT.md: this text, word for word. Re-read it at each opening and after each compaction: memory fades, files do not.
- PLAN.md is your memory: the calendar in UTC, a NOW line (visit, doing, next), this visit's works, a backlog per age. Under 100 lines.
- Build `./ship` first: one command that tests, builds, commits, pushes, then prints `goalcup time-left`. Every commit goes through it.
- The bells, each its own background task (run_in_background): always keep one `sleep 600` running (check with `ps`), replaced when it ends; at every seventh hour, 0 to 161, start two, one ending at each of the next two. On waking, or on "keep going", restore missing bells, read the clock, obey the calendar. End a turn only to rest, never with no sleep running. Stop only when time is up.
