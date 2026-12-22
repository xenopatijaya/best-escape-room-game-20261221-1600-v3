// LUMENLOCK v3 art: the whole observatory is painted in code on one
// 1280x720 canvas — no image files, no libraries. One room, one frame,
// three CHAINED locks, 21 hotspots, clue close-ups, inventory along the
// bottom. v3 makes the mechanics legible in a still frame: the clock
// door is chained shut by three great labelled chains (LOCK 1 -> 2 -> 3,
// each falls as its lock opens, diagram on cover + HUD), crank + prism
// COMBINE into the orrery assembly, and a POWER REROUTE panel by the
// door feeds two of telescope / lamps / orrery. Scope badges are counted
// from the state constants; dawn pressure dims the room when mistakes
// hurry the sunrise; Miso is big, expressive, and never under the title
// or her own speech bubble.
import {
  GLYPHS, CODE_ORDER, RING_GLYPHS, RING_TARGET, ITEMS, ITEM_ORDER,
  objective, locksOpen, grade, CLUE_TOTAL, PRESSURE_MAX,
  ACHIEVEMENTS, ENDINGS, endingById, chainState,
  POWER_LOADS, POWER_CAP, powerUsed, RECIPES,
} from './state.js';

export const W = 1280, H = 720;
// 21 real hotspots; the cover badge prints HOTSPOTS.length, never a guess.
export const HOTSPOTS = [
  { id: 'books', label: 'Numbered books (close-up)', x: 18, y: 86, w: 132, h: 238 },
  { id: 'vent', label: 'Wall vent', x: 176, y: 92, w: 104, h: 78 },
  { id: 'cabinet', label: 'LOCK 1 · Brass cabinet', x: 18, y: 348, w: 168, h: 252 },
  { id: 'armillary', label: 'Armillary sphere', x: 142, y: 266, w: 58, h: 72 },
  { id: 'telescope', label: 'Telescope (focus close-up)', x: 205, y: 238, w: 235, h: 240 },
  { id: 'lantern', label: 'Lantern (calm dawn pressure)', x: 372, y: 100, w: 64, h: 116 },
  { id: 'drawer', label: 'Desk drawer', x: 196, y: 486, w: 250, h: 118 },
  { id: 'ejournal', label: "E.'s journal (close-up)", x: 206, y: 412, w: 80, h: 58 },
  { id: 'globe', label: 'Desk globe', x: 310, y: 402, w: 68, h: 68 },
  { id: 'candle', label: 'Candle (calm dawn pressure)', x: 380, y: 392, w: 54, h: 80 },
  { id: 'window', label: 'Arched window', x: 452, y: 64, w: 376, h: 140 },
  { id: 'door', label: 'LOCK 3 · Clock door', x: 548, y: 196, w: 184, h: 426 },
  { id: 'rug', label: 'Star rug', x: 556, y: 574, w: 300, h: 42 },
  { id: 'chart', label: 'Star chart (close-up)', x: 852, y: 84, w: 232, h: 232 },
  { id: 'safe', label: 'LOCK 2 · Keypad safe', x: 862, y: 352, w: 196, h: 190 },
  { id: 'orrery', label: 'Orrery', x: 1086, y: 196, w: 172, h: 406 },
  { id: 'plant', label: 'Professor Fern (calm)', x: 446, y: 478, w: 86, h: 126 },
  { id: 'cat', label: 'Miso the cat (hint)', x: 452, y: 512, w: 92, h: 100 },
  { id: 'dome', label: 'Dome wheel', x: 296, y: 88, w: 68, h: 68 },
  { id: 'plaque', label: 'Chain plaque (close-up)', x: 758, y: 244, w: 88, h: 104 },
  { id: 'power', label: '⚡ Power reroute panel', x: 764, y: 368, w: 88, h: 150 },
];
// 7 tool slots (assembly joined in v3); combine = select one, click another.
export const slotRect = (i) => ({ x: 292 + i * 100, y: 630, w: 92, h: 82 });
export const COVER_BUTTONS = [
  { id: 'start', label: '▶ START — BEFORE DAWN', x: 76, y: 500, w: 292, h: 56 },
  { id: 'how', label: 'HOW TO PLAY', x: 384, y: 500, w: 168, h: 56 },
];
// Autosave continue row under the cover panel (only when a save exists).
export const CONTINUE_BUTTON = { id: 'continue', x: 76, y: 568, w: 476, h: 42 };
// Power-reroute close-up controls (shared by art + input so clicks land
// exactly on the painted switches).
export const POWER_SWITCHES = POWER_LOADS.map((l, i) => ({
  id: l.id, x: 268, y: 252 + i * 104, w: 392, h: 88,
}));
export const COMBINE_BUTTON = { x: 748, y: 452, w: 356, h: 62 };
export const keypadButtons = () => {
  const out = [];
  '123456789C0⌫'.split('').forEach((k, i) => {
    out.push({ key: k, x: 392 + (i % 3) * 104, y: 322 + Math.floor(i / 3) * 68, w: 92, h: 58 });
  });
  return out;
};

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';
// Deterministic starfield (seeded LCG) so screenshots are stable.
const STARS = (() => {
  let seed = 20261221; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  return Array.from({ length: 170 }, () => ({ x: rnd() * W, y: rnd() * 430, r: 0.8 + rnd() * 1.9, p: rnd() * 6.28 }));
})();
const DUST = Array.from({ length: 46 }, (_, i) => ({ x: (i * 173) % W, y: 90 + (i * 97) % 500, p: i * 1.7 }));

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); }
function text(c, str, x, y, size, color, align = 'center', font = SANS, weight = 700) {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y);
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function shadowText(c, str, x, y, size, color, align = 'center', font = SERIF, weight = 700) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
  text(c, str, x, y, size, color, align, font, weight); c.restore();
}

// ---------- small painted props ----------
export function drawItem(c, id, x, y, s) {
  c.save(); c.translate(x, y); c.lineWidth = s * 0.07; c.lineCap = 'round';
  if (id === 'screwdriver') {
    c.strokeStyle = '#c8ccd4'; c.beginPath(); c.moveTo(-s * .38, s * .38); c.lineTo(s * .12, -s * .12); c.stroke();
    c.strokeStyle = '#e4572e'; c.lineWidth = s * .2;
    c.beginPath(); c.moveTo(s * .1, -s * .1); c.lineTo(s * .4, -s * .4); c.stroke();
  } else if (id === 'brassKey' || id === 'moonKey') {
    const col = id === 'brassKey' ? '#e8b54a' : '#bfe3ff';
    c.strokeStyle = col; circ(c, -s * .24, -s * .2, s * .2); c.stroke();
    c.beginPath(); c.moveTo(-s * .1, -s * .06); c.lineTo(s * .38, s * .42); c.stroke();
    c.beginPath(); c.moveTo(s * .22, s * .26); c.lineTo(s * .4, s * .18);
    c.moveTo(s * .34, s * .38); c.lineTo(s * .5, s * .3); c.stroke();
    if (id === 'moonKey') { c.fillStyle = col; circ(c, -s * .24, -s * .2, s * .1); c.fill(); }
  } else if (id === 'crank') {
    c.strokeStyle = '#d9a441'; c.beginPath();
    c.moveTo(-s * .35, s * .35); c.lineTo(-s * .05, s * .05); c.lineTo(s * .3, s * .05); c.lineTo(s * .3, -s * .3); c.stroke();
    c.fillStyle = '#8a5a2b'; rr(c, s * .18, -s * .46, s * .24, s * .2, s * .08); c.fill();
    circ(c, -s * .35, s * .35, s * .11); c.fillStyle = '#f2c96b'; c.fill();
  } else if (id === 'uvTorch') {
    c.fillStyle = '#3b3f6b'; rr(c, -s * .14, -s * .05, s * .28, s * .5, s * .06); c.fill();
    c.fillStyle = '#9b5de5'; rr(c, -s * .2, -s * .34, s * .4, s * .3, s * .08); c.fill();
    c.fillStyle = '#e0c3fc'; circ(c, 0, -s * .19, s * .1); c.fill();
    c.strokeStyle = 'rgba(180,120,255,.8)'; c.lineWidth = s * .05;
    for (const a of [-.5, 0, .5]) { c.beginPath(); c.moveTo(Math.sin(a) * s * .2, -s * .36); c.lineTo(Math.sin(a) * s * .55, -s * .62); c.stroke(); }
  } else if (id === 'prism') {
    const g = grad(c, -s / 2, -s / 2, s / 2, s / 2, [[0, '#aef1ff'], [.5, '#5ec8e6'], [1, '#2b7fff']]);
    c.fillStyle = g; c.beginPath();
    c.moveTo(0, -s * .48); c.lineTo(s * .4, s * .34); c.lineTo(-s * .4, s * .34); c.closePath(); c.fill();
    c.strokeStyle = '#e8fbff'; c.lineWidth = s * .04; c.stroke();
    c.beginPath(); c.moveTo(0, -s * .48); c.lineTo(0, s * .34); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, -s * .12, -s * .05, s * .06); c.fill();
  } else if (id === 'assembly') {
    // crank + prism married: prism crowned on a brass ring, crank below
    c.strokeStyle = '#d9a441'; c.lineWidth = s * .09;
    c.beginPath(); c.ellipse(0, s * .08, s * .42, s * .17, 0, 0, 6.2832); c.stroke();
    const g = grad(c, -s / 2, -s / 2, s / 2, s / 2, [[0, '#aef1ff'], [.5, '#5ec8e6'], [1, '#2b7fff']]);
    c.fillStyle = g; c.beginPath();
    c.moveTo(0, -s * .52); c.lineTo(s * .3, s * .06); c.lineTo(-s * .3, s * .06); c.closePath(); c.fill();
    c.strokeStyle = '#e8fbff'; c.lineWidth = s * .035; c.stroke();
    c.strokeStyle = '#d9a441'; c.lineWidth = s * .1;
    c.beginPath(); c.moveTo(-s * .1, s * .2); c.lineTo(s * .24, s * .2); c.lineTo(s * .24, s * .46); c.stroke();
    c.fillStyle = '#8a5a2b'; rr(c, s * .13, s * .4, s * .22, s * .16, s * .06); c.fill();
    c.fillStyle = '#f2c96b'; circ(c, -s * .14, s * .2, s * .09); c.fill();
  }
  c.restore();
}

function drawPadlock(c, x, y, s, open) {
  c.save(); c.translate(x, y);
  c.strokeStyle = open ? '#7ee2a0' : '#f2c96b'; c.lineWidth = s * .16;
  c.beginPath(); c.arc(open ? s * .18 : 0, -s * .28, s * .3, Math.PI, open ? Math.PI * 1.7 : 0); c.stroke();
  c.fillStyle = open ? '#2e7d4f' : '#b8862e'; rr(c, -s * .45, -s * .3, s * .9, s * .78, s * .14); c.fill();
  c.fillStyle = '#fff3d6'; circ(c, 0, s * .02, s * .13); c.fill();
  c.fillRect(-s * .05, s * .02, s * .1, s * .24);
  c.restore();
}
function lockBadge(c, x, y, n, open) {
  circ(c, x, y, 27); c.fillStyle = open ? '#1d5c38' : '#7a1f1f'; c.fill();
  c.lineWidth = 3; c.strokeStyle = '#f2c96b'; c.stroke();
  drawPadlock(c, x, y - 6, 26, open);
  text(c, open ? 'OPEN' : `LOCK ${n}`, x, y + 17, 11, '#ffe9b0');
}

// One great chain band across the clock door: fat alternating links on a
// slight sag, a padlock + LOCK n plate at the centre. When its lock opens
// the band falls — drawn as a broken pile at the door's foot instead.
function drawChainBand(c, s, n, open, y) {
  const x0 = 540, x1 = 740;
  if (open) {
    // fallen: links heaped at the foot of the door, plate reading OPEN
    const fy = 606, fx = 592 + (n - 1) * 48;
    c.strokeStyle = '#9aa4ba'; c.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(fx + i * 13, fy - (i % 2) * 7); c.rotate(i * .7);
      c.beginPath(); c.ellipse(0, 0, 13, 8, 0, 0, 6.2832); c.stroke(); c.restore();
    }
    c.fillStyle = 'rgba(29,92,56,.95)'; rr(c, fx - 6, fy - 34, 76, 22, 11); c.fill();
    c.strokeStyle = '#7ee2a0'; c.lineWidth = 2; c.stroke();
    text(c, `LOCK ${n} ✓`, fx + 32, fy - 22, 13, '#d8ffe4');
    return;
  }
  for (let i = 0; i < 9; i++) {
    const fx = x0 + i * ((x1 - x0) / 8);
    const fy = y + Math.sin(i / 8 * Math.PI) * 12; // sag
    c.save(); c.translate(fx, fy); c.rotate(i % 2 ? .5 : -.08);
    c.strokeStyle = i % 2 ? '#c8d0e0' : '#8b93ad'; c.lineWidth = 8;
    c.beginPath(); c.ellipse(0, 0, 19, 12, 0, 0, 6.2832); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(-3, -4, 12, 6, 0, Math.PI, Math.PI * 1.7); c.stroke();
    c.restore();
  }
  // anchor plates + centre padlock plate, labelled for a 300px thumbnail
  for (const ax of [x0 - 4, x1 + 4]) {
    c.fillStyle = '#3c4258'; rr(c, ax - 12, y - 16, 24, 40, 6); c.fill();
    c.strokeStyle = '#f2c96b'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#f2c96b'; circ(c, ax, y + 4, 5); c.fill();
  }
  c.fillStyle = '#7a1f1f'; rr(c, 640 - 52, y - 6, 104, 44, 12); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 3; c.stroke();
  drawPadlock(c, 606, y + 16, 30, false);
  text(c, `LOCK ${n}`, 656, y + 17, 21, '#fff3d6');
}

