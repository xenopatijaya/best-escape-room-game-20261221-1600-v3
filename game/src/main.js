// LUMENLOCK v3 — input, game loop, shot staging, local meta progression
// (best-escape time, achievements, endings seen) plus autosave + continue
// for the night in progress (localStorage only, no network), and the
// test/accessibility hook (window.LUMENLOCK). All rules live in state.js
// (chained locks, inventory combine, power reroute, dawn pressure), all
// painting in art.js.
import {
  createState, act, useItem, enterCode, rotateRing, turnDial, askHint,
  grade, objective, combineItems, togglePower, locksOpen, ITEM_ORDER, ITEMS,
} from './state.js';
import {
  draw, HOTSPOTS, slotRect, COVER_BUTTONS, CONTINUE_BUTTON,
  POWER_SWITCHES, COMBINE_BUTTON, keypadButtons, W, H,
} from './art.js';
import { play, startAmbience, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W; canvas.height = H;

// --- local meta progression (best time / achievements / endings) ---
const META_KEY = 'lumenlock.meta.v2';
function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { bestSec: null, achievements: [], seenEndings: [] };
    const m = JSON.parse(raw);
    return {
      bestSec: Number.isFinite(m.bestSec) ? m.bestSec : null,
      achievements: Array.isArray(m.achievements) ? m.achievements : [],
      seenEndings: Array.isArray(m.seenEndings) ? m.seenEndings : [],
    };
  } catch { return { bestSec: null, achievements: [], seenEndings: [] }; }
}
function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({
      bestSec: s.bestSec, achievements: s.achievements, seenEndings: s.seenEndings,
    }));
  } catch { /* private mode: the night still plays, nothing persists */ }
}
function applyMeta(state) {
  const m = loadMeta();
  state.bestSec = m.bestSec;
  state.achievements = m.achievements.slice();
  state.seenEndings = m.seenEndings.slice();
  return state;
}

// --- autosave: the night in progress, restored from the cover ---
const SAVE_KEY = 'lumenlock.save.v3';
const SAVE_FIELDS = [
  'inventory', 'drawerOpen', 'ventOpen', 'cabinetOpen', 'safeOpen',
  'doorOpen', 'combined', 'assemblyFitted', 'power', 'domeTurns',
  'crankFitted', 'prismFitted', 'beamOn', 'moonKeyTaken', 'rings',
  'dialTurns', 'telescopeFocus', 'clues', 'journal', 'message', 'steps',
  'hintsUsed', 'hintLevel', 'codeAttempts', 'wrongUses', 'elapsedSec',
  'uvOnChart', 'pressure', 'pressurePeak', 'runAchievements',
];
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const save = JSON.parse(raw);
    return save && save.v === 3 && Array.isArray(save.inventory) ? save : null;
  } catch { return null; }
}
function writeSave() {
  try {
    const save = { v: 3 };
    for (const f of SAVE_FIELDS) save[f] = s[f];
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch { /* private mode: the night still plays, nothing persists */ }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* noop */ } }

let s = applyMeta(createState());
const ui = {
  t: 0, view: 'cover', hover: null, focusId: null, focusIdx: -1,
  mouse: { x: 640, y: 360 }, codeEntry: '', shake: 0, uvMode: false,
  dialRot: 0, muted: false, ringFocus: 0, confirmRestart: false,
  toast: null, returnTo: 'room', hasSave: false, saveInfo: '',
};
function refreshSaveInfo() {
  const save = readSave();
  ui.hasSave = !!save;
  if (save) {
    const locks = [save.cabinetOpen, save.safeOpen, save.doorOpen].filter(Boolean).length;
    ui.saveInfo = `${locks}/3 chains fallen, ${(save.clues || []).length} clues`;
  }
}
refreshSaveInfo();
let startStamp = null;
let toastedAchievement = null;
const shotMode = Number(new URLSearchParams(location.search).get('shot') || 0);

