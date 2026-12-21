import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  type FakeResizeObserver,
  installResizeObserver,
  lastOf,
} from '../test-utils/observers';
import { useElementPosition } from './use-element-position';

const rect = (top: number, left = 0, width = 100, height = 50) =>
  ({
    x: left,
    y: top,
    top,
    left,
    width,
    height,
    right: left + width,
    bottom: top + height,
  }) as DOMRect;

describe('useElementPosition', () => {
  let Observer: typeof FakeResizeObserver;
  let element: HTMLDivElement;
  let current: DOMRect;

  beforeEach(() => {
    vi.useFakeTimers();
    Observer = installResizeObserver();
    current = rect(10);
    element = document.createElement('div');
    document.body.appendChild(element);
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() =>
      rect(current.top, current.left, current.width, current.height),
    );
  });

  afterEach(() => {
    element.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reads the rect of the element behind a ref on mount', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));

    expect(result.current).toMatchObject({ top: 10, width: 100, height: 50 });
  });

  it('is null while the ref is empty', () => {
    const ref: { current: HTMLDivElement | null } = { current: null };
    const { result } = renderHook(() => useElementPosition(ref));

    expect(result.current).toBeNull();
  });

  it('finds the element by a selector', () => {
    element.id = 'target';

    const { result } = renderHook(() => useElementPosition('#target'));

    expect(result.current).toMatchObject({ top: 10 });
  });

  it('updates on the next frame after a scroll', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));

    act(() => {
      current = rect(40);
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current?.top).toBe(10);

    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(result.current?.top).toBe(40);
  });

  it('measures once per frame however many events arrive', () => {
    const ref = { current: element };

    renderHook(() => useElementPosition(ref));

    const getRect = vi.mocked(element.getBoundingClientRect);
    const before = getRect.mock.calls.length;

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
      element.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(20);
    });

    expect(getRect.mock.calls.length - before).toBe(1);
  });

  it('measures again on the next frame after a burst', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(20);
    });
    act(() => {
      current = rect(90);
      window.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(20);
    });

    expect(result.current?.top).toBe(90);
  });

  it('drops a pending measurement on unmount', () => {
    const ref = { current: element };
    const { unmount } = renderHook(() => useElementPosition(ref));
    const getRect = vi.mocked(element.getBoundingClientRect);

    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    const before = getRect.mock.calls.length;

    unmount();
    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(getRect.mock.calls.length).toBe(before);
  });

  it('also catches the scroll of an ancestor container', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));
    const container = document.createElement('div');

    container.appendChild(element);
    document.body.appendChild(container);

    act(() => {
      current = rect(70);
      element.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(20);
    });

    expect(result.current?.top).toBe(70);

    container.remove();
  });

  it('updates after a window resize', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));

    act(() => {
      current = rect(10, 0, 300, 80);
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(20);
    });

    expect(result.current).toMatchObject({ width: 300, height: 80 });
  });

  it('keeps the same rect object when nothing changed', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));
    const before = result.current;

    act(() => {
      window.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(20);
    });

    expect(result.current).toBe(before);
  });

  it('watches the size of the element with a ResizeObserver', () => {
    const ref = { current: element };
    const { result } = renderHook(() => useElementPosition(ref));

    expect(lastOf(Observer.instances).observed.has(element)).toBe(true);

    act(() => {
      current = rect(10, 0, 500, 50);
      lastOf(Observer.instances).trigger();
    });

    expect(result.current?.width).toBe(500);
  });

  it('picks up a selector target that is added later', async () => {
    vi.useRealTimers();

    const { result } = renderHook(() => useElementPosition('#late'));

    expect(result.current).toBeNull();

    await act(async () => {
      element.id = 'late';
      document.body.appendChild(document.createElement('i'));
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    expect(result.current).toMatchObject({ top: 10 });
  });

  it('removes its listeners and observers on unmount', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const ref = { current: element };
    const { unmount } = renderHook(() => useElementPosition(ref));
    const observer = lastOf(Observer.instances);

    unmount();

    expect(remove.mock.calls.map(call => call[0])).toEqual(
      expect.arrayContaining(['scroll', 'resize']),
    );
    expect(observer.disconnected).toBe(true);
  });

  describe('with a getter', () => {
    it('reads the rect of the element the getter returns', () => {
      const { result } = renderHook(() => useElementPosition(() => element));

      expect(result.current).toMatchObject({ top: 10, width: 100 });
    });

    it('is null while the getter returns null', () => {
      const { result } = renderHook(() => useElementPosition(() => null));

      expect(result.current).toBeNull();
    });

    it('follows a getter that returns a different element later', () => {
      const other = document.createElement('div');

      document.body.appendChild(other);
      vi.spyOn(other, 'getBoundingClientRect').mockReturnValue(rect(200));

      let target: HTMLElement = element;
      const { result } = renderHook(() => useElementPosition(() => target));

      expect(result.current?.top).toBe(10);

      act(() => {
        target = other;
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(20);
      });

      expect(result.current?.top).toBe(200);
      expect(lastOf(Observer.instances).observed.has(other)).toBe(true);
      expect(lastOf(Observer.instances).observed.has(element)).toBe(false);

      other.remove();
    });

    it('measures on the frame after a render when the getter inputs change', () => {
      const other = document.createElement('div');

      document.body.appendChild(other);
      vi.spyOn(other, 'getBoundingClientRect').mockReturnValue(rect(300));

      const { result, rerender } = renderHook(
        ({ useOther }) =>
          useElementPosition(() => (useOther ? other : element)),
        { initialProps: { useOther: false } },
      );

      expect(result.current?.top).toBe(10);

      rerender({ useOther: true });
      act(() => {
        vi.advanceTimersByTime(20);
      });

      expect(result.current?.top).toBe(300);

      other.remove();
    });

    it('measures once per frame however many renders happen', () => {
      const { rerender } = renderHook(() => useElementPosition(() => element));
      const getRect = vi.mocked(element.getBoundingClientRect);

      act(() => {
        vi.advanceTimersByTime(20);
      });
      const before = getRect.mock.calls.length;

      rerender();
      rerender();
      rerender();
      act(() => {
        vi.advanceTimersByTime(20);
      });

      expect(getRect.mock.calls.length - before).toBe(1);
    });

    it('does not re-attach listeners when an inline getter is re-created', () => {
      const add = vi.spyOn(window, 'addEventListener');
      const { rerender } = renderHook(() => useElementPosition(() => element));
      const attached = add.mock.calls.length;
      const observer = lastOf(Observer.instances);

      rerender();
      rerender();

      expect(add.mock.calls.length).toBe(attached);
      expect(observer.disconnected).toBe(false);
      expect(Observer.instances).toHaveLength(1);
    });

    it('picks up a getter target that is added later', async () => {
      vi.useRealTimers();

      let target: HTMLElement | null = null;
      const { result } = renderHook(() => useElementPosition(() => target));

      // Let the frame scheduled after the first render pass first.
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
      });
      expect(result.current).toBeNull();

      await act(async () => {
        target = element;
        document.body.appendChild(document.createElement('i'));
        await new Promise(resolve => setTimeout(resolve, 50));
      });

      expect(result.current).toMatchObject({ top: 10 });
    });
  });

  describe('with a measure option', () => {
    it('uses the measured rect instead of getBoundingClientRect', () => {
      const measure = vi.fn(() => rect(5, 6, 7, 8));
      const ref = { current: element };
      const { result } = renderHook(() => useElementPosition(ref, { measure }));

      expect(measure).toHaveBeenCalledWith(element);
      expect(result.current).toMatchObject({
        top: 5,
        left: 6,
        width: 7,
        height: 8,
      });
      expect(element.getBoundingClientRect).not.toHaveBeenCalled();
    });

    it('uses the latest measure without re-attaching listeners', () => {
      const add = vi.spyOn(window, 'addEventListener');
      const ref = { current: element };
      const { result, rerender } = renderHook(
        ({ offset }) =>
          useElementPosition(ref, { measure: () => rect(offset) }),
        { initialProps: { offset: 1 } },
      );
      const attached = add.mock.calls.length;

      expect(result.current).toMatchObject({ top: 1 });

      rerender({ offset: 2 });
      act(() => {
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(20);
      });

      expect(result.current).toMatchObject({ top: 2 });
      expect(add.mock.calls.length - attached).toBe(0);
    });

    it('works together with a getter', () => {
      const { result } = renderHook(() =>
        useElementPosition(() => element, { measure: () => rect(42) }),
      );

      expect(result.current).toMatchObject({ top: 42 });
    });
  });
  describe('withElement', () => {
    it('returns the rect and the element it was measured from', () => {
      const ref = { current: element };
      const { result } = renderHook(() =>
        useElementPosition(ref, { withElement: true }),
      );

      expect(result.current.rect).toMatchObject({ top: 10 });
      expect(result.current.element).toBe(element);
    });

    it('follows a getter to a different element', () => {
      const other = document.createElement('div');

      document.body.appendChild(other);
      vi.spyOn(other, 'getBoundingClientRect').mockReturnValue(rect(80));

      let target = element;
      const { result, rerender } = renderHook(() =>
        useElementPosition(() => target, { withElement: true }),
      );

      target = other;
      rerender();
      act(() => {
        vi.advanceTimersByTime(20);
      });

      expect(result.current.element).toBe(other);
      expect(result.current.rect).toMatchObject({ top: 80 });

      other.remove();
    });

    it('sets the element to null when measure returns null', () => {
      const ref = { current: element };
      const { result } = renderHook(() =>
        useElementPosition(ref, { withElement: true, measure: () => null }),
      );

      expect(result.current).toEqual({ rect: null, element: null });
    });

    it('keeps the same object while nothing changes', () => {
      const ref = { current: element };
      const { result } = renderHook(() =>
        useElementPosition(ref, { withElement: true }),
      );
      const first = result.current;

      act(() => {
        window.dispatchEvent(new Event('resize'));
        vi.advanceTimersByTime(20);
      });

      expect(result.current).toBe(first);
    });

    it('still returns the rect alone without withElement', () => {
      const ref = { current: element };
      const { result } = renderHook(() => useElementPosition(ref));

      expect(result.current).toMatchObject({ top: 10 });
      expect(result.current).not.toHaveProperty('element');
    });
  });

  describe('mutation', () => {
    const wait = () => new Promise(resolve => setTimeout(resolve, 50));

    // Lets the measurement scheduled after the render run first, so only the
    // attribute change can pick up the new rect.
    const toggleHidden = async () => {
      await act(wait);
      await act(async () => {
        element.hidden = true;
        current = rect(70);
        await wait();
      });
    };

    it('measures again on an attribute change when asked to', async () => {
      vi.useRealTimers();

      const { result } = renderHook(() =>
        useElementPosition(() => element, {
          mutation: { attributes: true, attributeFilter: ['hidden'] },
        }),
      );

      await toggleHidden();

      expect(result.current).toMatchObject({ top: 70 });
    });

    it('ignores attribute changes by default', async () => {
      vi.useRealTimers();

      const { result, rerender } = renderHook(() =>
        useElementPosition('#watched'),
      );

      element.id = 'watched';
      rerender();
      await act(async () => {
        document.body.appendChild(document.createElement('i'));
        await wait();
      });
      expect(result.current).toMatchObject({ top: 10 });

      await toggleHidden();

      expect(result.current).toMatchObject({ top: 10 });
    });

    it('does not re-attach the observer for an inline mutation object', () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe');
      const { rerender } = renderHook(() =>
        useElementPosition(() => element, { mutation: { attributes: true } }),
      );
      const calls = observe.mock.calls.length;

      rerender();

      expect(observe.mock.calls.length).toBe(calls);
    });
  });
});
