import {
  type DependencyList,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useLatest } from './use-latest';

interface Options {
  /** While false the task doesn't run and `status` is `'idle'`. */
  enabled?: boolean;
}

export type AsyncStatus = 'idle' | 'pending' | 'success' | 'error';

interface AsyncState<T> {
  status: AsyncStatus;
  value: T | undefined;
  error: Error | null;
}

interface AsyncResult<T> extends AsyncState<T> {
  /**
   * Aborts the running task, if any, and runs the task again with the same
   * `deps`. Does nothing while `enabled` is false. Keeps one identity for the
   * life of the component.
   */
  rerun: () => void;
}

const toError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

const isSameDeps = (a: DependencyList, b: DependencyList) =>
  a.length === b.length && a.every((dep, index) => Object.is(dep, b[index]));

/**
 * Runs `task` after commit and whenever `deps` change, and keeps its outcome
 * in state. When `deps` change, the component unmounts or `enabled` turns
 * false, the running task's `signal` aborts and whatever it settles with is
 * ignored, so only the latest run sets state.
 *
 * `value` is the result of the last run that succeeded: it stays while a new
 * run is pending or fails, so a view doesn't flash empty. `error` is the last
 * run's rejection until the next run starts. `task` is read from the latest
 * render, so passing a new inline function doesn't run it again; only `deps`,
 * `enabled` and `rerun()` do. Call `rerun` from a "Retry" or "Refresh" button.
 *
 * For a promise created outside render (a cache or a loader), React's `use()`
 * with Suspense fits better. This hook is for work that must start after
 * commit without suspending the tree.
 */
export const useAsync = <T>(
  task: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  { enabled = true }: Options = {},
): AsyncResult<T> => {
  const [state, setState] = useState<AsyncState<T>>({
    status: enabled ? 'pending' : 'idle',
    value: undefined,
    error: null,
  });
  // Goes up by one for each `rerun()`, so the effect below runs again.
  const [runCount, setRunCount] = useState(0);
  // The inputs the current status belongs to.
  const [tracked, setTracked] = useState({ deps, enabled, runCount });
  const controllerRef = useRef<AbortController | null>(null);

  const taskRef = useLatest(task);
  const enabledRef = useLatest(enabled);

  // Marks the new run as pending in the same render its inputs change,
  // instead of rendering the previous run's status once more.
  if (
    enabled !== tracked.enabled ||
    runCount !== tracked.runCount ||
    !isSameDeps(deps, tracked.deps)
  ) {
    setTracked({ deps, enabled, runCount });
    setState(previous => ({
      ...previous,
      status: enabled ? 'pending' : 'idle',
      error: null,
    }));
  }

  const rerun = useCallback(() => {
    if (!enabledRef.current) {
      return;
    }

    // Aborted here, not only in the effect's cleanup, so a run that settles
    // before the next render is already ignored.
    controllerRef.current?.abort();
    setRunCount(count => count + 1);
  }, [enabledRef]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    let promise: Promise<T>;

    try {
      promise = Promise.resolve(taskRef.current(controller.signal));
    } catch (e) {
      promise = Promise.reject(e);
    }

    promise.then(
      value => {
        if (!controller.signal.aborted) {
          setState({ status: 'success', value, error: null });
        }
      },
      (e: unknown) => {
        if (!controller.signal.aborted) {
          setState(previous => ({
            ...previous,
            status: 'error',
            error: toError(e),
          }));
        }
      },
    );

    return () => controller.abort();
    // `deps` is the caller's dependency list, spread like React's own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, runCount, taskRef]);

  return useMemo(() => ({ ...state, rerun }), [state, rerun]);
};
