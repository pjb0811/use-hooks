import { createStorageHook } from './create-storage-hook';

/**
 * Keeps a JSON value in `localStorage` under `key`. Returns
 * `[value, setValue, removeValue]`. Every hook for the same key reads the
 * same value, in this tab and in other tabs of the same origin.
 *
 * `initialValue` is returned while the key is unset or holds invalid JSON,
 * and is written to the key on mount when it is unset. `setValue` takes a
 * value or an updater function. `removeValue` deletes the key, and the hooks
 * for it return `initialValue` again; the key stays unset until `setValue`
 * is called or a hook for it mounts. Both functions keep their identity while
 * `key` stays the same.
 *
 * Where the browser blocks storage, the hook returns `initialValue` and logs
 * errors instead of throwing. On the server it returns `initialValue`.
 */
export const useLocalStorage = createStorageHook(
  () => localStorage,
  'localStorage',
);
