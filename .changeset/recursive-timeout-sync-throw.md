---
'@jbpark/use-hooks': patch
---

`useRecursiveTimeout` keeps going when its callback throws synchronously. The error is logged and the next call is scheduled, as for a rejected promise. With `stopOnError: true`, the error is logged and the loop stops.
