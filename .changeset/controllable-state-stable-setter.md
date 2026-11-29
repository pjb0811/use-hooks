---
'@jbpark/use-hooks': patch
---

The setter returned by `useControllableState` keeps its identity across renders when `onChange` is passed inline; it changes only when the hook switches between controlled and uncontrolled. It calls the `onChange` from the latest render. `useRovingFocus` and `useSplitResize`, which build on it, benefit too.