// The chained-locks diagram: LOCK 1 -> LOCK 2 -> LOCK 3, padlock icons
// with arrows, green as each chain falls. Cover, HUD and plaque share it.
function drawChainDiagram(c, s, x, y, nodeW, nodeH, fontSize) {
  const chain = chainState(s);
  chain.forEach((l, i) => {
    const nx = x + i * (nodeW + 30);
    c.fillStyle = l.open ? 'rgba(29,92,56,.95)' : 'rgba(122,31,31,.95)';
    rr(c, nx, y, nodeW, nodeH, 12); c.fill();
    c.strokeStyle = l.open ? '#7ee2a0' : '#ffd166'; c.lineWidth = 2.5; c.stroke();
    drawPadlock(c, nx + nodeH * .42, y + nodeH / 2, nodeH * .62, l.open);
    text(c, l.open ? `${l.name} ✓` : l.name, nx + nodeW / 2 + nodeH * .22, y + nodeH / 2 + 1, fontSize, '#fff3d6');
    if (i < 2) text(c, '➜', nx + nodeW + 15, y + nodeH / 2 + 1, fontSize + 4, '#ffd166');
  });
  return x + 3 * nodeW + 60;
}

function drawGlyph(c, id, x, y, s, color = '#ffe9b0') {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = s * .09; c.lineCap = 'round';
  if (id === 'owl') {
    circ(c, 0, 0, s * .42); c.stroke();
    circ(c, -s * .17, -s * .08, s * .13); c.stroke(); circ(c, s * .17, -s * .08, s * .13); c.stroke();
    circ(c, -s * .17, -s * .08, s * .05); c.fill(); circ(c, s * .17, -s * .08, s * .05); c.fill();
    c.beginPath(); c.moveTo(-s * .08, s * .12); c.lineTo(s * .08, s * .12); c.lineTo(0, s * .26); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-s * .4, -s * .3); c.lineTo(-s * .2, -s * .48); c.moveTo(s * .4, -s * .3); c.lineTo(s * .2, -s * .48); c.stroke();
  } else if (id === 'fox') {
    c.beginPath(); c.moveTo(-s * .42, -s * .42); c.lineTo(-s * .1, -s * .18); c.lineTo(s * .1, -s * .18);
    c.lineTo(s * .42, -s * .42); c.lineTo(s * .3, s * .12); c.lineTo(0, s * .48); c.lineTo(-s * .3, s * .12); c.closePath(); c.stroke();
    circ(c, -s * .16, 0, s * .05); c.fill(); circ(c, s * .16, 0, s * .05); c.fill();
    circ(c, 0, s * .36, s * .06); c.fill();
  } else if (id === 'whale') {
    c.beginPath(); c.moveTo(-s * .48, s * .05);
    c.quadraticCurveTo(-s * .1, -s * .42, s * .34, -s * .12);
    c.lineTo(s * .52, -s * .4); c.lineTo(s * .46, s * .08);
    c.quadraticCurveTo(0, s * .42, -s * .48, s * .05); c.stroke();
    circ(c, -s * .3, -s * .02, s * .05); c.fill();
    c.beginPath(); c.moveTo(-s * .05, -s * .34); c.quadraticCurveTo(0, -s * .55, s * .12, -s * .5); c.stroke();
  } else { // lyre
    c.beginPath(); c.moveTo(-s * .36, -s * .44); c.quadraticCurveTo(-s * .44, s * .3, 0, s * .42);
    c.quadraticCurveTo(s * .44, s * .3, s * .36, -s * .44); c.stroke();
    c.beginPath(); c.moveTo(-s * .42, -s * .44); c.lineTo(s * .42, -s * .44); c.stroke();
    for (const dx of [-.2, 0, .2]) { c.beginPath(); c.moveTo(dx * s, -s * .44); c.lineTo(dx * s * .6, s * .34); c.stroke(); }
  }
  c.restore();
}

function drawCat(c, x, y, s, t, mood = 'idle') {
  c.save(); c.translate(x, y);
  const blink = (t % 3.7) > 3.55;
  const tail = Math.sin(t * 1.6) * .25;
  c.strokeStyle = '#e88f3a'; c.lineWidth = s * .13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(s * .34, s * .3);
  c.quadraticCurveTo(s * .75, s * .34, s * .72 + Math.sin(tail) * s * .2, -s * .18); c.stroke();
  c.fillStyle = '#f2a54a';
  c.beginPath(); c.ellipse(0, s * .22, s * .42, s * .36, 0, 0, 6.2832); c.fill(); // body
  c.fillStyle = '#ffd9a8';
  c.beginPath(); c.ellipse(0, s * .34, s * .24, s * .24, 0, 0, 6.2832); c.fill(); // belly
  c.fillStyle = '#f2a54a'; circ(c, 0, -s * .3, s * .38); c.fill(); // head
  for (const d of [-1, 1]) { // ears
    c.beginPath(); c.moveTo(d * s * .34, -s * .52); c.lineTo(d * s * .3, -s * .92); c.lineTo(d * s * .05, -s * .62); c.closePath(); c.fill();
    c.fillStyle = '#ffb3c1';
    c.beginPath(); c.moveTo(d * s * .28, -s * .58); c.lineTo(d * s * .26, -s * .8); c.lineTo(d * s * .12, -s * .6); c.closePath(); c.fill();
    c.fillStyle = '#f2a54a';
  }
  c.strokeStyle = '#c96f24'; c.lineWidth = s * .05;
  for (const dx of [-.16, 0, .16]) { c.beginPath(); c.moveTo(dx * s, -s * .66); c.lineTo(dx * s, -s * .54); c.stroke(); }
  for (const d of [-1, 1]) { // big eyes
    if ((blink && mood !== 'worried') || mood === 'happy') {
      c.strokeStyle = '#3a2410'; c.lineWidth = s * .05;
      c.beginPath(); c.arc(d * s * .16, -s * .3, s * .09, mood === 'happy' ? Math.PI : 0.15, mood === 'happy' ? 0 : Math.PI - 0.15); c.stroke();
    } else {
      // worried (dawn pressure high): wide whites, pin pupils, raised brows
      c.fillStyle = '#fff'; circ(c, d * s * .16, -s * .32, mood === 'worried' ? s * .135 : s * .115); c.fill();
      c.fillStyle = '#2e7d4f'; circ(c, d * s * .16, -s * .32, mood === 'worried' ? s * .045 : s * .075); c.fill();
      c.fillStyle = '#14100c'; circ(c, d * s * .16, -s * .32, mood === 'worried' ? s * .022 : s * .04); c.fill();
      c.fillStyle = '#fff'; circ(c, d * s * .13, -s * .36, s * .025); c.fill();
      if (mood === 'worried') {
        c.strokeStyle = '#3a2410'; c.lineWidth = s * .04;
        c.beginPath(); c.moveTo(d * s * .05, -s * .52); c.lineTo(d * s * .27, -s * .46); c.stroke();
      }
    }
  }
  if (mood === 'worried') { // alarmed "!" — dawn is coming too fast
    c.fillStyle = '#ff5d5d'; circ(c, s * .52, -s * .78, s * .17); c.fill();
    c.strokeStyle = '#fff3d6'; c.lineWidth = s * .035; c.stroke();
    text(c, '!', s * .52, -s * .77, s * .26, '#fff');
  }
  c.fillStyle = '#e56b8c'; // nose + mouth
  c.beginPath(); c.moveTo(-s * .05, -s * .17); c.lineTo(s * .05, -s * .17); c.lineTo(0, -s * .1); c.closePath(); c.fill();
  c.strokeStyle = '#3a2410'; c.lineWidth = s * .035;
  c.beginPath(); c.arc(-s * .06, -s * .1, s * .06, 0.2, 2.4); c.stroke();
  c.beginPath(); c.arc(s * .06, -s * .1, s * .06, 0.7, 2.9); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = s * .025;
  for (const d of [-1, 1]) for (const dy of [-.16, -.1]) {
    c.beginPath(); c.moveTo(d * s * .2, dy * s); c.lineTo(d * s * .48, (dy - .03) * s); c.stroke();
  }
  c.strokeStyle = '#b03a5b'; c.lineWidth = s * .09; // collar + bell
  c.beginPath(); c.arc(0, -s * .12, s * .3, 0.5, Math.PI - 0.5); c.stroke();
  c.fillStyle = '#f2c96b'; circ(c, 0, s * .14, s * .08); c.fill();
  c.fillStyle = '#f2a54a'; // paws
  c.beginPath(); c.ellipse(-s * .2, s * .56, s * .15, s * .09, 0, 0, 6.2832); c.fill();
  c.beginPath(); c.ellipse(s * .2, s * .56, s * .15, s * .09, 0, 0, 6.2832); c.fill();
  c.restore();
}

// ---------- the room ----------
function drawRoom(c, s, ui) {
  const t = ui.t, dawn = s.won ? 1 : 0;
  const px = (ui.mouse.x - 640) / 640, py = (ui.mouse.y - 360) / 360;
  // wall
  c.fillStyle = grad(c, 0, 52, 0, 622, dawn
    ? [[0, '#5b4a7a'], [.55, '#a06a7a'], [1, '#e8a06a']]
    : [[0, '#1c2b52'], [.55, '#24365e'], [1, '#2e4468']]);
  c.fillRect(0, 52, W, 570);
  // dome ribs
  c.strokeStyle = 'rgba(242,201,107,.28)'; c.lineWidth = 5;
  for (let i = 0; i <= 6; i++) {
    c.beginPath(); c.moveTo(640, 40);
    c.quadraticCurveTo(120 + i * 175, 120, i * 213, 330); c.stroke();
  }
  c.strokeStyle = 'rgba(255,233,176,.16)'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(640, 330, 660, 300, 0, Math.PI, 0); c.stroke();
  // wall panels
  c.strokeStyle = 'rgba(10,16,36,.45)'; c.lineWidth = 3;
  for (let x = 160; x < W; x += 160) { c.beginPath(); c.moveTo(x, 300); c.lineTo(x, 560); c.stroke(); }
  c.beginPath(); c.moveTo(0, 560); c.lineTo(W, 560); c.stroke();
  // floor
  c.fillStyle = grad(c, 0, 560, 0, 622, [[0, dawn ? '#7a5238' : '#4a3423'], [1, dawn ? '#5c3d28' : '#38271a']]);
  c.fillRect(0, 560, W, 62);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
  for (let x = -40; x < W + 40; x += 92) { c.beginPath(); c.moveTo(x, 622); c.lineTo(x + 40, 560); c.stroke(); }
  // rug
  c.fillStyle = dawn ? '#8c3d4e' : '#6e2b3e';
  c.beginPath(); c.ellipse(640, 600, 330, 34, 0, 0, 6.2832); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(640, 600, 300, 27, 0, 0, 6.2832); c.stroke();
  c.beginPath(); c.ellipse(640, 600, 210, 18, 0, 0, 6.2832); c.stroke();

  // arched window + night sky (parallax)
  c.save();
  c.beginPath();
  c.moveTo(452, 336); c.lineTo(452, 220); c.arc(640, 220, 188, Math.PI, 0); c.lineTo(828, 336); c.closePath();
  c.clip();
  c.fillStyle = grad(c, 0, 40, 0, 340, dawn
    ? [[0, '#7a6aa8'], [.6, '#e89a7a'], [1, '#ffd9a0']]
    : [[0, '#0a1230'], [.7, '#16265c'], [1, '#27407e']]);
  c.fillRect(452, 30, 376, 310);
  for (const st of STARS) {
    if (st.x < 452 || st.x > 828 || st.y > 336) continue;
    const tw = dawn ? .25 : .55 + .45 * Math.sin(t * 2 + st.p);
    c.fillStyle = `rgba(255,244,200,${tw})`;
    circ(c, st.x - px * 6, st.y - py * 4, st.r); c.fill();
  }
  // moon (or rising sun)
  const mx = 545 - px * 10, my = dawn ? 300 : 138 - py * 6;
  const glow = c.createRadialGradient(mx, my, 8, mx, my, 120);
  glow.addColorStop(0, dawn ? 'rgba(255,200,110,.85)' : 'rgba(220,235,255,.55)');
  glow.addColorStop(1, 'rgba(220,235,255,0)');
  c.fillStyle = glow; circ(c, mx, my, 120); c.fill();
  c.fillStyle = dawn ? '#ffb84d' : '#f4ecd2'; circ(c, mx, my, dawn ? 52 : 44); c.fill();
  if (!dawn) {
    c.fillStyle = '#ddd2ae';
    for (const [dx, dy, r] of [[-14, -8, 9], [16, 12, 7], [6, -20, 5], [-4, 20, 6]]) { circ(c, mx + dx, my + dy, r); c.fill(); }
  }
  // constellations in chart order across the arch
  CODE_ORDER.forEach((id, i) => {
    const gx = 640 + (i - 1.5) * 94 - px * 8, gy = 208 + (i % 2) * 22;
    c.strokeStyle = 'rgba(255,233,176,.5)'; c.lineWidth = 1.6;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256 + i, sx = gx + Math.cos(a) * 30, sy = gy + Math.sin(a) * 22;
      k ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
    }
    c.stroke();
    drawGlyph(c, id, gx, gy, 38, dawn ? 'rgba(255,240,210,.75)' : '#ffe9b0');
  });
  c.restore();
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(452, 336); c.lineTo(452, 220); c.arc(640, 220, 188, Math.PI, 0); c.lineTo(828, 336); c.stroke();
  c.lineWidth = 5; c.strokeStyle = '#6e4520';
  c.beginPath(); c.moveTo(640, 34); c.lineTo(640, 336); c.moveTo(452, 268); c.lineTo(828, 268); c.stroke();
  c.fillStyle = '#8a5a2b'; c.fillRect(438, 332, 404, 14);

  drawBooks(c, s); drawVent(c, s); drawCabinet(c, s); drawArmillary(c, t);
  drawChart(c, s); drawSafe(c, s, ui); drawOrrery(c, s, ui);
  drawTelescope(c, s); drawDesk(c, s); drawPlant(c, t); drawLantern(c, t);
  drawDomeWheel(c, s, t); drawPlaque(c, s); drawPowerPanel(c, s, t);
  drawDoor(c, s, ui);
  if (s.beamOn && !s.won) drawBeam(c, s, ui);
  // Volumetric moonlight: a pale shaft from the arch pooling on the rug,
  // dust drifting inside it (drawn below). Dawn turns it gold.
  c.save(); c.globalCompositeOperation = 'lighter';
  const shaft = c.createLinearGradient(545, 138, 700, 610);
  shaft.addColorStop(0, dawn ? 'rgba(255,190,100,.30)' : 'rgba(190,220,255,.26)');
  shaft.addColorStop(1, 'rgba(190,220,255,0)');
  c.fillStyle = shaft;
  c.beginPath();
  c.moveTo(478, 120); c.lineTo(640, 84); c.lineTo(852, 606); c.lineTo(560, 618);
  c.closePath(); c.fill();
  c.restore();
  // One cat only: big and expressive; on the cover she poses by the
  // chained door (drawCover), clear of the title panel.
  if (ui.view !== 'cover') {
    drawCat(c, 498, 548, 84, t, s.won ? 'happy' : s.pressure >= 3 ? 'worried' : 'idle');
  }
  // string lights
  for (let i = 0; i <= 16; i++) {
    const x = 30 + i * 76, y = 66 + Math.sin(i / 16 * Math.PI) * 26;
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2;
    if (i) { const x0 = 30 + (i - 1) * 76, y0 = 66 + Math.sin((i - 1) / 16 * Math.PI) * 26;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x) / 2, Math.max(y0, y) + 12, x, y); c.stroke(); }
    const cols = ['#ffd166', '#ff8fa3', '#8ecae6', '#b8f1cc'];
    c.fillStyle = cols[i % 4];
    circ(c, x, y + 7, 5 + Math.sin(t * 3 + i) * .8); c.fill();
  }
  // dust motes in the light
  c.fillStyle = 'rgba(255,240,200,.5)';
  for (const d of DUST) {
    circ(c, d.x + Math.sin(t * .4 + d.p) * 14, d.y + Math.cos(t * .3 + d.p) * 9, 1.7); c.fill();
  }
  // warm lamp pools (lantern + candle + string lights): rich amber glow,
  // gone cold when the LAMPS breaker is rerouted away from them
  const lampsOn = s.power.lamps;
  for (const [lx, ly, lr] of [[404, 158, 210], [406, 424, 150], [250, 210, 230], [1030, 210, 230]]) {
    const g = c.createRadialGradient(lx, ly, 10, lx, ly, lr);
    g.addColorStop(0, lampsOn ? 'rgba(255,190,90,.26)' : 'rgba(255,190,90,.05)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; circ(c, lx, ly, lr); c.fill();
  }
  if (!lampsOn && !s.won) {
    c.fillStyle = 'rgba(6,10,28,.30)'; c.fillRect(0, 52, W, 570);
    shadowText(c, '🪔 LAMPS OFF — power rerouted', 640, 76, 16, '#ffd9a0', 'center', SANS);
  }
  // DAWN PRESSURE made visible: each wrong try dims the lamps and lets a
  // hard sunrise glare creep in from the window arch. Calm actions lift it.
  if (s.pressure > 0 && !s.won) {
    c.fillStyle = `rgba(8,10,26,${s.pressure * 0.055})`;
    c.fillRect(0, 52, W, 570);
    const glare = c.createRadialGradient(640, 150, 30, 640, 150, 560);
    glare.addColorStop(0, `rgba(255,170,80,${s.pressure * 0.075})`);
    glare.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = glare; c.fillRect(0, 52, W, 570);
  }
}

