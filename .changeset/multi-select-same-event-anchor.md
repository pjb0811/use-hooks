---
'@jbpark/use-hooks': patch
---

`useMultiSelect`'s shift `toggle` extends the range from the anchor set by a `toggle` earlier in the same event, instead of acting as a plain toggle. `toggle` also keeps its identity while the anchor moves; it changes only with `count`.
