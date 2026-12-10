// Små ljud byggda med Web Audio (inga ljudfiler, fungerar offline).
// Ljudet startar först efter att man rört skärmen (webbläsarens regel).
let ctx = null, master = null;
const KEY = 'wm_house_sound';
export let soundOn = localStorage.getItem(KEY) !== 'off';
export function setSound(on) { soundOn = on; localStorage.setItem(KEY, on ? 'on' : 'off'); if (master) master.gain.value = on ? 0.5 : 0; }
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = soundOn ? 0.5 : 0; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = {}) {
  if (!ctx || !soundOn) return;
  const t0 = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, { vol = 0.2, freq = 1200, delay = 0 } = {}) {
  if (!ctx || !soundOn) return;
  const t0 = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t0);
}
// Do-re-mi-skala så att räkningen går uppåt i tonhöjd
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397];
export const sfx = {
  count(i) { tone(SCALE[Math.min(i, SCALE.length - 1)], 0.25, { type: 'triangle', vol: 0.25 }); },
  boing() { tone(180, 0.35, { type: 'sine', vol: 0.35, slide: 2.6 }); },
  whoosh() { noise(0.5, { vol: 0.12, freq: 700 }); },
  knock() { tone(140, 0.09, { type: 'square', vol: 0.18, slide: 0.6 }); noise(0.06, { vol: 0.2, freq: 900 }); },
  pop() { tone(660, 0.12, { type: 'square', vol: 0.08, slide: 1.8 }); },
  dig() { noise(0.18, { vol: 0.25, freq: 2500 }); },
  splash() { noise(0.35, { vol: 0.22, freq: 1800 }); tone(900, 0.15, { vol: 0.08, slide: 0.5, delay: 0.05 }); },
  card() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.22, delay: i * 0.09 })); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.18, { type: 'triangle', vol: 0.25, delay: i * 0.12 })); },
  step() { tone(140 + Math.random() * 30, 0.06, { type: 'sine', vol: 0.05 }); },
};