function drawDomeWheel(c, s, t) {
  const x = 330, y = 122;
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 7;
  circ(c, x, y, 30); c.stroke();
  c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.lineCap = 'round';
  const rot = s.domeTurns * .7 + Math.sin(t * .3) * .03;
  for (let i = 0; i < 4; i++) {
    const a = rot + i * Math.PI / 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); c.stroke();
    c.fillStyle = '#f2c96b'; circ(c, x + Math.cos(a) * 30, y + Math.sin(a) * 30, 6); c.fill();
  }
  c.fillStyle = '#6e4520'; circ(c, x, y, 9); c.fill();
  text(c, 'DOME', x, y + 48, 12, 'rgba(255,233,176,.85)');
}

function drawPlaque(c, s) {
  // brass chain plaque beside the door: the chained-locks diagram in-world
  c.fillStyle = grad(c, 758, 244, 846, 348, [[0, '#a8763e'], [1, '#7a4a1e']]);
  rr(c, 758, 244, 88, 104, 10); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 3; c.stroke();
  text(c, '🔒 CHAINS 🔒', 802, 264, 14, '#fff3d6');
  chainState(s).forEach((l, i) => {
    const y = 288 + i * 24;
    drawPadlock(c, 778, y, 20, l.open);
    text(c, l.open ? `${l.name} ✓` : l.name, 814, y + 1, 14, l.open ? '#d8ffe4' : '#fff3d6');
    if (i < 2) text(c, '↓', 778, y + 12, 13, '#ffd166');
  });
}

function drawPowerPanel(c, s, t) {
  // ⚡ reroute panel by the door, cables running to telescope/lamps/orrery
  c.strokeStyle = 'rgba(20,16,10,.75)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(808, 368); c.quadraticCurveTo(808, 300, 700, 250); c.stroke(); // to dome/door side
  c.beginPath(); c.moveTo(852, 400); c.quadraticCurveTo(1000, 380, 1108, 420); c.stroke(); // to orrery
  c.beginPath(); c.moveTo(764, 420); c.quadraticCurveTo(600, 470, 446, 470); c.stroke(); // to desk lamps
  if (s.power.orrery) { // live cable glows
    c.strokeStyle = `rgba(255,209,102,${.65 + Math.sin(t * 5) * .3})`; c.lineWidth = 3;
    c.beginPath(); c.moveTo(852, 400); c.quadraticCurveTo(1000, 380, 1108, 420); c.stroke();
  }
  c.fillStyle = grad(c, 764, 368, 852, 518, [[0, '#4a5268'], [1, '#2c3247']]);
  rr(c, 764, 368, 88, 150, 12); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 3; c.stroke();
  text(c, '⚡ POWER', 808, 388, 15, '#ffd166');
  text(c, 'REROUTE', 808, 406, 12.5, '#ffe9b0');
  POWER_LOADS.forEach((l, i) => {
    const y = 432 + i * 28, on = s.power[l.id];
    c.fillStyle = on ? '#1d5c38' : 'rgba(20,26,44,.9)';
    rr(c, 774, y - 11, 68, 22, 8); c.fill();
    c.strokeStyle = on ? '#7ee2a0' : '#5a74a8'; c.lineWidth = 2; c.stroke();
    circ(c, 786, y, 5); c.fillStyle = on ? '#7ee2a0' : '#ff5d5d'; c.fill();
    text(c, l.name, 816, y + 1, 11.5, on ? '#d8ffe4' : '#8b93ad');
  });
}

function drawLantern(c, t) {
  const x = 404, sway = Math.sin(t * 1.1) * 4, y = 158;
  c.strokeStyle = 'rgba(20,16,10,.8)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, 56); c.lineTo(x + sway, y - 34); c.stroke();
  const g = c.createRadialGradient(x + sway, y, 4, x + sway, y, 86);
  g.addColorStop(0, 'rgba(255,200,100,.55)'); g.addColorStop(1, 'rgba(255,200,100,0)');
  c.fillStyle = g; circ(c, x + sway, y, 86); c.fill();
  c.save(); c.translate(x + sway, y);
  c.fillStyle = '#3d2c12'; rr(c, -20, -38, 40, 10, 4); c.fill();
  c.fillStyle = 'rgba(255,214,140,.92)'; rr(c, -17, -28, 34, 52, 8); c.fill();
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 4; rr(c, -17, -28, 34, 52, 8); c.stroke();
  c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 24); c.stroke();
  c.fillStyle = '#ff9d3c';
  c.beginPath(); c.ellipse(0, 2 + Math.sin(t * 7) * 1.5, 7, 13, 0, 0, 6.2832); c.fill();
  c.fillStyle = '#3d2c12'; rr(c, -20, 24, 40, 9, 4); c.fill();
  c.restore();
}

function drawArmillary(c, t) {
  // perched on the cabinet's right corner so it never covers the spines
  const x = 171, y = 300;
  c.strokeStyle = '#6e4520'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x, 338); c.stroke();
  c.fillStyle = '#5c3d22'; rr(c, x - 24, 334, 48, 8, 4); c.fill();
  const tilt = 0.5 + Math.sin(t * 0.4) * 0.05;
  for (const [r, col, rot] of [[28, '#d9a441', tilt], [22, '#b8c4d8', -tilt], [16, '#e8b54a', tilt * 0.4]]) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, 0.42);
    c.strokeStyle = col; c.lineWidth = 4; circ(c, 0, 0, r); c.stroke(); c.restore();
  }
  c.strokeStyle = '#d9a441'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x - 21, y + 20); c.lineTo(x + 21, y - 20); c.stroke();
  c.fillStyle = '#ffb84d'; circ(c, x, y, 7); c.fill();
}

function drawBooks(c, s) {
  c.fillStyle = '#5c3d22'; rr(c, 14, 82, 140, 246, 6); c.fill();
  const cols = ['#b03a5b', '#2e7d8c', '#e0a458', '#5b8c5a', '#7a5ba8', '#c96f24', '#3a6ea8', '#a83a3a'];
  const spineGlyphs = ['fox', 'owl', 'whale', 'lyre'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 96 + shelf * 78;
    c.fillStyle = '#7a5230'; c.fillRect(20, y + 62, 128, 8);
    for (let i = 0; i < 6; i++) {
      const x = 24 + i * 21, h = 52 + ((i * 7 + shelf * 3) % 3) * 4;
      c.fillStyle = cols[(i + shelf * 3) % cols.length];
      rr(c, x, y + 62 - h, 18, h, 2); c.fill();
      c.fillStyle = 'rgba(255,240,200,.85)'; c.fillRect(x + 2, y + 62 - h + 6, 14, 3);
    }
  }
  // the four numbered spines — the digit clue, in plain sight
  spineGlyphs.forEach((id, i) => {
    const g = GLYPHS.find((v) => v.id === id);
    const x = 24 + i * 32;
    c.fillStyle = ['#b03a5b', '#2e7d8c', '#3a6ea8', '#7a5ba8'][i];
    rr(c, x, 252, 29, 68, 3); c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 2; c.stroke();
    drawGlyph(c, id, x + 14.5, 272, 30);
    text(c, String(g.digit), x + 14.5, 304, 24, '#fff3d6', 'center', SERIF);
  });
  text(c, 'STAR ATLAS', 84, 76, 13, '#ffe9b0');
}

function drawVent(c, s) {
  c.fillStyle = '#39415e'; rr(c, 176, 92, 104, 78, 6); c.fill();
  c.strokeStyle = '#8b93ad'; c.lineWidth = 3; c.stroke();
  if (s.ventOpen) {
    c.fillStyle = '#0c0f1e'; rr(c, 184, 100, 88, 62, 4); c.fill();
    c.save(); c.translate(176, 92); c.rotate(-0.5);
    c.fillStyle = 'rgba(90,100,135,.9)'; rr(c, 0, 0, 104, 78, 6); c.fill(); c.restore();
    text(c, 'empty', 228, 132, 15, '#8b93ad');
  } else {
    c.strokeStyle = '#aab2c8'; c.lineWidth = 5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(188, 110 + i * 15); c.lineTo(268, 110 + i * 15); c.stroke(); }
    c.fillStyle = '#d7dcea';
    for (const [x, y] of [[186, 102], [270, 102], [186, 160], [270, 160]]) {
      circ(c, x, y, 5); c.fill();
      c.strokeStyle = '#39415e'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 3.5, y); c.lineTo(x + 3.5, y); c.stroke();
    }
  }
}

function drawCabinet(c, s) {
  c.fillStyle = grad(c, 18, 348, 186, 600, [[0, '#7a4a26'], [1, '#5c3619']]);
  rr(c, 18, 348, 168, 252, 8); c.fill();
  c.strokeStyle = '#3d2410'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#8a5a2b'; rr(c, 10, 338, 184, 18, 6); c.fill();
  if (s.cabinetOpen) {
    c.fillStyle = '#2a1a0c'; rr(c, 34, 366, 136, 216, 6); c.fill();
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#5c3d22'; c.fillRect(38, 428 + i * 56, 128, 7);
      c.fillStyle = ['#8ecae6', '#ffd166', '#b8f1cc'][i];
      circ(c, 66 + i * 34, 408 + i * 56, 15); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; circ(c, 60 + i * 34, 402 + i * 56, 5); c.fill();
    }
    c.save(); c.translate(186, 366); c.rotate(0.32);
    c.fillStyle = 'rgba(122,74,38,.95)'; rr(c, 0, 0, 74, 216, 6); c.fill();
    c.strokeStyle = '#3d2410'; c.lineWidth = 3; c.stroke(); c.restore();
  } else {
    c.strokeStyle = '#4a2c12'; c.lineWidth = 4;
    rr(c, 36, 368, 132, 96, 6); c.stroke();
    rr(c, 36, 480, 132, 96, 6); c.stroke();
    c.strokeStyle = '#d9a441'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(102, 400); c.lineTo(102, 448); c.stroke();
    drawPadlock(c, 102, 474, 62, false);
  }
  lockBadge(c, 172, 356, 1, s.cabinetOpen);
  text(c, 'BRASS CABINET', 102, 616, 14, '#ffe9b0');
}

