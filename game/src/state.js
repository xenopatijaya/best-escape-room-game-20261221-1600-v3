// LUMENLOCK v3 — pure puzzle logic. No DOM, no canvas: Node tests and the
// bot import this module directly, the browser UI drives the same functions.
//
// The chain (every step is clued in the room, nothing is a blind guess):
//   desk drawer -> screwdriver -> wall vent -> brass key -> cabinet (LOCK 1)
//   -> crank handle + UV torch;  star chart order + numbered book spines
//   -> 4-digit code -> safe keypad (LOCK 2) -> moon prism;
//   COMBINE crank + prism into the orrery assembly, fit it, REROUTE dome
//   power to the orrery (the feed carries two loads — telescope / lamps /
//   orrery, pick two), align three rings to the chart glyphs
//   -> moonbeam -> moon key -> clock-door dial (LOCK 3) -> dawn.
// The clock door is chained shut by three great chains, one per lock:
// each lock you open drops its chain, LOCK 1 -> LOCK 2 -> LOCK 3.
//
// v3 scope (all real, all counted from the constants below so the cover
// badges can never overclaim): 21 hotspots, 17 journal clues, 7 tools,
// 10 achievements, 3 endings, a best-escape time, clue close-ups (chart /
// numbered spines / E.'s journal / telescope focus / chain plaque),
// inventory COMBINE, a POWER REROUTE panel, autosave + continue, and
// DAWN PRESSURE — wrong codes, wrong item uses, wrong combinations and
// tripped breakers hurry the sunrise (the room dims, Miso worries, the
// meter climbs); finding a fresh clue or pausing at the candle / lantern
// / fern calms it back down. Pressure never soft-locks: it only costs
// grade, exactly like every other mistake in this room.

export const GLYPHS = [
  { id: 'fox', name: 'Fox', digit: 3, symbol: '🦊' },
  { id: 'owl', name: 'Owl', digit: 8, symbol: '🦉' },
  { id: 'whale', name: 'Whale', digit: 1, symbol: '🐋' },
  { id: 'lyre', name: 'Lyre', digit: 5, symbol: '♪' },
];
// The star chart hangs the four constellations in this order (plain sight);
// the book spines carry each glyph's digit. UV light confirms the order.
export const CODE_ORDER = ['owl', 'fox', 'lyre', 'whale'];
export const SAFE_CODE = CODE_ORDER.map((id) => GLYPHS.find((g) => g.id === id).digit).join('');
// Orrery rings: 8 positions each; the chart's moon-path marks these slots.
export const RING_SLOTS = 8;
export const RING_TARGET = [2, 5, 7];
export const RING_GLYPHS = ['☾', '★', '☀', '♆', '☿', '♄', '♃', '♀'];

export const ITEMS = {
  screwdriver: { name: 'Screwdriver', blurb: 'Flat-head, well loved.' },
  brassKey: { name: 'Brass Key', blurb: 'Warm from the vent. Cabinet-sized.' },
  crank: { name: 'Crank Handle', blurb: 'Fits something round and stubborn. Combine it?' },
  uvTorch: { name: 'UV Torch', blurb: 'Reveals what ink hides.' },
  prism: { name: 'Moon Prism', blurb: 'It hums faintly near moonlight. Combine it?' },
  assembly: { name: 'Assembly', blurb: 'Crank + prism, married: the orrery assembly.' },
  moonKey: { name: 'Moon Key', blurb: 'Cut from solidified moonbeam.' },
};
export const ITEM_ORDER = Object.keys(ITEMS);

// Inventory COMBINE recipes: select one tool, click another. The one real
// marriage in this room is crank + prism -> orrery assembly (the plaque by
// the door teaches it); every other pairing is a dawn-pressure mistake,
// never a soft-lock — both tools stay in your hands.
export const RECIPES = [
  { a: 'crank', b: 'prism', makes: 'assembly' },
];
export const recipeFor = (a, b) =>
  RECIPES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;