function syncView() { ui.view = s.view; }
function announce() { status.textContent = `${objective(s)} ${s.message || ''}`; }
function after(result) {
  if (result && result.event) play(result.event);
  if (result && !result.ok && result.event === 'buzz') ui.shake = 1;
  if (s.lastAchievement && s.lastAchievement !== toastedAchievement) {
    toastedAchievement = s.lastAchievement;
    ui.toast = { id: s.lastAchievement, until: ui.t + 3.6 };
    play('clue');
    saveMeta();
  }
  if (s.won) { saveMeta(); clearSave(); ui.hasSave = false; } // night complete
  else if (s.started && !shotMode) writeSave(); // autosave every action
  syncView(); announce();
}
function startGame() {
  clearSave(); ui.hasSave = false; // a fresh night replaces the autosave
  s.started = true; s.view = 'room'; startStamp = performance.now();
  s.message = 'Chained in before dawn. Miso: "Three chains, human. Go."';
  startAmbience(); play('unlock'); syncView(); announce();
}
function continueGame() {
  const save = readSave();
  if (!save) { startGame(); return; }
  const keep = { bestSec: s.bestSec, achievements: s.achievements, seenEndings: s.seenEndings };
  s = createState();
  for (const f of SAVE_FIELDS) if (save[f] !== undefined) s[f] = save[f];
  s.bestSec = keep.bestSec; s.achievements = keep.achievements.slice();
  s.seenEndings = keep.seenEndings.slice();
  s.started = true; s.view = 'room'; s.selected = null;
  startStamp = performance.now() - (s.elapsedSec || 0) * 1000;
  s.message = 'Back to the chained door. Miso kept your place.';
  startAmbience(); play('unlock'); syncView(); announce();
}
function restart() {
  const keep = { bestSec: s.bestSec, achievements: s.achievements, seenEndings: s.seenEndings };
  s = createState();
  s.bestSec = keep.bestSec; s.achievements = keep.achievements.slice();
  s.seenEndings = keep.seenEndings.slice();
  ui.codeEntry = ''; ui.uvMode = false; ui.dialRot = 0; ui.toast = null;
  toastedAchievement = null;
  ui.confirmRestart = false; startGame();
}