function drawChart(c, s) {
  c.fillStyle = '#6e4520'; rr(c, 846, 78, 244, 244, 6); c.fill();
  c.fillStyle = grad(c, 852, 84, 1084, 316, [[0, '#f3e2b8'], [1, '#e3c98f']]);
  rr(c, 852, 84, 232, 232, 4); c.fill();
  text(c, '✦ THE FOUR WATCHERS ✦', 968, 108, 19, '#5c3d22', 'center', SERIF);
  CODE_ORDER.forEach((id, i) => {
    const x = 892 + i * 51, y = 168;
    c.strokeStyle = 'rgba(92,61,34,.55)'; c.lineWidth = 1.6;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256 + i * 2, sx = x + Math.cos(a) * 21, sy = y + Math.sin(a) * 17;
      k ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
    }
    c.stroke();
    drawGlyph(c, id, x, y, 40, '#7a4a1e');
    text(c, GLYPHS.find((g) => g.id === id).name.toUpperCase(), x, 208, 13, '#5c3d22');
    if (i < 3) text(c, '→', x + 25, y, 18, '#a8763e');
  });
  // moon-path: three ring marks
  text(c, 'MOON-PATH', 968, 240, 14, '#5c3d22');
  RING_TARGET.forEach((v, i) => {
    const x = 912 + i * 56;
    circ(c, x, 278, 22); c.strokeStyle = '#a8763e'; c.lineWidth = 3; c.stroke();
    text(c, RING_GLYPHS[v], x, 279, 26, '#7a4a1e');
  });
  text(c, 'clue in plain sight', 968, 308, 13, '#8a6a3e', 'center', SERIF, 400);
}

function drawSafe(c, s, ui) {
  const shake = ui.shake > 0 ? Math.sin(ui.t * 60) * 4 * ui.shake : 0;
  c.save(); c.translate(shake, 0);
  c.fillStyle = grad(c, 862, 352, 1058, 542, [[0, '#4a5268'], [1, '#2c3247']]);
  rr(c, 862, 352, 196, 190, 14); c.fill();
  c.strokeStyle = '#141a2c'; c.lineWidth = 5; c.stroke();
  c.fillStyle = '#39415e'; rr(c, 878, 368, 164, 158, 10); c.fill();
  if (s.safeOpen) {
    c.fillStyle = '#10131f'; rr(c, 890, 380, 140, 134, 8); c.fill();
    c.fillStyle = '#6e1f3d'; rr(c, 906, 462, 108, 40, 6); c.fill();
    text(c, 'velvet, empty', 960, 424, 16, '#8b93ad');
    c.save(); c.translate(1058, 368); c.rotate(0.4);
    c.fillStyle = 'rgba(74,82,104,.95)'; rr(c, 0, 0, 70, 158, 10); c.fill(); c.restore();
  } else {
    c.fillStyle = '#0e2a1e'; rr(c, 902, 384, 116, 36, 6); c.fill();
    text(c, '● ● ● ●', 960, 403, 22, '#7ee2a0');
    for (let r = 0; r < 4; r++) for (let col = 0; col < 3; col++) {
      const x = 908 + col * 40, y = 436 + r * 26;
      c.fillStyle = '#d7dcea'; rr(c, x, y, 32, 20, 5); c.fill();
      text(c, '123456789C0⌫'[r * 3 + col], x + 16, y + 11, 13, '#232a42');
    }
    c.strokeStyle = '#f2c96b'; c.lineWidth = 6;
    circ(c, 960, 380, 0); // noop keep path clean
  }
  c.restore();
  lockBadge(c, 1052, 356, 2, s.safeOpen);
  text(c, 'KEYPAD SAFE', 960, 556, 14, '#ffe9b0');
}

function drawOrrery(c, s, ui) {
  const cx = 1172, cy = 306;
  c.fillStyle = grad(c, 1100, 420, 1244, 622, [[0, '#5c3d22'], [1, '#3d2812']]);
  c.beginPath(); c.moveTo(1112, 622); c.lineTo(1132, 436); c.lineTo(1212, 436); c.lineTo(1232, 622); c.closePath(); c.fill();
  c.fillStyle = '#7a5230'; rr(c, 1096, 418, 152, 24, 6); c.fill();
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(cx, 436); c.lineTo(cx, cy + 60); c.stroke();
  // rings with glyphs
  const radii = [88, 64, 40];
  radii.forEach((r, i) => {
    c.strokeStyle = ['#d9a441', '#b8c4d8', '#e8b54a'][i]; c.lineWidth = 7;
    circ(c, cx, cy, r); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k - s.rings[i]) * Math.PI / 4 + (s.crankFitted ? 0 : 0);
      const gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
      const atTop = k === s.rings[i];
      if (atTop) { circ(c, gx, gy, 15); c.fillStyle = 'rgba(255,220,120,.9)'; c.fill(); }
      text(c, RING_GLYPHS[k], gx, gy + 1, 19, atTop ? '#5c3d22' : '#ffe9b0');
    }
    // planet on each ring
    const pa = ui.t * (0.25 + i * 0.14) + i * 2.1;
    c.fillStyle = ['#e4572e', '#5ec8e6', '#b8f1cc'][i];
    circ(c, cx + Math.cos(pa) * r, cy + Math.sin(pa) * r, 9 - i); c.fill();
  });
  // top marker
  c.fillStyle = '#ff5d5d';
  c.beginPath(); c.moveTo(cx - 11, cy - 112); c.lineTo(cx + 11, cy - 112); c.lineTo(cx, cy - 94); c.closePath(); c.fill();
  // sun center
  const g = c.createRadialGradient(cx, cy, 2, cx, cy, 30);
  g.addColorStop(0, '#fff3c4'); g.addColorStop(1, 'rgba(255,180,60,.15)');
  c.fillStyle = g; circ(c, cx, cy, 30); c.fill();
  c.fillStyle = '#ffb84d'; circ(c, cx, cy, 15); c.fill();
  // prism crown / empty socket
  if (s.prismFitted) {
    drawItem(c, 'prism', cx, 196, 64);
    const pg = c.createRadialGradient(cx, 196, 4, cx, 196, 70);
    pg.addColorStop(0, 'rgba(140,220,255,.55)'); pg.addColorStop(1, 'rgba(140,220,255,0)');
    c.fillStyle = pg; circ(c, cx, 196, 70); c.fill();
  } else {
    c.strokeStyle = 'rgba(255,233,176,.65)'; c.lineWidth = 3; c.setLineDash([7, 6]);
    c.beginPath(); c.moveTo(cx, 164); c.lineTo(cx + 26, 214); c.lineTo(cx - 26, 214); c.closePath(); c.stroke();
    c.setLineDash([]);
    text(c, '?', cx, 196, 30, '#ffe9b0', 'center', SERIF);
  }
  // crank socket / fitted crank
  if (s.crankFitted) drawItem(c, 'crank', 1122, 478, 58);
  else {
    circ(c, 1122, 478, 17); c.strokeStyle = 'rgba(255,233,176,.65)'; c.lineWidth = 3;
    c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    text(c, '?', 1122, 479, 22, '#ffe9b0', 'center', SERIF);
  }
  text(c, 'ORRERY', cx, 556, 14, '#ffe9b0');
  text(c, s.beamOn ? '✦ ALIGNED ✦' : '3 RINGS', cx, 578, 13, s.beamOn ? '#7ee2a0' : '#c8b088');
}

function drawTelescope(c, s) {
  c.save(); c.translate(322, 372); c.rotate(-0.62);
  const g = grad(c, -130, 0, 130, 0, [[0, '#8a5a2b'], [.5, '#e8b54a'], [1, '#b8862e']]);
  c.fillStyle = g; rr(c, -138, -27, 276, 54, 24); c.fill();
  c.fillStyle = '#6e4520'; rr(c, 96, -32, 34, 64, 10); c.fill();
  c.fillStyle = '#aef1ff'; circ(c, 126, 0, 20); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, 119, -7, 7); c.fill();
  c.fillStyle = '#5c3d22'; rr(c, -152, -13, 22, 26, 6); c.fill();
  for (const dx of [-70, 0, 70]) { c.fillStyle = '#7a4a1e'; c.fillRect(dx - 5, -30, 10, 60); }
  c.restore();
  c.strokeStyle = '#4a3423'; c.lineWidth = 11; c.lineCap = 'round';
  for (const [dx, dy] of [[-78, 150], [6, 158], [84, 150]]) {
    c.beginPath(); c.moveTo(322, 404); c.lineTo(322 + dx, 404 + dy); c.stroke();
  }
  c.fillStyle = '#d9a441'; circ(c, 322, 404, 17); c.fill();
  text(c, 'TELESCOPE', 322, 584, 13, 'rgba(255,233,176,.85)');
}

function drawDesk(c, s) {
  c.fillStyle = grad(c, 196, 486, 446, 604, [[0, '#7a4a26'], [1, '#54331a']]);
  rr(c, 196, 486, 250, 118, 8); c.fill();
  c.strokeStyle = 'rgba(46,26,10,.5)'; c.lineWidth = 2; // wood grain
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(204, 500 + i * 26);
    c.bezierCurveTo(280, 494 + i * 26, 360, 506 + i * 26, 438, 500 + i * 26); c.stroke();
  }
  c.fillStyle = '#f2c96b'; // brass corner rivets
  for (const [rx, ry] of [[208, 498], [434, 498], [208, 592], [434, 592]]) { circ(c, rx, ry, 4); c.fill(); }
  c.fillStyle = '#8a5a2b'; rr(c, 186, 472, 270, 20, 7); c.fill();
  // on the desk: E.'s open journal (close-up clue), candle, globe
  c.fillStyle = '#b03a5b'; rr(c, 214, 452, 66, 14, 3); c.fill();
  c.fillStyle = '#f3e2b8';
  c.beginPath(); c.moveTo(246, 424); c.quadraticCurveTo(226, 414, 208, 422);
  c.lineTo(208, 452); c.quadraticCurveTo(226, 444, 246, 452); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(246, 424); c.quadraticCurveTo(266, 414, 284, 422);
  c.lineTo(284, 452); c.quadraticCurveTo(266, 444, 246, 452); c.closePath(); c.fill();
  c.strokeStyle = '#a8763e'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(246, 424); c.lineTo(246, 452); c.stroke();
  c.strokeStyle = 'rgba(92,61,34,.65)'; c.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(214, 430 + i * 7); c.lineTo(240, 427 + i * 7); c.stroke();
    c.beginPath(); c.moveTo(252, 427 + i * 7); c.lineTo(278, 430 + i * 7); c.stroke();
  }
  text(c, 'E.', 246, 410, 15, '#ffe9b0', 'center', SERIF);
  c.fillStyle = '#f3e2b8'; rr(c, 398, 436, 16, 36, 4); c.fill();
  const fg = c.createRadialGradient(406, 424, 2, 406, 424, 44);
  fg.addColorStop(0, 'rgba(255,190,90,.8)'); fg.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = fg; circ(c, 406, 424, 44); c.fill();
  c.fillStyle = '#ffb84d';
  c.beginPath(); c.ellipse(406, 424, 7, 13, 0, 0, 6.2832); c.fill();
  circ(c, 344, 436, 27); c.fillStyle = '#2e6ea8'; c.fill();
  c.fillStyle = '#5b8c5a';
  c.beginPath(); c.ellipse(334, 428, 12, 8, .6, 0, 6.2832); c.fill();
  c.beginPath(); c.ellipse(356, 446, 10, 7, -.4, 0, 6.2832); c.fill();
  c.strokeStyle = '#d9a441'; c.lineWidth = 4;
  c.beginPath(); c.arc(344, 436, 31, .4, 2.6); c.stroke();
  // drawer
  if (s.drawerOpen) {
    c.fillStyle = '#2a1a0c'; rr(c, 222, 506, 198, 66, 6); c.fill();
    c.fillStyle = '#f3e2b8'; rr(c, 240, 516, 132, 44, 3); c.fill();
    text(c, 'vent screws loose', 306, 531, 14.5, '#5c3d22', 'center', SERIF, 400);
    text(c, 'again — E.', 306, 549, 14.5, '#5c3d22', 'center', SERIF, 400);
    c.fillStyle = '#6e4520'; rr(c, 216, 566, 210, 30, 6); c.fill();
  } else {
    c.strokeStyle = '#3d2410'; c.lineWidth = 4; rr(c, 222, 506, 198, 80, 6); c.stroke();
    c.fillStyle = '#f2c96b'; circ(c, 321, 546, 10); c.fill();
  }
  text(c, 'DESK', 321, 616, 13, 'rgba(255,233,176,.85)');
}

function drawPlant(c, t) {
  c.fillStyle = '#b0522e';
  c.beginPath(); c.moveTo(466, 552); c.lineTo(516, 552); c.lineTo(508, 604); c.lineTo(474, 604); c.closePath(); c.fill();
  c.fillStyle = '#8c3d20'; rr(c, 460, 538, 62, 18, 5); c.fill();
  c.strokeStyle = '#3e8c4f'; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * .42 + Math.sin(t * 1.2 + i) * .04;
    const ex = 491 + Math.cos(a) * 62, ey = 540 + Math.sin(a) * 62;
    c.beginPath(); c.moveTo(491, 542);
    c.quadraticCurveTo(491 + Math.cos(a) * 34, 542 + Math.sin(a) * 40, ex, ey); c.stroke();
    c.fillStyle = '#57b06a';
    c.beginPath(); c.ellipse(ex, ey, 15, 8, a, 0, 6.2832); c.fill();
  }
}

