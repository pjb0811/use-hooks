import { type RefObject, useEffect } from 'react';

import useLatest from './use-latest';

interface Options {
  capture?: boolean;
  passive?: boolean;
  once?: boolean;
  enabled?: boolean;
}

type EventListenerTarget = EventTarget | RefObject<EventTarget | null> | null;

function useEventListener<K extends keyof WindowEventMap>(
  type: K,
  handler: (event: WindowEventMap[K]) => void,
  options?: Options & { target?: Window | null },
): void;
function useEventListener<K extends keyof DocumentEventMap>(
  type: K,
  handler: (event: DocumentEventMap[K]) => void,
  options: Options & { target: Document | RefObject<Document | null> },
): void;
function useEventListener<
  T extends HTMLElement,
  K extends keyof HTMLElementEventMap,
>(
  type: K,
  handler: (event: HTMLElementEventMap[K]) => void,
  options: Options & { target: T | RefObject<T | null> | null },
): void;
function useEventListener<
  T extends SVGElement,
  K extends keyof SVGElementEventMap,
>(
  type: K,
  handler: (event: SVGElementEventMap[K]) => void,
  options: Options & { target: T | RefObject<T | null> | null },
): void;
// Any other target (`MediaQueryList`, `visualViewport`, a custom
// `EventTarget`), whose events have no map to look the type up in.
function useEventListener(
  type: string,
  handler: (event: Event) => void,
  options: Options & { target: EventListenerTarget },
): void;

// Resolves `target` (default `window`, or a raw EventTarget, or a
// RefObject pointing at one) and (de)registers `type` on it — the pair of
// addEventListener/removeEventListener calls duplicated across ui-kit
// (marquee item) and live-editor (error handlers). `handler` is read
// through a ref so a fresh function every render doesn't tear down and
// re-add the listener.
function useEventListener(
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

export default useEventListener;
