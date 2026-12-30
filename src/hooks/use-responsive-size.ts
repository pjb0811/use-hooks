import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useDebouncedCallback } from './use-debounced-callback';

type DefaultBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

type BreakpointInfo<Name extends string> = Record<Name, boolean> & {
  current: Name;
};

interface Options<Name extends string> {
  delay?: number;
  container?: HTMLElement | null;
  /**
   * Measure the viewport (window.innerWidth/innerHeight) instead of an
   * element/document.body. Useful when no `container`/ref is attached and
   * the breakpoint should reflect the viewport rather than document.body's
   * box, which can diverge from it if body has margin/transform.
   */
  viewport?: boolean;
  /**
   * Breakpoint names and the minimum width in px each one starts at, in any
   * order. Replaces the default table instead of adding to it. A width below
   * every minimum reports the smallest breakpoint. Compared by value, so an
   * inline object is fine. `current` can't be used as a name.
   */
  breakpoints?: Record<Name, number> & { current?: never };
}

const BREAKPOINTS = {
  xs: 0, // < 640px
  sm: 640, // >= 640px
  md: 768, // >= 768px
  lg: 1024, // >= 1024px
  xl: 1280, // >= 1280px
  '2xl': 1536, // >= 1536px
} as const;

const sortByWidth = <Name extends string>(breakpoints: Record<Name, number>) =>
  (Object.keys(breakpoints) as Name[]).sort(
    (a, b) => breakpoints[a] - breakpoints[b],
  );

const measureTarget = (target: HTMLElement) => ({
  width: target.offsetWidth,
  height: target.offsetHeight,
});

const measureViewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

/**
 * Tracks an element's size and the breakpoint for its width.
 * `breakpoint.current` is `'xs'` below 640 px, then `'sm'` (640), `'md'`
 * (768), `'lg'` (1024), `'xl'` (1280) or `'2xl'` (1536), and there is one
 * boolean per breakpoint, true only for the current one. Pass `breakpoints`
 * to use your own names and widths; both are typed from it.
 *
 * Attach `ref` to the element, or pass `container`; with neither,
 * `document.body` is measured. `viewport: true` measures the window instead.
 * The first size is measured before paint; later changes are debounced by
 * `delay` ms (100 by default).
 *
 * With custom `breakpoints`, leave out the type arguments: `ref` then accepts
 * any HTML element. TypeScript doesn't infer the names once the element type
 * is given.
 */
export const useResponsiveSize = <
  T extends HTMLElement,
  Name extends string = DefaultBreakpoint,
>(
  options?: Options<Name>,
) => {
  const {
    delay = 100,
    container,
    viewport = false,
    breakpoints = BREAKPOINTS as Record<string, number> as Record<Name, number>,
  } = options || {};

  const [element, setElement] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const observerRef = useRef<ResizeObserver | null>(null);
  const latestRef = useRef({ width: 0, height: 0 });
  const committedRef = useRef({ width: 0, height: 0 });

  const names = sortByWidth(breakpoints);
  const current =
    names.filter(name => size.width >= breakpoints[name]).at(-1) ?? names[0];
  const namesKey = JSON.stringify(names);

  // Depends on the names and the current one only, so the object keeps its
  // identity while neither changes.
  const breakpoint = useMemo(() => {
    const flags = Object.fromEntries(
      (JSON.parse(namesKey) as Name[]).map(name => [name, name === current]),
    );

    return { ...flags, current } as BreakpointInfo<Name>;
  }, [namesKey, current]);

  const ref = useCallback((node: T | null) => {
    setElement(node);
  }, []);

  const commit = useCallback(() => {
    const next = latestRef.current;

    if (
      committedRef.current.width === next.width &&
      committedRef.current.height === next.height
    ) {
      return;
    }

    committedRef.current = next;
    setSize(next);
  }, []);

  // Manual invocation only (`autoInvoke: false`) — reuses
  // useDebouncedCallback's machinery instead of duplicating it here.
  const debouncedCommit = useDebouncedCallback(commit, {
    delay,
    autoInvoke: false,
  });

  // Measure synchronously before paint so the very first render reflects
  // the real size/breakpoint instead of the `{0,0}`/`xs` placeholder —
  // only later updates (from the observer/listener below) go through the
  // debounced path.
  useLayoutEffect(() => {
    const measured = viewport
      ? measureViewport()
      : (() => {
          const target = container ?? element ?? document.body;
          return target ? measureTarget(target) : null;
        })();

    if (!measured) {
      return;
    }

    latestRef.current = measured;
    commit();
  }, [container, element, viewport, commit]);

  useEffect(() => {
    if (viewport) {
      const onResize = () => {
        latestRef.current = measureViewport();
        debouncedCommit();
      };

      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }

    const target = container ?? element ?? document.body;

    if (!target) {
      return;
    }

    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        latestRef.current = measureTarget(target);
        debouncedCommit();
      });
    });

    observerRef.current.observe(target);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [container, element, viewport, debouncedCommit]);

  return {
    size,
    breakpoint,
    ref,
  };
};