// ---- deterministic screenshot staging (?shot=1..4) ----
function stageShot(n) {
  const t0 = 12.34;
  ui.t = t0; ui.mouse = { x: 640, y: 360 }; ui.toast = null;
  ui.hasSave = false; // deterministic cover: no continue row in shots
  // deterministic meta so the scope badges/best-time strip always render
  s.bestSec = 272; s.seenEndings = ['dawn'];
  if (n === 1) {
    // cover: title panel left, chained door + diagram + Miso right
    s.view = 'cover';
    s.achievements = ['toolTime', 'brassBold', 'plainSight'];
  }
  if (n === 2) {
    // keypad + clue close-up + dawn pressure after one wrong code
    s.started = true; s.drawerOpen = true; s.ventOpen = true; s.cabinetOpen = true;
    s.inventory = ['screwdriver', 'brassKey', 'crank', 'uvTorch'];
    act(s, 'chart'); act(s, 'books'); s.uvOnChart = true;
    s.journal.push('UV on the chart: glowing order Owl → Fox → Lyre → Whale.');
    s.clues.push('uv');
    s.achievements = ['toolTime', 'brassBold', 'plainSight', 'hiddenInk'];
    s.runAchievements = s.achievements.slice();
    s.codeAttempts = 1; s.pressure = 2; s.pressurePeak = 2;
    s.view = 'keypad'; ui.codeEntry = '83';
    s.message = 'Buzz. Wrong code — dawn pressure 2/5, room dims. Candle/lantern/clue calms it.';
    s.steps = 11; s.elapsedSec = 187;
    ui.toast = { id: 'plainSight', until: t0 + 99 };
  }
  if (n === 3) {
    // COMBINE + POWER REROUTE close-up: lamps just freed, orrery ready to
    // throw, crank + prism ready to marry — both new mechanics in frame
    s.started = true; s.drawerOpen = true; s.ventOpen = true;
    s.cabinetOpen = true; s.safeOpen = true;
    s.inventory = ['screwdriver', 'brassKey', 'crank', 'uvTorch', 'prism'];
    s.power = { telescope: true, lamps: false, orrery: false };
    s.clues = ['note', 'vent', 'cabinet', 'chart', 'books', 'uv', 'safe', 'combine', 'power'];
    s.journal = s.clues.map((c2) => `clue: ${c2}`);
    s.achievements = ['toolTime', 'brassBold', 'plainSight', 'hiddenInk', 'firstTry'];
    s.runAchievements = s.achievements.slice();
    s.view = 'power'; s.pressure = 1; s.pressurePeak = 2;
    s.message = 'One load free — throw ORRERY, then combine crank + prism!';
    s.steps = 19; s.elapsedSec = 318;
  }
  if (n === 4) {
    // dawn screen: PERFECT DAWN ending, new best, 10-achievement grid,
    // all three chains fallen at the threshold behind the cards
    s.started = true; s.cabinetOpen = true; s.safeOpen = true; s.doorOpen = true;
    s.combined = true; s.assemblyFitted = true;
    s.crankFitted = true; s.prismFitted = true;
    s.power = { telescope: true, lamps: false, orrery: true };
    s.beamOn = true; s.moonKeyTaken = true; s.won = true;
    s.inventory = ['screwdriver', 'brassKey', 'uvTorch', 'assembly', 'moonKey'];
    s.rings = [2, 5, 7];
    s.clues = ['note', 'vent', 'cabinet', 'chart', 'books', 'window', 'uv', 'safe', 'rings', 'beam', 'telescope', 'ejournal', 'combine', 'power', 'dome', 'rug'];
    s.journal = s.clues.map((c2) => `clue: ${c2}`);
    s.achievements = ['toolTime', 'brassBold', 'plainSight', 'hiddenInk', 'firstTry', 'moonbeamSmith', 'silentPartner', 'beforeBirds', 'assemblyRequired', 'fullPower'];
    s.runAchievements = s.achievements.slice();
    s.ending = 'perfect'; s.seenEndings = ['dawn', 'perfect'];
    s.bestSec = 272; s.isNewBest = true; s.pressurePeak = 1;
    s.view = 'win'; s.steps = 26; s.hintsUsed = 0; s.codeAttempts = 0; s.elapsedSec = 272;
    s.message = '';
  }
  syncView();
}

// ---- pointer ----
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function hoverAt(p) {
  if (ui.view === 'cover') {
    if (ui.hasSave && inRect(p, CONTINUE_BUTTON)) return 'continue';
    const b = COVER_BUTTONS.find((v) => inRect(p, v));
    return b ? b.id : null;
  }
  if (ui.view === 'power') {
    const sw = POWER_SWITCHES.find((v) => inRect(p, v));
    if (sw) return 'power:' + sw.id;
    return inRect(p, COMBINE_BUTTON) ? 'combine' : null;
  }
  if (ui.view === 'keypad') {
    const b = keypadButtons().find((v) => inRect(p, v));
    return b ? 'key:' + b.key : null;
  }
  if (ui.view === 'dial') return inRect(p, { x: 500, y: 562, w: 280, h: 40 }) ? 'turn' : null;
  if (ui.view === 'win') return inRect(p, { x: 492, y: 544, w: 296, h: 54 }) ? 'again' : null;
  if (ui.view === 'room') {
    // smallest hotspot wins so the cat/plant beat the door behind them
    const hits = HOTSPOTS.filter((h) => inRect(p, h)).sort((a, b) => a.w * a.h - b.w * b.h);
    return hits.length ? hits[0].id : null;
  }
  return null;
}

