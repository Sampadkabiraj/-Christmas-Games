import confetti from 'canvas-confetti';

const COLORS = ['#d4af6a', '#ecd9b0', '#f6f1e6', '#8b1e2d', '#1d5c43'];

export function burst() {
  confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 }, colors: COLORS, zIndex: 9999 });
}

export function celebrate(durationMs = 3500) {
  const end = Date.now() + durationMs;
  (function frame() {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: COLORS, zIndex: 9999 });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: COLORS, zIndex: 9999 });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  burst();
}
