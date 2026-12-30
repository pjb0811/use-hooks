---
'@jbpark/use-hooks': minor
---

`useLocalStorage` and `useSessionStorage` return a third element, `removeValue`. It deletes the key, and every hook for that key in the tab returns its initial value again. While the key is unset, each hook returns its own current `initialValue`. The key stays unset until the setter is called or a hook for it mounts.
