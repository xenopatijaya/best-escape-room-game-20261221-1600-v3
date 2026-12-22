// Pure-logic tests for LUMENLOCK's puzzle chain + v3 systems (state.js, no
// DOM): chained locks, inventory combine, power reroute, dawn pressure.
import assert from 'node:assert';
import {
  createState, act, useItem, enterCode, rotateRing, turnDial,
  askHint, grade, objective, locksOpen, SAFE_CODE, RING_TARGET,
  CLUE_TOTAL, CLUE_IDS, ACHIEVEMENTS, ENDINGS, PRESSURE_MAX,
  endingFor, recordBest, unlock, raisePressure, calm,
  combineItems, togglePower, chainState, POWER_CAP, powerUsed, RECIPES,
  ITEM_ORDER,
} from '../game/src/state.js';

let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok -', name); };

check('code is derived from chart order + spine digits', () => {
  assert.equal(SAFE_CODE, '8351'); // Owl8 Fox3 Lyre5 Whale1
});

check('full chain solves to a win', () => {
  const s = createState(); s.started = true;
  assert.ok(act(s, 'drawer').ok);
  assert.ok(s.inventory.includes('screwdriver'));
  assert.ok(useItem(s, 'screwdriver', 'vent').ok);
  assert.ok(s.inventory.includes('brassKey'));
  assert.ok(useItem(s, 'brassKey', 'cabinet').ok);
  assert.equal(locksOpen(s), 1);
  assert.ok(s.inventory.includes('crank') && s.inventory.includes('uvTorch'));
  act(s, 'chart'); act(s, 'books');
  assert.ok(s.journal.length >= 3);
  assert.ok(enterCode(s, SAFE_CODE).ok);
  assert.equal(locksOpen(s), 2);
  assert.ok(s.inventory.includes('prism'));
  assert.ok(combineItems(s, 'crank', 'prism').ok);
  assert.ok(s.inventory.includes('assembly'));
  assert.ok(!s.inventory.includes('crank') && !s.inventory.includes('prism'));
  assert.ok(useItem(s, 'assembly', 'orrery').ok);
  assert.ok(togglePower(s, 'lamps').ok); // free a load
  assert.ok(togglePower(s, 'orrery').ok); // reroute to the rings
  assert.ok(s.power.orrery && powerUsed(s) <= POWER_CAP);
  for (let i = 0; i < 3; i++) {
    let guard = 0;
    while (s.rings[i] !== RING_TARGET[i] && guard++ < 9) rotateRing(s, i, 1);
  }
  assert.ok(s.beamOn);
  s.view = 'room';
  assert.ok(act(s, 'orrery').ok);
  assert.ok(s.inventory.includes('moonKey'));
  assert.ok(useItem(s, 'moonKey', 'door').ok);
  assert.ok(turnDial(s).ok);
  assert.ok(s.won && s.doorOpen);
  assert.equal(locksOpen(s), 3);
});

check('wrong code buzzes, counts attempts, safe stays shut', () => {
  const s = createState();
  assert.equal(enterCode(s, '0000').ok, false);
  assert.equal(enterCode(s, '1234').ok, false);
  assert.equal(s.codeAttempts, 2);
  assert.equal(s.safeOpen, false);
});

check('wrong item use is a funny dead-end-free failure', () => {
  const s = createState(); act(s, 'drawer');
  const r = useItem(s, 'screwdriver', 'safe');
  assert.equal(r.ok, false);
  assert.equal(s.wrongUses, 1);
  assert.ok(useItem(s, 'screwdriver', 'vent').ok); // still solvable after
});

check('locks refuse without their keys (no soft-lock, clear feedback)', () => {
  const s = createState();
  assert.equal(act(s, 'cabinet').ok, false);
  assert.equal(act(s, 'vent').ok, false);
  assert.equal(act(s, 'door').ok, false);
  assert.equal(turnDial(s).ok, false);
  assert.equal(rotateRing(s, 0, 1).ok, false); // no crank yet
});

check('selected item + hotspot click path works', () => {
  const s = createState(); act(s, 'drawer');
  s.selected = 'screwdriver';
  assert.ok(act(s, 'vent').ok);
  assert.equal(s.selected, null);
});

check('UV torch on chart records the order clue', () => {
  const s = createState();
  act(s, 'drawer'); useItem(s, 'screwdriver', 'vent'); useItem(s, 'brassKey', 'cabinet');
  assert.ok(useItem(s, 'uvTorch', 'chart').ok);
  assert.ok(s.uvOnChart && s.clues.includes('uv'));
});

