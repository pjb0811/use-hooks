---
'@jbpark/use-hooks': patch
---

`useClickOutside` no longer treats a press inside the element as outside when the pressed node was removed during the event (a menu item that unmounts itself on press) or when the element is inside a shadow root. It now checks the event's path instead of `event.target`.
