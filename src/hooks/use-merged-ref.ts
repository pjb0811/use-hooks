import { type RefObject, useCallback } from 'react';

type MergeableRef<T> =
  | ((node: T | null) => void | (() => void))
  | RefObject<T | null>
  | null
  | undefined;

/**
 * Merges any number of refs (function refs, ref objects, `null` or
 * `undefined`) into one callback ref that sets all of them. Cleanup
 * functions returned by function refs (React 19) run together when the node
 * detaches, and the other refs are reset to `null` at the same time. Pass the
 * same number of refs on every render.
 */
const useMergedRef = <T>(...refs: MergeableRef<T>[]) => {
  return useCallback((node: T | null) => {
    // Per-ref cleanups, aligned to `refs` by index: a function ref that
    // returns its own cleanup keeps it here, everything else is undefined.
    const cleanups = refs.map(ref => {
      if (!ref) {
        return undefined;
      }

      if (typeof ref === 'function') {
        const cleanup = ref(node);
        return typeof cleanup === 'function' ? cleanup : undefined;
      }

      ref.current = node;
      return undefined;
    });

    // Always return a cleanup and detach *every* ref here. When any ref
    // returns a cleanup, React 19 runs this instead of re-invoking the
    // callback with null on detach — so if we only ran the collected
    // cleanups, the object refs and cleanup-less function refs merged
    // alongside would never be released and would pin a stale node.
    return () => {
      refs.forEach((ref, i) => {
        if (!ref) {
          return;
        }

        if (typeof ref === 'function') {
          const cleanup = cleanups[i];
          if (cleanup) {
            cleanup();
          } else {
            ref(null);
          }
          return;
        }

        ref.current = null;
      });
    };
    // The number of refs passed at a given call site is stable across
    // renders even though this array literal isn't — same pattern every
    // ref-merging hook of this shape relies on. The lint rules want an array
    // literal, which can't list a variable number of refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  }, refs);
};

export default useMergedRef;
