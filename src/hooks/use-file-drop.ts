import { useCallback, useEffect, useRef, useState } from 'react';

import useLatest from './use-latest';

interface Options {
  onDrop?: (files: File[]) => void;
  /**
   * Comma-separated list, same format as the native <input accept>
   * attribute: extensions ('.png'), MIME types ('image/png'), or
   * wildcard subtypes ('image/*'). Unset accepts everything.
   */
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
}

const matchesAccept = (file: File, accept?: string): boolean => {
  if (!accept) {
    return true;
  }

  const patterns = accept
    .split(',')
    .map(pattern => pattern.trim())
    .filter(Boolean);

  if (patterns.length === 0) {
    return true;
  }

  return patterns.some(pattern => {
    if (pattern.startsWith('.')) {
      return file.name.toLowerCase().endsWith(pattern.toLowerCase());
    }

    if (pattern.endsWith('/*')) {
      return file.type.startsWith(pattern.slice(0, -1));
    }

    return file.type === pattern;
  });
};

/**
 * Turns the element attached to `dropRef` into a drop zone for files.
 * `onDrop` receives the dropped files that match `accept` (the `<input
 * accept>` format: `.png`, `image/png`, `image/*`), only the first one unless
 * `multiple` is true (the default), and isn't called when none match.
 * `isDragging` is true while files are dragged over the element, its
 * children included. `disabled` ignores drags and drops. Pair it with
 * `useFileToDataUrl` to read a dropped file.
 */
const useFileDrop = <T extends HTMLElement = HTMLElement>(
  options: Options = {},
) => {
  const { onDrop, accept, multiple = true, disabled = false } = options;

  const [isDragging, setIsDragging] = useState(false);
  // `dragleave` also fires when the pointer moves onto a child element
  // (which re-fires `dragenter` on the way back out), not just when it
  // truly leaves the drop target — an enter/leave counter (rather than a
  // plain boolean) is what avoids `isDragging` flickering off and back on
  // as the pointer crosses child element boundaries.
  const dragCounterRef = useRef(0);

  const onDropRef = useLatest(onDrop);
  const acceptRef = useLatest(accept);
  const multipleRef = useLatest(multiple);
  const disabledRef = useLatest(disabled);

  const [prevDisabled, setPrevDisabled] = useState(disabled);

  // Adjusted directly in render (React's "adjust state during render"
  // pattern) instead of an effect, so `isDragging` clears in the same
  // render `disabled` flips true rather than the render after. The
  // counter itself is a ref, not render output, so it's zeroed separately
  // below — refs may only be written in effects/handlers, never in render.
  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);

    if (disabled) {
      setIsDragging(false);
    }
  }

  useEffect(() => {
    if (disabled) {
      dragCounterRef.current = 0;
    }
  }, [disabled]);

  const cleanupRef = useRef<(() => void) | null>(null);

  const dropRef = useCallback(
    (node: T | null) => {
      cleanupRef.current?.();
      cleanupRef.current = null;

      if (!node) {
        return;
      }

      const onDragEnter = (event: DragEvent) => {
        if (disabledRef.current) {
          return;
        }
        event.preventDefault();
        dragCounterRef.current += 1;
        if (dragCounterRef.current === 1) {
          setIsDragging(true);
        }
      };

      const onDragLeave = (event: DragEvent) => {
        if (disabledRef.current) {
          return;
        }
        event.preventDefault();
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) {
          setIsDragging(false);
        }
      };

      // `preventDefault` here is what tells the browser this is a valid
      // drop target at all — without it, `drop` never fires.
      const onDragOver = (event: DragEvent) => {
        if (disabledRef.current) {
          return;
        }
        event.preventDefault();
      };

      const onDrop = (event: DragEvent) => {
        if (disabledRef.current) {
          return;
        }
        event.preventDefault();
        dragCounterRef.current = 0;
        setIsDragging(false);

        const fileList = event.dataTransfer?.files;

        if (!fileList || fileList.length === 0) {
          return;
        }

        let files = Array.from(fileList).filter(file =>
          matchesAccept(file, acceptRef.current),
        );

        if (!multipleRef.current) {
          files = files.slice(0, 1);
        }

        if (files.length > 0) {
          onDropRef.current?.(files);
        }
      };

      node.addEventListener('dragenter', onDragEnter);
      node.addEventListener('dragleave', onDragLeave);
      node.addEventListener('dragover', onDragOver);
      node.addEventListener('drop', onDrop);

      cleanupRef.current = () => {
        node.removeEventListener('dragenter', onDragEnter);
        node.removeEventListener('dragleave', onDragLeave);
        node.removeEventListener('dragover', onDragOver);
        node.removeEventListener('drop', onDrop);
        dragCounterRef.current = 0;
      };
    },
    [acceptRef, disabledRef, multipleRef, onDropRef],
  );

  return { dropRef, isDragging };
};

export default useFileDrop;