// POWER REROUTE: the dome feed carries POWER_CAP loads at once. Telescope
// and lamps start powered; the orrery rings are dead until you free a load
// and throw the ORRERY breaker. Throwing a third load trips the breaker
// (dawn pressure +1) and nothing changes — reversible, never a soft-lock.
export const POWER_LOADS = [
  { id: 'telescope', name: 'TELESCOPE', icon: '🔭' },
  { id: 'lamps', name: 'LAMPS', icon: '🪔' },
  { id: 'orrery', name: 'ORRERY', icon: '✦' },
];
export const POWER_CAP = 2;
export const powerUsed = (s) => POWER_LOADS.filter((l) => s.power[l.id]).length;

// Every journal clue the room can teach. CLUE_TOTAL is what the cover
// badge prints, so the count is honest by construction.
export const CLUE_IDS = [
  'note', 'vent', 'cabinet', 'chart', 'books', 'window', 'uv', 'safe',
  'rings', 'beam', 'telescope', 'globe', 'ejournal', 'rug',
  'combine', 'power', 'dome',
];
export const CLUE_TOTAL = CLUE_IDS.length;

export const PRESSURE_MAX = 5;

export const ACHIEVEMENTS = [
  { id: 'toolTime', icon: '🪛', name: 'Tool Time', desc: 'Find the screwdriver in the desk' },
  { id: 'brassBold', icon: '🗝', name: 'Brass & Bold', desc: 'Open LOCK 1, the brass cabinet' },
  { id: 'plainSight', icon: '✦', name: 'Plain Sight', desc: 'Read the star chart AND the numbered spines' },
  { id: 'hiddenInk', icon: '🔦', name: 'Hidden Ink', desc: 'Wake the UV ink on the star chart' },
  { id: 'firstTry', icon: '🔢', name: 'First Try', desc: 'Crack the keypad with no wrong code' },
  { id: 'moonbeamSmith', icon: '☾', name: 'Moonbeam Smith', desc: 'Align the rings and light the beam' },
  { id: 'silentPartner', icon: '🐱', name: 'Silent Partner', desc: 'Escape without asking Miso for a hint' },
  { id: 'beforeBirds', icon: '🌙', name: 'Before the Birds', desc: 'Escape in under 5:00' },
  { id: 'assemblyRequired', icon: '🔧', name: 'Assembly Required', desc: 'Combine crank + prism into the orrery assembly' },
  { id: 'fullPower', icon: '⚡', name: 'Full Power', desc: 'Reroute dome power to the orrery' },
];

export const ENDINGS = [
  { id: 'perfect', icon: '☀', name: 'PERFECT DAWN', desc: 'No hints, no wrong codes — a flawless escape.' },
  { id: 'moonrise', icon: '🌙', name: 'MOONRISE', desc: 'Out in under 5:00, while the moon still rules.' },
  { id: 'dawn', icon: '🌅', name: 'DAWN', desc: 'Out as the sun crests the dome. Miso approves.' },
];
export const endingById = (id) => ENDINGS.find((e) => e.id === id) || ENDINGS[2];

// Which ending a finished run earns. Pure, so tests can pin every branch.
export function endingFor(s) {
  if (s.hintsUsed === 0 && s.codeAttempts === 0) return 'perfect';
  if (s.elapsedSec > 0 && s.elapsedSec <= 300) return 'moonrise';
  return 'dawn';
}
// Best-escape bookkeeping: returns the stored best and whether this run set it.
export function recordBest(prevBestSec, elapsedSec) {
  const t = Math.round(elapsedSec);
  if (!(t > 0)) return { bestSec: prevBestSec || null, isNewBest: false };
  if (!prevBestSec || t < prevBestSec) return { bestSec: t, isNewBest: true };
  return { bestSec: prevBestSec, isNewBest: false };
}

