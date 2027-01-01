import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLocalStorage } from './use-local-storage';

describe('useLocalStorage', () => {
  it('returns the initial value and seeds the key when it is unset', () => {
    const { result } = renderHook(() => useLocalStorage('key', 1));

    expect(result.current[0]).toBe(1);
    expect(localStorage.getItem('key')).toBe('1');
  });

  it('reads a value that is already stored', () => {
    localStorage.setItem('key', JSON.stringify({ a: 2 }));

    const { result } = renderHook(() => useLocalStorage('key', { a: 1 }));

    expect(result.current[0]).toEqual({ a: 2 });
  });

  it('writes a value and a functional update to storage', () => {
    const { result } = renderHook(() => useLocalStorage('key', 1));

    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    expect(localStorage.getItem('key')).toBe('5');

    act(() => result.current[1](value => value + 1));
    expect(result.current[0]).toBe(6);
    expect(localStorage.getItem('key')).toBe('6');
  });

  it('keeps two instances of the same key in sync', () => {
    const first = renderHook(() => useLocalStorage('key', 0));
    const second = renderHook(() => useLocalStorage('key', 0));

    act(() => first.result.current[1](3));

    expect(second.result.current[0]).toBe(3);
  });

  it('falls back to the initial value when the stored string is not valid JSON', () => {
    localStorage.setItem('key', '{not json');

    const { result } = renderHook(() => useLocalStorage('key', 'fallback'));

    expect(result.current[0]).toBe('fallback');
  });

  it('updates when another document changes the key', () => {
    const { result } = renderHook(() => useLocalStorage('key', 0));

    act(() => {
      localStorage.setItem('key', '9');
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'key',
          storageArea: localStorage,
        }),
      );
    });

    expect(result.current[0]).toBe(9);
  });

  // `localStorage.clear()` sends one `storage` event with a `null` key (#386).
  it('returns the initial value when another document clears the storage', () => {
    const { result } = renderHook(() => useLocalStorage('key', 0));

    act(() => result.current[1](5));
    act(() => {
      localStorage.clear();
      window.dispatchEvent(
        new StorageEvent('storage', { key: null, storageArea: localStorage }),
      );
    });

    expect(result.current[0]).toBe(0);
    expect(localStorage.getItem('key')).toBeNull();
  });

  it('logs and keeps the value when writing to storage fails', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    const { result } = renderHook(() => useLocalStorage('key', 1));

    act(() => result.current[1](2));

    expect(result.current[0]).toBe(1);
    expect(error).toHaveBeenCalled();

    setItem.mockRestore();
    error.mockRestore();
  });

  // Browsers throw a SecurityError from the `localStorage` getter itself when
  // site data is blocked or in a sandboxed iframe (#316).
  it('falls back to the initial value when the storage area cannot be read', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const getter = vi
      .spyOn(window, 'localStorage', 'get')
      .mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });
    const { result } = renderHook(() => useLocalStorage('blocked', 1));

    expect(result.current[0]).toBe(1);
    expect(() => act(() => result.current[1](2))).not.toThrow();
    expect(result.current[0]).toBe(1);
    expect(error).toHaveBeenCalled();

    getter.mockRestore();
    error.mockRestore();
  });

  it('falls back to the initial value when reading the key throws', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });
    const { result } = renderHook(() => useLocalStorage('unreadable', 'a'));

    expect(result.current[0]).toBe('a');

    getItem.mockRestore();
    error.mockRestore();
  });

  describe('removeValue', () => {
    it('deletes the key and returns the initial value', () => {
      const { result, rerender } = renderHook(() =>
        useLocalStorage('key', 'light'),
      );

      act(() => result.current[1]('dark'));
      act(() => result.current[2]());

      expect(result.current[0]).toBe('light');
      expect(localStorage.getItem('key')).toBeNull();

      rerender();

      expect(localStorage.getItem('key')).toBeNull();
    });

    it('updates every hook for the same key', () => {
      const first = renderHook(() => useLocalStorage('key', 0));
      const second = renderHook(() => useLocalStorage('key', 0));

      act(() => first.result.current[1](3));
      act(() => first.result.current[2]());

      expect(first.result.current[0]).toBe(0);
      expect(second.result.current[0]).toBe(0);
      expect(localStorage.getItem('key')).toBeNull();
    });

    it('lets setValue store a value again, starting from the initial value', () => {
      const { result } = renderHook(() => useLocalStorage('key', 1));

      act(() => result.current[1](5));
      act(() => result.current[2]());
      act(() => result.current[1](value => value + 1));

      expect(result.current[0]).toBe(2);
      expect(localStorage.getItem('key')).toBe('2');
    });

    it('seeds the key again when a hook for it mounts', () => {
      const { result, unmount } = renderHook(() => useLocalStorage('key', 1));

      act(() => result.current[2]());
      unmount();
      renderHook(() => useLocalStorage('key', 1));

      expect(localStorage.getItem('key')).toBe('1');
    });

    it('returns an initial value that changes after the removal', () => {
      const { result, rerender } = renderHook(
        ({ initialValue }) => useLocalStorage('key', initialValue),
        { initialProps: { initialValue: 'light' } },
      );

      act(() => result.current[2]());
      rerender({ initialValue: 'dark' });

      expect(result.current[0]).toBe('dark');
      expect(localStorage.getItem('key')).toBeNull();
    });

    it('gives each hook for the key its own initial value', () => {
      const first = renderHook(() => useLocalStorage('key', 'a'));
      const second = renderHook(() => useLocalStorage('key', 'b'));

      expect(second.result.current[0]).toBe('a');

      act(() => first.result.current[2]());

      expect(first.result.current[0]).toBe('a');
      expect(second.result.current[0]).toBe('b');
    });

    it('keeps one reference for an inline object initial value', () => {
      const { result, rerender } = renderHook(
        ({ size }) => useLocalStorage('key', { size }),
        { initialProps: { size: 1 } },
      );

      act(() => result.current[2]());
      const value = result.current[0];

      rerender({ size: 1 });
      expect(result.current[0]).toBe(value);

      rerender({ size: 2 });
      expect(result.current[0]).toEqual({ size: 2 });
    });

    it('keeps its identity across renders', () => {
      const { result, rerender } = renderHook(() => useLocalStorage('key', 1));
      const removeValue = result.current[2];

      rerender();

      expect(result.current[2]).toBe(removeValue);
    });

    it('logs and keeps the value when removing fails', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const removeItem = vi
        .spyOn(Storage.prototype, 'removeItem')
        .mockImplementation(() => {
          throw new DOMException('denied', 'SecurityError');
        });
      const { result } = renderHook(() => useLocalStorage('key', 1));

      act(() => result.current[1](2));
      act(() => result.current[2]());

      expect(result.current[0]).toBe(2);
      expect(error).toHaveBeenCalled();

      removeItem.mockRestore();
      error.mockRestore();
    });
  });
});
