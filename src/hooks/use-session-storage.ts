import createStorageHook from './create-storage-hook';

/**
 * `useLocalStorage` for `sessionStorage`: the value lasts until the tab is
 * closed. A key with the same name in `localStorage` is a separate value.
 */
const useSessionStorage = createStorageHook(
  () => sessionStorage,
  'sessionStorage',
);

export default useSessionStorage;