export function createState() {
  return {
    started: false, won: false, view: 'cover',
    // cover|room|keypad|orrery|closeup|journal|dial|how|win|power
    closeup: null, // chart|books|ejournal|telescope|plaque
    inventory: [], selected: null,
    drawerOpen: false, ventOpen: false,
    cabinetOpen: false, safeOpen: false, doorOpen: false, // LOCK 1, 2, 3
    // v3: combine + power reroute. crankFitted/prismFitted both flip when
    // the combined assembly seats; power starts telescope+lamps (2/2).
    combined: false, assemblyFitted: false,
    power: { telescope: true, lamps: true, orrery: false },
    domeTurns: 0,
    crankFitted: false, prismFitted: false, beamOn: false, moonKeyTaken: false,
    rings: [0, 3, 1], dialTurns: 0, telescopeFocus: 0,
    clues: [], journal: [], message: '', messageFrom: 'miso',
    steps: 0, hintsUsed: 0, hintLevel: {}, codeAttempts: 0, wrongUses: 0,
    elapsedSec: 0, uvOnChart: false, lastEvent: null,
    // v2: dawn pressure + meta progression (persisted by the UI layer)
    pressure: 0, pressurePeak: 0,
    achievements: [], runAchievements: [], lastAchievement: null,
    bestSec: null, seenEndings: [], ending: null, isNewBest: false,
  };
}

const has = (s, item) => s.inventory.includes(item);
function give(s, item) { if (!has(s, item)) s.inventory.push(item); }

// Unlock an achievement (idempotent). runAchievements tracks this run even
// when the trophy was already earned on an earlier night; lastAchievement
// is the UI's toast trigger.
export function unlock(s, id) {
  if (!ACHIEVEMENTS.some((a) => a.id === id)) return false;
  if (!s.runAchievements.includes(id)) s.runAchievements.push(id);
  if (s.achievements.includes(id)) return false;
  s.achievements.push(id);
  s.lastAchievement = id;
  return true;
}

// Dawn pressure: mistakes hurry the sunrise; calm actions buy the night back.
export function raisePressure(s, amount = 1) {
  s.pressure = Math.min(PRESSURE_MAX, s.pressure + amount);
  s.pressurePeak = Math.max(s.pressurePeak, s.pressure);
  return s.pressure;
}
export function calm(s, amount = 1) {
  const before = s.pressure;
  s.pressure = Math.max(0, s.pressure - amount);
  return before - s.pressure;
}

function note(s, clue, text) {
  if (!s.clues.includes(clue)) {
    s.clues.push(clue); s.journal.push(text);
    calm(s, 1); // a fresh clue steadies the room
    if (s.clues.includes('chart') && s.clues.includes('books')) unlock(s, 'plainSight');
    return true;
  }
  return false;
}
function say(s, text, event = 'talk') { s.message = text; s.lastEvent = event; return { ok: true, message: text, event }; }
function fail(s, text, event = 'no') { s.message = text; s.lastEvent = event; return { ok: false, message: text, event }; }

export function objective(s) {
  if (s.won) return 'You escaped before dawn.';
  if (!has(s, 'screwdriver') && !s.ventOpen) return 'Find a tool — search the desk.';
  if (!has(s, 'brassKey') && !s.cabinetOpen) return 'Open something with the screwdriver.';
  if (!s.cabinetOpen) return 'LOCK 1 — unlock the brass cabinet.';
  if (!s.safeOpen) return 'LOCK 2 — crack the safe keypad code.';
  if (!s.combined) return 'Combine the crank + prism into an assembly.';
  if (!s.assemblyFitted) return 'Fit the orrery assembly to the orrery.';
  if (!s.power.orrery && !s.beamOn) return 'Reroute dome power to the orrery.';
  if (!s.beamOn) return 'Align the three orrery rings to the chart.';
  if (!has(s, 'moonKey')) return 'Take the Moon Key from the beam.';
  return 'LOCK 3 — turn the clock-door dial with the Moon Key.';
}

