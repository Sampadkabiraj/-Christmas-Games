import { useMemo } from 'react';

/** Quiet, slow-falling snow: small soft dots, nothing cartoonish. */
export default function Snow({ count = 34 }) {
  const flakes = useMemo(
    () => Array.from({ length: count }, () => ({
      left: Math.random() * 100,
      size: 2 + Math.random() * 3.5,
      dur: 16 + Math.random() * 18,
      delay: -Math.random() * 30,
      drift: (Math.random() - 0.5) * 80,
      opacity: 0.15 + Math.random() * 0.35,
    })),
    [count],
  );
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            opacity: f.opacity,
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
