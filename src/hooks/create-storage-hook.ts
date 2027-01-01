import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

import { useLatest } from './use-latest';

// Stands for a key that is unset or holds invalid JSON. Each hook replaces it
// with its own initial value, so initial values never enter the shared cache.
const UNSET = Symbol('unset');

interface CacheEntry {
  raw: string;
  value: unknown;
}

// Two objects with the same JSON count as the same initial value, so an object
// written inline doesn't become a new value on every render.
const toComparable = (value: unknown) => {
  if (typeof value !== 'object' || value === null) {
    return value;
  }

  try {
    return JSON.stringify(value);
  } catch {
    return value;
  }
};

// Builds a `[value, setValue, removeValue]` hook for one Web Storage area.
// `getStorage` is called on use, not at creation, so the module can load where
// the storage global does not exist (SSR).
//
// The cache and the subscriber lists live inside the factory, so each storage
// area has its own. A `localStorage` key and a `sessionStorage` key with the
// same name never share an entry. Within one area, every hook instance for the
// same key — even across unrelated components in the same tab — shares one
// cache and one subscriber list. That is what makes same-tab sync possible:
// the native `storage` event only reaches other documents, so same-tab updates
// are broadcast by `notify()`.
export const createStorageHook = (getStorage: () => Storage, name: string) => {
  const cache = new Map<string, CacheEntry>();
  const listeners = new Map<string, Set<() => void>>();

  function getListeners(key: string) {
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    return set;
  }

  function notify(key: string) {
    getListeners(key).forEach(callback => callback());
  }

  // The storage area, or `null` on the server and where reading it throws
  // (site data blocked, a sandboxed iframe without `allow-same-origin`).
  function getStorageOrNull(): Storage | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      return getStorage();
    } catch {
      return null;
    }
  }

  // A key that can't be read counts as unset. The error itself is logged
  // once by the seed effect, not on every render.
  function readRaw(key: string): string | null {
    try {
      return getStorageOrNull()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  // Returns the same cached value reference as long as the raw storage string
  // is unchanged, so `useSyncExternalStore` only re-renders when the value
  // actually changed.
  function getSnapshot<T>(key: string, initialValue: T): T {
    const raw = readRaw(key);

    if (raw === null) {
      return initialValue;
    }

    let entry = cache.get(key);

    if (entry?.raw !== raw) {
      let value: unknown;
      try {
        value = JSON.parse(raw);
      } catch {
        value = UNSET;
      }

      entry = { raw, value };
      cache.set(key, entry);
    }

    return entry.value === UNSET ? initialValue : (entry.value as T);
  }

  function subscribe(key: string, callback: () => void) {
    const set = getListeners(key);
    set.add(callback);

    // Without a readable storage area there is no `storage` event to follow.
    const storage = getStorageOrNull();
    const onStorage = (event: StorageEvent) => {
      // `clear()` in another document sends one event with a `null` key.
      const isAffected = event.key === key || event.key === null;

      if (isAffected && event.storageArea === storage) {
        callback();
      }
    };

    if (storage) {
      window.addEventListener('storage', onStorage);
    }

    return () => {
      set.delete(callback);

      if (storage) {
        window.removeEventListener('storage', onStorage);
      }
    };
  }

  return <T>(key: string, initialValue: T) => {
    const stableInitialValue = useMemo(
      () => initialValue,
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [toComparable(initialValue)],
    );
    const initialValueRef = useLatest(stableInitialValue);

    // Seed the key with the initial value if it isn't set yet. This runs in an
    // effect, not in the setter below, so it is a one-shot side effect that
    // React can't invoke twice under StrictMode or concurrent rendering.
    useEffect(() => {
      if (typeof window === 'undefined') {
        return;
      }

      try {
        if (getStorage().getItem(key) === null) {
          const raw = JSON.stringify(initialValueRef.current);

          getStorage().setItem(key, raw);
          cache.set(key, { raw, value: initialValueRef.current });
          notify(key);
        }
      } catch (e) {
        console.error(`Error seeding ${name} key "${key}":`, e);
      }
    }, [key, initialValueRef]);

    const subscribeForKey = useCallback(
      (callback: () => void) => subscribe(key, callback),
      [key],
    );

    const getSnapshotForKey = useCallback(
      () => getSnapshot(key, stableInitialValue),
      [key, stableInitialValue],
    );

    const getServerSnapshot = useCallback(
      () => stableInitialValue,
      [stableInitialValue],
    );

    const storedValue = useSyncExternalStore(
      subscribeForKey,
      getSnapshotForKey,
      getServerSnapshot,
    );

    const setValue = useCallback(
      (value: T | ((val: T) => T)) => {
        try {
          const prev = getSnapshot(key, initialValueRef.current);
          const valueToStore = value instanceof Function ? value(prev) : value;
          const raw = JSON.stringify(valueToStore);

          getStorage().setItem(key, raw);
          cache.set(key, { raw, value: valueToStore });
          notify(key);
        } catch (e) {
          console.error(`Error setting ${name} key "${key}":`, e);
        }
      },
      [key, initialValueRef],
    );

    // The seed effect depends on `key` alone, so it doesn't write the initial
    // value back after a removal.
    const removeValue = useCallback(() => {
      try {
        getStorage().removeItem(key);
        cache.delete(key);
        notify(key);
      } catch (e) {
        console.error(`Error removing ${name} key "${key}":`, e);
      }
    }, [key]);

    return [storedValue, setValue, removeValue] as const;
  };
};
