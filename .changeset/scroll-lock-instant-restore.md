---
'@jbpark/use-hooks': patch
---

`useBodyScrollLock` restores the scroll position without animation on pages that set `scroll-behavior: smooth`. Before, releasing the lock scrolled the page from the top back to where it was.
