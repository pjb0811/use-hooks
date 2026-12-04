---
'@jbpark/use-hooks': patch
---

`react-dom` is no longer a peer dependency: no hook imports it, so apps aren't asked to install it for this package. The package's `homepage` now points to the docs site, https://use-hooks-lab.vercel.app.
