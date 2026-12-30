import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
} from 'react';

import { useLatest } from './use-latest';

interface Options {
  /** How long the press has to last, in ms. */
  threshold?: number;
  /**
   * How far the pointer may move from where it went down before the press is
   * cancelled, in px, so a scroll gesture on a touch screen doesn't count.
   */
  moveTolerance?: number;
  /** Also treat holding Enter or Space on the focused element as a press. */
  keyboard?: boolean;
  /** With `false` the hook returns no handlers. */
  enabled?: boolean;
  /** Called when a press starts. */
  onStart?: () => void;
  /** Called when a press ends before `threshold`. */
  onCancel?: () => void;
}

interface Handlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyUp: (event: KeyboardEvent<HTMLElement>) => void;
  onBlur: () => void;
}

const NO_HANDLERS: Partial<Handlers> = {};

// How long a released touch or pen press waits for its `click`, in ms.
const CLICK_WAIT = 300;

const isPressKey = (key: string) => key === 'Enter' || key === ' ';

/**
 * Calls `callback` once a press on the element lasts `threshold` ms. Spread
 * `handlers` onto the element. Pointer events cover mouse, touch and pen;
 * only the primary button starts a press. Releasing, leaving, a
 * `pointercancel` or moving past `moveTolerance` before then cancels it.
 *
 * `isLongPressed()` is true from the moment `callback` fires until the click
 * that ends the press has been handled, so a click handler can skip that
 * click and no other. With a mouse or the keyboard it turns false in the task
 * after the release. On touch and pen the click can arrive later, so it turns
 * false in the task after that click, or 300 ms after the release if none
 * comes. On a `<button>`, Enter fires `click` on keydown, before any long
 * press, so only Space can be told apart that way.
 */
export const useLongPress = (
  callback: () => void,
  {
    threshold = 500,
    moveTolerance = 10,
    keyboard = false,
    enabled = true,
    onStart,
    onCancel,
  }: Options = {},
) => {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const isLongPressedRef = useRef(false);
  // The pressed element when its `click` can come in a later task than
  // `pointerup`, as on touch and pen; otherwise null.
  const lateClickTargetRef = useRef<HTMLElement | null>(null);
  // Drops the pending reset of `isLongPressedRef`, with its timer and listener.
  const cancelResetRef = useRef<(() => void) | null>(null);

  const callbackRef = useLatest(callback);
  const thresholdRef = useLatest(threshold);
  const moveToleranceRef = useLatest(moveTolerance);
  const onStartRef = useLatest(onStart);
  const onCancelRef = useLatest(onCancel);

  const result = useMemo(() => {
    const start = (
      point: { x: number; y: number } | null,
      lateClickTarget: HTMLElement | null = null,
    ) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      cancelResetRef.current?.();
      isLongPressedRef.current = false;
      startPointRef.current = point;
      lateClickTargetRef.current = lateClickTarget;
      onStartRef.current?.();

      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        isLongPressedRef.current = true;
        callbackRef.current();
      }, thresholdRef.current);
    };

    // Turns `isLongPressed()` false after the `click` that ends a long press,
    // so a later click isn't taken for it (#272). Without `clickTarget` that
    // is the next task. With it, it is the task after its next `click`, or
    // `CLICK_WAIT` ms after the release if none comes (#376).
    const scheduleReset = (clickTarget: HTMLElement | null) => {
      const reset = () => {
        cancelResetRef.current?.();
        isLongPressedRef.current = false;
      };

      // The wait starts in the next task, so slow work on release doesn't use
      // it up before the browser can send the click.
      let timeout = setTimeout(() => {
        if (clickTarget) {
          timeout = setTimeout(reset, CLICK_WAIT);
        } else {
          reset();
        }
      }, 0);

      const handleClick = () => {
        clearTimeout(timeout);
        timeout = setTimeout(reset, 0);
      };

      // Capture, so a child that stops propagation doesn't hide the click.
      clickTarget?.addEventListener('click', handleClick, true);

      cancelResetRef.current = () => {
        clearTimeout(timeout);
        clickTarget?.removeEventListener('click', handleClick, true);
        cancelResetRef.current = null;
      };
    };

    // Ends a press. One that is still waiting is cancelled. After a long
    // press, only the first call schedules the reset, because `pointerleave`
    // follows `pointerup` on touch.
    const end = (clickTarget: HTMLElement | null = null) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        onCancelRef.current?.();

        return;
      }

      if (isLongPressedRef.current && !cancelResetRef.current) {
        scheduleReset(clickTarget);
      }
    };

    // Ends a press that no `click` in a later task follows.
    const endWithoutLateClick = () => end();

    const pointerHandlers = {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (!event.isPrimary || event.button !== 0) {
          return;
        }

        start(
          { x: event.clientX, y: event.clientY },
          event.pointerType === 'mouse' ? null : event.currentTarget,
        );
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const point = startPointRef.current;

        if (!timeoutRef.current || !point) {
          return;
        }

        const distance = Math.hypot(
          event.clientX - point.x,
          event.clientY - point.y,
        );

        if (distance > moveToleranceRef.current) {
          end();
        }
      },
      onPointerUp: () => end(lateClickTargetRef.current),
      onPointerLeave: endWithoutLateClick,
      onPointerCancel: endWithoutLateClick,
    };

    const keyboardHandlers = {
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (isPressKey(event.key) && !event.repeat) {
          start(null);
        }
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (isPressKey(event.key)) {
          end();
        }
      },
      onBlur: endWithoutLateClick,
    };

    let handlers: Partial<Handlers> = pointerHandlers;

    if (!enabled) {
      handlers = NO_HANDLERS;
    } else if (keyboard) {
      handlers = { ...pointerHandlers, ...keyboardHandlers };
    }

    return {
      handlers,
      isLongPressed: () => isLongPressedRef.current,
    };
  }, [
    enabled,
    keyboard,
    callbackRef,
    thresholdRef,
    moveToleranceRef,
    onStartRef,
    onCancelRef,
  ]);

  // Drops a waiting press when the hook is disabled.
  useEffect(() => {
    if (enabled) {
      return;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [enabled]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      cancelResetRef.current?.();
    };
  }, []);

  return result;
};
