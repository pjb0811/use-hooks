---
'@jbpark/use-hooks': patch
---

Fix `useImage` keeping state from the previous image when `src` changes. A new `src` now starts at `attemptCount` 0 and gets all of its retries, `loaded` is `false` while a new `src` or a `retry()` is loading, and an empty `src` clears the previous `error`.