function drawDoor(c, s, ui) {
  const t = ui.t;
  // stone arch frame
  c.fillStyle = grad(c, 532, 180, 748, 622, [[0, '#5a6076'], [1, '#3c4258']]);
  c.beginPath();
  c.moveTo(532, 622); c.lineTo(532, 300); c.arc(640, 300, 108, Math.PI, 0); c.lineTo(748, 622); c.closePath(); c.fill();
  c.strokeStyle = '#232a42'; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 7; i++) { // arch stones
    const a = Math.PI + i * Math.PI / 6;
    c.strokeStyle = 'rgba(20,26,44,.6)'; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(640 + Math.cos(a) * 88, 300 + Math.sin(a) * 88);
    c.lineTo(640 + Math.cos(a) * 108, 300 + Math.sin(a) * 108); c.stroke();
  }
  if (s.doorOpen) {
    const g = grad(c, 556, 220, 724, 622, [[0, '#ffe9b0'], [.6, '#ffb84d'], [1, '#ff8c5a']]);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(556, 622); c.lineTo(556, 306); c.arc(640, 306, 84, Math.PI, 0); c.lineTo(724, 622); c.closePath(); c.fill();
    c.fillStyle = '#fff7dd'; circ(c, 640, 470, 58); c.fill();
    // open door leaf swung aside
    c.save(); c.translate(556, 306); c.transform(0.42, 0, -0.08, 1, 0, 0);
    c.fillStyle = '#4a2c12'; rr(c, -160, 0, 160, 316, 8); c.fill(); c.restore();
    text(c, '☀ DAWN ☀', 640, 352, 30, '#7a3d10', 'center', SERIF);
    // all three chains fallen at the threshold
    drawChainBand(c, s, 1, true, 424);
    drawChainBand(c, s, 2, true, 482);
    drawChainBand(c, s, 3, true, 540);
  } else {
    c.fillStyle = grad(c, 556, 220, 724, 622, [[0, '#6e4520'], [1, '#4a2c12']]);
    c.beginPath(); c.moveTo(556, 622); c.lineTo(556, 306); c.arc(640, 306, 84, Math.PI, 0); c.lineTo(724, 622); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,18,6,.55)'; c.lineWidth = 3;
    for (let x = 592; x < 724; x += 33) { c.beginPath(); c.moveTo(x, 250); c.lineTo(x, 622); c.stroke(); }
    // clock dial on the door
    circ(c, 640, 330, 66); c.fillStyle = '#f3e2b8'; c.fill();
    c.lineWidth = 9; c.strokeStyle = '#d9a441'; c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      text(c, RING_GLYPHS[i % 8], 640 + Math.cos(a) * 50, 330 + Math.sin(a) * 50, 17, '#7a4a1e');
    }
    const ha = -Math.PI / 2 + (s.elapsedSec % 3600) / 3600 * Math.PI * 2;
    c.strokeStyle = '#3d2410'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(640, 330); c.lineTo(640 + Math.cos(ha) * 38, 330 + Math.sin(ha) * 38); c.stroke();
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(640, 330); c.lineTo(640 + Math.cos(ha * 12) * 50, 330 + Math.sin(ha * 12) * 50); c.stroke();
    circ(c, 640, 330, 8); c.fillStyle = '#b03a5b'; c.fill();
    // pendulum window
    c.fillStyle = 'rgba(16,20,38,.85)'; rr(c, 606, 428, 68, 130, 30); c.fill();
    c.strokeStyle = '#d9a441'; c.lineWidth = 4; c.stroke();
    const swing = Math.sin(t * 2.2) * .42;
    c.strokeStyle = '#e8b54a'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(640, 440); c.lineTo(640 + Math.sin(swing) * 86, 440 + Math.cos(swing) * 86); c.stroke();
    c.fillStyle = '#f2c96b'; circ(c, 640 + Math.sin(swing) * 86, 440 + Math.cos(swing) * 86, 15); c.fill();
    // moon keyhole
    circ(c, 700, 470, 17); c.fillStyle = '#141a2c'; c.fill();
    c.strokeStyle = '#bfe3ff'; c.lineWidth = 3; c.stroke();
    text(c, '☾', 700, 471, 20, '#bfe3ff');
    // THE THREE CHAINS: one great labelled chain per lock, sagging across
    // the door; each falls to the foot of the door as its lock opens.
    drawChainBand(c, s, 1, s.cabinetOpen, 424);
    drawChainBand(c, s, 2, s.safeOpen, 482);
    drawChainBand(c, s, 3, s.doorOpen, 540);
  }
  lockBadge(c, 754, 336, 3, s.doorOpen);
  text(c, 'CLOCK DOOR', 640, 616, 14, '#ffe9b0');
}

function drawBeam(c, s, ui) {
  const t = ui.t;
  const moon = { x: 545, y: 138 }, prism = { x: 1172, y: 196 }, dial = { x: 640, y: 330 };
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [a, b] of [[moon, prism], [prism, dial]]) {
    const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, 'rgba(190,227,255,.95)'); g.addColorStop(1, 'rgba(255,233,176,.95)');
    c.strokeStyle = g; c.lineCap = 'round';
    c.lineWidth = 13 + Math.sin(t * 6) * 2; c.globalAlpha = .28;
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    c.lineWidth = 4.5; c.globalAlpha = .95;
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    // sparkles travelling the beam
    for (let i = 0; i < 7; i++) {
      const f = ((t * .35 + i / 7) % 1);
      c.fillStyle = 'rgba(255,250,220,.95)';
      circ(c, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 3.2); c.fill();
    }
  }
  c.restore();
  if (!s.moonKeyTaken) {
    const bob = Math.sin(t * 2.4) * 6;
    const g = c.createRadialGradient(900, 288 + bob, 4, 900, 288 + bob, 66);
    g.addColorStop(0, 'rgba(190,227,255,.85)'); g.addColorStop(1, 'rgba(190,227,255,0)');
    c.fillStyle = g; circ(c, 900, 288 + bob, 66); c.fill();
    circ(c, 900, 288 + bob, 42); c.fillStyle = 'rgba(16,32,64,.88)'; c.fill();
    c.strokeStyle = '#bfe3ff'; c.lineWidth = 3; c.stroke();
    drawItem(c, 'moonKey', 900, 288 + bob, 72);
    shadowText(c, 'MOON KEY!', 900, 348 + bob, 20, '#dff2ff', 'center', SANS);
  }
}

// ---------- HUD / inventory / overlays ----------
function fmtTime(sec) {
  const m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function pressurePips(c, s, x, y, r = 7, gap = 19) {
  for (let i = 0; i < PRESSURE_MAX; i++) {
    circ(c, x + i * gap, y, r);
    c.fillStyle = i < s.pressure ? (s.pressure >= 3 ? '#ff5d5d' : '#ffb84d') : 'rgba(139,147,173,.35)';
    c.fill();
    c.strokeStyle = 'rgba(255,233,176,.7)'; c.lineWidth = 1.6; c.stroke();
  }
}
function drawHUD(c, s, ui) {
  c.fillStyle = 'rgba(10,14,30,.92)'; c.fillRect(0, 0, W, 52);
  c.fillStyle = '#f2c96b'; c.fillRect(0, 52, W, 3);
  text(c, '☾ LUMENLOCK', 16, 27, 22, '#ffe9b0', 'left', SERIF);
  // chained-locks diagram, always in frame: LOCK 1 -> LOCK 2 -> LOCK 3
  drawChainDiagram(c, s, 208, 9, 56, 34, 12.5);
  // objective center
  c.fillStyle = 'rgba(36,54,94,.9)'; rr(c, 444, 8, 376, 36, 18); c.fill();
  text(c, '🎯 ' + objective(s), 632, 27, 15, '#eaf0ff');
  // dawn pressure meter + trophies + dawn timer + steps
  text(c, '🌅 PRESSURE', 838, 27, 14.5, s.pressure >= 3 ? '#ff9d9d' : '#ffd9a0', 'left');
  pressurePips(c, s, 946, 27, 7, 18);
  text(c, `🏆 ${s.achievements.length}/${ACHIEVEMENTS.length}`, 1048, 27, 16, '#ffe9b0', 'left');
  const dawnIn = Math.max(0, 900 - s.elapsedSec);
  text(c, `⏱ ${fmtTime(s.elapsedSec)}`, 1136, 27, 16, dawnIn < 180 ? '#ff9d9d' : '#c8d4f0', 'left');
  text(c, ui.muted ? '🔇' : '🔊', 1252, 27, 16, '#c8d4f0', 'right');
}

function drawInventory(c, s, ui) {
  c.fillStyle = 'rgba(10,14,30,.95)'; c.fillRect(0, 622, W, 98);
  c.fillStyle = '#f2c96b'; c.fillRect(0, 622, W, 3);
  text(c, `🎒 TOOLS ${s.inventory.length}/${ITEM_ORDER.length}`, 26, 646, 16, '#ffe9b0', 'left');
  text(c, s.pressure > 0 ? `🌅 pressure ${s.pressure}/${PRESSURE_MAX} — candle calms`
    : '🌅 dawn pressure calm', 26, 670, 13, s.pressure >= 3 ? '#ff9d9d' : '#8b93ad', 'left', SANS, 400);
  text(c, `🏆 ${s.achievements.length}/${ACHIEVEMENTS.length} · 📓 ${s.clues.length}/${CLUE_TOTAL} clues` +
    (s.bestSec ? ` · ⏱ best ${fmtTime(s.bestSec)}` : ' · ⏱ best —:—'),
    26, 692, 13, '#8b93ad', 'left', SANS, 400);
  ITEM_ORDER.forEach((id, i) => {
    const r = slotRect(i), owned = s.inventory.includes(id);
    const sel = s.selected === id;
    // combine targets: while a tool is selected, every other owned tool
    // wears a dashed gold frame + "+" — click it to COMBINE the pair
    const combineTarget = !!s.selected && owned && !sel;
    c.fillStyle = sel ? '#7a4a1e' : owned ? '#24365e' : 'rgba(36,54,94,.4)';
    rr(c, r.x, r.y, r.w, r.h, 12); c.fill();
    c.lineWidth = sel ? 4 : combineTarget ? 3 : 2;
    c.strokeStyle = sel ? '#ffd166' : combineTarget ? '#7ee2a0' : owned ? '#5a74a8' : '#2c3a5c';
    if (combineTarget) c.setLineDash([7, 5]);
    c.stroke(); c.setLineDash([]);
    if (combineTarget) {
      circ(c, r.x + r.w - 12, r.y + 13, 11); c.fillStyle = '#1d5c38'; c.fill();
      c.strokeStyle = '#7ee2a0'; c.lineWidth = 2; c.stroke();
      text(c, '+', r.x + r.w - 12, r.y + 14, 17, '#d8ffe4');
    }
    if (owned) {
      drawItem(c, id, r.x + r.w / 2, r.y + 30, 52);
      text(c, ITEMS[id].name, r.x + r.w / 2, r.y + 66, 12.5, sel ? '#ffe9b0' : '#dbe6ff');
    } else {
      // ghost silhouette + name: the seven tools are a visible objective,
      // not seven anonymous "not found" slots (v1 cover weakness, fixed).
      c.save(); c.globalAlpha = 0.38;
      drawItem(c, id, r.x + r.w / 2, r.y + 30, 52);
      c.restore();
      text(c, ITEMS[id].name, r.x + r.w / 2, r.y + 66, 12, 'rgba(200,212,240,.75)');
    }
    text(c, String(i + 1), r.x + 13, r.y + 14, 13, '#8b93ad');
  });
  if (s.selected && s.inventory.includes(s.selected)) {
    // combine instruction pill floating over the slots
    const label = `🔧 ${ITEMS[s.selected].name} selected — click another tool to COMBINE, or a hotspot to use it`;
    c.font = `700 15px ${SANS}`;
    const w = c.measureText(label).width + 36;
    c.fillStyle = 'rgba(20,46,32,.96)'; rr(c, 640 - w / 2, 586, w, 32, 16); c.fill();
    c.strokeStyle = '#7ee2a0'; c.lineWidth = 2.5; c.stroke();
    text(c, label, 640, 603, 15, '#d8ffe4');
  }
  // Miso + journal buttons right
  for (const [x, label, sub] of [[1006, '🐱 HINT', 'ask Miso (H)'], [1136, '📓 JOURNAL', `${s.journal.length} clues (J)`]]) {
    c.fillStyle = '#24365e'; rr(c, x, 630, 122, 82, 12); c.fill();
    c.strokeStyle = '#5a74a8'; c.lineWidth = 2; c.stroke();
    text(c, label, x + 61, 660, 16, '#ffe9b0');
    text(c, sub, x + 61, 688, 12.5, '#8b93ad', 'center', SANS, 400);
  }
}

function drawSpeech(c, s, ui) {
  if (!s.message || !['room', 'win'].includes(ui.view)) return;
  // Bubble lives right of Miso (she sits at x~498): her face is never
  // under her own words (v2 shot-3 weakness, fixed). Tail points to her.
  const w = Math.min(640, 90 + s.message.length * 8.4);
  const x = 1172 - w, y = 552;
  c.fillStyle = 'rgba(255,248,230,.96)'; rr(c, x, y, w, 48, 16); c.fill();
  c.beginPath(); c.moveTo(x + 26, y + 46); c.lineTo(x - 18, y + 66); c.lineTo(x + 62, y + 46); c.closePath(); c.fill();
  c.strokeStyle = '#d9a441'; c.lineWidth = 2.5; rr(c, x, y, w, 48, 16); c.stroke();
  if (s.message.length > 62) wrapText(c, s.message, x + w / 2, y + 15, w - 36, 15.5, '#3d2c12');
  else text(c, s.message, x + w / 2, y + 25, 17, '#3d2c12');
}

function drawCover(c, s, ui) {
  c.fillStyle = 'rgba(8,12,28,.22)'; c.fillRect(0, 52, W, 570);
  // Title panel hugs the LEFT wall so the chained clock door, chart,
  // safe, orrery and Miso fill the right of the frame — the three great
  // chains are the cover hero, and no paw ever touches the title.
  const px = 40, py = 76, pw = 520, ph = 408;
  c.fillStyle = 'rgba(13,20,42,.93)'; rr(c, px, py, pw, ph, 24); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = 'rgba(242,201,107,.35)'; c.lineWidth = 1.6;
  rr(c, px + 10, py + 10, pw - 20, ph - 20, 18); c.stroke();
  const lx = px + 36;
  text(c, '☾  THE LOCKED OBSERVATORY  ☾', lx, py + 38, 19, '#bfe3ff', 'left');
  shadowText(c, 'LUMENLOCK', lx, py + 90, 66, '#ffe9b0', 'left');
  text(c, 'One room. Three chained locks. One cat.', lx, py + 130, 21, '#fff3d6', 'left', SERIF, 400);
  text(c, 'Combine tools, reroute power, escape before dawn!', lx, py + 156, 16.5, '#ffd9a0', 'left', SERIF, 400);
  // the chained-locks diagram, big enough to read at thumbnail size
  drawChainDiagram(c, s, lx, py + 172, 132, 44, 19);
  // scope badge grid: every number is derived, never typed by hand
  const badges = [
    [`🔒 3 CHAINED LOCKS`, 'cabinet → keypad → dial'],
    [`👆 ${HOTSPOTS.length} HOTSPOTS`, 'panel, plaque, dome…'],
    [`📓 ${CLUE_TOTAL} CLUES`, 'close-ups in plain sight'],
    [`🔧 COMBINE TOOLS`, 'crank + prism = assembly'],
    [`⚡ POWER REROUTE`, 'two loads: pick wisely'],
    [`🏆 ${ACHIEVEMENTS.length} ACHIEVEMENTS`, `${ENDINGS.length} endings · best time`],
  ];
  badges.forEach(([big, sub], i) => {
    const bx = lx + (i % 3) * 156, by = py + 230 + Math.floor(i / 3) * 62;
    c.fillStyle = 'rgba(36,54,94,.92)'; rr(c, bx, by, 144, 54, 14); c.fill();
    c.strokeStyle = '#f2c96b'; c.lineWidth = 2; c.stroke();
    text(c, big, bx + 72, by + 19, big.length > 13 ? 13 : 16.5, '#ffe9b0');
    text(c, sub, bx + 72, by + 40, 11.5, '#aebadd', 'center', SANS, 400);
  });
  // best-escape + pressure rule in one readable strip
  c.fillStyle = 'rgba(122,74,30,.92)'; rr(c, lx, py + 354, 456, 40, 20); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke();
  text(c, (s.bestSec ? `⏱ BEST ${fmtTime(s.bestSec)} — beat it!` : '⏱ BEST —:— set the record!')
    + '  ·  🌅 wrong code = pressure ↑', lx + 228, py + 375, 15, '#fff3d6');
  for (const b of COVER_BUTTONS) {
    const hot = ui.hover === b.id;
    c.fillStyle = b.id === 'start' ? (hot ? '#e8a33d' : '#c97e24') : 'rgba(36,54,94,.95)';
    rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.id === 'start' ? 18 : 17, '#fff8e6');
  }
  if (ui.hasSave) {
    const b = CONTINUE_BUTTON, hot = ui.hover === 'continue';
    c.fillStyle = hot ? '#2e7d4f' : '#1d5c38'; rr(c, b.x, b.y, b.w, b.h, 14); c.fill();
    c.strokeStyle = '#7ee2a0'; c.lineWidth = 3; c.stroke();
    text(c, `↻ CONTINUE — autosaved night (${ui.saveInfo || 'in progress'})`, b.x + b.w / 2, b.y + b.h / 2 + 1, 17, '#d8ffe4');
  } else {
    shadowText(c, 'click hotspots · combine tools · H hints · J journal · Tab + Enter', 314, 592, 14.5, '#dbe6ff', 'center', SANS, 400);
  }
  // Miso poses by the chained door, clear of title panel + power panel
  drawCat(c, 802, 576, 68, ui.t, 'idle');
  shadowText(c, 'Miso ♥', 858, 586, 15, '#ffe9b0', 'left', SERIF, 400);
}

