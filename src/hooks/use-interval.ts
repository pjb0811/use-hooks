import { useEffect } from 'react';

import useLatest from './use-latest';

/**
 * Calls `callback` every `delay` ms. `null` pauses it, and a new `delay`
 * starts a new interval. `callback` is read from the latest render, so a new
 * inline function doesn't reset the interval.
 */
const useInterval = (callback: () => void, delay: number | null) => {
  const callbackRef = useLatest(callback);

  useEffect(() => {
    if (delay === null) {
      return;
    }

    const id = setInterval(() => {
      callbackRef.current();
    }, delay);

    return () => clearInterval(id);
  }, [delay, callbackRef]);
};

export default useInterval;
