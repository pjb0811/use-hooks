---
'@jbpark/use-hooks': patch
---

`useKeyPress` matches combos such as `alt+k` and `shift+1` when the modifier turns `event.key` into a symbol (Option+K is `˚` on macOS, Shift+1 is `!`), by falling back to the physical key. It also ignores keys pressed while an input method composes text, so the Enter that commits Korean or Japanese input no longer fires an `enter` shortcut.
