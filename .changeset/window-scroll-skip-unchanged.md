---
'@jbpark/use-hooks': patch
---

`useWindowScroll` keeps its previous result when a scroll, resize or observer callback reports the same position, so it no longer re-renders the component on events that change nothing.
