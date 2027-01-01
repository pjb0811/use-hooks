---
'@jbpark/use-hooks': patch
---

Fix `useLocalStorage` and `useSessionStorage` keeping the old value after another document, such as another tab, calls `clear()` on the storage. They now return the initial value.
