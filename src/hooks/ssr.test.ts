// @vitest-environment node
import { createElement, useRef } from 'react';
import { renderToString } from 'react-dom/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as hooks from './index';

type HookName = Extract<keyof typeof hooks, `use${string}`>;

/**
 * Renders a component that calls the hook with `renderToString` and returns
 * what the hook returned.
 */
const renderOnServer = <T>(useHook: () => T) => {
  const onRender = vi.fn<(result: T) => void>();

  const Probe = () => {
    onRender(useHook());

    return null;
  };

  renderToString(createElement(Probe));

  expect(onRender).toHaveBeenCalled();

  return onRender.mock.lastCall![0];
};

/** One call with ordinary arguments for every hook `index.ts` exports. */
const cases = {
  useAnimationFrameCallback: () => hooks.useAnimationFrameCallback(() => {}),
  useAnimationFrameLoop: () => hooks.useAnimationFrameLoop(() => {}),
  useAsync: () => hooks.useAsync(async () => 1, []),
  useBeforeUnload: () => hooks.useBeforeUnload(true),
  useBodyScrollLock: () => hooks.useBodyScrollLock(),
  useClickOutside: () =>
    hooks.useClickOutside(useRef<HTMLElement>(null), () => {}),
  useControllableState: () => hooks.useControllableState({ defaultValue: 1 }),
  useCopyToClipboard: () => hooks.useCopyToClipboard(),
  useDebounce: () => hooks.useDebounce(() => {}, { delay: 100 }),
  useDebouncedCallback: () =>
    hooks.useDebouncedCallback(() => {}, { delay: 100 }),
  useDebouncedValue: () => hooks.useDebouncedValue(1),
  useDocumentVisibility: () => hooks.useDocumentVisibility(),
  useElementPosition: () => hooks.useElementPosition(useRef<HTMLElement>(null)),
  useElementScroll: () => hooks.useElementScroll(),
  useEventListener: () => hooks.useEventListener('resize', () => {}),
  useFileDrop: () => hooks.useFileDrop(),
  useFileToDataUrl: () => hooks.useFileToDataUrl(),
  useFullscreen: () => hooks.useFullscreen(),
  useHash: () => hooks.useHash(),
  useHistoryState: () => hooks.useHistoryState(1),
  useHoverOrFocusWithin: () => hooks.useHoverOrFocusWithin(),
  useIdle: () => hooks.useIdle(1000),
  useImage: () => hooks.useImage('/image.png'),
  useIntersectionObserver: () => hooks.useIntersectionObserver(),
  useInterval: () => hooks.useInterval(() => {}, 1000),
  useIsClient: () => hooks.useIsClient(),
  useKeyPress: () => hooks.useKeyPress('mod+k', () => {}),
  useLatest: () => hooks.useLatest(1),
  useLocalStorage: () => hooks.useLocalStorage('key', 1),
  useLongPress: () => hooks.useLongPress(() => {}),
  useMap: () => hooks.useMap([['key', 1]]),
  useMediaQuery: () => hooks.useMediaQuery('(min-width: 1px)'),
  useMergedRef: () => hooks.useMergedRef(useRef<HTMLElement>(null), () => {}),
  useMultiSelect: () => hooks.useMultiSelect(3),
  useMutationObserver: () =>
    hooks.useMutationObserver(useRef<HTMLElement>(null), () => {}, {
      childList: true,
    }),
  useOnlineStatus: () => hooks.useOnlineStatus(),
  useOrientationLock: () => hooks.useOrientationLock(),
  usePendingCommit: () => hooks.usePendingCommit(1),
  usePrevious: () => hooks.usePrevious(1),
  useRecursiveTimeout: () => hooks.useRecursiveTimeout(() => {}, 1000),
  useResizeObserver: () => hooks.useResizeObserver(),
  useResponsiveSize: () => hooks.useResponsiveSize(),
  useRovingFocus: () => hooks.useRovingFocus({ count: 3 }),
  useScrollToElements: () => hooks.useScrollToElements(),
  useSessionStorage: () => hooks.useSessionStorage('key', 1),
  useSet: () => hooks.useSet([1]),
  useSplitResize: () => hooks.useSplitResize(),
  useStableValue: () => hooks.useStableValue({ a: 1 }),
  useThrottle: () => hooks.useThrottle(1),
  useThrottledCallback: () => hooks.useThrottledCallback(() => {}),
  useThrottledValue: () => hooks.useThrottledValue(1),
  useTimeout: () => hooks.useTimeout(() => {}, 1000),
  useToggle: () => hooks.useToggle(),
  useViewport: () => hooks.useViewport(),
  useWindowScroll: () => hooks.useWindowScroll(),
} satisfies Record<HookName, () => unknown>;

describe('server rendering', () => {
  // Node defines some of these itself, depending on its version. Without them,
  // a hook that reads one during render fails here too.
  beforeEach(() => {
    vi.stubGlobal('navigator', undefined);
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('sessionStorage', undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('has a case for every exported hook', () => {
    const hookNames = Object.keys(hooks).filter(name => name.startsWith('use'));

    expect(Object.keys(cases).sort()).toEqual(hookNames.sort());
  });

  it.each(Object.entries<() => unknown>(cases))(
    '%s renders without throwing',
    (_, useHook) => {
      expect(() => renderOnServer(useHook)).not.toThrow();
    },
  );

  describe('server values', () => {
    it('useDocumentVisibility is true', () => {
      expect(renderOnServer(() => hooks.useDocumentVisibility())).toBe(true);
    });

    it('useOnlineStatus is true', () => {
      expect(renderOnServer(() => hooks.useOnlineStatus())).toBe(true);
    });

    it('useIsClient is false', () => {
      expect(renderOnServer(() => hooks.useIsClient())).toBe(false);
    });

    it.each([true, false])('useMediaQuery is defaultValue (%s)', value => {
      const matches = renderOnServer(() =>
        hooks.useMediaQuery('(min-width: 1px)', { defaultValue: value }),
      );

      expect(matches).toBe(value);
    });

    it('useHash is an empty string', () => {
      const [hash] = renderOnServer(() => hooks.useHash());

      expect(hash).toBe('');
    });

    it('useLocalStorage is initialValue', () => {
      const [value] = renderOnServer(() =>
        hooks.useLocalStorage('key', 'initial'),
      );

      expect(value).toBe('initial');
    });

    it('useSessionStorage is initialValue', () => {
      const [value] = renderOnServer(() =>
        hooks.useSessionStorage('key', 'initial'),
      );

      expect(value).toBe('initial');
    });

    it('useFullscreen is not supported', () => {
      const { isSupported } = renderOnServer(() => hooks.useFullscreen());

      expect(isSupported).toBe(false);
    });

    it('useOrientationLock is not supported', () => {
      const { isSupported } = renderOnServer(() => hooks.useOrientationLock());

      expect(isSupported).toBe(false);
    });
  });
});
