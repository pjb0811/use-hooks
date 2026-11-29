---
'@jbpark/use-hooks': patch
---

`useLocalStorage` and `useSessionStorage` no longer throw during render when the browser blocks storage access (site data turned off, a sandboxed iframe). They return the initial value and log the error instead.
