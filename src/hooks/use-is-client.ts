import { useSyncExternalStore } from 'react';

// There is nothing to subscribe to: the value differs only between the
// server or hydration render and the renders after it.
const subscribe = () => () => {};

const getSnapshot = () => true;

const getServerSnapshot = () => false;

/**
 * Returns `false` on the server and during hydration, and `true` after. The
 * first client render then matches the server's HTML, so content that only
 * the browser knows (a portal target, the window's size, a stored
 * preference) can wait for `true` without a hydration mismatch. A component
 * rendered only on the client gets `true` on its first render.
 */
const useIsClient = () =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

export default useIsClient;