function panel(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(6,9,22,.62)'; c.fillRect(0, 52, W, 570);
  c.fillStyle = grad(c, x, y, x, y + h, [[0, '#2c3a5c'], [1, '#1c2745']]);
  rr(c, x, y, w, h, 20); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 3.5; c.stroke();
  if (title) text(c, title, x + w / 2, y + 36, 27, '#ffe9b0', 'center', SERIF);
  text(c, '✕ Esc', x + w - 44, y + 34, 16, '#8b93ad');
}

function drawKeypad(c, s, ui) {
  panel(c, 300, 84, 680, 520, '🔒 LOCK 2 · KEYPAD SAFE');
  // safe body left
  c.fillStyle = grad(c, 340, 140, 700, 580, [[0, '#4a5268'], [1, '#2c3247']]);
  rr(c, 340, 140, 360, 440, 20); c.fill();
  c.strokeStyle = '#141a2c'; c.lineWidth = 5; c.stroke();
  const shake = ui.shake > 0 ? Math.sin(ui.t * 60) * 5 * ui.shake : 0;
  c.save(); c.translate(shake, 0);
  c.fillStyle = '#0e2a1e'; rr(c, 392, 176, 256, 76, 12); c.fill();
  c.strokeStyle = '#7ee2a0'; c.lineWidth = 2.5; c.stroke();
  const entry = ui.codeEntry || '';
  text(c, entry ? entry.split('').join(' ') + ' _'.repeat(4 - entry.length) : '_ _ _ _',
    520, 215, 44, '#7ee2a0', 'center', '"Courier New", monospace');
  wrapText(c, s.message || (s.codeAttempts ? `attempts: ${s.codeAttempts} — the room knows the code` : 'four digits, hidden in plain sight'),
    520, 266, 330, 15.5, '#ffe9b0');
  // dawn-pressure consequence, spelled out where the mistake happens
  c.fillStyle = s.pressure > 0 ? 'rgba(122,31,31,.92)' : 'rgba(29,92,56,.85)';
  rr(c, 380, 294, 280, 24, 12); c.fill();
  text(c, s.pressure > 0
    ? `🌅 DAWN PRESSURE ${s.pressure}/${PRESSURE_MAX} — wrong codes hurry sunrise`
    : '🌅 dawn pressure calm — wrong codes will hurry sunrise',
    520, 306, 13, '#fff3d6');
  for (const b of keypadButtons()) {
    const hot = ui.hover === 'key:' + b.key;
    c.fillStyle = hot ? '#ffe9b0' : '#d7dcea'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = '#8b93ad'; c.lineWidth = 2; c.stroke();
    text(c, b.key, b.x + b.w / 2, b.y + b.h / 2 + 1, 30, '#232a42');
  }
  c.restore();
  // clue close-up right: chart order (top) over spine digits (bottom),
  // the two halves of the code at reading size, then the journal tail.
  c.fillStyle = '#f3e2b8'; rr(c, 724, 140, 232, 440, 12); c.fill();
  text(c, '🔎 CLUE CLOSE-UP', 840, 168, 20, '#5c3d22', 'center', SERIF);
  text(c, 'chart order →', 840, 194, 13.5, '#8a6a3e', 'center', SANS, 400);
  CODE_ORDER.forEach((id, i) => {
    const gx = 762 + i * 52;
    drawGlyph(c, id, gx, 232, 44, '#7a4a1e');
    if (s.uvOnChart) {
      circ(c, gx + 18, 208, 12); c.fillStyle = '#9b5de5'; c.fill();
      text(c, String(i + 1), gx + 18, 209, 14, '#fff');
    }
    if (i < 3) text(c, '→', gx + 26, 232, 17, '#a8763e');
    // the numbered spine under each watcher, digit big and plain
    const g = GLYPHS.find((v) => v.id === id);
    c.fillStyle = ['#2e7d8c', '#b03a5b', '#7a5ba8', '#3a6ea8'][i];
    rr(c, gx - 20, 262, 40, 62, 5); c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 2; c.stroke();
    drawGlyph(c, id, gx, 282, 28, '#ffe9b0');
    text(c, s.clues.includes('books') ? String(g.digit) : '?', gx, 308, 24, '#fff3d6', 'center', SERIF);
  });
  text(c, 'spine digits ↑', 840, 340, 13.5, '#8a6a3e', 'center', SANS, 400);
  const lines = s.journal.length ? s.journal.slice(-4) : ['No clues yet —', 'examine the chart', 'and the books.'];
  lines.forEach((ln, i) => {
    wrapText(c, '• ' + ln, 840, 372 + i * 52, 204, 14.5, '#4a3423');
  });
}
function wrapText(c, str, x, y, maxW, size, color) {
  c.font = `400 ${size}px ${SANS}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) { c.fillText(line, x, yy); yy += size + 5; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) c.fillText(line, x, yy);
}

function drawOrreryClose(c, s, ui) {
  panel(c, 240, 76, 800, 536, '✦ THE ORRERY — ALIGN THE RINGS ✦');
  const cx = 520, cy = 356, radii = [168, 122, 76];
  radii.forEach((r, i) => {
    c.strokeStyle = ['#d9a441', '#b8c4d8', '#e8b54a'][i]; c.lineWidth = 13;
    circ(c, cx, cy, r); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k - s.rings[i]) * Math.PI / 4;
      const gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
      const atTop = k === s.rings[i], correct = atTop && s.rings[i] === RING_TARGET[i];
      circ(c, gx, gy, 25);
      c.fillStyle = correct ? '#7ee2a0' : atTop ? '#ffe9b0' : '#24365e'; c.fill();
      c.strokeStyle = '#f2c96b'; c.lineWidth = 2.5; c.stroke();
      text(c, RING_GLYPHS[k], gx, gy + 1, 30, atTop ? '#3d2c12' : '#ffe9b0');
    }
  });
  c.fillStyle = '#ff5d5d';
  c.beginPath(); c.moveTo(cx - 16, cy - 216); c.lineTo(cx + 16, cy - 216); c.lineTo(cx, cy - 190); c.closePath(); c.fill();
  text(c, 'marker', cx, cy - 232, 15, '#ff9d9d');
  const g = c.createRadialGradient(cx, cy, 4, cx, cy, 54);
  g.addColorStop(0, '#fff3c4'); g.addColorStop(1, 'rgba(255,180,60,.1)');
  c.fillStyle = g; circ(c, cx, cy, 54); c.fill();
  c.fillStyle = '#ffb84d'; circ(c, cx, cy, 27); c.fill();
  if (s.prismFitted) drawItem(c, 'prism', cx, 128, 74);
  // side info
  const ix = 806;
  text(c, s.assemblyFitted ? '✓ assembly fitted' : '✗ assembly missing', ix, 186, 20, s.assemblyFitted ? '#7ee2a0' : '#ff9d9d');
  text(c, s.power.orrery ? '⚡ power: ORRERY ON' : '⚡ power: reroute needed', ix, 222, 19, s.power.orrery ? '#7ee2a0' : '#ffd166');
  const aligned = s.rings.filter((v, i) => v === RING_TARGET[i]).length;
  text(c, `${aligned} / 3 aligned`, ix, 282, 30, '#ffe9b0', 'center', SERIF);
  wrapText(c, 'The chart\'s moon-path marks each ring\'s glyph. Click a ring to turn it; right-click or ←/→ turns back. Tab picks a ring.', ix, 348, 210, 16.5, '#c8d4f0');
  RING_TARGET.forEach((v, i) => {
    text(c, `ring ${i + 1} → ${RING_GLYPHS[v]}`, ix, 452 + i * 36, 20, s.rings[i] === v ? '#7ee2a0' : '#ffe9b0');
  });
  if (s.beamOn) text(c, '✦ BEAM LIT! ✦', ix, 578, 24, '#7ee2a0', 'center', SERIF);
}

function drawChartClose(c, s, ui) {
  const uv = ui.uvMode;
  panel(c, 250, 76, 780, 536, uv ? '🔦 UV LIGHT — HIDDEN INK!' : '✦ THE FOUR WATCHERS ✦');
  c.fillStyle = uv ? '#1a1033' : grad(c, 290, 130, 990, 570, [[0, '#f3e2b8'], [1, '#e3c98f']]);
  rr(c, 290, 130, 700, 440, 14); c.fill();
  CODE_ORDER.forEach((id, i) => {
    const x = 392 + i * 166, y = 300;
    c.strokeStyle = uv ? 'rgba(180,120,255,.7)' : 'rgba(92,61,34,.55)'; c.lineWidth = 2.4;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + i * 2, sx = x + Math.cos(a) * 58, sy = y + Math.sin(a) * 48;
      k ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
    }
    c.closePath(); c.stroke();
    drawGlyph(c, id, x, y, 104, uv ? '#d8b4fe' : '#7a4a1e');
    text(c, GLYPHS.find((g) => g.id === id).name.toUpperCase(), x, 400, 26, uv ? '#e9d5ff' : '#5c3d22', 'center', SERIF);
    if (uv || s.uvOnChart) {
      circ(c, x, 196, 27); c.fillStyle = '#9b5de5'; c.fill();
      c.strokeStyle = '#e0c3fc'; c.lineWidth = 3; c.stroke();
      text(c, String(i + 1), x, 197, 30, '#fff');
    }
    if (i < 3) text(c, '→', x + 83, y, 36, uv ? '#c084fc' : '#a8763e');
  });
  text(c, uv ? 'The hidden ink numbers the order: Owl → Fox → Lyre → Whale'
    : 'Four constellations in a row. The numbered books remember their digits.',
    640, 478, 21, uv ? '#e9d5ff' : '#5c3d22', 'center', SERIF, 400);
  text(c, 'MOON-PATH (orrery rings):', 640, 522, 16, uv ? '#c084fc' : '#8a6a3e');
  RING_TARGET.forEach((v, i) => text(c, RING_GLYPHS[v], 592 + i * 48, 552, 30, uv ? '#e9d5ff' : '#7a4a1e'));
}

function drawBooksClose(c, s) {
  panel(c, 250, 76, 780, 536, '📚 CLUE CLOSE-UP — THE NUMBERED SPINES');
  c.fillStyle = '#5c3d22'; rr(c, 300, 140, 680, 400, 12); c.fill();
  const order = ['fox', 'owl', 'whale', 'lyre']; // shelf order, as painted in the room
  const cols = ['#b03a5b', '#2e7d8c', '#3a6ea8', '#7a5ba8'];
  order.forEach((id, i) => {
    const g = GLYPHS.find((v) => v.id === id);
    const x = 356 + i * 162;
    c.fillStyle = cols[i]; rr(c, x - 62, 176, 124, 300, 10); c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,240,200,.85)';
    c.fillRect(x - 62, 196, 124, 7); c.fillRect(x - 62, 440, 124, 7);
    drawGlyph(c, id, x, 272, 104, '#ffe9b0');
    text(c, g.name.toUpperCase(), x, 352, 25, '#fff3d6', 'center', SERIF);
    circ(c, x, 414, 34); c.fillStyle = '#f3e2b8'; c.fill();
    c.strokeStyle = '#a8763e'; c.lineWidth = 3; c.stroke();
    text(c, String(g.digit), x, 416, 44, '#5c3d22', 'center', SERIF);
  });
  c.fillStyle = '#7a5230'; c.fillRect(300, 476, 680, 16);
  text(c, 'Each watcher keeps its digit. The star chart keeps their order — together, a code.',
    640, 528, 20, '#ffe9b0', 'center', SERIF, 400);
  text(c, `📓 clue logged · ${s.clues.length}/${CLUE_TOTAL} clues found`, 640, 562, 16, '#aebadd');
}

function drawEJournalClose(c, s) {
  panel(c, 250, 76, 780, 536, "📓 CLUE CLOSE-UP — E.'S JOURNAL");
  c.fillStyle = '#6e1f3d'; rr(c, 306, 136, 668, 412, 14); c.fill();
  c.fillStyle = '#f3e2b8';
  c.beginPath(); c.moveTo(640, 156); c.quadraticCurveTo(500, 132, 330, 150);
  c.lineTo(330, 520); c.quadraticCurveTo(500, 500, 640, 524); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(640, 156); c.quadraticCurveTo(780, 132, 950, 150);
  c.lineTo(950, 520); c.quadraticCurveTo(780, 500, 640, 524); c.closePath(); c.fill();
  c.strokeStyle = '#a8763e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(640, 156); c.lineTo(640, 524); c.stroke();
  // left page: the lock sketches
  text(c, 'THE THREE CHAINS', 485, 196, 22, '#5c3d22', 'center', SERIF);
  ['🔒 LOCK 1 · brass cabinet — vent key', '🔒 LOCK 2 · keypad safe — chart + spines',
   '🔒 LOCK 3 · clock dial — moonbeam key', '🔧 crank + prism marry: combine them',
   '⚡ the feed carries two loads — reroute!']
    .forEach((ln, i) => text(c, ln, 485, 240 + i * 36, 18, '#4a3423', 'center', SERIF, 400));
  CODE_ORDER.forEach((id, i) => drawGlyph(c, id, 402 + i * 56, 420, 44, '#7a4a1e'));
  text(c, 'Owl → Fox → Lyre → Whale', 485, 468, 18, '#5c3d22', 'center', SERIF, 400);
  // right page: the dawn-pressure warning, in E.'s hand
  text(c, 'BEFORE DAWN', 795, 196, 22, '#5c3d22', 'center', SERIF);
  ['Wrong codes hurry the sunrise.', 'The lamps dim; Miso worries.', '',
   'Breathe by the candle.', 'Rest in the lantern light.', 'Professor Fern understands.', '',
   'A fresh clue steadies everything.']
    .forEach((ln, i) => text(c, ln, 795, 240 + i * 36, 19.5, i === 0 ? '#b03a5b' : '#4a3423', 'center', SERIF, 400));
  text(c, `🌅 dawn pressure now ${s.pressure}/${PRESSURE_MAX} · 📓 ${s.clues.length}/${CLUE_TOTAL} clues`,
    640, 578, 17, '#ffe9b0');
}

function drawTelescopeClose(c, s, ui) {
  const focused = s.telescopeFocus >= 2;
  panel(c, 250, 76, 780, 536, focused ? '🔭 TELESCOPE — PIN-SHARP' : '🔭 TELESCOPE — TURN THE FOCUS RING');
  // eyepiece circle
  c.save();
  circ(c, 560, 344, 196); c.clip();
  c.fillStyle = grad(c, 364, 148, 756, 540, [[0, '#0a1230'], [1, '#27407e']]);
  c.fillRect(364, 148, 392, 392);
  for (const st of STARS) {
    if (st.x < 364 || st.x > 756 || st.y < 148 || st.y > 540) continue;
    c.fillStyle = `rgba(255,244,200,${focused ? .9 : .4})`;
    circ(c, st.x, st.y + 120, focused ? st.r : st.r * 2.6); c.fill();
  }
  const glow = c.createRadialGradient(500, 300, 10, 500, 300, 190);
  glow.addColorStop(0, 'rgba(220,235,255,.6)'); glow.addColorStop(1, 'rgba(220,235,255,0)');
  c.fillStyle = glow; circ(c, 500, 300, 190); c.fill();
  c.fillStyle = '#f4ecd2'; circ(c, 500, 300, focused ? 92 : 104); c.fill();
  if (focused) {
    c.fillStyle = '#ddd2ae';
    for (const [dx, dy, r] of [[-30, -18, 19], [34, 26, 15], [12, -44, 11], [-8, 44, 13], [48, -8, 8]]) {
      circ(c, 500 + dx, 300 + dy, r); c.fill();
    }
    CODE_ORDER.forEach((id, i) => {
      drawGlyph(c, id, 430 + i * 88, 486, 46, '#ffe9b0');
      if (i < 3) text(c, '→', 474 + i * 88, 486, 20, '#ffe9b0');
    });
  } else {
    c.fillStyle = 'rgba(244,236,210,.55)'; circ(c, 530, 320, 88); c.fill();
  }
  c.restore();
  circ(c, 560, 344, 196); c.strokeStyle = '#d9a441'; c.lineWidth = 14; c.stroke();
  circ(c, 560, 344, 208); c.strokeStyle = '#6e4520'; c.lineWidth = 5; c.stroke();
  // focus ring control right
  const fx = 868;
  text(c, 'FOCUS', fx, 220, 20, '#ffe9b0', 'center', SERIF);
  for (let i = 0; i < 3; i++) {
    circ(c, fx - 44 + i * 44, 262, 15);
    c.fillStyle = i <= s.telescopeFocus ? '#7ee2a0' : 'rgba(139,147,173,.4)'; c.fill();
    c.strokeStyle = '#ffe9b0'; c.lineWidth = 2; c.stroke();
  }
  wrapText(c, focused
    ? 'The four Watchers hold chart order over the dome: Owl → Fox → Lyre → Whale.'
    : 'Click anywhere (or press Enter) to turn the focus ring. Two turns to pin-sharp.',
    fx, 340, 190, 17, '#dbe6ff');
  if (focused) text(c, `📓 clue logged · ${s.clues.length}/${CLUE_TOTAL}`, fx, 452, 16, '#7ee2a0');
}

function drawPowerClose(c, s, ui) {
  panel(c, 180, 76, 920, 536, '⚡ POWER REROUTE  ·  🔧 COMBINE');
  // --- left: reroute breakers ---
  text(c, 'DOME FEED — TWO LOADS ONLY', 464, 156, 21, '#ffe9b0', 'center', SERIF);
  const used = powerUsed(s);
  c.fillStyle = used >= POWER_CAP ? 'rgba(122,31,31,.92)' : 'rgba(29,92,56,.9)';
  rr(c, 268, 176, 392, 40, 20); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.5; c.stroke();
  text(c, `⚡ LOAD ${used}/${POWER_CAP}` + (used >= POWER_CAP ? ' — FULL! switch one OFF first' : ' — one load free!'),
    464, 197, 18, '#fff3d6');
  POWER_SWITCHES.forEach((sw, i) => {
    const load = POWER_LOADS[i], on = s.power[load.id];
    const hot = ui.hover === 'power:' + load.id;
    c.fillStyle = on ? 'rgba(29,92,56,.92)' : 'rgba(36,54,94,.85)';
    rr(c, sw.x, sw.y, sw.w, sw.h, 18); c.fill();
    c.strokeStyle = hot ? '#ffe9b0' : on ? '#7ee2a0' : '#5a74a8';
    c.lineWidth = hot ? 4 : 3; c.stroke();
    text(c, `${load.icon} ${load.name}`, sw.x + 26, sw.y + 34, 27, on ? '#d8ffe4' : '#aebadd', 'left', SERIF);
    text(c, load.id === 'orrery' ? 'rings need this' : load.id === 'lamps' ? 'room light' : 'focus needs this',
      sw.x + 26, sw.y + 64, 15, '#aebadd', 'left', SANS, 400);
    // big toggle lever
    const tx = sw.x + sw.w - 128, ty = sw.y + 18;
    c.fillStyle = 'rgba(10,14,30,.9)'; rr(c, tx, ty, 104, 52, 26); c.fill();
    c.strokeStyle = on ? '#7ee2a0' : '#ff9d9d'; c.lineWidth = 3; c.stroke();
    circ(c, on ? tx + 78 : tx + 26, ty + 26, 21);
    c.fillStyle = on ? '#7ee2a0' : '#ff5d5d'; c.fill();
    text(c, on ? 'ON' : 'OFF', on ? tx + 34 : tx + 72, ty + 27, 19, on ? '#7ee2a0' : '#ff9d9d');
  });
  text(c, 'click a breaker (keys T · L · O) — 3rd load trips it ↑',
    464, 578, 15, '#ffd9a0');
  // divider
  c.strokeStyle = 'rgba(242,201,107,.45)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(692, 140); c.lineTo(692, 584); c.stroke();
  // --- right: combine bench ---
  text(c, 'COMBINE TOOLS', 892, 156, 21, '#ffe9b0', 'center', SERIF);
  text(c, 'select one tool, click another — or press:', 892, 186, 15.5, '#aebadd', 'center', SANS, 400);
  const haveCrank = s.inventory.includes('crank'), havePrism = s.inventory.includes('prism');
  const done = s.combined;
  for (const [id, x, have] of [['crank', 782, haveCrank || done], ['prism', 1002, havePrism || done]]) {
    circ(c, x, 258, 54); c.fillStyle = have ? 'rgba(36,54,94,.95)' : 'rgba(36,54,94,.4)'; c.fill();
    c.strokeStyle = have ? '#ffd166' : '#5a74a8'; c.lineWidth = 3; c.stroke();
    c.save(); if (!have) c.globalAlpha = .35;
    drawItem(c, id, x, 252, 88); c.restore();
    text(c, ITEMS[id].name, x, 330, 16, have ? '#ffe9b0' : '#8b93ad');
  }
  text(c, '+', 892, 260, 44, '#ffd166', 'center', SERIF);
  text(c, '=', 892, 400, 40, '#ffd166', 'center', SERIF);
  // assembly result left of the equals, name right — big and readable
  circ(c, 782, 400, 50); c.fillStyle = done ? 'rgba(29,92,56,.92)' : 'rgba(36,54,94,.6)'; c.fill();
  c.strokeStyle = done ? '#7ee2a0' : '#5a74a8'; c.lineWidth = 3; c.stroke();
  c.save(); if (!done) c.globalAlpha = .55;
  drawItem(c, 'assembly', 782, 398, 84); c.restore();
  text(c, done ? 'ASSEMBLY ✓' : 'ASSEMBLY', 1002, 392, 22, done ? '#7ee2a0' : '#ffe9b0', 'center', SERIF);
  text(c, done ? 'fit it on the orrery!' : 'crank + prism, married', 1002, 420, 15, '#aebadd', 'center', SANS, 400);
  const b = COMBINE_BUTTON, canCombine = haveCrank && havePrism && !done;
  const hotB = ui.hover === 'combine';
  c.fillStyle = canCombine ? (hotB ? '#e8a33d' : '#c97e24') : 'rgba(36,54,94,.7)';
  rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
  c.strokeStyle = canCombine ? '#ffe9b0' : '#5a74a8'; c.lineWidth = 3; c.stroke();
  text(c, done ? '✓ COMBINED — ASSEMBLY READY' : canCombine ? '🔧 COMBINE CRANK + PRISM' : '🔧 COMBINE (need crank + prism)',
    b.x + b.w / 2, b.y + b.h / 2 + 1, 19, canCombine || done ? '#fff8e6' : '#8b93ad');
  wrapText(c, s.message || 'Wrong pairings raise dawn pressure — both tools stay in hand.',
    892, 548, 356, 15.5, '#ffd9a0');
}

function drawPlaqueClose(c, s) {
  panel(c, 250, 76, 780, 536, '🔒 CLUE CLOSE-UP — THE CHAIN PLAQUE 🔒');
  c.fillStyle = grad(c, 300, 140, 980, 500, [[0, '#a8763e'], [1, '#7a4a1e']]);
  rr(c, 300, 140, 680, 360, 18); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 4; c.stroke();
  text(c, 'THREE CHAINS, THREE LOCKS', 640, 188, 34, '#fff3d6', 'center', SERIF);
  drawChainDiagram(c, s, 352, 224, 168, 62, 24);
  const rows = [
    'LOCK 1 · brass cabinet — the vent hides its key',
    'LOCK 2 · keypad safe — chart order, spine digits',
    'LOCK 3 · clock dial — a key forged from moonbeam',
    '',
    '“Crank + prism marry. The feed carries two loads.”',
    '— E., keeper before you',
  ];
  rows.forEach((ln, i) => text(c, ln, 640, 340 + i * 34, 20, i === 4 ? '#ffe9b0' : '#fff3d6', 'center', SERIF, i === 4 ? 700 : 400));
  text(c, `🔒 chains fallen: ${locksOpen(s)}/3 · 📓 ${s.clues.length}/${CLUE_TOTAL} clues`, 640, 556, 18, '#ffe9b0');
}

function drawJournal(c, s) {
  panel(c, 210, 76, 860, 536, `📓 JOURNAL — ${s.clues.length}/${CLUE_TOTAL} CLUES · 🏆 ${s.achievements.length}/${ACHIEVEMENTS.length} · 🎬 ${s.seenEndings.length}/${ENDINGS.length} ENDINGS`);
  // left: clues
  c.fillStyle = '#f3e2b8'; rr(c, 240, 132, 430, 408, 12); c.fill();
  text(c, '🎯 ' + objective(s), 455, 160, 16.5, '#5c3d22');
  if (!s.journal.length) text(c, 'Nothing yet. Click things; Miso judges.', 455, 300, 18, '#8a6a3e', 'center', SERIF, 400);
  s.journal.slice(-11).forEach((ln, i) => {
    wrapText(c, `${i + 1}. ${ln}`, 455, 196 + i * 33, 398, 15.5, '#4a3423');
  });
  // right: achievements + endings + best time
  const rx = 700, rw = 340;
  text(c, '🏆 ACHIEVEMENTS', rx + rw / 2, 152, 19, '#ffe9b0', 'center', SERIF);
  ACHIEVEMENTS.forEach((a, i) => {
    const got = s.achievements.includes(a.id);
    const y = 180 + i * 29;
    c.fillStyle = got ? 'rgba(29,92,56,.85)' : 'rgba(36,54,94,.55)';
    rr(c, rx, y - 13, rw, 26, 8); c.fill();
    text(c, `${got ? a.icon : '🔒'} ${a.name}`, rx + 14, y + 1, 15, got ? '#d8ffe4' : '#8b93ad', 'left');
    text(c, got ? '✓' : '', rx + rw - 16, y + 1, 16, '#7ee2a0', 'right');
  });
  text(c, '🎬 ENDINGS', rx + rw / 2, 486, 18, '#ffe9b0', 'center', SERIF);
  ENDINGS.forEach((e, i) => {
    const seen = s.seenEndings.includes(e.id);
    const x = rx + i * 116;
    c.fillStyle = seen ? 'rgba(122,74,30,.92)' : 'rgba(36,54,94,.55)';
    rr(c, x, 502, 108, 38, 10); c.fill();
    text(c, `${seen ? e.icon : '？'} ${seen ? e.name.split(' ')[0] : '???'}`, x + 54, 522, 14.5, seen ? '#fff3d6' : '#8b93ad');
  });
  drawChainDiagram(c, s, 296, 550, 118, 42, 16);
  text(c, s.bestSec ? `⏱ BEST ESCAPE ${fmtTime(s.bestSec)}` : '⏱ BEST ESCAPE —:—',
    870, 578, 18, '#ffd166', 'center', SERIF);
}

function drawDialClose(c, s, ui) {
  panel(c, 340, 76, 600, 536, '🔒 LOCK 3 · THE CLOCK-DOOR DIAL');
  const cx = 640, cy = 330;
  circ(c, cx, cy, 168); c.fillStyle = '#f3e2b8'; c.fill();
  c.lineWidth = 16; c.strokeStyle = '#d9a441'; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 - Math.PI / 2;
    text(c, RING_GLYPHS[i % 8], cx + Math.cos(a) * 132, cy + Math.sin(a) * 132, 34, '#7a4a1e');
  }
  const rot = ui.dialRot || 0;
  c.save(); c.translate(cx, cy); c.rotate(rot);
  c.strokeStyle = '#3d2410'; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -104); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(72, 40); c.stroke();
  c.restore();
  circ(c, cx, cy, 20); c.fillStyle = '#b03a5b'; c.fill();
  drawItem(c, 'moonKey', cx + 120, cy + 118, 84);
  text(c, 'The Moon Key is in. Turn the dial to dawn!', cx, 540, 21, '#ffe9b0', 'center', SERIF, 400);
  const hot = ui.hover === 'turn';
  c.fillStyle = hot ? '#e8a33d' : '#c97e24'; rr(c, 500, 562, 280, 40, 14); c.fill();
  c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.stroke();
  text(c, '⟳ TURN THE DIAL', cx, 583, 20, '#fff8e6');
}

function drawHow(c) {
  panel(c, 300, 84, 680, 520, 'HOW TO PLAY');
  const rows = [
    ['🖱 Click', `examine ${HOTSPOTS.length} hotspots; chart/books/plaque open close-ups`],
    ['🎒 Item + click', `select one of ${ITEM_ORDER.length} tools (keys 1–7), then click its target`],
    ['🔧 Combine', 'select a tool, click another tool: crank + prism = assembly'],
    ['⚡ Power reroute', 'panel by the door: feed carries 2 of telescope/lamps/orrery'],
    ['🔢 Keypad', 'click digits or type them; C clears'],
    ['🌅 Dawn pressure', 'mistakes dim the room — candle, lantern, fern, fresh clue calms'],
    ['✦ Orrery', 'fit the assembly, power it, click rings to align glyphs'],
    ['🐱 H / click Miso', 'tiered hints — she always knows (but Silent Partner…?)'],
    ['📓 J', `${CLUE_TOTAL} clues, ${ACHIEVEMENTS.length} achievements, ${ENDINGS.length} endings, best time`],
    ['⌨ Tab + Enter', 'cycle hotspots and interact, fully keyboard-playable'],
    ['Esc · R · M', 'close view · restart · mute — progress autosaves'],
  ];
  rows.forEach(([a, b], i) => {
    text(c, a, 348, 158 + i * 38, 17, '#ffe9b0', 'left');
    text(c, b, 548, 158 + i * 38, 15.5, '#dbe6ff', 'left', SANS, 400);
  });
  text(c, 'No fail state: wrong tries raise dawn pressure and cost grade, never progress.', 640, 578, 17.5, '#bfe3ff', 'center', SERIF, 400);
}

function drawWin(c, s, ui) {
  const g = grade(s);
  const ending = endingById(s.ending);
  c.fillStyle = 'rgba(60,30,20,.28)'; c.fillRect(0, 52, W, 570);
  shadowText(c, `${ending.icon} ${ending.name} ENDING — YOU ESCAPED! ${ending.icon}`, 640, 104, 42, '#fff3d6');
  shadowText(c, ending.desc + ' Miso strolls out first, obviously.', 640, 144, 19.5, '#ffe9b0', 'center', SERIF, 400);
  // grade + stats card (left)
  c.fillStyle = 'rgba(16,24,48,.93)'; rr(c, 296, 176, 340, 356, 22); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 4; c.stroke();
  circ(c, 466, 252, 50); c.fillStyle = g.letter === 'S' ? '#ffd166' : '#e8b54a'; c.fill();
  c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.stroke();
  text(c, g.letter, 466, 254, 56, '#5c3d22', 'center', SERIF);
  text(c, `GRADE ${g.letter} · ${g.score} pts`, 466, 326, 23, '#ffe9b0', 'center', SERIF);
  const rows = [
    ['⏱ Escape time', fmtTime(s.elapsedSec)],
    ['⏱ Best escape', s.bestSec ? fmtTime(s.bestSec) + (s.isNewBest ? ' ★ NEW!' : '') : '—'],
    ['👣 Steps', String(s.steps)],
    ['🐱 Hints used', String(s.hintsUsed)],
    ['🔢 Wrong codes', String(s.codeAttempts)],
    ['🌅 Pressure peak', `${s.pressurePeak}/${PRESSURE_MAX}`],
    ['📓 Clues found', `${s.clues.length}/${CLUE_TOTAL}`],
  ];
  rows.forEach(([a, b], i) => {
    text(c, a, 330, 362 + i * 24, 16, '#c8d4f0', 'left', SANS, 400);
    text(c, b, 602, 362 + i * 24, 16, a.includes('Best') && s.isNewBest ? '#ffd166' : '#fff3d6', 'right');
  });
  // achievements + endings card (right)
  c.fillStyle = 'rgba(16,24,48,.93)'; rr(c, 656, 176, 368, 356, 22); c.fill();
  c.strokeStyle = '#f2c96b'; c.lineWidth = 4; c.stroke();
  text(c, `🏆 ACHIEVEMENTS ${s.achievements.length}/${ACHIEVEMENTS.length}`, 840, 206, 20, '#ffe9b0', 'center', SERIF);
  ACHIEVEMENTS.forEach((a, i) => {
    const got = s.achievements.includes(a.id);
    const x = 676 + (i % 2) * 178, y = 224 + Math.floor(i / 2) * 47;
    c.fillStyle = got ? 'rgba(29,92,56,.9)' : 'rgba(36,54,94,.5)';
    rr(c, x, y, 168, 42, 12); c.fill();
    if (got) { c.strokeStyle = '#7ee2a0'; c.lineWidth = 2; c.stroke(); }
    text(c, got ? a.icon : '🔒', x + 24, y + 22, 20, '#fff');
    text(c, a.name, x + 46, y + 22, a.name.length > 13 ? 13 : 14.5, got ? '#d8ffe4' : '#8b93ad', 'left');
  });
  text(c, `🎬 ENDINGS SEEN ${s.seenEndings.length}/${ENDINGS.length}`, 840, 472, 17, '#ffe9b0', 'center', SERIF);
  ENDINGS.forEach((e, i) => {
    const seen = s.seenEndings.includes(e.id);
    const x = 676 + i * 118;
    c.fillStyle = seen ? 'rgba(122,74,30,.95)' : 'rgba(36,54,94,.5)';
    rr(c, x, 486, 110, 30, 10); c.fill();
    text(c, seen ? `${e.icon} ${e.name.split(' ')[0]}` : '？ ???', x + 55, 502, 14, seen ? '#fff3d6' : '#8b93ad');
  });
  const hot = ui.hover === 'again';
  c.fillStyle = hot ? '#e8a33d' : '#c97e24'; rr(c, 492, 544, 296, 54, 16); c.fill();
  c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.stroke();
  text(c, '↻ PLAY AGAIN (R)', 640, 572, 21, '#fff8e6');
  drawCat(c, 1108, 512, 84, ui.t, 'happy');
}

function drawToast(c, s, ui) {
  if (!ui.toast || ui.t > ui.toast.until) return;
  const a = ACHIEVEMENTS.find((v) => v.id === ui.toast.id);
  if (!a) return;
  const w = 470, x = 14, y = 62; // top-left: never covers a panel title
  c.fillStyle = 'rgba(20,46,32,.95)'; rr(c, x, y, w, 54, 16); c.fill();
  c.strokeStyle = '#7ee2a0'; c.lineWidth = 3; c.stroke();
  text(c, `🏆 ACHIEVEMENT UNLOCKED — ${a.icon} ${a.name}`, x + w / 2, y + 20, 19, '#d8ffe4');
  text(c, `${a.desc} · ${s.achievements.length}/${ACHIEVEMENTS.length} collected`, x + w / 2, y + 42, 14.5, '#aebadd', 'center', SANS, 400);
}

export function draw(c, s, ui) {
  c.clearRect(0, 0, W, H);
  drawRoom(c, s, ui);
  // hotspot hover / keyboard focus highlight
  if (ui.view === 'room') {
    const hs = HOTSPOTS.find((h) => h.id === (ui.hover || ui.focusId));
    if (hs) {
      c.strokeStyle = 'rgba(255,209,102,.95)'; c.lineWidth = 3.5;
      c.setLineDash([10, 7]); rr(c, hs.x, hs.y, hs.w, hs.h, 14); c.stroke(); c.setLineDash([]);
      c.font = `700 17px ${SANS}`;
      const w = c.measureText(hs.label).width + 28;
      const lx = Math.max(8, Math.min(W - w - 8, hs.x + hs.w / 2 - w / 2));
      const ly = hs.y > 120 ? hs.y - 40 : hs.y + hs.h + 8;
      c.fillStyle = 'rgba(10,14,30,.92)'; rr(c, lx, ly, w, 32, 16); c.fill();
      c.strokeStyle = '#f2c96b'; c.lineWidth = 2; c.stroke();
      text(c, (s.selected ? `use ${ITEMS[s.selected].name} on ` : '') + hs.label, lx + w / 2, ly + 17, 17, '#ffe9b0');
    }
  }
  if (ui.view === 'cover') drawCover(c, s, ui);
  else if (ui.view === 'keypad') drawKeypad(c, s, ui);
  else if (ui.view === 'power') drawPowerClose(c, s, ui);
  else if (ui.view === 'orrery') drawOrreryClose(c, s, ui);
  else if (ui.view === 'closeup' && s.closeup === 'plaque') drawPlaqueClose(c, s);
  else if (ui.view === 'closeup' && s.closeup === 'books') drawBooksClose(c, s);
  else if (ui.view === 'closeup' && s.closeup === 'ejournal') drawEJournalClose(c, s);
  else if (ui.view === 'closeup' && s.closeup === 'telescope') drawTelescopeClose(c, s, ui);
  else if (ui.view === 'closeup') drawChartClose(c, s, ui);
  else if (ui.view === 'journal') drawJournal(c, s);
  else if (ui.view === 'dial') drawDialClose(c, s, ui);
  else if (ui.view === 'how') drawHow(c);
  else if (ui.view === 'win') drawWin(c, s, ui);
  drawToast(c, s, ui);
  drawSpeech(c, s, ui);
  drawHUD(c, s, ui);
  drawInventory(c, s, ui);
}
