import { useEffect, useRef, useState } from 'react';

import useLatest from './use-latest';

interface Options {
  leading?: boolean;
  trailing?: boolean;
}

/**
 * Returns a throttled version of `callback` that runs it at most once per
 * `delay` ms (100 by default), however often it is called. With `leading`
 * (the default), the first call of a burst runs at once; with `trailing` (the
 * default), one more call runs at the end of the window with the last
 * arguments. The function keeps its identity, `callback` and the options are
 * read from the latest render, and a waiting call is dropped on unmount.
 */
const useThrottledCallback = <Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay = 100,
  { leading = true, trailing = true }: Options = {},
) => {
  const callbackRef = useLatest(callback);
  const delayRef = useLatest(delay);
  const leadingRef = useLatest(leading);
  const trailingRef = useLatest(trailing);

  const lastExecutedRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastArgsRef = useRef<Args | null>(null);

  // Built once via useState's lazy initializer (runs only on mount) rather
  // than the ref-guarded-by-if pattern this used to use — same "create
  // once, keep a stable identity" effect, but without ever reading/writing
  // a ref during render, which react-hooks/refs now disallows even for the
  // otherwise-idempotent lazy-ref-init form (see facebook/react#36896).
  const [stableThrottledCallback] = useState(() => {
    const invoke = () => {
      lastExecutedRef.current = Date.now();
      timeoutRef.current = null;

      if (lastArgsRef.current) {
        callbackRef.current(...lastArgsRef.current);
      }
    };

    return (...args: Args) => {
      lastArgsRef.current = args;

      const now = Date.now();
      const elapsed =
        lastExecutedRef.current === null
          ? Infinity
          : now - lastExecutedRef.current;

      if (elapsed >= delayRef.current) {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }

        if (leadingRef.current) {
          invoke();
        } else {
          lastExecutedRef.current = now;

          if (trailingRef.current) {
            timeoutRef.current = setTimeout(invoke, delayRef.current);
          }
        }
        return;
      }

      if (trailingRef.current && !timeoutRef.current) {
        timeoutRef.current = setTimeout(invoke, delayRef.current - elapsed);
      }
    };
  });

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return stableThrottledCallback;
};

export default useThrottledCallback;