const HINTS = [
  ['Miso sniffs the desk. "Drawers hide tools, human."',
   'Open the desk drawer (bottom left).',
   'Click the desk drawer: the screwdriver is inside.'],
  ['Miso stares at the wall vent. "Screws. Four of them. Suspicious."',
   'Use the screwdriver on the vent grille, upper left.',
   'Select the screwdriver (key 1), then click the vent.'],
  ['Miso taps the cabinet padlock. "Brass key, brass lock. Poetry."',
   'The vent hid a brass key; the cabinet is LOCK 1.',
   'Select the Brass Key, then click the cabinet padlock.'],
  ['Miso sits on the star chart. "Order matters. Books remember numbers."',
   'Chart gives the constellation order; book spines give digits. UV confirms.',
   `Order Owl-Fox-Lyre-Whale with spine digits = ${SAFE_CODE}. Type it on the safe keypad.`],
  ['Miso circles the orrery. "Crank turns it. Prism bends the moon. Marry them."',
   'Combine crank + prism: select one tool, then click the other tool.',
   'Select the Crank Handle, click the Moon Prism slot, then fit the Assembly on the orrery.'],
  ['Miso pats the power panel. "Two loads only, human. Choose."',
   'The dome feed carries two loads. Free one, throw ORRERY, then align the rings.',
   'Panel by the door: switch LAMPS (or TELESCOPE) off, ORRERY on, then turn each ring to its chart glyph.'],
  ['Miso is already at the door. "Key. Dial. Dawn. In that order."',
   'Take the Moon Key, then work the clock-door dial.',
   'Click the beam to take the key, select it, click the door, turn the dial.'],
];
export function hintTier(s) {
  if (!has(s, 'screwdriver') && !s.ventOpen) return 0;
  if (!has(s, 'brassKey') && !s.cabinetOpen) return 1;
  if (!s.cabinetOpen) return 2;
  if (!s.safeOpen) return 3;
  if (!s.assemblyFitted) return 4;
  if (!s.beamOn) return 5;
  return 6;
}
export function askHint(s) {
  const tier = hintTier(s);
  const level = Math.min(2, s.hintLevel[tier] ?? 0);
  s.hintLevel[tier] = level + 1;
  s.hintsUsed++;
  return say(s, HINTS[tier][level], 'hint');
}

const WRONG_USE = [
  'Miso slow-blinks. "Bold. Wrong, but bold."',
  'Miso: "That is not how either of those works."',
  'Miso pretends not to have seen that.',
  'Miso: "The observatory judges you silently. So do I."',
];

// COMBINE two inventory tools (select one, click the other). The crank +
// prism marriage makes the orrery assembly; a wrong pairing raises dawn
// pressure and keeps both tools — a mistake, never a soft-lock.
export function combineItems(s, a, b) {
  s.steps++;
  if (a === b) return fail(s, 'Miso: "Combining a thing with itself. Bold."');
  if (!has(s, a) || !has(s, b)) return fail(s, 'You need both tools in hand to combine them.');
  const recipe = recipeFor(a, b);
  if (!recipe) {
    s.wrongUses++;
    raisePressure(s, 1);
    return fail(s, `${ITEMS[a].name} + ${ITEMS[b].name}? Miso slow-blinks. Dawn pressure ${s.pressure}/${PRESSURE_MAX}.`);
  }
  s.inventory = s.inventory.filter((id) => id !== recipe.a && id !== recipe.b);
  give(s, recipe.makes);
  s.combined = true;
  s.selected = null;
  note(s, 'combine', 'Combined crank + prism into the orrery assembly.');
  unlock(s, 'assemblyRequired');
  return say(s, 'CLICK — crank + prism marry into the ORRERY ASSEMBLY!', 'fit');
}

