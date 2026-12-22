import { useEffect, useState } from 'react';

/** Re-render on an interval while `active`; the value itself is wall-clock time. */
export function useNow(active, interval = 100) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), interval);
    return () => clearInterval(id);
  }, [active, interval]);
  return Date.now();
}