check('rings need combined assembly AND rerouted power; wrong alignment does not light beam', () => {
  const s = createState();
  act(s, 'drawer'); useItem(s, 'screwdriver', 'vent'); useItem(s, 'brassKey', 'cabinet');
  enterCode(s, SAFE_CODE);
  assert.equal(useItem(s, 'crank', 'orrery').ok, false); // combine first
  assert.equal(s.pressure, 0); // teaching refusal, no pressure
  assert.equal(rotateRing(s, 0, 1).ok, false); // no assembly yet
  combineItems(s, 'prism', 'crank'); // order-insensitive
  useItem(s, 'assembly', 'orrery');
  assert.equal(rotateRing(s, 0, 1).ok, false); // fitted but unpowered
  togglePower(s, 'telescope'); togglePower(s, 'orrery');
  rotateRing(s, 0, 1);
  assert.equal(s.beamOn, false);
});

check('hints escalate in 3 tiers and track the current objective', () => {
  const s = createState();
  const h1 = askHint(s).message, h2 = askHint(s).message, h3 = askHint(s).message;
  assert.notEqual(h1, h2); assert.notEqual(h2, h3);
  assert.match(h3, /drawer/i);
  assert.equal(s.hintsUsed, 3);
  assert.match(objective(s), /desk/i);
});

check('grade rewards clean runs', () => {
  const clean = createState();
  clean.steps = 24; clean.elapsedSec = 300;
  const messy = createState();
  messy.steps = 60; messy.hintsUsed = 6; messy.codeAttempts = 5; messy.wrongUses = 8; messy.elapsedSec = 900;
  assert.ok(grade(clean).score > grade(messy).score);
  assert.ok(['S', 'A'].includes(grade(clean).letter));
});

check('journal collects every clue type', () => {
  const s = createState();
  act(s, 'drawer'); act(s, 'chart'); act(s, 'books'); act(s, 'window');
  for (const c of ['note', 'chart', 'books', 'window']) assert.ok(s.clues.includes(c), c);
});

check('v3 scope constants are the advertised counts', () => {
  assert.equal(CLUE_TOTAL, 17);
  assert.equal(CLUE_IDS.length, 17);
  assert.equal(ACHIEVEMENTS.length, 10);
  assert.equal(ENDINGS.length, 3);
  assert.equal(PRESSURE_MAX, 5);
  assert.equal(ITEM_ORDER.length, 7);
  assert.equal(RECIPES.length, 1);
  assert.equal(POWER_CAP, 2);
});

check('dawn pressure: wrong code/item raise it, candle/lantern/fern/clue calm it, cap holds', () => {
  const s = createState();
  enterCode(s, '0000'); assert.equal(s.pressure, 1);
  enterCode(s, '1111'); assert.equal(s.pressure, 2);
  act(s, 'drawer'); // fresh clue calms one step
  assert.equal(s.pressure, 1);
  useItem(s, 'screwdriver', 'plant'); // wrong use raises
  assert.equal(s.pressure, 2);
  act(s, 'candle'); assert.equal(s.pressure, 1);
  act(s, 'lantern'); assert.equal(s.pressure, 0);
  act(s, 'plant'); assert.equal(s.pressure, 0); // never below zero
  for (let i = 0; i < 9; i++) raisePressure(s, 1);
  assert.equal(s.pressure, PRESSURE_MAX);
  assert.equal(s.pressurePeak, PRESSURE_MAX);
  calm(s, 99); assert.equal(s.pressure, 0);
  // pressure never soft-locks: the chain still solves at max pressure
  raisePressure(s, 5);
  useItem(s, 'screwdriver', 'vent');
  assert.ok(s.inventory.includes('brassKey'));
});

