---
'@jbpark/use-hooks': minor
---

Add `useAnimationFrameLoop`, which runs a callback on every animation frame while `isRunning` is true and passes it the milliseconds since the loop started. Turning `isRunning` off cancels the pending frame, and turning it on again starts from 0. `restart()` goes back to 0 while the loop runs, and the `window` option uses an iframe's `requestAnimationFrame`.