function pressKey(k) {
  play('keypad');
  if (k === 'C') { ui.codeEntry = ''; return; }
  if (k === '⌫') { ui.codeEntry = ui.codeEntry.slice(0, -1); return; }
  if (ui.codeEntry.length < 4) ui.codeEntry += k;
  if (ui.codeEntry.length === 4) {
    const code = ui.codeEntry; ui.codeEntry = '';
    const r = enterCode(s, code);
    after(r);
    if (r.ok) setTimeout(() => { if (s.view === 'keypad') { s.view = 'room'; syncView(); } }, 650);
  }
}

canvas.addEventListener('mousemove', (e) => {
  ui.mouse = toGame(e);
  ui.hover = hoverAt(ui.mouse);
  canvas.style.cursor = ui.hover ? 'pointer' : 'default';
});
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (ui.view === 'orrery') {
    const p = toGame(e);
    const d = Math.hypot(p.x - 520, p.y - 356);
    const i = d > 145 ? 0 : d > 99 ? 1 : 2;
    after(rotateRing(s, i, -1));
  }
});
canvas.addEventListener('click', (e) => {
  const p = toGame(e);
  // inventory slots + hint/journal buttons work in every view.
  // COMBINE: with a tool selected, clicking another owned tool marries
  // the pair (crank + prism -> assembly); wrong pairs raise pressure.
  for (let i = 0; i < ITEM_ORDER.length; i++) {
    if (inRect(p, slotRect(i))) {
      const id = ITEM_ORDER[i];
      if (s.inventory.includes(id)) {
        if (s.selected && s.selected !== id) {
          after(combineItems(s, s.selected, id));
        } else {
          s.selected = s.selected === id ? null : id;
          play('click');
          s.message = s.selected
            ? `${ITEMS[id].name} selected — click a hotspot to use it, or another tool to COMBINE.`
            : '';
          announce();
        }
      }
      return;
    }
  }
  if (inRect(p, { x: 1006, y: 630, w: 122, h: 82 })) { after(askHint(s)); return; }
  if (inRect(p, { x: 1136, y: 630, w: 122, h: 82 })) {
    s.view = s.view === 'journal' ? 'room' : 'journal'; play('open'); syncView(); return;
  }
  if (ui.view === 'cover') {
    if (ui.hasSave && inRect(p, CONTINUE_BUTTON)) { continueGame(); return; }
    const b = COVER_BUTTONS.find((v) => inRect(p, v));
    if (b && b.id === 'start') startGame();
    else if (b && b.id === 'how') { s.view = 'how'; ui.returnTo = 'cover'; syncView(); }
    return;
  }
  if (ui.view === 'power') {
    const sw = POWER_SWITCHES.find((v) => inRect(p, v));
    if (sw) { after(togglePower(s, sw.id)); return; }
    if (inRect(p, COMBINE_BUTTON)) { after(combineItems(s, 'crank', 'prism')); return; }
    if (p.y < 76 || p.x < 180 || p.x > 1100) { s.view = 'room'; syncView(); }
    return;
  }
  if (ui.view === 'how') { s.view = ui.returnTo || 'room'; syncView(); return; }
  if (ui.view === 'win') {
    if (inRect(p, { x: 492, y: 544, w: 296, h: 54 })) restart();
    return;
  }
  if (ui.view === 'keypad') {
    const b = keypadButtons().find((v) => inRect(p, v));
    if (b) pressKey(b.key);
    else if (p.y < 84 || p.x < 300 || p.x > 980) { s.view = 'room'; syncView(); }
    return;
  }
  if (ui.view === 'orrery') {
    const d = Math.hypot(p.x - 520, p.y - 356);
    if (d < 200 && p.x < 720) {
      const i = d > 145 ? 0 : d > 99 ? 1 : 2;
      ui.ringFocus = i;
      const r = rotateRing(s, i, e.shiftKey ? -1 : 1);
      after(r);
      if (s.beamOn) setTimeout(() => { if (s.view === 'orrery') { s.view = 'room'; syncView(); } }, 900);
    } else if (p.x < 240 || p.x > 1040 || p.y < 76) { s.view = 'room'; syncView(); }
    return;
  }
  if (ui.view === 'closeup' || ui.view === 'journal') {
    if (ui.view === 'closeup' && s.closeup === 'chart' && s.selected === 'uvTorch') {
      s.selected = null; ui.uvMode = true; after(useItem(s, 'uvTorch', 'chart')); return;
    }
    if (ui.view === 'closeup' && s.closeup === 'telescope' && s.telescopeFocus < 2) {
      after(act(s, 'focus')); return; // turn the focus ring, stay in close-up
    }
    s.view = 'room'; s.closeup = null; ui.uvMode = false; syncView(); return;
  }
  if (ui.view === 'dial') {
    if (inRect(p, { x: 500, y: 562, w: 280, h: 40 }) || Math.hypot(p.x - 640, p.y - 330) < 180) {
      ui.dialRot += Math.PI / 2; after(turnDial(s));
    }
    return;
  }
  if (ui.view === 'room') {
    const id = hoverAt(p);
    if (id) {
      if (id === 'chart' && s.selected === 'uvTorch') ui.uvMode = true;
      after(act(s, id));
    } else if (s.selected) { s.selected = null; }
  }
});