check('achievements unlock along the chain, idempotently', () => {
  const s = createState(); s.started = true;
  act(s, 'drawer');
  assert.ok(s.achievements.includes('toolTime'));
  useItem(s, 'screwdriver', 'vent');
  useItem(s, 'brassKey', 'cabinet');
  assert.ok(s.achievements.includes('brassBold'));
  act(s, 'chart');
  assert.ok(!s.achievements.includes('plainSight')); // needs spines too
  act(s, 'books');
  assert.ok(s.achievements.includes('plainSight'));
  useItem(s, 'uvTorch', 'chart');
  assert.ok(s.achievements.includes('hiddenInk'));
  enterCode(s, SAFE_CODE); // no wrong code yet
  assert.ok(s.achievements.includes('firstTry'));
  combineItems(s, 'crank', 'prism');
  assert.ok(s.achievements.includes('assemblyRequired'));
  useItem(s, 'assembly', 'orrery');
  togglePower(s, 'lamps'); togglePower(s, 'orrery');
  assert.ok(s.achievements.includes('fullPower'));
  for (let i = 0; i < 3; i++) { let g = 0; while (s.rings[i] !== RING_TARGET[i] && g++ < 9) rotateRing(s, i, 1); }
  assert.ok(s.achievements.includes('moonbeamSmith'));
  s.view = 'room'; act(s, 'orrery');
  useItem(s, 'moonKey', 'door');
  s.elapsedSec = 240;
  turnDial(s);
  assert.ok(s.achievements.includes('silentPartner')); // no hints asked
  assert.ok(s.achievements.includes('beforeBirds')); // under 5:00
  assert.equal(s.achievements.length, 10); // a clean fast run earns all 10
  assert.equal(unlock(s, 'toolTime'), false); // idempotent
  assert.equal(unlock(s, 'nope'), false);
});

check('first-try achievement is lost after a wrong code', () => {
  const s = createState();
  enterCode(s, '0000');
  enterCode(s, SAFE_CODE);
  assert.ok(s.safeOpen);
  assert.ok(!s.achievements.includes('firstTry'));
});

check('three endings: perfect / moonrise / dawn branches', () => {
  const mk = (hints, wrong, sec) => {
    const s = createState();
    s.hintsUsed = hints; s.codeAttempts = wrong; s.elapsedSec = sec;
    return endingFor(s);
  };
  assert.equal(mk(0, 0, 900), 'perfect');
  assert.equal(mk(0, 1, 240), 'moonrise');
  assert.equal(mk(2, 0, 300), 'moonrise');
  assert.equal(mk(1, 1, 301), 'dawn');
  assert.equal(mk(3, 2, 800), 'dawn');
  // turnDial records the ending + seen list
  const s = createState();
  s.inventory.push('moonKey'); s.hintsUsed = 1; s.elapsedSec = 200;
  turnDial(s);
  assert.equal(s.ending, 'moonrise');
  assert.deepEqual(s.seenEndings, ['moonrise']);
});

check('best-escape time records and only improves', () => {
  assert.deepEqual(recordBest(null, 272.4), { bestSec: 272, isNewBest: true });
  assert.deepEqual(recordBest(272, 300), { bestSec: 272, isNewBest: false });
  assert.deepEqual(recordBest(272, 240), { bestSec: 240, isNewBest: true });
  assert.deepEqual(recordBest(272, 0), { bestSec: 272, isNewBest: false });
  const s = createState();
  s.inventory.push('moonKey'); s.bestSec = 400; s.elapsedSec = 350;
  turnDial(s);
  assert.equal(s.bestSec, 350);
  assert.equal(s.isNewBest, true);
});

check('clue close-ups open: chart, spines, E. journal, telescope focus', () => {
  const s = createState();
  act(s, 'chart'); assert.equal(s.view, 'closeup'); assert.equal(s.closeup, 'chart');
  act(s, 'books'); assert.equal(s.closeup, 'books');
  act(s, 'ejournal'); assert.equal(s.closeup, 'ejournal');
  assert.ok(s.clues.includes('ejournal'));
  act(s, 'telescope'); assert.equal(s.closeup, 'telescope');
  assert.ok(!s.clues.includes('telescope')); // blurry until focused
  act(s, 'focus'); assert.equal(s.telescopeFocus, 1);
  assert.ok(!s.clues.includes('telescope'));
  act(s, 'focus'); assert.equal(s.telescopeFocus, 2);
  assert.ok(s.clues.includes('telescope'));
  act(s, 'globe'); act(s, 'rug'); act(s, 'window');
  for (const c of ['globe', 'rug', 'window']) assert.ok(s.clues.includes(c), c);
  act(s, 'armillary'); act(s, 'candle'); act(s, 'lantern'); // flavor/calm, no crash
});

