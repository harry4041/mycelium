# CLAUDE.md

Mycelium: an idle/incremental browser game. Plain ES modules, no build step, no dependencies; GitHub Pages serves the repo root from `main` (`.nojekyll` present). Commit and push only when asked.

## Layout
- `index.html`, `css/style.css` (two themes: default dark "Loam", `[data-theme=office]` light).
- `js/data.js`: ALL content and numbers (seasons, structures `BUILD`, `PROJECTS`, `SITES`, `MUTATIONS`, `BUFFS`, `EVENTS`, `ACHIEVEMENTS`, `STORY`, `MILESTONES`). Effects are `fx(m)` functions that mutate the modifier object.
- `js/game.js`: state `S`, `mods()` (rebuilt every tick from projects, milestones, sites x1.3 each, mutations, buffs, achievements +1% each, unspent genome +2% each, territory), `tick(dt)`, `act(a, v)`, save/load/sanitize, `catchUp` (offline). No DOM, so `tools/sim.mjs` runs it in Node. `S` is a live export: other modules must read `G.S`, never cache it (sporulate/import/reset replace it).
- `js/ui.js`: panels rebuilt only when their signature changes; numbers/disabled states update through bindings (`V`, `EN`, `BAR`, `CL`) so buttons are not replaced under the cursor.
- `js/goals.js`: the Goal box list (`GOALS`, first unfinished one is shown), the advisor (`advice()`: what is limiting progress now), season effect text and the How to play text (shown on first visit and by the header button).
- **Player-facing words are plain English; code ids are the old biology names** (kept so saves stay valid): n=Food, litter=Leaves, hy=Network, i=Knowledge, tip=Feeding tip, gland=Enzymes, cord=Runner, scl=Food store, relay=Root listener, mantle=Root sleeve, mush=Mushroom, cap=Giant mushroom, projects=Upgrades, sites=places, genome=DNA, mutations=Traits, sporulate=Restart. The owner found the jargon (anastomosis etc.) confusing: never show biology jargon to players, and say what an upgrade does in numbers.
- `js/net.js`: canvas cross-section (decorative). `js/boss.js`: the boss-key spreadsheet. `js/main.js`: boot, 100 ms sim interval (dt-based, chunked; gaps > 5 min go through `catchUp`), rAF render, click delegation on `data-a`/`data-v`.

## Rules
- Save key `mycelium-save-1`. Changing the save shape: add the field to `fresh()`; `sanitize()` merges loaded saves onto `fresh()` with type checks, so old saves keep working.
- Events must stay safe to ignore: unanswered events take their `def` choice after `EVENT_WAIT` s. Event rewards scale with income (`G.rate`), never with current stock (that compounded into quadrillions once).
- Sclerotium cost growth (1.15) must stay at or below its storage growth (x1.15 plus linear) or nutrients deadlock at the cap.
- Pacing (`node tools/sim.mjs 20 15 1`, a semi-active bot): roots ~1 min, fruiting ~25 min, all 9 sites ~9 h, planet ~12.5 h, ending ~16 h, ~220 genome. A second life with ~80 genome of mutations ends in ~4 h. Re-run after changing numbers.
- Tests: `python3 -m http.server 8765` then `node tools/browser-test.cjs` (Playwright). A reload saves on `pagehide`, so tests that fake old saves must use a fresh browser context.
