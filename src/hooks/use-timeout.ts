import { useCallback, useEffect, useRef } from 'react';

import useLatest from './use-latest';

/**
 * Calls `callback` once, `delay` ms after mount or after `delay` changes.
 * `null` means no timer, and `0` is a real delay. `reset()` starts the timer
 * over with the current `delay`, and `clear()` cancels it. `callback` is read
 * from the latest render, so a new inline function doesn't restart the
 * timer.
 */
const useTimeout = (callback: () => void, delay: number | null) => {
  const callbackRef = useLatest(callback);
  const delayRef = useLatest(delay);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Restarts the timer from now, using whatever `delay` is current —
  // e.g. a toast's auto-dismiss timer that should start over each time
  // the user hovers away from it.
  const reset = useCallback(() => {
    clear();

    if (delayRef.current === null) {
      return;
    }

    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      callbackRef.current();
    }, delayRef.current);
  }, [clear, callbackRef, delayRef]);

  useEffect(() => {
    reset();
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay]);

  return { reset, clear };
};

export default useTimeout;
