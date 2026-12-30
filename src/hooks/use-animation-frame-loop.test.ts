import { StrictMode } from 'react';
import { flushSync } from 'react-dom';

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAnimationFrameLoop } from './use-animation-frame-loop';

// A window whose frames run only when `frame(now)` is called, with `now` as
// their timestamp.
const createFakeWindow = () => {
  const queue = new Map<number, FrameRequestCallback>();
  let lastId = 0;

  const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
    lastId += 1;
    queue.set(lastId, callback);

    return lastId;
  });
  const cancelAnimationFrame = vi.fn((id: number) => {
    queue.delete(id);
  });

  return {
    view: {
      requestAnimationFrame,
      cancelAnimationFrame,
    } as unknown as Window,
    requestAnimationFrame,
    cancelAnimationFrame,
    pendingCount: () => queue.size,
    frame: (now: number) => {
      const callbacks = [...queue.values()];

      queue.clear();
      act(() => callbacks.forEach(callback => callback(now)));
    },
  };
};

type FakeWindow = ReturnType<typeof createFakeWindow>;

describe('useAnimationFrameLoop', () => {
  let fake: FakeWindow;

  beforeEach(() => {
    fake = createFakeWindow();
    vi.stubGlobal('requestAnimationFrame', fake.requestAnimationFrame);
    vi.stubGlobal('cancelAnimationFrame', fake.cancelAnimationFrame);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const renderLoop = (isRunning?: boolean) => {
    const callback = vi.fn<(elapsed: number) => void>();
    const view = renderHook(
      (props: { isRunning?: boolean }) =>
        useAnimationFrameLoop(callback, props),
      { initialProps: { isRunning } },
    );

    return {
      ...view,
      callback,
      elapsed: () => callback.mock.calls.map(([value]) => value),
    };
  };

  it('runs once per frame with the time since the first frame', () => {
    const { callback, elapsed } = renderLoop();

    expect(callback).not.toHaveBeenCalled();

    fake.frame(1000);
    fake.frame(1016);
    fake.frame(1050);

    expect(elapsed()).toEqual([0, 16, 50]);
    expect(fake.pendingCount()).toBe(1);
  });

  it('requests no frame while isRunning is false', () => {
    renderLoop(false);

    expect(fake.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('cancels the pending frame when isRunning becomes false', () => {
    const { rerender, elapsed } = renderLoop(true);

    fake.frame(1000);
    rerender({ isRunning: false });

    expect(fake.pendingCount()).toBe(0);

    fake.frame(1016);
    expect(elapsed()).toEqual([0]);
  });

  it('starts from 0 when isRunning becomes true again', () => {
    const { rerender, elapsed } = renderLoop(true);

    fake.frame(1000);
    fake.frame(1016);
    rerender({ isRunning: false });
    rerender({ isRunning: true });
    fake.frame(5000);
    fake.frame(5016);

    expect(elapsed()).toEqual([0, 16, 0, 16]);
  });

  it('cancels the pending frame on unmount', () => {
    const { unmount, elapsed } = renderLoop();

    fake.frame(1000);
    unmount();

    expect(fake.pendingCount()).toBe(0);

    fake.frame(1016);
    expect(elapsed()).toEqual([0]);
  });

  it('counts from 0 on the next frame after restart, without another frame request', () => {
    const { result, elapsed } = renderLoop();

    fake.frame(1000);
    fake.frame(1016);
    result.current.restart();

    expect(fake.pendingCount()).toBe(1);

    fake.frame(1032);
    fake.frame(1048);

    expect(elapsed()).toEqual([0, 16, 0, 16]);
  });

  it('does not start a loop that is off with restart', () => {
    const { result } = renderLoop(false);

    result.current.restart();

    expect(fake.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('lets the callback restart the loop', () => {
    const elapsed: number[] = [];
    const { result } = renderHook(() => {
      const loop = useAnimationFrameLoop(value => {
        elapsed.push(value);

        if (value >= 20) {
          loop.restart();
        }
      });

      return loop;
    });

    [1000, 1010, 1020, 1030, 1040].forEach(fake.frame);

    expect(elapsed).toEqual([0, 10, 20, 0, 10]);
    expect(result.current.restart).toBeTypeOf('function');
  });

  it('leaves no pending frame when the callback stops the loop synchronously', () => {
    const { rerender, callback } = renderLoop(true);

    callback.mockImplementation(() => {
      flushSync(() => rerender({ isRunning: false }));
    });
    fake.frame(1000);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(fake.pendingCount()).toBe(0);
  });

  it('keeps restart the same across renders', () => {
    const { result, rerender } = renderLoop(true);
    const { restart } = result.current;

    rerender({ isRunning: false });
    rerender({ isRunning: true });

    expect(result.current.restart).toBe(restart);
  });

  it('calls the callback from the latest render without restarting', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ callback }) => useAnimationFrameLoop(callback),
      { initialProps: { callback: first } },
    );

    fake.frame(1000);
    rerender({ callback: second });
    fake.frame(1016);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledExactlyOnceWith(16);
    expect(fake.cancelAnimationFrame).not.toHaveBeenCalled();
  });

  it('runs one loop in StrictMode', () => {
    const callback = vi.fn();

    renderHook(() => useAnimationFrameLoop(callback), { wrapper: StrictMode });
    fake.frame(1000);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(fake.pendingCount()).toBe(1);
  });

  describe('with a custom window', () => {
    it("uses that window's requestAnimationFrame", () => {
      const callback = vi.fn();
      const other = createFakeWindow();

      renderHook(() => useAnimationFrameLoop(callback, { window: other.view }));
      other.frame(1000);

      expect(callback).toHaveBeenCalledExactlyOnceWith(0);
      expect(fake.requestAnimationFrame).not.toHaveBeenCalled();
    });

    it('moves the loop to a new window and starts from 0', () => {
      const callback = vi.fn();
      const first = createFakeWindow();
      const second = createFakeWindow();
      const { rerender } = renderHook(
        ({ view }) => useAnimationFrameLoop(callback, { window: view }),
        { initialProps: { view: first.view } },
      );

      first.frame(1000);
      first.frame(1016);
      rerender({ view: second.view });

      expect(first.pendingCount()).toBe(0);

      // Each window has its own time origin, so this can be an earlier time.
      second.frame(50);

      expect(callback).toHaveBeenLastCalledWith(0);
    });
  });
});
