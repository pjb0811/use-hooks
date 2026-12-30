import { useCallback, useEffect, useRef } from 'react';

import { useLatest } from './use-latest';

interface Options {
  /**
   * Whether the loop runs. `false` cancels the pending frame, and turning it
   * on again starts from 0. Defaults to `true`.
   */
  isRunning?: boolean;
  /**
   * The window whose `requestAnimationFrame` is used, for elements that live
   * in an iframe. Defaults to the global `window`. A different window starts
   * the loop from 0.
   */
  window?: Window;
}

/**
 * Calls `callback` on every animation frame while `isRunning` is true, with
 * the milliseconds since the loop's first frame, so the first call gets 0.
 * `restart()` makes the next frame count from 0 again; it doesn't start a loop
 * that is off. It keeps its identity across renders. `callback` is read from
 * the latest render, so a new inline function doesn't restart the loop. The
 * hook cancels the pending frame on unmount.
 */
export const useAnimationFrameLoop = (
  callback: (elapsed: number) => void,
  { isRunning = true, window: targetWindow }: Options = {},
) => {
  const callbackRef = useLatest(callback);
  // The timestamp of the frame that counts as 0; `null` until that frame runs.
  const startRef = useRef<number | null>(null);

  const restart = useCallback(() => {
    startRef.current = null;
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const view = targetWindow ?? window;
    let id = 0;

    const handleFrame = (now: number) => {
      // Request the next frame before the callback runs, so that a callback
      // that stops the loop or unmounts the component cancels it.
      id = view.requestAnimationFrame(handleFrame);
      startRef.current ??= now;
      callbackRef.current(now - startRef.current);
    };

    startRef.current = null;
    id = view.requestAnimationFrame(handleFrame);

    return () => view.cancelAnimationFrame(id);
  }, [isRunning, targetWindow, callbackRef]);

  return { restart };
};