check('all 17 clues are reachable in one thorough run', () => {
  const s = createState(); s.started = true;
  act(s, 'drawer'); act(s, 'ejournal'); act(s, 'globe'); act(s, 'rug');
  act(s, 'window'); act(s, 'chart'); act(s, 'books');
  act(s, 'plaque'); act(s, 'dome'); act(s, 'power');
  act(s, 'telescope'); act(s, 'focus'); act(s, 'focus');
  useItem(s, 'screwdriver', 'vent');
  useItem(s, 'brassKey', 'cabinet');
  useItem(s, 'uvTorch', 'chart');
  enterCode(s, SAFE_CODE);
  combineItems(s, 'crank', 'prism');
  useItem(s, 'assembly', 'orrery');
  togglePower(s, 'lamps'); togglePower(s, 'orrery');
  for (let i = 0; i < 3; i++) { let g = 0; while (s.rings[i] !== RING_TARGET[i] && g++ < 9) rotateRing(s, i, 1); }
  s.view = 'room'; act(s, 'orrery');
  assert.deepEqual([...s.clues].sort(), [...CLUE_IDS].sort());
  assert.equal(s.clues.length, CLUE_TOTAL);
});

check('combine: wrong pair raises pressure, keeps both tools, never soft-locks', () => {
  const s = createState();
  act(s, 'drawer'); useItem(s, 'screwdriver', 'vent'); useItem(s, 'brassKey', 'cabinet');
  const before = s.pressure;
  assert.equal(combineItems(s, 'crank', 'uvTorch').ok, false);
  assert.equal(s.pressure, before + 1);
  assert.ok(s.inventory.includes('crank') && s.inventory.includes('uvTorch'));
  assert.equal(combineItems(s, 'crank', 'crank').ok, false);
  assert.equal(combineItems(s, 'crank', 'prism').ok, false); // prism not held yet
  enterCode(s, SAFE_CODE);
  assert.ok(combineItems(s, 'crank', 'prism').ok); // still solvable after mistakes
  assert.ok(s.clues.includes('combine'));
});

check('power reroute: third load trips breaker, reversible, telescope needs power', () => {
  const s = createState();
  assert.deepEqual(s.power, { telescope: true, lamps: true, orrery: false });
  assert.equal(powerUsed(s), POWER_CAP);
  const r = togglePower(s, 'orrery'); // feed full: trip
  assert.equal(r.ok, false);
  assert.equal(s.pressure, 1);
  assert.equal(s.power.orrery, false); // nothing changed
  assert.ok(s.clues.includes('power'));
  assert.ok(togglePower(s, 'lamps').ok); // free a load
  assert.ok(togglePower(s, 'orrery').ok);
  assert.ok(s.achievements.includes('fullPower'));
  // telescope focus refuses while its breaker is off, works when restored
  togglePower(s, 'orrery'); togglePower(s, 'telescope'); // now lamps+orrery... feed: lamps off, telescope off
  assert.equal(act(s, 'focus').ok, false);
  togglePower(s, 'telescope');
  assert.ok(act(s, 'focus').ok);
  assert.equal(togglePower(s, 'nope').ok, false);
});

check('chained locks: chainState tracks LOCK 1 -> LOCK 2 -> LOCK 3 in order', () => {
  const s = createState();
  assert.deepEqual(chainState(s).map((l) => l.open), [false, false, false]);
  assert.deepEqual(chainState(s).map((l) => l.name), ['LOCK 1', 'LOCK 2', 'LOCK 3']);
  act(s, 'drawer'); useItem(s, 'screwdriver', 'vent'); useItem(s, 'brassKey', 'cabinet');
  assert.deepEqual(chainState(s).map((l) => l.open), [true, false, false]);
  enterCode(s, SAFE_CODE);
  assert.deepEqual(chainState(s).map((l) => l.open), [true, true, false]);
  combineItems(s, 'crank', 'prism'); useItem(s, 'assembly', 'orrery');
  togglePower(s, 'lamps'); togglePower(s, 'orrery');
  for (let i = 0; i < 3; i++) { let g = 0; while (s.rings[i] !== RING_TARGET[i] && g++ < 9) rotateRing(s, i, 1); }
  s.view = 'room'; act(s, 'orrery');
  useItem(s, 'moonKey', 'door'); turnDial(s);
  assert.deepEqual(chainState(s).map((l) => l.open), [true, true, true]);
  assert.match(objective(s), /escaped/i);
});

check('plaque, dome wheel and power panel are real hotspots with clues', () => {
  const s = createState();
  act(s, 'plaque');
  assert.equal(s.view, 'closeup'); assert.equal(s.closeup, 'plaque');
  assert.ok(s.clues.includes('combine'));
  act(s, 'dome');
  assert.ok(s.clues.includes('dome')); assert.equal(s.domeTurns, 1);
  act(s, 'power');
  assert.equal(s.view, 'power');
  assert.ok(s.clues.includes('power'));
});

console.log(`\n${n}/${n} logic tests passed`);
