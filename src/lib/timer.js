// Timestamp-based timers. A timer is plain, serialisable data:
//   { duration, endAt }       -> running (endAt is an absolute epoch ms)
//   { duration, remaining }   -> paused / stopped
// Remaining time is always derived from Date.now(), so re-renders can never
// speed it up or slow it down.

export const MUSIC_MS = 5000;
export const GUESS_MS = 15000;
export const CHARADES_MS = 120000;
export const CHARADES_BONUS_WITHIN_MS = 30000;

export const startTimer = (ms, now = Date.now()) => ({ duration: ms, endAt: now + ms, remaining: null });

export const pauseTimer = (t, now = Date.now()) =>
  t && t.endAt != null ? { ...t, endAt: null, remaining: Math.max(0, t.endAt - now) } : t;

export const resumeTimer = (t, now = Date.now()) =>
  t && t.endAt == null && t.remaining > 0 ? { ...t, endAt: now + t.remaining, remaining: null } : t;

export const stopTimer = (t, now = Date.now()) => (t ? { ...t, endAt: null, remaining: timeLeft(t, now) } : t);

export const timeLeft = (t, now = Date.now()) => {
  if (!t) return 0;
  if (t.endAt != null) return Math.max(0, t.endAt - now);
  return t.remaining ?? 0;
};

export const isRunning = (t) => !!(t && t.endAt != null);
export const isPaused = (t) => !!(t && t.endAt == null && t.remaining > 0);
