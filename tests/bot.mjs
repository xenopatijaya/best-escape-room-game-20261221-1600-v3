// Bot solver: plays the full escape through the same state.js API the UI
// uses, with seeded random wrong attempts mixed in (wrong codes, wrong item
// uses, wrong combinations, tripped breakers, ring overshoots, hint asks)
// plus v3 behaviour: exploring the plaque/dome/power hotspots, combining
// crank + prism, rerouting dome power, and calming dawn pressure at the
// candle/lantern/fern after mistakes. Reports solve rate over N runs.
import {
  createState, act, useItem, enterCode, rotateRing, turnDial,
  askHint, grade, SAFE_CODE, RING_TARGET, PRESSURE_MAX,
  combineItems, togglePower, ACHIEVEMENTS,
} from '../game/src/state.js';

const N = 200;
let solved = 0, totalSteps = 0, crashes = 0, totalAchievements = 0, maxPressureSeen = 0;
const grades = {}, endings = {};

for (let run = 0; run < N; run++) {
  let seed = 987654321 + run * 7919;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  try {
    const s = createState(); s.started = true;
    const maybeWrong = (fn) => { if (rnd() < 0.45) fn(); };
    const calmDown = () => { // v2: recover from dawn pressure like a player
      const spots = ['candle', 'lantern', 'plant'];
      let guard = 0;
      while (s.pressure > 0 && guard++ < PRESSURE_MAX + 2) act(s, spots[Math.floor(rnd() * 3)]);
    };
    maybeWrong(() => act(s, 'cabinet'));            // locked, no key yet
    maybeWrong(() => askHint(s));
    if (rnd() < 0.5) act(s, 'ejournal');            // close-up clue
    if (rnd() < 0.5) { act(s, 'globe'); act(s, 'rug'); }
    if (rnd() < 0.6) { act(s, 'plaque'); act(s, 'dome'); } // v3 hotspots
    act(s, 'drawer');
    maybeWrong(() => useItem(s, 'screwdriver', 'plant'));
    if (rnd() < 0.7) calmDown();
    useItem(s, 'screwdriver', 'vent');
    if (rnd() < 0.5) { act(s, 'telescope'); act(s, 'focus'); act(s, 'focus'); }
    maybeWrong(() => act(s, 'armillary'));
    useItem(s, 'brassKey', 'cabinet');
    act(s, 'chart'); act(s, 'books');
    if (rnd() < 0.6) useItem(s, 'uvTorch', 'chart');
    const wrongCodes = Math.floor(rnd() * 3);
    for (let i = 0; i < wrongCodes; i++) enterCode(s, String(1000 + Math.floor(rnd() * 8000)));
    if (s.pressure > PRESSURE_MAX) throw new Error('pressure over cap');
    maxPressureSeen = Math.max(maxPressureSeen, s.pressurePeak);
    if (rnd() < 0.7) calmDown();
    enterCode(s, SAFE_CODE);
    maybeWrong(() => combineItems(s, 'crank', 'uvTorch')); // wrong pairing
    if (rnd() < 0.7) calmDown();
    if (!combineItems(s, 'crank', 'prism').ok) throw new Error('combine failed');
    useItem(s, 'assembly', 'orrery');
    act(s, 'power');                                // reroute panel
    maybeWrong(() => togglePower(s, 'orrery'));     // trips: feed is full
    if (rnd() < 0.7) calmDown();
    togglePower(s, rnd() < 0.5 ? 'lamps' : 'telescope'); // free a load
    if (!togglePower(s, 'orrery').ok) throw new Error('reroute failed');
    for (let i = 0; i < 3; i++) {
      let guard = 0;
      while (s.rings[i] !== RING_TARGET[i] && guard++ < 80) {
        rotateRing(s, i, rnd() < 0.25 ? -1 : 1); // overshoots allowed
      }
    }
    if (!s.beamOn) throw new Error('beam never lit');
    s.view = 'room';
    act(s, 'orrery');                               // take Moon Key
    useItem(s, 'moonKey', 'door');
    s.elapsedSec = 240 + rnd() * 360;               // before dial: ending/best read it
    turnDial(s);
    if (s.won) {
      solved++;
      totalSteps += s.steps;
      totalAchievements += s.achievements.length;
      endings[s.ending] = (endings[s.ending] || 0) + 1;
      const g = grade(s).letter;
      grades[g] = (grades[g] || 0) + 1;
    }
  } catch (err) {
    crashes++;
    console.error(`run ${run} crashed:`, err.message);
  }
}

console.log(`bot: ${solved}/${N} solved (${(100 * solved / N).toFixed(1)}%), crashes ${crashes}, ` +
  `avg steps ${(totalSteps / Math.max(1, solved)).toFixed(1)}, grades ${JSON.stringify(grades)}, ` +
  `endings ${JSON.stringify(endings)}, avg achievements ${(totalAchievements / Math.max(1, solved)).toFixed(1)}/${ACHIEVEMENTS.length}, ` +
  `max dawn pressure seen ${maxPressureSeen}/${PRESSURE_MAX}`);
if (solved !== N) process.exit(1);
