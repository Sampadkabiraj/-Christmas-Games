// Tiny Web Audio sound effects (no files needed).
let ctx;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.2) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

let enabled = true;
export const setSoundEnabled = (v) => { enabled = v; };

const safe = (fn) => () => { if (!enabled) return; try { fn(); } catch { /* audio unavailable */ } };

export const sfx = {
  tick: safe(() => tone(880, 0, 0.12, 'square', 0.08)),
  start: safe(() => { tone(660, 0, 0.15); tone(990, 0.15, 0.25); }),
  buzzer: safe(() => { tone(180, 0, 0.7, 'sawtooth', 0.25); tone(140, 0, 0.7, 'square', 0.12); }),
  correct: safe(() => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.22)); }),
  wrong: safe(() => { tone(330, 0, 0.25, 'triangle'); tone(247, 0.25, 0.45, 'triangle'); }),
  shuffle: safe(() => { for (let i = 0; i < 10; i++) tone(400 + Math.random() * 600, i * 0.07, 0.06, 'square', 0.05); }),
  reveal: safe(() => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, 'triangle', 0.18)); }),
  // A bright two-bell chime: "30 seconds are up" (bonus window closed).
  bonusEnd: safe(() => { [1318, 1046, 1318, 1568].forEach((f, i) => tone(f, i * 0.16, 0.5, 'sine', 0.3)); tone(784, 0, 0.9, 'triangle', 0.12); }),
  drumroll: safe(() => { for (let i = 0; i < 30; i++) tone(120 + (i % 2) * 20, i * 0.06, 0.05, 'square', 0.06 + i * 0.004); }),
};
