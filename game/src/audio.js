// WebAudio synth: every sound is generated, no audio files, no network.
let ctx = null, master = null, muted = false, ambienceOn = false;

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur = 0.15, type = 'sine', vol = 0.25, when = 0, slide = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur = 0.2, vol = 0.15, freq = 800, when = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export function play(event) {
  switch (event) {
    case 'click': tone(660, 0.06, 'triangle', 0.12); break;
    case 'take': tone(523, 0.12, 'triangle', 0.2); tone(784, 0.16, 'triangle', 0.2, 0.07); break;
    case 'clue': tone(880, 0.14, 'sine', 0.18); tone(1175, 0.2, 'sine', 0.15, 0.09); break;
    case 'open': noise(0.18, 0.1, 500); tone(330, 0.12, 'triangle', 0.12); break;
    case 'fit': noise(0.1, 0.18, 300); tone(196, 0.18, 'square', 0.08); tone(392, 0.14, 'triangle', 0.16, 0.08); break;
    case 'unlock':
      noise(0.08, 0.2, 2400); tone(1047, 0.16, 'triangle', 0.2, 0.06);
      tone(1319, 0.22, 'triangle', 0.2, 0.14); tone(1568, 0.3, 'sine', 0.16, 0.22); break;
    case 'buzz': tone(140, 0.28, 'sawtooth', 0.16, 0, -40); tone(147, 0.28, 'sawtooth', 0.12); break;
    case 'no': tone(220, 0.14, 'triangle', 0.14, 0, -60); break;
    case 'ring': noise(0.06, 0.14, 1800); tone(740, 0.08, 'triangle', 0.12); break;
    case 'keypad': tone(990, 0.07, 'square', 0.06); break;
    case 'hint': tone(1175, 0.1, 'sine', 0.14); tone(1175, 0.12, 'sine', 0.12, 0.12); break;
    case 'uv': tone(1568, 0.3, 'sine', 0.1, 0, 600); break;
    case 'beam':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, i * 0.09));
      noise(0.7, 0.05, 4000); break;
    case 'win':
      [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 'triangle', 0.2, i * 0.13));
      noise(1.2, 0.06, 900, 0.2); break;
    case 'talk': tone(880, 0.07, 'sine', 0.07); break;
  }
}

// Gentle night ambience: slow filtered noise (wind) + a soft clock tick.
export function startAmbience() {
  if (ambienceOn || !ensure()) return;
  ambienceOn = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  src.connect(f); f.connect(g); g.connect(master); src.start();
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.07; lg.gain.value = 0.025;
  lfo.connect(lg); lg.connect(g.gain); lfo.start();
}
