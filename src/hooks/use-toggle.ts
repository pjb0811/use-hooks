import { useCallback, useState } from 'react';

/**
 * A boolean state. Returns `[value, toggle, setValue]`: `toggle` flips the
 * value and `setValue` sets it. Both keep their identity across renders.
 */
const useToggle = (
  initial = false,
): [boolean, () => void, (value: boolean) => void] => {
  const [value, setValue] = useState(initial);

  const toggle = useCallback(() => {
    setValue(prev => !prev);
  }, []);

  return [value, toggle, setValue];
};

export default useToggle;
