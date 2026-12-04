---
'@jbpark/use-hooks': patch
---

The Events & interaction and Timing hooks (`useEventListener`, `useDocumentVisibility`, `useIdle`, `useOnlineStatus`, `useBeforeUnload`, `useHoverOrFocusWithin`, `useClickOutside`, `useKeyPress`, `useRovingFocus`, `useLongPress`, `useSplitResize`, `useFileDrop`, `useFileToDataUrl`, `useDebouncedCallback`, `useDebouncedValue`, `useThrottledValue`, `useThrottledCallback`, `useTimeout`, `useInterval`, `useRecursiveTimeout`, `useAnimationFrameCallback`) and `useMultiSelect` ship JSDoc in their type declarations. The deprecated aliases `useDebounce` and `useThrottle` are marked `@deprecated`, so editors strike them through and point to `useDebouncedCallback` and `useThrottledValue`.
