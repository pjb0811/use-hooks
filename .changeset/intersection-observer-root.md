---
'@jbpark/use-hooks': patch
---

`useIntersectionObserver` reconnects when `root` changes from one element to another. It compared the options as JSON, where every element serializes to `{}`, so the observer kept the first root.
