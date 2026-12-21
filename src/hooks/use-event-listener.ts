import { type RefObject, useEffect } from 'react';

import { useLatest } from './use-latest';

interface Options {
  capture?: boolean;
  passive?: boolean;
  once?: boolean;
  enabled?: boolean;
}

type EventListenerTarget = EventTarget | RefObject<EventTarget | null> | null;

/**
 * Adds `handler` as a `type` listener on `target` and removes it on unmount.
 * `target` is `window` by default, or a document, an element, another
 * `EventTarget`, or a ref to one; an empty ref is retried every frame until
 * it is filled. `handler` is read from the latest render, so a new inline
 * function doesn't re-add the listener. `capture`, `passive` and `once` are
 * passed to `addEventListener`, and `enabled: false` removes the listener.
 */
export function useEventListener<K extends keyof WindowEventMap>(
  type: K,
  handler: (event: WindowEventMap[K]) => void,
  options?: Options & { target?: Window | null },
): void;
/** Listens on a document or a ref to one. See the first overload. */
export function useEventListener<K extends keyof DocumentEventMap>(
  type: K,
  handler: (event: DocumentEventMap[K]) => void,
  options: Options & { target: Document | RefObject<Document | null> },
): void;
/** Listens on an HTML element or a ref to one. See the first overload. */
export function useEventListener<
  T extends HTMLElement,
  K extends keyof HTMLElementEventMap,
>(
  type: K,
  handler: (event: HTMLElementEventMap[K]) => void,
  options: Options & { target: T | RefObject<T | null> | null },
): void;
/** Listens on an SVG element or a ref to one. See the first overload. */
export function useEventListener<
  T extends SVGElement,
  K extends keyof SVGElementEventMap,
>(
  type: K,
  handler: (event: SVGElementEventMap[K]) => void,
  options: Options & { target: T | RefObject<T | null> | null },
): void;
/**
 * Listens on any other target (`MediaQueryList`, `visualViewport`, a custom
 * `EventTarget`), whose events have no map to look the type up in, so the
 * handler receives a plain `Event`. See the first overload.
 */
export function useEventListener(
  type: string,
  handler: (event: Event) => void,
  options: Options & { target: EventListenerTarget },
): void;

export function useEventListener(
  type: string,
  handler: (event: Event) => void,
  options: Options & { target?: EventListenerTarget } = {},
) {
  const { target, capture, passive, once, enabled = true } = options;

  const handlerRef = useLatest(handler);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    let rafId: number | undefined;
    let resolvedTarget: EventTarget | null = null;

    const listener = (event: Event) => {
      handlerRef.current(event);
    };

    const attach = () => {
      if (cancelled) {
        return;
      }

      // A RefObject target can still be null right after mount (conditional
      // render, portal, lazy mount) — retry every frame until it's
      // populated instead of giving up on the first effect run. A raw
      // target or the default window has nothing to wait for.
      if (target && 'current' in target && !target.current) {
        rafId = requestAnimationFrame(attach);
        return;
      }

      resolvedTarget =
        target && 'current' in target
          ? target.current
          : (target ?? (typeof window === 'undefined' ? null : window));

      if (!resolvedTarget) {
        return;
      }

      resolvedTarget.addEventListener(type, listener, {
        capture,
        passive,
        once,
      });
    };

    attach();

    return () => {
      cancelled = true;
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
      }
      resolvedTarget?.removeEventListener(type, listener, { capture });
    };
  }, [type, target, capture, passive, once, enabled, handlerRef]);
}
