---
'@jbpark/use-hooks': minor
---

Add `useIsClient`: it returns `false` on the server and during hydration, and `true` after, so content that only the browser knows can wait for `true` without a hydration mismatch. A component rendered only on the client gets `true` on its first render.
