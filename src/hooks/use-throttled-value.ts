import { useEffect, useState } from 'react';

import useThrottledCallback from './use-throttled-callback';

interface Options {
  leading?: boolean;
  trailing?: boolean;
}

/**
 * Returns `value`, updated at most once per `delay` ms (100 by default) while
 * it keeps changing. With `leading` (the default), a change after a quiet
 * period shows at once; with `trailing` (the default), the last value of a
 * burst shows at the end of the window.
 */
const useThrottledValue = <T>(
  value: T,
  delay = 100,
  options: Options = {},
): T => {
  const [throttledValue, setThrottledValue] = useState(value);

  const throttledSetValue = useThrottledCallback(
    setThrottledValue,
    delay,
    options,
  );

  useEffect(() => {
    throttledSetValue(value);
    // `throttledSetValue`'s identity is stable for the lifetime of the
    // component (see useThrottledCallback), so listing it here doesn't
    // cause any extra re-runs beyond `value` actually changing.
  }, [value, throttledSetValue]);

  return throttledValue;
};

export default useThrottledValue;

/** @deprecated Use `useThrottledValue`, the same hook under its current name. */
export const useThrottle = useThrottledValue;
