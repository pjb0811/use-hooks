import { useCallback, useEffect, useState } from 'react';

interface Options {
  retryCount?: number;
  retryDelay?: number;
}

interface NaturalSize {
  width: number;
  height: number;
}

/**
 * Preloads the image at `src` and reports `loading`, `loaded`, `error` (an
 * `Error` whose `cause` is the failed load's event) and `naturalSize` once it
 * loads. A failed load is retried `retryCount` times, `retryDelay` ms apart
 * (0 times and 1000 ms by default), and `attemptCount` counts those retries.
 * `retry()` and a new `src` start over from the first attempt. Every reload
 * clears the previous result first, so `loaded` is `false` until the image
 * loads again. An empty `src` loads nothing.
 */
export const useImage = (src: string, options: Options = {}) => {
  const { retryCount = 0, retryDelay = 1000 } = options;

  const [loading, setLoading] = useState(() => Boolean(src));
  const [error, setError] = useState<Error | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [naturalSize, setNaturalSize] = useState<NaturalSize | null>(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [reloadToken, setReloadToken] = useState(0);
  const [prevTrigger, setPrevTrigger] = useState({
    src,
    attemptCount,
    retryCount,
    retryDelay,
    reloadToken,
  });

  // Resets the state during render (React's "adjust state during render"
  // pattern), so the render that starts a reload never reports the previous
  // result. The values compared here must match the effect's dependencies.
  const triggerChanged =
    prevTrigger.src !== src ||
    prevTrigger.attemptCount !== attemptCount ||
    prevTrigger.retryCount !== retryCount ||
    prevTrigger.retryDelay !== retryDelay ||
    prevTrigger.reloadToken !== reloadToken;

  if (triggerChanged) {
    setPrevTrigger({ src, attemptCount, retryCount, retryDelay, reloadToken });
    setLoading(Boolean(src));
    setLoaded(false);
    setError(null);
    setNaturalSize(null);

    // Only for a new `src`: an automatic retry is also a reload, and resetting
    // the count there would retry forever.
    if (prevTrigger.src !== src) {
      setAttemptCount(0);
    }
  }

  useEffect(() => {
    if (!src) {
      return;
    }

    let cancelled = false;
    let retryTimeoutId: ReturnType<typeof setTimeout> | undefined;

    const img = new Image();
    img.src = src;

    img.onload = () => {
      if (cancelled) {
        return;
      }
      setLoading(false);
      setLoaded(true);
      setError(null);
      // Readable for cross-origin images too — only pixel access needs CORS.
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    };

    img.onerror = event => {
      if (cancelled) {
        return;
      }
      setLoading(false);
      setLoaded(false);
      // `img.onerror`'s handler type is `OnErrorEventHandler`, so `event`
      // is typed `Event | string` even though the browser only ever
      // passes an `Event` here — that `Event` carries no useful failure
      // reason itself, so it's kept as `cause` rather than surfaced
      // directly as `error`.
      setError(new Error(`Failed to load image: ${src}`, { cause: event }));

      if (attemptCount < retryCount) {
        retryTimeoutId = setTimeout(() => {
          if (!cancelled) {
            setAttemptCount(prev => prev + 1);
          }
        }, retryDelay);
      }
    };

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
      if (retryTimeoutId) {
        clearTimeout(retryTimeoutId);
      }
    };
  }, [src, attemptCount, retryCount, retryDelay, reloadToken]);

  const retry = useCallback(() => {
    setAttemptCount(0);
    setReloadToken(token => token + 1);
  }, []);

  return {
    loading,
    error,
    loaded,
    naturalSize,
    retry,
    attemptCount,
  };
};
