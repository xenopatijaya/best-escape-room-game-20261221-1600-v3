// Headless playtest: serves game/, drives Chrome over CDP through
// cover -> room -> 3 chained locks (combine + power reroute included) ->
// win -> restart -> autosave continue (real clicks + keyboard + the
// window.LUMENLOCK hook), asserts 0 console errors, and renders the four
// dossier screenshots from the game's own ?shot= staging.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) { console.error('playtest: no Chrome found'); process.exit(1); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    const data = await readFile(join(root, 'game', path));
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const debugPort = 19347;
const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${debugPort}`, '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws, msgId = 0;
const pending = new Map();
const consoleErrors = [];
for (let i = 0; i < 80 && !ws; i++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    if (page) {
      ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    }
  } catch { await sleep(150); }
}
if (!ws) { console.error('playtest: cannot connect to Chrome'); process.exit(1); }
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  }
  if (m.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(m.params.exceptionDetails?.exception?.description || 'exception');
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    consoleErrors.push(m.params.entry.text);
  }
};
const send = (method, params = {}) => new Promise((res) => {
  const id = ++msgId; pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expr) {
  const m = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400));
  return m.result?.result?.value;
}
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(90);
}
async function key(k, code) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: code || k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || k });
  await sleep(70);
}

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

const checks = [];
const check = (name, cond) => { checks.push([name, !!cond]); if (!cond) console.error('FAIL:', name); };

// --- full playthrough ---
await send('Page.navigate', { url: `${base}/index.html` });
await sleep(900);
check('cover view', await evaluate('window.LUMENLOCK.view') === 'cover');
await click(222, 528); // START button (v3 cover panel, chained door right)
check('room after start click', await evaluate('window.LUMENLOCK.view') === 'room');
await click(321, 546); // desk drawer
check('screwdriver taken', await evaluate("LUMENLOCK.state.inventory.includes('screwdriver')"));
check('achievement toolTime', await evaluate("LUMENLOCK.state.achievements.includes('toolTime')"));
await click(338, 671); // inventory slot 1 (screwdriver)
await click(228, 131); // vent
check('brass key from vent', await evaluate("LUMENLOCK.state.inventory.includes('brassKey')"));
await click(438, 671); // slot 2 brass key
await click(102, 474); // cabinet padlock
check('LOCK 1 open, first chain fallen', await evaluate('LUMENLOCK.state.cabinetOpen && LUMENLOCK.locksOpen() === 1'));
await click(802, 296); // chain plaque close-up
check('plaque closeup + combine clue', await evaluate('LUMENLOCK.state.closeup === "plaque" && LUMENLOCK.state.clues.includes("combine")'));
await key('Escape');
await click(330, 122); // dome wheel
check('dome wheel clue', await evaluate('LUMENLOCK.state.clues.includes("dome")'));
await click(968, 200); // star chart
check('chart closeup', await evaluate('LUMENLOCK.view === "closeup" && LUMENLOCK.state.closeup === "chart"'));
await key('Escape');
await click(84, 290); // numbered books
check('books closeup + clue', await evaluate('LUMENLOCK.state.closeup === "books" && LUMENLOCK.state.clues.includes("books")'));
check('achievement plainSight', await evaluate("LUMENLOCK.state.achievements.includes('plainSight')"));
await key('Escape');
await click(246, 441); // E.'s journal on the desk
check('ejournal closeup + clue', await evaluate('LUMENLOCK.state.closeup === "ejournal" && LUMENLOCK.state.clues.includes("ejournal")'));
await key('Escape');
await click(322, 372); // telescope
check('telescope closeup', await evaluate('LUMENLOCK.state.closeup === "telescope"'));
await click(560, 344); // focus ring turn 1
await click(560, 344); // focus ring turn 2 -> clue
check('telescope focused + clue', await evaluate('LUMENLOCK.state.telescopeFocus === 2 && LUMENLOCK.state.clues.includes("telescope")'));
await key('Escape');
await click(960, 447); // safe -> keypad
check('keypad closeup', await evaluate('LUMENLOCK.view') === 'keypad');
for (const d of '0000') await key(d, 'Digit' + d); // wrong code first
check('wrong code counted', await evaluate('LUMENLOCK.state.codeAttempts') === 1);
check('dawn pressure rose', await evaluate('LUMENLOCK.state.pressure >= 1'));
await key('Escape');
await click(407, 430); // candle: calm the pressure back down
check('candle calms pressure', await evaluate('LUMENLOCK.state.pressure === 0'));
await click(960, 447); // safe again
// type the real code with on-screen keypad clicks: 8,3,5,1
for (const [x, y] of [[542, 509], [646, 361], [542, 435], [438, 361]]) await click(x, y);
check('LOCK 2 open + prism, second chain fallen', await evaluate("LUMENLOCK.state.safeOpen && LUMENLOCK.state.inventory.includes('prism') && LUMENLOCK.locksOpen() === 2"));
await sleep(800); // auto-return to room
// COMBINE with real slot clicks: wrong pair first (crank + UV torch)
await click(538, 671); // slot 3 crank, select
await click(638, 671); // slot 4 UV torch: wrong combination
check('wrong combine raises pressure, keeps tools', await evaluate("LUMENLOCK.state.pressure >= 1 && LUMENLOCK.state.inventory.includes('crank')"));
await click(407, 430); // candle calms it
await click(538, 671); // crank again
await click(738, 671); // slot 5 prism: the real marriage
check('combine crank + prism = assembly', await evaluate("LUMENLOCK.state.inventory.includes('assembly') && LUMENLOCK.state.achievements.includes('assemblyRequired')"));
await click(838, 671); // slot 6 assembly, select
await click(1172, 306); // fit it on the orrery
check('assembly fitted', await evaluate('LUMENLOCK.state.assemblyFitted'));
// POWER REROUTE with real panel clicks: trip, free a load, throw ORRERY
await click(808, 443); // power panel by the door
check('power reroute closeup', await evaluate('LUMENLOCK.view === "power"'));
await click(464, 504); // ORRERY breaker while feed full: trips
check('breaker trip keeps orrery dark', await evaluate('!LUMENLOCK.state.power.orrery && LUMENLOCK.state.pressure >= 1'));
await click(464, 400); // LAMPS off: free a load
await click(464, 504); // ORRERY on
check('power rerouted to orrery', await evaluate("LUMENLOCK.state.power.orrery && LUMENLOCK.state.achievements.includes('fullPower')"));
await key('Escape');
await click(1172, 306); // orrery closeup
check('orrery closeup', await evaluate('LUMENLOCK.view') === 'orrery');
await evaluate(`(() => { const t=[2,5,7]; for (let i=0;i<3;i++){ let g=0;
  while (LUMENLOCK.state.rings[i]!==t[i] && g++<9) LUMENLOCK.rotateRing(i,1); } })()`);
check('beam lit', await evaluate('LUMENLOCK.state.beamOn'));
await sleep(1100);
await click(906, 264); // moon key in the beam (orrery hotspot region fallback below)
if (!await evaluate("LUMENLOCK.state.inventory.includes('moonKey')")) {
  await evaluate("LUMENLOCK.act('orrery')");
}
check('moon key taken', await evaluate("LUMENLOCK.state.inventory.includes('moonKey')"));
await evaluate("LUMENLOCK.useItem('moonKey','door')");
check('dial closeup', await evaluate('LUMENLOCK.view') === 'dial');
await click(640, 582); // TURN THE DIAL
check('won + LOCK 3 open, all chains fallen', await evaluate('LUMENLOCK.state.won && LUMENLOCK.state.doorOpen && LUMENLOCK.locksOpen() === 3'));
check('grade computed', ['S', 'A', 'B', 'C'].includes(await evaluate('LUMENLOCK.grade().letter')));
check('ending recorded', await evaluate('["perfect","moonrise","dawn"].includes(LUMENLOCK.state.ending)'));
check('best time recorded', await evaluate('LUMENLOCK.state.bestSec > 0'));
check('meta persisted to localStorage', await evaluate('!!localStorage.getItem("lumenlock.meta.v2")'));
check('achievements collected', await evaluate('LUMENLOCK.state.achievements.length >= 4'));
await key('r', 'KeyR'); // restart from win
check('restart resets', await evaluate('!LUMENLOCK.state.won && LUMENLOCK.view === "room"'));
check('restart keeps meta', await evaluate('LUMENLOCK.state.bestSec > 0 && LUMENLOCK.state.achievements.length >= 4'));
await key('h', 'KeyH');
check('hint via keyboard', await evaluate('LUMENLOCK.state.hintsUsed') >= 1);
await key('j', 'KeyJ');
check('journal via keyboard', await evaluate('LUMENLOCK.view') === 'journal');
await key('Escape');
await key('Tab', 'Tab');
await key('Enter', 'Enter'); // interact with focused hotspot, must not crash
// autosave + continue: reload mid-night, cover must offer the place back
check('autosave written', await evaluate('!!localStorage.getItem("lumenlock.save.v3")'));
await send('Page.navigate', { url: `${base}/index.html` });
await sleep(900);
check('continue offered after reload', await evaluate('LUMENLOCK.view === "cover" && LUMENLOCK.hasSave()'));
await click(314, 589); // CONTINUE button
check('continue restores the night', await evaluate('LUMENLOCK.view === "room" && LUMENLOCK.state.hintsUsed >= 1'));

// --- screenshots from ?shot= staging, JPEG under the 256 KiB cap ---
await mkdir(join(root, 'screenshots'), { recursive: true });
const shots = [
  ['1-cover.jpg', 1], ['2-keypad.jpg', 2], ['3-combine-reroute.jpg', 3], ['4-dawn.jpg', 4],
];
for (const [name, n] of shots) {
  await send('Page.navigate', { url: `${base}/index.html?shot=${n}` });
  await sleep(750);
  let data = null;
  for (const quality of [88, 80, 72, 64, 55]) {
    const m = await send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false });
    data = Buffer.from(m.result.data, 'base64');
    if (data.length <= 262144) break;
  }
  await writeFile(join(root, 'screenshots', name), data);
  console.log(`shot ${name}: ${data.length} bytes`);
  check(`shot ${name} <= 262144`, data.length <= 262144);
}

check('0 console errors', consoleErrors.length === 0);
if (consoleErrors.length) console.error('console errors:', consoleErrors);
const passed = checks.filter(([, ok]) => ok).length;
console.log(`playtest: ${passed}/${checks.length} checks passed, console errors: ${consoleErrors.length}`);
proc.kill(); server.close();
process.exit(passed === checks.length ? 0 : 1);
