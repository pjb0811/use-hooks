import { type RefObject, useEffect, useState } from 'react';

/**
 * Tracks the window's scroll position: `x` and `y` in px, and `percent.x` and
 * `percent.y` from 0 to 100 (rounded). It updates on scroll, shortly after a
 * resize or orientation change, and when the document's size changes. On iOS
 * the visual viewport's size is used.
 *
 * Pass `targetRef`, a ref to an element rendered inside another window (such
 * as a node portaled into an iframe), to track that window instead of the
 * host one. The hook waits for the ref to be filled.
 */
const useWindowScroll = (targetRef?: RefObject<Element | null>) => {
  const [state, setState] = useState({
    x: 0,
    y: 0,
    percent: {
      x: 0,
      y: 0,
    },
  });

  useEffect(() => {
    let cancelled = false;
    let rafId: number | undefined;
    let cleanup: (() => void) | undefined;

    const attach = () => {
      if (cancelled) {
        return;
      }

      // `targetRef.current` can still be null right after mount (e.g. a
      // conditionally-rendered or portaled node) — retry every frame
      // until it's populated instead of permanently falling back to the
      // host `window`.
      if (targetRef && !targetRef.current) {
        rafId = requestAnimationFrame(attach);
        return;
      }

      const target = targetRef?.current?.ownerDocument.defaultView ?? window;
      const doc = target.document;

      const calculate = () => {
        const x = target.scrollX || 0;
        const y = target.scrollY || 0;

        const isIOS = /iPad|iPhone|iPod/.test(target.navigator.userAgent);
        const visualViewport = target.visualViewport;

        const viewportWidth =
          isIOS && visualViewport ? visualViewport.width : target.innerWidth;

        const viewportHeight =
          isIOS && visualViewport ? visualViewport.height : target.innerHeight;

        const maxScrollX = Math.max(
          0,
          doc.documentElement.scrollWidth - viewportWidth,
        );
        const maxScrollY = Math.max(
          0,
          doc.documentElement.scrollHeight - viewportHeight,
        );

        const percentX =
          maxScrollX === 0 ? 0 : Math.min(100, (x / maxScrollX) * 100);
        const percentY =
          maxScrollY === 0 ? 0 : Math.min(100, (y / maxScrollY) * 100);

        // Rounded (not floored) so reaching the true bottom/right edge reads
        // as 100 instead of falling just short of it.
        const next = {
          x,
          y,
          percent: {
            x: Math.round(Math.max(0, percentX)),
            y: Math.round(Math.max(0, percentY)),
          },
        };

        // Scroll, resize and observer callbacks often report the same
        // position; keeping the previous object skips those re-renders.
        setState(previous =>
          previous.x === next.x &&
          previous.y === next.y &&
          previous.percent.x === next.percent.x &&
          previous.percent.y === next.percent.y
            ? previous
            : next,
        );
      };

      calculate();

      const onScroll = () => {
        calculate();
      };

      const onResize = () => {
        setTimeout(calculate, 100);
      };

      const onVisualViewportChange = () => {
        setTimeout(calculate, 50);
      };

      target.addEventListener('scroll', onScroll, { passive: true });
      target.addEventListener('resize', onResize);
      target.addEventListener('orientationchange', onResize);

      if (target.visualViewport) {
        target.visualViewport.addEventListener(
          'resize',
          onVisualViewportChange,
        );
      }

      // `resize`/`orientationchange` only fire for the viewport itself —
      // content that grows/shrinks the document height without resizing
      // the window (images loading, dynamic content) needs its own
      // observer to keep maxScrollY accurate.
      let resizeObserver: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => calculate());
        resizeObserver.observe(doc.documentElement);
      }

      cleanup = () => {
        target.removeEventListener('scroll', onScroll);
        target.removeEventListener('resize', onResize);
        target.removeEventListener('orientationchange', onResize);

        if (target.visualViewport) {
          target.visualViewport.removeEventListener(
            'resize',
            onVisualViewportChange,
          );
        }

        resizeObserver?.disconnect();
      };
    };

    attach();

    return () => {
      cancelled = true;
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
      }
      cleanup?.();
    };
  }, [targetRef]);

  return state;
};

export default useWindowScroll;
