import { useEffect } from 'react';

import useLatest from './use-latest';

interface Options {
  /**
   * Whether a rejected callback should stop the loop instead of scheduling
   * the next tick. Defaults to false — one failed tick shouldn't kill a
   * polling loop, but the rejection is still logged either way.
   */
  stopOnError?: boolean;
}

/**
 * Calls `callback` `delay` ms after mount, then again `delay` ms after each
 * call ends. When `callback` returns a promise, the next call waits for it to
 * settle, so calls never overlap, as they can with an interval. `null` stops
 * the loop. A rejected promise is logged, and the loop goes on unless
 * `stopOnError` is true. `callback` is read from the latest render.
 */
const useRecursiveTimeout = <T>(
  callback: () => Promise<T> | void,
  delay: number | null,
  options: Options = {},
) => {
  const savedCallback = useLatest(callback);
  const savedStopOnError = useLatest(options.stopOnError ?? false);

  useEffect(() => {
    if (delay === null) {
      return;
    }

    let id: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const scheduleNext = () => {
      if (!cancelled) {
        id = setTimeout(tick, delay);
      }
    };

    function tick() {
      const ret = savedCallback.current();

      if (ret instanceof Promise) {
        ret.then(scheduleNext, (error: unknown) => {
          console.error('useRecursiveTimeout callback rejected:', error);
          if (!savedStopOnError.current) {
            scheduleNext();
          }
        });
      } else {
        scheduleNext();
      }
    }

    id = setTimeout(tick, delay);

    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [delay, savedCallback, savedStopOnError]);
};

export default useRecursiveTimeout;
