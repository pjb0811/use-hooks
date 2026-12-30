import { useCallback, useRef, useState, useSyncExternalStore } from 'react';

const toError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

const subscribeNothing = () => () => {};

const getPageElement = () =>
  typeof document === 'undefined' ? null : document.documentElement;

interface Options {
  /**
   * `'page'` shows the whole page (`document.documentElement`) instead of the
   * element behind `ref`. Attaching `ref` then has no effect.
   */
  target?: 'page';
}

/**
 * Shows the element behind `ref` full screen with the Fullscreen API, or the
 * whole page with `target: 'page'`, which keeps the page background and
 * anything portaled to `body` visible and ignores `ref`.
 * `isFullscreen` is true only while that element itself is the document's
 * full-screen element, and follows `fullscreenchange` on its owner document,
 * so leaving with Esc or another element going full screen updates it.
 * `isSupported` is `document.fullscreenEnabled`: false on the server, on
 * browsers without the unprefixed API (iPhone Safari) and in an iframe
 * without `allow="fullscreen"`.
 *
 * `enter` and `exit` resolve once the request settles and never throw; a
 * rejected request (for example `enter` outside a user gesture) is stored in
 * `error` until the next request. `exit` and `toggle` act only on this
 * element, so they leave another element's full screen alone. `ref`,
 * `enter`, `exit` and `toggle` keep their identity across renders while
 * `target` stays the same.
 */
export const useFullscreen = <T extends HTMLElement = HTMLElement>(
  options: Options = {},
) => {
  const { target } = options;

  const [attachedElement, setAttachedElement] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const attachedElementRef = useRef<T | null>(null);

  const isPage = target === 'page';
  const element = isPage ? getPageElement() : attachedElement;
  const ownerDocument =
    element?.ownerDocument ??
    (typeof document === 'undefined' ? null : document);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!ownerDocument) {
        return () => {};
      }

      ownerDocument.addEventListener('fullscreenchange', onStoreChange);

      return () =>
        ownerDocument.removeEventListener('fullscreenchange', onStoreChange);
    },
    [ownerDocument],
  );

  const isFullscreen = useSyncExternalStore(
    subscribe,
    () => element !== null && ownerDocument?.fullscreenElement === element,
    () => false,
  );
  const isSupported = useSyncExternalStore(
    subscribeNothing,
    () => ownerDocument?.fullscreenEnabled === true,
    () => false,
  );

  const ref = useCallback((node: T | null) => {
    attachedElementRef.current = node;
    setAttachedElement(node);
  }, []);

  const getElement = useCallback(
    () => (isPage ? getPageElement() : attachedElementRef.current),
    [isPage],
  );

  const enter = useCallback(async () => {
    const current = getElement();

    if (!current) {
      return;
    }

    setError(null);

    try {
      await current.requestFullscreen();
    } catch (e) {
      setError(toError(e));
    }
  }, [getElement]);

  const exit = useCallback(async () => {
    const current = getElement();

    if (!current || current.ownerDocument.fullscreenElement !== current) {
      return;
    }

    setError(null);

    try {
      await current.ownerDocument.exitFullscreen();
    } catch (e) {
      setError(toError(e));
    }
  }, [getElement]);

  const toggle = useCallback(() => {
    const current = getElement();

    if (current && current.ownerDocument.fullscreenElement === current) {
      return exit();
    }

    return enter();
  }, [enter, exit, getElement]);

  return { ref, isFullscreen, isSupported, enter, exit, toggle, error };
};
