import { useEffect, useRef } from 'react';
import { isRunning, timeLeft } from '../lib/timer.js';
import { useNow } from './useNow.js';
import { sfx } from '../lib/sfx.js';

export default function TimerRing({ timer, label, size = 220, color = 'var(--gold)', doneText = "TIME'S UP!", beep = true, idleText, showPaused = true }) {
  const running = isRunning(timer);
  const now = useNow(running);
  const left = timeLeft(timer, now);
  const total = timer?.duration || 1;
  const secs = Math.ceil(left / 1000);
  const frac = timer ? left / total : 1;
  const r = 45;
  const C = 2 * Math.PI * r;
  const lastBeep = useRef(null);

  useEffect(() => {
    if (!running || !beep) return;
    if (secs <= 3 && secs > 0 && lastBeep.current !== secs) {
      lastBeep.current = secs;
      sfx.tick();
    }
  }, [secs, running, beep]);

  const urgent = running && secs <= 3;
  const done = timer && left <= 0;
  return (
    <div className={`timer-ring ${urgent ? 'urgent' : ''} ${done ? 'done' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} className="track" />
        <circle
          cx="50" cy="50" r={r}
          className="bar"
          style={{ stroke: urgent || done ? 'var(--red-bright)' : color, strokeDasharray: C, strokeDashoffset: C * (1 - frac) }}
        />
      </svg>
      <div className="timer-center">
        {done ? (
          <span className="timer-done">{doneText}</span>
        ) : (
          <>
            <span className="timer-secs">{timer ? secs : idleText ?? '–'}</span>
            {label && <span className="timer-label">{label}</span>}
            {showPaused && timer && !running && left > 0 && <span className="timer-paused">PAUSED</span>}
          </>
        )}
      </div>
    </div>
  );
}
