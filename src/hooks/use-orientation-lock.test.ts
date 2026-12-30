import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useOrientationLock } from './use-orientation-lock';

// jsdom has no `screen.orientation`, so it is stubbed.
const nativeLock = vi.fn<(orientation: string) => Promise<void>>();
const nativeUnlock = vi.fn<() => void>();

const stubOrientation = (value: unknown) => {
  Object.defineProperty(screen, 'orientation', { configurable: true, value });
};

const createPendingLock = () => {
  let resolve = () => {};
  let reject: (reason: Error) => void = () => {};

  nativeLock.mockReturnValueOnce(
    new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    }),
  );

  return { resolve, reject };
};

describe('useOrientationLock', () => {
  beforeEach(() => {
    nativeLock.mockReset().mockResolvedValue(undefined);
    nativeUnlock.mockReset();
    stubOrientation({ lock: nativeLock, unlock: nativeUnlock });
  });

  afterEach(() => {
    Reflect.deleteProperty(screen, 'orientation');
  });

  it('passes the orientation on to the browser', async () => {
    const { result } = renderHook(() => useOrientationLock());

    expect(result.current.isSupported).toBe(true);

    await act(() => result.current.lock('landscape'));

    expect(nativeLock).toHaveBeenCalledExactlyOnceWith('landscape');
    expect(nativeLock.mock.contexts[0]).toBe(screen.orientation);
    expect(result.current.error).toBeNull();
  });

  it('releases the lock on unlock', async () => {
    const { result, unmount } = renderHook(() => useOrientationLock());

    await act(() => result.current.lock('landscape'));
    act(() => result.current.unlock());

    expect(nativeUnlock).toHaveBeenCalledTimes(1);

    unmount();

    expect(nativeUnlock).toHaveBeenCalledTimes(1);
  });

  it('stores a rejection in error until the next request', async () => {
    const { result } = renderHook(() => useOrientationLock());
    const failure = new TypeError('Not available');

    nativeLock.mockRejectedValueOnce(failure);
    await act(() => result.current.lock('landscape'));

    expect(result.current.error).toBe(failure);

    await act(() => result.current.lock('landscape'));

    expect(result.current.error).toBeNull();
  });

  it('wraps a rejection that is not an Error', async () => {
    const { result } = renderHook(() => useOrientationLock());

    nativeLock.mockRejectedValueOnce('denied');
    await act(() => result.current.lock('landscape'));

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('denied');
  });

  it('stores an error thrown by unlock', () => {
    const { result } = renderHook(() => useOrientationLock());
    const failure = new TypeError('Not allowed');

    nativeUnlock.mockImplementationOnce(() => {
      throw failure;
    });
    act(() => result.current.unlock());

    expect(result.current.error).toBe(failure);
  });

  it.each([
    ['screen.orientation', undefined],
    ['lock', { unlock: nativeUnlock }],
  ])('does nothing without %s', async (_, orientation) => {
    stubOrientation(orientation);

    const { result, unmount } = renderHook(() => useOrientationLock());

    expect(result.current.isSupported).toBe(false);

    await act(() => result.current.lock('landscape'));
    act(() => result.current.unlock());
    unmount();

    expect(nativeUnlock).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it('is not supported on the server', () => {
    const Probe = () => String(useOrientationLock().isSupported);

    expect(renderToString(createElement(Probe))).toBe('false');
  });

  it('keeps lock and unlock stable across renders', async () => {
    const { result } = renderHook(() => useOrientationLock());
    const first = result.current;

    nativeLock.mockRejectedValueOnce(new Error('denied'));
    await act(() => result.current.lock('landscape'));

    expect(result.current).not.toBe(first);
    expect(result.current.lock).toBe(first.lock);
    expect(result.current.unlock).toBe(first.unlock);
  });

  describe('unmounting', () => {
    it('releases a successful lock', async () => {
      const { result, unmount } = renderHook(() => useOrientationLock());

      await act(() => result.current.lock('landscape'));
      expect(nativeUnlock).not.toHaveBeenCalled();

      unmount();
      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });

    it('does not unlock without a successful lock', async () => {
      const unused = renderHook(() => useOrientationLock());
      const rejected = renderHook(() => useOrientationLock());

      nativeLock.mockRejectedValueOnce(new Error('denied'));
      await act(() => rejected.result.current.lock('landscape'));
      unused.unmount();
      rejected.unmount();

      expect(nativeUnlock).not.toHaveBeenCalled();
    });

    it('still releases the earlier lock after a later request fails', async () => {
      const { result, unmount } = renderHook(() => useOrientationLock());

      await act(() => result.current.lock('landscape'));
      nativeLock.mockRejectedValueOnce(new Error('denied'));
      await act(() => result.current.lock('portrait'));
      unmount();

      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });

    it("leaves another hook's newer lock alone", async () => {
      const first = renderHook(() => useOrientationLock());
      const second = renderHook(() => useOrientationLock());

      await act(() => first.result.current.lock('landscape'));
      await act(() => second.result.current.lock('portrait'));

      first.unmount();
      expect(nativeUnlock).not.toHaveBeenCalled();

      second.unmount();
      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });

    it('releases a pending lock once it succeeds', async () => {
      const { result, unmount } = renderHook(() => useOrientationLock());
      const pending = createPendingLock();
      const locked = result.current.lock('landscape');

      unmount();
      expect(nativeUnlock).not.toHaveBeenCalled();

      pending.resolve();
      await locked;
      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });

    it('makes a later lock call do nothing', async () => {
      const { result, unmount } = renderHook(() => useOrientationLock());

      unmount();
      await result.current.lock('landscape');

      expect(nativeLock).not.toHaveBeenCalled();
    });

    it('locks and releases under Strict Mode', async () => {
      const { result, unmount } = renderHook(() => useOrientationLock(), {
        reactStrictMode: true,
      });

      await act(() => result.current.lock('landscape'));
      expect(nativeLock).toHaveBeenCalledTimes(1);

      unmount();
      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });
  });

  describe('unlock during a pending lock', () => {
    it('does not report the aborted request', async () => {
      const { result } = renderHook(() => useOrientationLock());
      const pending = createPendingLock();

      await act(async () => {
        const locked = result.current.lock('landscape');

        result.current.unlock();
        pending.reject(new DOMException('Aborted', 'AbortError'));
        await locked;
      });

      expect(result.current.error).toBeNull();
    });

    it('releases the lock if it succeeds anyway', async () => {
      const { result } = renderHook(() => useOrientationLock());
      const pending = createPendingLock();

      await act(async () => {
        const locked = result.current.lock('landscape');

        result.current.unlock();
        nativeUnlock.mockClear();
        pending.resolve();
        await locked;
      });

      expect(nativeUnlock).toHaveBeenCalledTimes(1);
    });
  });
});