// ---- keyboard ----
window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'Tab') {
    e.preventDefault();
    if (ui.view === 'orrery') { ui.ringFocus = (ui.ringFocus + (e.shiftKey ? 2 : 1)) % 3; return; }
    ui.focusIdx = (ui.focusIdx + (e.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length;
    ui.focusId = HOTSPOTS[ui.focusIdx].id;
    if (ui.view === 'cover') startGame();
    return;
  }
  if (k === 'Escape') {
    if (['keypad', 'orrery', 'closeup', 'journal', 'dial', 'power'].includes(ui.view)) {
      s.view = 'room'; s.closeup = null; ui.uvMode = false; syncView();
    } else if (ui.view === 'how') { s.view = ui.returnTo || 'room'; syncView(); }
    s.selected = null;
    return;
  }
  if (k === 'm' || k === 'M') { ui.muted = !ui.muted; setMuted(ui.muted); return; }
  if (k === 'h' || k === 'H') { if (ui.view !== 'cover') after(askHint(s)); return; }
  if (k === 'j' || k === 'J') {
    s.view = s.view === 'journal' ? 'room' : 'journal'; play('open'); syncView(); return;
  }
  if (k === 'r' || k === 'R') {
    if (s.won || ui.confirmRestart) restart();
    else { ui.confirmRestart = true; s.message = 'Press R again to restart the night.'; }
    return;
  }
  if (/^[1-7]$/.test(k) && ui.view !== 'keypad') {
    const id = ITEM_ORDER[Number(k) - 1];
    if (s.inventory.includes(id)) {
      // number key on a second tool = COMBINE, same as clicking its slot
      if (s.selected && s.selected !== id) after(combineItems(s, s.selected, id));
      else { s.selected = s.selected === id ? null : id; play('click'); }
    }
    return;
  }
  if (ui.view === 'power' && /^[tloTLO]$/.test(k)) {
    after(togglePower(s, { t: 'telescope', l: 'lamps', o: 'orrery' }[k.toLowerCase()]));
    return;
  }
  if (ui.view === 'keypad' && /^[0-9]$/.test(k)) { pressKey(k); return; }
  if (ui.view === 'keypad' && k === 'Backspace') { pressKey('⌫'); return; }
  if (ui.view === 'orrery' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
    const r = rotateRing(s, ui.ringFocus, k === 'ArrowRight' ? 1 : -1);
    after(r);
    if (s.beamOn) setTimeout(() => { if (s.view === 'orrery') { s.view = 'room'; syncView(); } }, 900);
    return;
  }
  if (k === 'Enter' || k === ' ') {
    e.preventDefault();
    if (ui.view === 'cover') { startGame(); return; }
    if (ui.view === 'win') { restart(); return; }
    if (ui.view === 'closeup' && s.closeup === 'telescope' && s.telescopeFocus < 2) {
      after(act(s, 'focus')); return;
    }
    if (ui.view === 'closeup' || ui.view === 'journal' || ui.view === 'power') {
      s.view = 'room'; s.closeup = null; ui.uvMode = false; syncView(); return;
    }
    if (ui.view === 'dial') { ui.dialRot += Math.PI / 2; after(turnDial(s)); return; }
    if (ui.view === 'room' && ui.focusId) {
      if (ui.focusId === 'chart' && s.selected === 'uvTorch') ui.uvMode = true;
      after(act(s, ui.focusId));
    }
  }
});