// POWER REROUTE: flip one breaker on the dome feed. Turning a load ON at
// full capacity trips the breaker (pressure +1, nothing changes); turning
// one OFF is always safe, so the panel can never soft-lock the night.
export function togglePower(s, id) {
  s.steps++;
  const load = POWER_LOADS.find((l) => l.id === id);
  if (!load) return fail(s, 'No such breaker.');
  if (s.power[id]) {
    s.power[id] = false;
    return say(s, `${load.icon} ${load.name} breaker OFF — one load free on the dome feed (${powerUsed(s)}/${POWER_CAP}).`, 'ring');
  }
  if (powerUsed(s) >= POWER_CAP) {
    s.wrongUses++;
    note(s, 'power', 'Dome feed carries TWO loads: telescope / lamps / orrery — pick two.');
    raisePressure(s, 1); // after the clue, so the trip's cost stays visible
    return fail(s, `⚡ BREAKER TRIPS! The feed carries ${POWER_CAP} loads — switch one OFF first. Dawn pressure ${s.pressure}/${PRESSURE_MAX}.`, 'buzz');
  }
  s.power[id] = true;
  note(s, 'power', 'Dome feed carries TWO loads: telescope / lamps / orrery — pick two.');
  if (id === 'orrery') {
    unlock(s, 'fullPower');
    return say(s, '⚡ Power rerouted — the ORRERY hums awake, rings lit!', 'unlock');
  }
  return say(s, `${load.icon} ${load.name} breaker ON (${powerUsed(s)}/${POWER_CAP} loads).`, 'ring');
}

// Use `item` on hotspot `target`. Returns {ok, message, event}.
export function useItem(s, item, target) {
  s.steps++;
  if (!has(s, item)) return fail(s, 'You do not have that.');
  if (item === 'screwdriver' && target === 'vent') {
    if (s.ventOpen) return say(s, 'The vent is already open and empty.');
    s.ventOpen = true; give(s, 'brassKey');
    note(s, 'vent', 'Vent hid a brass key behind four screws.');
    return say(s, 'Four screws out — a Brass Key glints inside the vent!', 'unlock');
  }
  if (item === 'brassKey' && target === 'cabinet') {
    if (s.cabinetOpen) return say(s, 'The cabinet already stands open.');
    s.cabinetOpen = true; give(s, 'crank'); give(s, 'uvTorch');
    note(s, 'cabinet', 'LOCK 1 open: crank handle + UV torch inside.');
    unlock(s, 'brassBold');
    return say(s, 'LOCK 1 clicks open! Inside: a Crank Handle and a UV Torch.', 'unlock');
  }
  if (item === 'uvTorch' && target === 'chart') {
    s.uvOnChart = true; s.view = 'closeup'; s.closeup = 'chart';
    note(s, 'uv', 'UV on the chart: glowing order Owl → Fox → Lyre → Whale.');
    unlock(s, 'hiddenInk');
    return say(s, 'UV light wakes hidden ink: Owl → Fox → Lyre → Whale, numbered 1-2-3-4!', 'uv');
  }
  if ((item === 'crank' || item === 'prism') && target === 'orrery') {
    // Teaching refusal, no pressure: the orrery wants the married pair.
    return fail(s, 'The orrery wants crank + prism COMBINED — select one tool, click the other, then fit the Assembly.');
  }
  if (item === 'assembly' && target === 'orrery') {
    if (s.assemblyFitted) return say(s, 'The assembly already crowns the orrery.');
    s.assemblyFitted = true; s.crankFitted = true; s.prismFitted = true;
    return say(s, s.power.orrery
      ? 'The assembly seats with a clunk — crank below, prism crowned, power humming.'
      : 'The assembly seats with a clunk. Now it needs power — the panel by the door.', 'fit');
  }
  if (item === 'moonKey' && target === 'door') {
    s.view = 'dial';
    return say(s, 'The Moon Key slides into the clock-door dial. Turn it!', 'fit');
  }
  s.wrongUses++;
  raisePressure(s, 1);
  return fail(s, `${WRONG_USE[s.wrongUses % WRONG_USE.length]} Dawn pressure ${s.pressure}/${PRESSURE_MAX}.`);
}

