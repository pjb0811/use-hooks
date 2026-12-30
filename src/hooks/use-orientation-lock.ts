import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

/**
 * The orientations `lock` accepts. Declared here because TypeScript's DOM
 * library has `OrientationLockType` only from 6.0.
 */
export type OrientationLock =
  | 'any'
  | 'natural'
  | 'landscape'
  | 'landscape-primary'
  | 'landscape-secondary'
  | 'portrait'
  | 'portrait-primary'
  | 'portrait-secondary';

type LockableOrientation = {
  lock: (orientation: OrientationLock) => Promise<void>;
  unlock: () => void;
};

const toError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

const subscribeNothing = () => () => {};

/** `screen.orientation`, or null where it is missing or has no `lock`. */
const getLockableOrientation = () => {
  if (typeof screen === 'undefined') {
    return null;
  }

  const orientation = screen.orientation as
    Partial<LockableOrientation> | undefined;

  return typeof orientation?.lock === 'function'
    ? (orientation as LockableOrientation)
    : null;
};

// A page has one orientation lock, which the last successful request holds.
// This is the id of the hook that made it, so that a hook unmounting doesn't
// release a lock that another one has replaced.
let lockHolder: symbol | null = null;

const releaseLock = () => {
  lockHolder = null;
  getLockableOrientation()?.unlock();
};

const releaseLockSilently = () => {
  try {
    releaseLock();
  } catch {
    // Nothing is left to show the error: the lock's owner is gone.
  }
};

/**
 * Locks the screen orientation with the Screen Orientation API, for example to
 * keep a full-screen game or video in landscape.
 *
 * `isSupported` is true when `screen.orientation.lock` is a function, and
 * false on the server. It doesn't promise that a lock will succeed: a desktop
 * browser can have the method and still reject every request, and mobile
 * browsers usually allow a lock only while the page is full screen. Call
 * `lock` after full screen has been entered; leaving full screen releases the
 * lock.
 *
 * `lock` resolves once the request settles. `lock` and `unlock` never throw: a
 * failed request is stored in `error` until the next one, and both do nothing
 * where `isSupported` is false. `unlock` also cancels this hook's pending
 * request. The page has a single lock, so `unlock` releases it whichever
 * component made it, while unmounting releases only a lock that this hook
 * made. `lock` and `unlock` keep their identity across renders.
 */
export const useOrientationLock = () => {
  const [id] = useState(() => Symbol('useOrientationLock'));
  const [error, setError] = useState<Error | null>(null);
  // The latest `lock` call, or null once it has been cancelled.
  const requestRef = useRef<symbol | null>(null);
  const isUnmountedRef = useRef(false);

  const isSupported = useSyncExternalStore(
    subscribeNothing,
    () => getLockableOrientation() !== null,
    () => false,
  );

  const lock = useCallback(
    async (orientation: OrientationLock) => {
      const target = getLockableOrientation();

      // `lock` often follows an `await`, which the component may not outlive.
      if (!target || isUnmountedRef.current) {
        return;
      }

      const request = Symbol('lock');

      requestRef.current = request;
      setError(null);

      try {
        await target.lock(orientation);
      } catch (e) {
        // A cancelled or replaced request rejects with an `AbortError`.
        if (requestRef.current === request) {
          setError(toError(e));
        }

        return;
      }

      // Browsers may let a pending first lock succeed after `unlock`.
      if (requestRef.current === null) {
        releaseLockSilently();

        return;
      }

      lockHolder = id;
    },
    [id],
  );

  const unlock = useCallback(() => {
    requestRef.current = null;
    setError(null);

    try {
      releaseLock();
    } catch (e) {
      setError(toError(e));
    }
  }, []);

  useEffect(() => {
    isUnmountedRef.current = false;

    return () => {
      isUnmountedRef.current = true;
      requestRef.current = null;

      if (lockHolder === id) {
        releaseLockSilently();
      }
    };
  }, [id]);

  return { isSupported, lock, unlock, error };
};