// ---- loop ----
const shot = shotMode;
if (shot >= 1 && shot <= 4) stageShot(shot);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) {
    ui.t += dt;
    if (s.started && !s.won && startStamp) s.elapsedSec = (now - startStamp) / 1000;
    if (ui.shake > 0) ui.shake = Math.max(0, ui.shake - dt * 2.2);
  }
  draw(ctx, s, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();

// Test / accessibility hook: drive the same rules the UI drives.
window.LUMENLOCK = {
  get state() { return s; },
  get view() { return ui.view; },
  start: startGame, restart, continueGame,
  hasSave: () => ui.hasSave,
  act: (id) => { const r = act(s, id); after(r); return r; },
  useItem: (item, target) => { const r = useItem(s, item, target); after(r); return r; },
  combine: (a, b) => { const r = combineItems(s, a, b); after(r); return r; },
  togglePower: (id) => { const r = togglePower(s, id); after(r); return r; },
  locksOpen: () => locksOpen(s),
  select: (id) => { s.selected = id; },
  enterCode: (code) => { const r = enterCode(s, code); after(r); return r; },
  rotateRing: (i, dir = 1) => { const r = rotateRing(s, i, dir); after(r); return r; },
  turnDial: () => { const r = turnDial(s); after(r); return r; },
  hint: () => { const r = askHint(s); after(r); return r; },
  grade: () => grade(s),
  objective: () => objective(s),
  focus: () => { const r = act(s, 'focus'); after(r); return r; },
  meta: () => ({ bestSec: s.bestSec, achievements: s.achievements.slice(), seenEndings: s.seenEndings.slice() }),
  stageShot,
  solveStep() { // one correct move toward escape (bot / demo driver)
    if (!s.started) { startGame(); return 'start'; }
    if (!s.drawerOpen) { this.act('drawer'); return 'drawer'; }
    if (!s.ventOpen) { this.useItem('screwdriver', 'vent'); return 'vent'; }
    if (!s.cabinetOpen) { this.useItem('brassKey', 'cabinet'); return 'cabinet'; }
    if (!s.safeOpen) { this.act('chart'); this.act('books'); this.enterCode('8351'); return 'safe'; }
    if (!s.combined) { this.combine('crank', 'prism'); return 'combine'; }
    if (!s.assemblyFitted) { this.useItem('assembly', 'orrery'); return 'assembly'; }
    if (!s.power.orrery) {
      if (s.power.lamps) this.togglePower('lamps');
      this.togglePower('orrery'); return 'reroute';
    }
    if (!s.beamOn) {
      const i = s.rings.findIndex((v, j) => v !== [2, 5, 7][j]);
      this.rotateRing(i, 1); return 'ring' + i;
    }
    if (!s.moonKeyTaken) { s.view = 'room'; syncView(); this.act('orrery'); return 'moonKey'; }
    if (!s.won) { this.useItem('moonKey', 'door'); this.turnDial(); return 'dial'; }
    return 'won';
  },
};
