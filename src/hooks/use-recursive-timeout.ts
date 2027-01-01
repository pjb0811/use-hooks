import { useEffect } from 'react';

import { useLatest } from './use-latest';

interface Options {
  /**
   * Whether a failed callback (one that throws, or whose promise rejects)
   * stops the loop instead of scheduling the next call. The error is logged
   * either way. Defaults to false.
   */
  stopOnError?: boolean;
}

/**
 * Calls `callback` `delay` ms after mount, then again `delay` ms after each
 * call ends. When `callback` returns a promise, the next call waits for it to
 * settle, so calls never overlap, as they can with an interval. `null` stops
 * the loop. An error that `callback` throws or rejects with is logged, and the
 * loop goes on unless `stopOnError` is true. `callback` is read from the latest
 * render.
 */
export const useRecursiveTimeout = <T>(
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

    const handleError = (error: unknown) => {
      console.error('useRecursiveTimeout callback failed:', error);

      if (!savedStopOnError.current) {
        scheduleNext();
      }
    };

    function tick() {
      let ret: Promise<T> | void;

      try {
        ret = savedCallback.current();
      } catch (error) {
        handleError(error);

        return;
      }

      if (ret instanceof Promise) {
        ret.then(scheduleNext, handleError);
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
