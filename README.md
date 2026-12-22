# ☾ LUMENLOCK — The Locked Observatory

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/xenopatijaya/best-escape-room-game-20261221-1600-v3/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/xenopatijaya/best-escape-room-game-20261221-1600-v3/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**One room. Three chained locks. One cat. Combine tools, reroute power,
escape before dawn — wrong codes hurry the sunrise.**

You are chained inside a domed observatory minutes before sunrise, with
only Miso the cat for company. The clock door wears three great chains —
LOCK 1 → LOCK 2 → LOCK 3 — and each lock you open drops its chain to the
threshold. Everything you need is in the room, in plain sight: a star
chart of the Four Watchers, numbered book spines, a brass cabinet, a
keypad safe, a chain plaque, a power reroute panel, and a three-ring
orrery waiting for its assembly.

**v3 scope, all real and counted in-game:** 3 chained locks · 21 hotspots ·
17 journal clues · 7 tools · inventory combine · power reroute ·
10 achievements · 3 endings · best-escape time · autosave + continue.

## The chain

1. **⛓ LOCK 1 — brass cabinet.** Desk drawer → screwdriver → wall vent →
   brass key → cabinet → crank handle + UV torch. First chain falls.
2. **⛓ LOCK 2 — keypad safe.** The star chart hangs Owl → Fox → Lyre →
   Whale; the book spines carry their digits; UV light reveals the hidden
   order. Crack the four-digit code → moon prism. Second chain falls.
3. **⛓ LOCK 3 — clock-door dial.** **Combine** crank + prism into the
   orrery assembly and fit it; **reroute power** — the dome feed carries
   two of telescope / lamps / orrery, so free a load and throw the ORRERY
   breaker — then align the three glyph rings to the chart's moon-path.
   The moonbeam forges a Moon Key in mid-air. Turn the dial. Dawn.

## Features

- One frame-filling room, painted entirely in code on a 1280×720 canvas —
  no image files, no libraries, no network requests; volumetric moonlight
  shaft, warm lamp glow, wood grain and brass detail
- **3 chained locks** you can see: fat labelled chains sag across the
  clock door and fall one by one; the LOCK 1 → LOCK 2 → LOCK 3 diagram
  rides the cover, the HUD, the journal and the in-world chain plaque
- **21 hotspots** (books, vent, cabinet, armillary, telescope, lantern,
  drawer, E.'s journal, globe, candle, window, clock door, star rug,
  chart, safe, orrery, fern, Miso, dome wheel, chain plaque, power panel)
  and **17 journal clues**, every one reachable in a single thorough run
- **Inventory combine**: select a tool, click another — crank + prism
  marry into the orrery assembly; wrong pairings raise dawn pressure and
  keep both tools, never a soft-lock
- **Power reroute**: breakers for telescope / lamps / orrery on a feed
  that carries two loads; a third load trips the breaker, lamps-off dims
  the room, telescope focus needs its breaker on
- **Clue close-ups**: star chart (with UV hidden ink), the numbered
  spines at reading size, E.'s journal, a telescope you focus by hand,
  and the chain plaque
- **Dawn pressure**: wrong codes, wrong item uses, wrong combinations
  and tripped breakers hurry the sunrise — the lamps dim, glare creeps
  in, Miso worries, the meter climbs to 5. A fresh clue, the candle, the
  lantern, or Professor Fern calms it back. No fail state: pressure costs
  grade, never progress
- **10 achievements** with unlock toasts (Tool Time, Brass & Bold, Plain
  Sight, Hidden Ink, First Try, Moonbeam Smith, Silent Partner, Before
  the Birds, Assembly Required, Full Power), persisted locally
- **3 endings** — Perfect Dawn (no hints, no wrong codes), Moonrise
  (out under 5:00), Dawn — plus a **best-escape time** and **autosave +
  continue**: leave mid-night and the cover offers your place back
- 7-tool inventory with ghost silhouettes naming every tool still to
  find, combine targets framed in dashed gold, objective tracker,
  clue/achievement/ending journal, tiered Miso hints, escape timer +
  S/A/B/C grade
- WebAudio-synthesized sound (clicks, keypad, beam chime, dawn) + ambience
- Dust motes, twinkling constellations, pendulum clock, mouse parallax
- Full keyboard play: Tab/Shift-Tab cycle hotspots, Enter interact,
  1–7 select/combine tools, T/L/O breakers, H hint, J journal, Esc
  close, R restart, M mute

## Run

```sh
node serve.ts        # then open http://localhost:8080
node main.ts         # hand in: copies game/ + screenshots/, writes dossier.json
npm test             # logic tests + 200-run bot + headless playtest/screenshots
```

## Structure

- `game/src/state.js` — pure puzzle logic (Node-importable, bot-tested):
  chained locks, combine recipes, power reroute, dawn pressure,
  achievements, endings, best-time bookkeeping
- `game/src/art.js` — the whole observatory, painted in code
- `game/src/audio.js` — WebAudio synth, zero audio files
- `game/src/main.js` — input, loop, `?shot=1..4` staging, localStorage
  meta progression + autosave, `window.LUMENLOCK` test/accessibility hook
- `tests/` — logic tests, a 200-run seeded bot solver (100% solve,
  combine + reroute + pressure recovery included), and a CDP headless
  playtest (cover → close-ups → combine → reroute → 3 chains → ending →
  restart → autosave continue, 0 console errors)

MIT licensed. Built for the make.fun escape room bounty.
