import { type RefObject, useEffect } from 'react';

import useLatest from './use-latest';

type ClickOutsideRef = RefObject<HTMLElement | null> | null | undefined;

type ClickOutsideEvent = PointerEvent | MouseEvent | TouchEvent | KeyboardEvent;

interface Options {
  enabled?: boolean;
  events?: ('pointerdown' | 'mousedown' | 'touchstart')[];
  escape?: boolean;
}

/**
 * Calls `handler` when a press lands outside every element behind `refs`:
 * one ref, or a list such as a trigger button and its portaled panel. `events`
 * picks the press events (`pointerdown` by default), and with `escape: true`
 * the Escape key calls it too. A press counts as inside when the element is
 * on the event's path, so a node removed during the event or an element in a
 * shadow root still counts. `handler` and `refs` are read from the latest
 * render, and `enabled: false` removes the listeners.
 */
const useClickOutside = (
  refs: ClickOutsideRef | ClickOutsideRef[],
  handler: (event: ClickOutsideEvent) => void,
  options: Options = {},
) => {
  // `escape` is opt-in (default `false`): the hook is named for clicks, and
  // an always-on Escape handler both surprises callers who already handle
  // Escape themselves (double-fire) and closes every layer at once in
  // nested UI (a dropdown inside a modal). Turn it on where you want it.
  const { enabled = true, events = ['pointerdown'], escape = false } = options;

  const handlerRef = useLatest(handler);

  const refList = Array.isArray(refs) ? refs : [refs];
  // `refs` is almost always an inline array literal at the call site, so
  // depending on it directly would tear down/rebuild the listeners on
  // every render — read the latest value from a ref instead.
  const refListRef = useLatest(refList);

  const eventsKey = events.join(',');

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') {
      return;
    }

    // The event's path is fixed when it is dispatched, so it still lists a
    // node that a handler removed before this listener ran, and it reaches
    // into open shadow roots, where `event.target` is retargeted to the host.
    // `contains` covers browsers that return no path.
    const isInside = (event: Event) => {
      const elements = refListRef.current
        .map(ref => ref?.current)
        .filter((element): element is HTMLElement => Boolean(element));
      const path = event.composedPath?.() ?? [];

      if (path.length > 0) {
        return elements.some(element => path.includes(element));
      }

      const target = event.target as Node | null;

      return (
        target !== null && elements.some(element => element.contains(target))
      );
    };

    const onPointerEvent = (event: Event) => {
      if (!event.target || isInside(event)) {
        return;
      }

      handlerRef.current(event as ClickOutsideEvent);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handlerRef.current(event);
      }
    };

    events.forEach(eventName => {
      document.addEventListener(eventName, onPointerEvent);
    });

    if (escape) {
      document.addEventListener('keydown', onKeyDown);
    }

    return () => {
      events.forEach(eventName => {
        document.removeEventListener(eventName, onPointerEvent);
      });

      if (escape) {
        document.removeEventListener('keydown', onKeyDown);
      }
    };
    // `events` is covered by `eventsKey` below instead of the array
    // itself, which (like `refs`) is usually a fresh literal every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, escape, eventsKey]);
};

export default useClickOutside;