// Plain click / Enter on a hotspot (uses the selected item when one is held).
export function act(s, id) {
  if (s.selected && !['cat', 'journal'].includes(id)) {
    const item = s.selected; s.selected = null;
    return useItem(s, item, id);
  }
  s.steps++;
  switch (id) {
    case 'drawer':
      if (!s.drawerOpen) {
        s.drawerOpen = true; give(s, 'screwdriver');
        note(s, 'note', 'Desk note: "Vent screws loose again. — E."');
        unlock(s, 'toolTime');
        return say(s, 'Drawer: a Screwdriver and a note — "Vent screws loose again. — E."', 'take');
      }
      return say(s, 'The drawer holds only star charts and cat hair.');
    case 'vent':
      return s.ventOpen ? say(s, 'Empty vent. Miso could fit. Miso declines.')
        : fail(s, 'Four flat-head screws. You need a screwdriver.');
    case 'cabinet':
      if (s.cabinetOpen) return say(s, 'Open cabinet: spare lenses, star atlases, one smug cat bed.');
      return fail(s, has(s, 'brassKey')
        ? 'LOCK 1: a brass padlock. Select the Brass Key, then click it.'
        : 'LOCK 1: a heavy brass padlock. The key must be somewhere in this room.');
    case 'safe':
      if (s.safeOpen) return say(s, 'The safe stands open, smelling of cedar and secrets.');
      s.view = 'keypad';
      return say(s, 'LOCK 2: a four-digit keypad safe. The room itself must know the code.', 'open');
    case 'chart': {
      s.view = 'closeup'; s.closeup = 'chart';
      const fresh = note(s, 'chart', 'Star chart order (left to right): Owl, Fox, Lyre, Whale.');
      return say(s, fresh
        ? 'The great star chart: Owl, Fox, Lyre, Whale in a row — hidden in plain sight.'
        : 'Owl, Fox, Lyre, Whale. The chart is patient; dawn is not.', 'open');
    }
    case 'books': {
      s.view = 'closeup'; s.closeup = 'books';
      const fresh = note(s, 'books', 'Book spines: Fox=3, Owl=8, Whale=1, Lyre=5.');
      return say(s, fresh
        ? 'Numbered spines: Fox 3 · Owl 8 · Whale 1 · Lyre 5. A code, in plain sight!'
        : 'Fox 3 · Owl 8 · Whale 1 · Lyre 5.', 'clue');
    }
    case 'window': {
      note(s, 'window', 'Through the arch: Owl, Fox, Lyre, Whale shine in chart order.');
      return say(s, 'Through the arch, four constellations shine in the chart\'s order.', 'clue');
    }
    case 'telescope': {
      s.view = 'closeup'; s.closeup = 'telescope';
      return say(s, s.telescopeFocus >= 2
        ? 'Through the telescope: the moon, huge and close. Miso wants a turn.'
        : 'The telescope is out of focus. Click the eyepiece to sharpen it.', 'open');
    }
    case 'power': {
      s.view = 'power';
      const fresh = note(s, 'power', 'Dome feed carries TWO loads: telescope / lamps / orrery — pick two.');
      return say(s, fresh
        ? '⚡ POWER REROUTE panel: the dome feed carries two loads. The orrery is dark…'
        : '⚡ Power reroute: telescope / lamps / orrery — the feed carries two.', 'open');
    }
    case 'plaque': {
      s.view = 'closeup'; s.closeup = 'plaque';
      const fresh = note(s, 'combine', 'Door plaque: "Three chains, three locks. Crank + prism marry."');
      return say(s, fresh
        ? 'The brass plaque: THREE CHAINS, THREE LOCKS — and "crank + prism marry".'
        : 'LOCK 1 → LOCK 2 → LOCK 3. Each lock drops its chain from the door.', 'open');
    }
    case 'dome': {
      s.domeTurns++;
      const fresh = note(s, 'dome', 'Dome wheel: the slit tracks the moon; its motor drinks from the same feed.');
      return say(s, fresh
        ? 'The dome wheel creaks — the slit tracks the moon across the arch.'
        : 'Creak… the dome slit follows the moon. Miso rides the shadow.', 'ring');
    }
    case 'focus': {
      if (!s.power.telescope) {
        return fail(s, 'The telescope is dark — its breaker is OFF. Reroute power at the panel by the door.');
      }
      if (s.telescopeFocus < 2) {
        s.telescopeFocus++;
        if (s.telescopeFocus >= 2) {
          note(s, 'telescope', 'Telescope focus: the four Watchers shine Owl → Fox → Lyre → Whale.');
          return say(s, 'Focus locks: Owl → Fox → Lyre → Whale burn bright over the dome!', 'clue');
        }
        return say(s, 'The moon swims closer… one more turn of the focus ring.', 'ring');
      }
      return say(s, 'Pin-sharp. The Watchers hold their chart order in the sky.');
    }
    case 'globe': {
      const fresh = note(s, 'globe', 'Desk globe: a brass pin marks this observatory — "dawn locks, moon opens".');
      return say(s, fresh
        ? 'The globe spins to a brass pin: "dawn locks, moon opens — E."'
        : 'The globe turns slowly. Somewhere out there, it is already morning.', 'clue');
    }
    case 'ejournal': {
      s.view = 'closeup'; s.closeup = 'ejournal';
      const fresh = note(s, 'ejournal', 'E.\'s journal: "Wrong codes hurry the sunrise. Candle, lantern, fern — breathe."');
      return say(s, fresh
        ? 'E.\'s journal, last page: "Wrong codes hurry the sunrise. Breathe by the candle."'
        : 'E.\'s journal: sketches of Miso, mostly. One page is all locks.', 'open');
    }
    case 'rug': {
      const fresh = note(s, 'rug', 'Star rug: Owl, Fox, Lyre, Whale woven in a ring around the moon.');
      return say(s, fresh
        ? 'The star rug weaves Owl, Fox, Lyre, Whale around a crescent moon.'
        : 'A very good rug. Miso has claimed the moon part.', 'clue');
    }
    case 'candle': {
      const eased = calm(s, 1);
      return say(s, eased
        ? `You breathe with the candle flame. Dawn pressure eases to ${s.pressure}/${PRESSURE_MAX}.`
        : 'The candle gutters, then steadies. So do you.', 'talk');
    }
    case 'lantern': {
      const eased = calm(s, 1);
      return say(s, eased
        ? `Lantern light pools warm and slow. Dawn pressure eases to ${s.pressure}/${PRESSURE_MAX}.`
        : 'The lantern swings gently, keeping its own unhurried time.', 'talk');
    }
    case 'armillary':
      return say(s, 'A brass armillary sphere — a pocket orrery. Its rings rest at the chart\'s moon-path marks.');
    case 'orrery':
      if (s.beamOn && !s.moonKeyTaken) {
        s.moonKeyTaken = true; give(s, 'moonKey');
        note(s, 'beam', 'Moonbeam through the prism forged the Moon Key.');
        return say(s, 'You lift the Moon Key out of the beam. It is warm as sunrise.', 'take');
      }
      s.view = 'orrery';
      return say(s, s.assemblyFitted
        ? (s.power.orrery
          ? 'Three rings, power humming. Align each glowing glyph to the top marker.'
          : 'The assembly is fitted but dead — reroute dome power to the orrery.')
        : 'The orrery is missing its assembly: combine crank + prism, then fit it here.', 'open');
    case 'door':
      if (s.doorOpen) return say(s, 'Dawn pours in. Freedom smells like dew.');
      if (has(s, 'moonKey')) { s.view = 'dial'; return say(s, 'The Moon Key fits the dial. Turn it!', 'open'); }
      return fail(s, 'LOCK 3: the clock-door dial has a moon-shaped keyhole. No key, no dawn.');
    case 'dial': return turnDial(s);
    case 'plant': {
      const eased = calm(s, 1);
      return say(s, eased
        ? `Professor Fern rustles approvingly. Dawn pressure eases to ${s.pressure}/${PRESSURE_MAX}.`
        : 'A fern named Professor. He has seen things. He says nothing.');
    }
    case 'cat': return askHint(s);
    case 'journal': s.view = 'journal'; return say(s, 'Your journal of clues.', 'open');
    default: return say(s, 'Nothing there but moonlight and dust.');
  }
}

