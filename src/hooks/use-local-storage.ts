import createStorageHook from './create-storage-hook';

/**
 * Keeps a JSON value in `localStorage` under `key`, and returns it with a
 * setter, like `useState`. Every hook for the same key reads the same value,
 * in this tab and in other tabs of the same origin.
 *
 * `initialValue` is returned while the key is unset or holds invalid JSON,
 * and is written to the key on mount when it is unset. `setValue` takes a
 * value or an updater function. Where the browser blocks storage, the hook
 * returns `initialValue` and logs errors instead of throwing. On the server
 * it returns `initialValue`.
 */
const useLocalStorage = createStorageHook(() => localStorage, 'localStorage');

export default useLocalStorage;
