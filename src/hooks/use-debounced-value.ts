import { useEffect, useRef, useState } from 'react';

/**
 * Returns `value` once it has stopped changing for `delay` ms (100 by
 * default). The first render returns `value` itself.
 */
const useDebouncedValue = <T>(value: T, delay = 100): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebouncedValue;