export function enterCode(s, code) {
  s.steps++;
  if (s.safeOpen) return say(s, 'Already open.');
  if (String(code) === SAFE_CODE) {
    s.safeOpen = true; give(s, 'prism');
    note(s, 'safe', 'LOCK 2 open: the Moon Prism was inside.');
    if (s.codeAttempts === 0) unlock(s, 'firstTry');
    return say(s, 'LOCK 2 sighs open — the Moon Prism floats on velvet!', 'unlock');
  }
  s.codeAttempts++;
  raisePressure(s, 1);
  return fail(s, `Buzz. Wrong code — dawn pressure ${s.pressure}/${PRESSURE_MAX}, room dims. Candle/lantern/clue calms it.`, 'buzz');
}

export function rotateRing(s, index, dir = 1) {
  s.steps++;
  if (!s.assemblyFitted) return fail(s, 'The rings will not budge — combine crank + prism and fit the assembly first.');
  if (!s.power.orrery) return fail(s, 'The rings are dead: no power. Reroute the dome feed to the ORRERY (panel by the door).');
  s.rings[index] = ((s.rings[index] + dir) % RING_SLOTS + RING_SLOTS) % RING_SLOTS;
  if (s.rings.every((v, i) => v === RING_TARGET[i]) && !s.beamOn) {
    s.beamOn = true;
    note(s, 'rings', 'Rings aligned: moonbeam strikes the prism.');
    unlock(s, 'moonbeamSmith');
    return say(s, 'CLICK-CLICK-CLICK — the moonbeam spears through the prism!', 'beam');
  }
  const aligned = s.rings.filter((v, i) => v === RING_TARGET[i]).length;
  return say(s, `Ring ${index + 1} turns. ${aligned} of 3 glyphs glow at the marker.`, 'ring');
}

