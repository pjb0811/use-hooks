---
'@jbpark/use-hooks': minor
---

`useAsync` returns `rerun`, which runs the task again with the same `deps`, for a "Retry" or "Refresh" button. It aborts a run that is still pending, keeps the last `value` while the new one is pending, and does nothing while `enabled` is false.
