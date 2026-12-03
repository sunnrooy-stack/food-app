import { useState, useEffect, useCallback } from 'react';

export function useCountdown(initialSeconds = 30, active = true, onExpire) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  const reset = useCallback(
    (nextSeconds = initialSeconds) => {
      setSecondsLeft(nextSeconds);
    },
    [initialSeconds]
  );

  useEffect(() => {
    if (!active) return;
    if (secondsLeft <= 0) {
      onExpire?.();
      return;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, active, onExpire]);

  return { secondsLeft, reset };
}

