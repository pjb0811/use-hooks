---
'@jbpark/use-hooks': minor
---

`useFullscreen` accepts `target: 'page'`, which shows the whole page full screen instead of the element behind `ref`. The page background and anything portaled to `body`, such as a dialog, stay visible. Without `target`, the hook works as before.
