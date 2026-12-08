import { useCallback, useMemo, useState } from 'react';

// The selection and the shift-select anchor live in one state, so a single
// updater reads and writes both: a shift toggle in the same event as the
// toggle before it sees the anchor that toggle set (#323).
interface SelectionState {
  selected: Set<number>;
  anchor: number | null;
}

const EMPTY_SELECTION: SelectionState = { selected: new Set(), anchor: null };

/**
 * Selects indices from a list of `count` items, for checkbox-style multiple
 * selection. `toggle(index)` adds or removes one index and makes it the
 * anchor; `toggle(index, true)` (a shift-click) selects the range from the
 * anchor to `index`, replacing the selection. `clear()` empties the
 * selection, `replace(indices)` sets it, and `isSelected(index)` checks one
 * index. Indices outside the list are ignored, and indices past a shrinking
 * `count` are dropped.
 */
const useMultiSelect = (count: number) => {
  const [state, setState] = useState<SelectionState>(EMPTY_SELECTION);
  const [prevCount, setPrevCount] = useState(count);

  // Clamp the stored selection and anchor themselves (not just the derived
  // `selected` view below) whenever `count` shrinks — otherwise
  // out-of-range indices and a stale anchor keep accumulating in state
  // indefinitely instead of actually being dropped. Adjusted directly in
  // render (React's "adjust state during render" pattern) instead of an
  // effect, so the clamp lands in the same render as the `count` change
  // rather than the render after — see
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes.
  if (count !== prevCount) {
    setPrevCount(count);
    setState(prev => {
      const selected = new Set(
        [...prev.selected].filter(index => index < count),
      );
      const anchor =
        prev.anchor !== null && prev.anchor >= count ? null : prev.anchor;

      if (selected.size === prev.selected.size && anchor === prev.anchor) {
        return prev;
      }

      return {
        selected:
          selected.size === prev.selected.size ? prev.selected : selected,
        anchor,
      };
    });
  }

  const rawSelected = state.selected;

  const selected = useMemo(() => {
    const next = new Set([...rawSelected].filter(index => index < count));

    return next.size === rawSelected.size ? rawSelected : next;
  }, [rawSelected, count]);

  const toggle = useCallback(
    (index: number, shiftKey = false) => {
      if (index < 0 || index >= count) {
        return;
      }

      setState(prev => {
        if (shiftKey && prev.anchor !== null) {
          const [start, end] =
            prev.anchor < index ? [prev.anchor, index] : [index, prev.anchor];

          // Range-select replaces the previous selection, matching the
          // usual file-explorer/table convention, instead of adding to
          // it — otherwise repeated shift-clicks just accumulate every
          // range ever selected rather than re-anchoring to the new one.
          const next = new Set<number>();

          for (let i = start; i <= end; i++) {
            next.add(i);
          }

          return { selected: next, anchor: index };
        }

        const next = new Set(prev.selected);

        if (next.has(index)) {
          next.delete(index);
        } else {
          next.add(index);
        }

        return { selected: next, anchor: index };
      });
    },
    [count],
  );

  const clear = useCallback(() => {
    setState(EMPTY_SELECTION);
  }, []);

  const replace = useCallback(
    (indices: Set<number>) => {
      setState(prev => ({
        selected: new Set(
          [...indices].filter(index => index >= 0 && index < count),
        ),
        anchor: prev.anchor,
      }));
    },
    [count],
  );

  const isSelected = useCallback(
    (index: number) => selected.has(index),
    [selected],
  );

  return {
    selected,
    isSelected,
    toggle,
    clear,
    replace,
  } as const;
};

export default useMultiSelect;
