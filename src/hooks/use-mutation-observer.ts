import { type RefObject, useEffect } from 'react';

import useLatest from './use-latest';

type Target<T extends Node> = RefObject<T | null> | T | null | undefined;

interface Options extends MutationObserverInit {
  enabled?: boolean;
}

const resolveTarget = <T extends Node>(target: Target<T>): T | null => {
  if (!target) {
    return null;
  }
  return 'current' in target ? target.current : target;
};

/**
 * Calls `callback` with the DOM changes of `target`: a ref, or a node that
 * isn't behind a ref, such as `document.head`. The other options are
 * `MutationObserverInit` (`childList`, `attributes`, `subtree` and so on); an
 * inline object with the same values doesn't reconnect the observer. An empty
 * ref is retried every frame until it is filled. `enabled: false` disconnects
 * the observer. `callback` is read from the latest render.
 */
const useMutationObserver = <T extends Node>(
  target: Target<T>,
  callback: MutationCallback,
  options: Options = {},
) => {
  const { enabled = true, ...mutationOptions } = options;

  const callbackRef = useLatest(callback);

  // `mutationOptions` is typically a fresh object literal at the call
  // site — serialize it into a stable key instead of depending on the
  // object itself, which would tear down and recreate the observer on
  // every render.
  const optionsKey = JSON.stringify(mutationOptions);

  useEffect(() => {
    if (!enabled || typeof MutationObserver === 'undefined') {
      return;
    }

    let cancelled = false;
    let rafId: number | undefined;
    let observer: MutationObserver | undefined;

    const attach = () => {
      if (cancelled) {
        return;
      }

      // A RefObject target can still be null right after mount (conditional
      // render, portal, lazy mount) — retry every frame until it's
      // populated instead of giving up on the first effect run, since the
      // ref object's identity doesn't change to re-run this effect. A raw
      // node has nothing to wait for.
      if (target && 'current' in target && !target.current) {
        rafId = requestAnimationFrame(attach);
        return;
      }

      const node = resolveTarget(target);

      if (!node) {
        return;
      }

      observer = new MutationObserver((mutations, obs) => {
        callbackRef.current(mutations, obs);
      });

      observer.observe(node, mutationOptions);
    };

    attach();

    return () => {
      cancelled = true;
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
      }
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, enabled, optionsKey]);
};

export default useMutationObserver;
