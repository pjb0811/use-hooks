---
'@jbpark/use-hooks': patch
---

Fix `useLongPress` on touch and pen, where `isLongPressed()` was already `false` when the click that ends a long press arrived, so a click handler written to skip that click ran anyway. It now stays `true` until that click has been handled, or for 300 ms after the release if no click comes. Mouse and keyboard behave as before.
