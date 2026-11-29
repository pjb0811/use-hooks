---
'@jbpark/use-hooks': patch
---

`useEventListener`'s types accept an `HTMLElement` or `SVGElement` passed directly, a ref to an SVG element, and any other `EventTarget` (with `Event` as the handler's type). These targets already worked at runtime but were rejected by the type checker.