export function turnDial(s) {
  s.steps++;
  if (!has(s, 'moonKey')) return fail(s, 'The dial needs the Moon Key first.');
  s.dialTurns++;
  if (s.dialTurns >= 1) {
    s.doorOpen = true; s.won = true; s.view = 'win';
    s.ending = endingFor(s);
    if (!s.seenEndings.includes(s.ending)) s.seenEndings.push(s.ending);
    const best = recordBest(s.bestSec, s.elapsedSec);
    s.bestSec = best.bestSec; s.isNewBest = best.isNewBest;
    if (s.hintsUsed === 0) unlock(s, 'silentPartner');
    if (s.elapsedSec > 0 && s.elapsedSec < 300) unlock(s, 'beforeBirds');
    return say(s, 'LOCK 3 turns like a sunrise. The clock-door swings wide — DAWN!', 'win');
  }
  return say(s, 'The dial groans…');
}

export function grade(s) {
  const score = 1000 - s.steps * 6 - s.hintsUsed * 45 - s.codeAttempts * 25
    - s.wrongUses * 10 - s.pressurePeak * 15 - Math.floor(s.elapsedSec / 6);
  const letter = score >= 820 ? 'S' : score >= 680 ? 'A' : score >= 500 ? 'B' : 'C';
  return { score: Math.max(0, score), letter };
}

export function locksOpen(s) {
  return [s.cabinetOpen, s.safeOpen, s.doorOpen].filter(Boolean).length;
}

// The three chains on the clock door, in order: LOCK 1 (cabinet) ->
// LOCK 2 (keypad) -> LOCK 3 (dial). Art draws each chain standing or
// fallen from this; the cover/HUD diagram reads the same truth.
export const CHAIN_LOCKS = [
  { n: 1, name: 'LOCK 1', what: 'brass cabinet', key: 'cabinetOpen' },
  { n: 2, name: 'LOCK 2', what: 'keypad safe', key: 'safeOpen' },
  { n: 3, name: 'LOCK 3', what: 'clock dial', key: 'doorOpen' },
];
export const chainState = (s) => CHAIN_LOCKS.map((l) => ({ ...l, open: !!s[l.key] }));
