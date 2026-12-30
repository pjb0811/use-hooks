---
'@jbpark/use-hooks': minor
---

Add `useOrientationLock`, which locks the screen orientation with `screen.orientation.lock`, for example to keep a full-screen game or video in landscape. It returns `{ isSupported, lock, unlock, error }`: a rejected request is stored in `error` instead of being thrown, and unmounting releases a lock that the hook made.
