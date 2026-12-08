import { useCallback, useEffect, useRef, useState } from 'react';

import useLatest from './use-latest';

interface UseControllableStateProps<T> {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
}

/**
 * Backs a controlled/uncontrolled prop pair (`value`, `defaultValue`,
 * `onChange`) with one piece of state. While `value` is `undefined`, the hook
 * keeps its own state, starting from `defaultValue`; otherwise it returns
 * `value`. The setter calls `onChange` in both modes, so callers don't branch
 * on the mode, and keeps its identity while the mode stays the same.
 *
 * `undefined` marks the uncontrolled mode, so it can't be a controlled value.
 * Switching between the modes logs a warning outside production.
 */
function useControllableState<T>(
  props: UseControllableStateProps<T> & { defaultValue: T },
): [T, (next: T) => void];
/**
 * Without `defaultValue`, the uncontrolled value is `undefined` until the
 * setter is called. See the overload above for the rest.
 */
function useControllableState<T>(
  props: UseControllableStateProps<T>,
): [T | undefined, (next: T) => void];
function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: UseControllableStateProps<T>) {
  const [uncontrolledValue, setUncontrolledValue] = useState<T | undefined>(
    defaultValue,
  );

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : uncontrolledValue;

  const wasControlledRef = useRef(isControlled);

  useEffect(() => {
    // Read `process.env.NODE_ENV` through `globalThis` rather than the
    // bare `process` global — this hook ships as plain ESM and can end up
    // somewhere with no bundler define for it (or no `process` at all, and
    // no @types/node in scope to even name it), where referencing it
    // directly would fail instead of just missing a warning.
    const nodeEnv = (
      globalThis as { process?: { env?: { NODE_ENV?: string } } }
    ).process?.env?.NODE_ENV;
    const isProduction = nodeEnv === 'production';

    if (!isProduction && wasControlledRef.current !== isControlled) {
      console.warn(
        `useControllableState is changing from ${
          wasControlledRef.current ? 'controlled' : 'uncontrolled'
        } to ${
          isControlled ? 'controlled' : 'uncontrolled'
        }. A component should not switch between controlled and uncontrolled — decide on one and stick with it (e.g. by always passing a non-undefined \`value\`, or never passing one).`,
      );
    }
    wasControlledRef.current = isControlled;
  }, [isControlled]);

  // Read through a ref, so an inline `onChange` doesn't give the setter a
  // new identity on every render. The setter changes only with the mode.
  const onChangeRef = useLatest(onChange);

  const setValue = useCallback(
    (next: T) => {
      if (!isControlled) {
        setUncontrolledValue(next);
      }

      onChangeRef.current?.(next);
    },
    [isControlled, onChangeRef],
  );

  return [currentValue, setValue];
}

export default useControllableState;
