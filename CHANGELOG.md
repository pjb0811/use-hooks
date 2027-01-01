# Changelog

## 4.10.1

### Patch Changes

- 9717082: `useRecursiveTimeout` keeps going when its callback throws synchronously. The error is logged and the next call is scheduled, as for a rejected promise. With `stopOnError: true`, the error is logged and the loop stops.
- 4f98a38: Fix `useLocalStorage` and `useSessionStorage` keeping the old value after another document, such as another tab, calls `clear()` on the storage. They now return the initial value.
- 87288d4: Fix `useImage` keeping state from the previous image when `src` changes. A new `src` now starts at `attemptCount` 0 and gets all of its retries, `loaded` is `false` while a new `src` or a `retry()` is loading, and an empty `src` clears the previous `error`.

## 4.10.0

### Minor Changes

- d5efea2: Add `useAnimationFrameLoop`, which runs a callback on every animation frame while `isRunning` is true and passes it the milliseconds since the loop started. Turning `isRunning` off cancels the pending frame, and turning it on again starts from 0. `restart()` goes back to 0 while the loop runs, and the `window` option uses an iframe's `requestAnimationFrame`.
- 9ef91e5: `useAsync` returns `rerun`, which runs the task again with the same `deps`, for a "Retry" or "Refresh" button. It aborts a run that is still pending, keeps the last `value` while the new one is pending, and does nothing while `enabled` is false.
- 3ed1e8f: `useResponsiveSize` takes a `breakpoints` option, an object of names and minimum widths that replaces the default Tailwind table. `breakpoint.current` and the boolean flags are typed from its names, and an inline object doesn't change the result's identity.
- a2e957a: `useFullscreen` accepts `target: 'page'`, which shows the whole page full screen instead of the element behind `ref`. The page background and anything portaled to `body`, such as a dialog, stay visible. Without `target`, the hook works as before.
- 3e0afdd: Add `useOrientationLock`, which locks the screen orientation with `screen.orientation.lock`, for example to keep a full-screen game or video in landscape. It returns `{ isSupported, lock, unlock, error }`: a rejected request is stored in `error` instead of being thrown, and unmounting releases a lock that the hook made.
- 35bb859: `useLocalStorage` and `useSessionStorage` return a third element, `removeValue`. It deletes the key, and every hook for that key in the tab returns its initial value again. While the key is unset, each hook returns its own current `initialValue`. The key stays unset until the setter is called or a hook for it mounts.

### Patch Changes

- e61c851: `useBodyScrollLock` restores the scroll position without animation on pages that set `scroll-behavior: smooth`. Before, releasing the lock scrolled the page from the top back to where it was.
- b5f2b5b: Fix `useLongPress` on touch and pen, where `isLongPressed()` was already `false` when the click that ends a long press arrived, so a click handler written to skip that click ran anyway. It now stays `true` until that click has been handled, or for 300 ms after the release if no click comes. Mouse and keyboard behave as before.

## 4.9.0

### Minor Changes

- 92b0500: Add `useIsClient`: it returns `false` on the server and during hydration, and `true` after, so content that only the browser knows can wait for `true` without a hydration mismatch. A component rendered only on the client gets `true` on its first render.

## 4.8.2

### Patch Changes

- 32cc4c4: `useIntersectionObserver` reconnects when `root` changes from one element to another. It compared the options as JSON, where every element serializes to `{}`, so the observer kept the first root.
- 801271b: The Events & interaction and Timing hooks (`useEventListener`, `useDocumentVisibility`, `useIdle`, `useOnlineStatus`, `useBeforeUnload`, `useHoverOrFocusWithin`, `useClickOutside`, `useKeyPress`, `useRovingFocus`, `useLongPress`, `useSplitResize`, `useFileDrop`, `useFileToDataUrl`, `useDebouncedCallback`, `useDebouncedValue`, `useThrottledValue`, `useThrottledCallback`, `useTimeout`, `useInterval`, `useRecursiveTimeout`, `useAnimationFrameCallback`) and `useMultiSelect` ship JSDoc in their type declarations. The deprecated aliases `useDebounce` and `useThrottle` are marked `@deprecated`, so editors strike them through and point to `useDebouncedCallback` and `useThrottledValue`.
- 49fe5e4: The Scroll & position and Observers hooks (`useWindowScroll`, `useElementScroll`, `useElementPosition`, `useResponsiveSize`, `useViewport`, `useScrollToElements`, `useBodyScrollLock`, `useIntersectionObserver`, `useResizeObserver`, `useMutationObserver`) ship JSDoc in their type declarations, so editors show what each hook does and what its options mean on hover.
- fe318ff: The State and Utility hooks (`useLocalStorage`, `useSessionStorage`, `useHistoryState`, `useControllableState`, `useHash`, `usePendingCommit`, `usePrevious`, `useToggle`, `useSet`, `useMap`, `useMergedRef`, `useImage`, `useAsync`, `useMediaQuery`, `useFullscreen`, `useCopyToClipboard`, `useLatest`, `useStableValue`) ship JSDoc in their type declarations, so editors show what each hook does and what its options mean on hover.
- a31a032: `useMultiSelect`'s shift `toggle` extends the range from the anchor set by a `toggle` earlier in the same event, instead of acting as a plain toggle. `toggle` also keeps its identity while the anchor moves; it changes only with `count`.
- 08cd65c: `react-dom` is no longer a peer dependency: no hook imports it, so apps aren't asked to install it for this package. The package's `homepage` now points to the docs site, https://use-hooks-lab.vercel.app.

## 4.8.1

### Patch Changes

- cd8815a: `useClickOutside` no longer treats a press inside the element as outside when the pressed node was removed during the event (a menu item that unmounts itself on press) or when the element is inside a shadow root. It now checks the event's path instead of `event.target`.
- 754c3c0: The setter returned by `useControllableState` keeps its identity across renders when `onChange` is passed inline; it changes only when the hook switches between controlled and uncontrolled. It calls the `onChange` from the latest render. `useRovingFocus` and `useSplitResize`, which build on it, benefit too.
- 3e1fe6d: `useEventListener`'s types accept an `HTMLElement` or `SVGElement` passed directly, a ref to an SVG element, and any other `EventTarget` (with `Event` as the handler's type). These targets already worked at runtime but were rejected by the type checker.
- e8046c3: `useKeyPress` matches combos such as `alt+k` and `shift+1` when the modifier turns `event.key` into a symbol (Option+K is `˚` on macOS, Shift+1 is `!`), by falling back to the physical key. It also ignores keys pressed while an input method composes text, so the Enter that commits Korean or Japanese input no longer fires an `enter` shortcut.
- 0d26ff0: `useLocalStorage` and `useSessionStorage` no longer throw during render when the browser blocks storage access (site data turned off, a sandboxed iframe). They return the initial value and log the error instead.
- 2dbd5b7: `useWindowScroll` keeps its previous result when a scroll, resize or observer callback reports the same position, so it no longer re-renders the component on events that change nothing.

## 4.8.0

### Minor Changes

- dfba790: Add `replace` to `useHistoryState`: it changes the current value without adding an undo step, so a run of changes (such as a burst of typing) undoes in one step. Like `setValue`, it drops the redo history and ignores a value equal to the current one.

## 4.7.0

### Minor Changes

- b7cf67a: Add `useAsync` for running an async task after commit whenever its `deps` change and keeping `{ value, error, status }` in state. A run whose `deps` changed, that was disabled or whose component unmounted gets its `AbortSignal` aborted and its result ignored, and `value` stays while a new run is pending.
- 50a3111: Add `useBeforeUnload` for asking the browser to confirm before the page unloads while `enabled` is true, e.g. while there are unsaved changes. No `beforeunload` listener is attached while it is false.
- dae83c4: Add `useFullscreen` for showing an element full screen with the Fullscreen API. It returns `isFullscreen` (kept in sync with `fullscreenchange`, including Esc), `isSupported`, `enter`, `exit`, `toggle` and the last rejected request as `error`, and is SSR-safe.
- 91b6504: Add `useMap` for key-value pairs held in state, the `useSet` counterpart: `set`, `update`, `delete`, `setAll` and `clear` produce a new `Map` on every change, keep the current one when nothing changes, and keep one identity for the life of the component.
- 644049b: Add `useRovingFocus` for a roving tabindex: one Tab stop for a group of items, with the arrow keys for the orientation, Home and End moving focus between them. It remembers the item the user left, skips disabled items, wraps with `loop`, swaps Left and Right in a right-to-left container, and supports a controlled `activeIndex`.
- 359fabb: Add `useSplitResize` for resizing two panes with a separator by pointer (mouse, touch, pen) or keyboard, in percent of the container. It supports side-by-side and stacked layouts, right-to-left containers, a controlled `size`, and `onResizeEnd` for persisting the size.

## 4.6.0

### Minor Changes

- 05f075d: Add two options to `useElementPosition`: `withElement: true` returns `{ rect, element }` with the target the last measurement used, and `mutation` adds `MutationObserver` options (such as attribute changes) to the DOM watch for selector and getter targets. Calls without them are unchanged.

### Patch Changes

- c7c5902: Fix `useHash` so `setHash('')` removes the `#` from the URL without `replace` too, as it already did with `{ replace: true }`. The docs now note that a hash changed elsewhere with `history.pushState` or `replaceState` isn't seen until the next `hashchange`.
- 70412c2: Fix `useLongPress` so `isLongPressed()` turns false in the task after a long press is released. Only the click that ends the long press reads `true`; a later click, such as one from the keyboard, is no longer skipped.
- 5a9601b: Fix `usePendingCommit` so a write lasts until the end of the task it was made in at most. A change the parent rejects without re-rendering no longer comes back on the next edit; commits in the same task still build on each other.

## 4.5.0

### Minor Changes

- 5bfecd3: Add `useSet`, which holds a `Set` of keys in state with `add`, `delete`, `toggle` (with an optional `force`), `set` and `clear`. Every change produces a new `Set`, an action that changes nothing keeps the current one, and the actions keep one identity.

## 4.4.0

### Minor Changes

- 48b119a: Add `useHash`, which returns the URL hash without the `#` and a setter for it (`{ replace: true }` replaces the history entry), shared by every component through `useSyncExternalStore`.
- cf209b5: Add `useIdle`, which returns whether the user has done nothing for `timeout` ms, counting pointer, key, wheel and touch events on `window` (or custom `events`) and the page becoming visible as activity, without re-rendering on activity while already active.
- 3b71781: Add `useLongPress`, which calls a callback once a pointer press (or, with `keyboard: true`, holding Enter or Space) lasts `threshold` ms, cancels on release, leave or movement past `moveTolerance`, and reports `isLongPressed()` so a click handler can skip the click that ends a long press.
- 8cafdf1: Add `useOnlineStatus`, which returns whether the browser has a network connection (`navigator.onLine`) and follows the `online` and `offline` events.
- f85aa23: Add `usePendingCommit`, which keeps a controlled component's last commit until the parent renders again so two commits in the same tick build on each other.
- a10f319: Add `useStableValue`, which keeps an object or array's previous reference while the new value is shallowly equal (or equal by a custom `isEqual`), so an inline prop keeps one identity until its contents change.

## 4.3.0

### Minor Changes

- efaae3d: Add `useAnimationFrameCallback`, which runs a callback once per animation frame with the arguments of the last call and returns `[schedule, cancel]`. `useElementPosition` now uses it, so a burst of scroll, resize and DOM events measures the element once per frame instead of once per event.
- 44892b5: Add `useCopyToClipboard`, which copies text with `navigator.clipboard.writeText` and returns `{ copy, copied, error }`. `copied` resets after `resetDelay` ms, each copy restarts that time, and the timer is cleared on unmount.
- 4c62e7d: Add `useDocumentVisibility`, which returns whether the page is visible, for pausing timers and polling while a tab is in the background.
- 55b720c: Add `useHoverOrFocusWithin`, which tracks hover and focus-within as separate flags and returns `{ active, hovered, focusWithin, handlers }`. `active` stays true while either one is, and moving focus between two children of the container does not toggle it.
- 375f4b3: Add `useLatest`, which returns a ref that always holds the value from the latest committed render, for callbacks set up once (timers, listeners, observers) that must read the newest props.
- 0e0a397: Add `useSessionStorage`, the `sessionStorage` counterpart of `useLocalStorage`. Both hooks now share one internal factory, with a separate cache and subscriber list per storage area.
- ade2254: `useElementPosition` now accepts a getter function in addition to a ref or a CSS selector, and a `measure` option that replaces `getBoundingClientRect()`. A getter is called on every measurement and after every render, so it can return a different element over time. Existing ref and selector calls behave as before.

### Patch Changes

- 91de8ff: Fix `useKeyPress` throwing `closest is not a function` when the `ignore` option is set and the `keydown` event target is `window` or `document`. Such an event is now never treated as inside an ignored element.

## 4.2.0

### Minor Changes

- a8d5554: Let `useImage` report the loaded image's intrinsic size.

  - The hook now also returns `naturalSize`, `{ width, height }` read from the
    image's `naturalWidth`/`naturalHeight` once it loads, so callers no longer
    need a second `new Image()` for the same URL to reserve an aspect ratio.
  - It is `null` while loading, after an error, and for an empty `src`, and it
    resets in the same render as `loading` when `src`, the retry options or
    `retry()` trigger a reload, so a previous image's size is never reported for
    the next one.
  - Additive: no new option, and existing return values are unchanged.

## 4.1.0

### Minor Changes

- 069bd0a: Add `useMediaQuery`, which subscribes to a CSS media query through
  `matchMedia` and re-renders when it starts or stops matching. It covers the
  conditions element size can't express — `prefers-color-scheme`,
  `prefers-reduced-motion`, `orientation` — which `useResponsiveSize`'s
  element-measured breakpoints don't reach. The subscription runs through
  `useSyncExternalStore`, so the value stays consistent with concurrent
  rendering, and `matchMedia`'s absence during SSR falls back to the
  `defaultValue` option (`false` unless set) until the real value is readable on
  the client. An optional `target` (a ref or an element) evaluates the query
  against that element's window instead of the host one, for previews rendered
  into an iframe or a portal. Extracted from a copy in `@jbpark/ui-kit`, whose
  `useSystemPrefersDark` had hand-rolled the same `matchMedia` wiring.
- a949eaa: Let `useDebouncedCallback` act on a call that is still waiting.

  - The returned function now has `flush()`, which runs a waiting call right
    away, and `cancel()`, which drops it. Both do nothing when no call is
    waiting. The function keeps its stable identity and can still be called as
    before.
  - A new `flushOnUnmount` option runs a waiting call when the component
    unmounts, with the latest callback, instead of dropping it. The default is
    unchanged: a waiting call is dropped on unmount.
  - The `DebouncedCallback` type is exported for the returned function.

## 4.0.2

### Patch Changes

- 519e551: `useBodyScrollLock` no longer blanks the page while the lock is held. It set
  `overflow: hidden` on the body in addition to the root element, and because the
  body is also given `position: fixed; top: -<scrollY>px`, that clip box sits
  entirely above the viewport for any lock taken below the top of the page — so
  every bit of page content was clipped away and the modal appeared to float over
  an empty backdrop. A `position: fixed` overlay escapes ancestor clipping, which
  is why the symptom looked like an opaque overlay rather than a rendering bug.
  The root element keeps `overflow: hidden`, which is what actually suppresses the
  scrollbar, and the lock itself is unchanged.
- 670d894: `useScrollToElements` now scrolls the target's nearest scrollable ancestor when
  `offset` is set, instead of falling straight back to `window`. Passing `offset`
  used to silently change _what_ scrolls: without it the hook delegates to
  `scrollIntoView`, which walks up to the element's own scroll container, while
  with it the hook moved the page even when the element lived inside a scrollable
  box — so the box never moved and the target never came into view. The lookup
  matches `scrollIntoView`'s: the nearest ancestor whose computed `overflow-y` is
  `auto`, `scroll`, or `overlay` and that actually overflows, with `window` as the
  final fallback. The `container` option still takes precedence and is now only
  needed when the right scroller isn't an ancestor.

## 4.0.1

### Patch Changes

- a0bd290: Fix internal implementation of useDebouncedCallback, useThrottledCallback, useMultiSelect, useFileDrop, and useImage to satisfy React's render-purity rules (no ref reads/writes or synchronous setState during render). No public API changes — prop-driven state resets (e.g. clamping useMultiSelect on a count shrink, useFileDrop's isDragging on disabled) now land in the same render as their trigger instead of the render after, removing a brief stale-state flash.

## 4.0.0

### Major Changes

- 28bd1ca: `useClickOutside`'s `escape` option now defaults to `false` (previously `true`). This is a behavior change for any caller relying on the 3.0.0 default: Escape no longer closes the referenced element(s) unless you pass `escape: true` explicitly.

### Minor Changes

- a82b668: Added retry logic for attaching event listeners to null targets, ensuring they are attached as soon as the target is available.
- 663926f: Add human-friendly key aliases to `use-key-press` hook, allowing callers to write `'space'` instead of a literal `' '` or `'esc'` for Escape.
- 528358f: Add support for function refs that return their own cleanup, improving compatibility with React 19.
- 0f09c15: Add support for custom box sizing to the useResizeObserver hook, allowing users to observe the border-box or content-box size of an element.
- 3af2f10: Add symmetric naming across debounce/throttle family, deprecate useDebounce and useThrottle in favor of useDebouncedCallback and useThrottledValue

## 3.0.0

### Major Changes

- 398a0e0: `useImage`'s `error` is now a real `Error` instead of `string | Event | null` — the `string` branch was never actually set (a leftover from `OnErrorEventHandler`'s type, not real behavior), and a bare `Event` carries no useful failure reason. The original event is attached as `error.cause` if you need it.

  Also exposes `attemptCount` (previously internal-only state) for building retry UI.

  ```ts
  // before
  const { loading, error, loaded, retry } = useImage(src, { retryCount: 1 });
  // error: string | Event | null
  
  // after
  const { loading, error, loaded, retry, attemptCount } = useImage(src, {
    retryCount: 1,
  });
  // error: Error | null, error.message is a real description, error.cause is the original event
  ```

- 175cc8d: Removed `useTimeline`. It had zero consumers across both apps that depend on this library, was by far the largest hook (self-contained animation DSL driving inline styles via DOM selectors, plus a global, irreversible `CSS.registerProperty` registration), and duplicated capabilities already covered by GSAP/motion in those apps. If you were importing it directly, pin to `2.x` or bring the implementation into your own project.
- b1a3f99: Redesigned `useScrollToElements`'s API from index-based registration (`elementRefs`/`setElementRef(el, index)`/`scrollToElement(index)`) to key-based (`register(key)`/`scrollTo(key, options)`):
  - String keys instead of array indices — no more mismatches when a list is reordered/filtered, and no leftover `null` holes when an item is removed (registration is now a `Map`, cleaned up automatically on unmount).
  - `elementRefs` is no longer exposed — it was a leaked implementation detail.
  - Options can now be passed per-call to `scrollTo`, not just once at the hook level.
  - The `offset` scroll path no longer assumes `window` is the scrolling container — pass `container` (an element or ref) to scroll a modal's own scrollable body, an iframe's body, etc. instead.

  ```ts
  // before
  const { setElementRef, scrollToElement } = useScrollToElements({ offset: 16 });
  <div ref={el => setElementRef(el, index)} />;
  scrollToElement(index);
  
  // after
  const { register, scrollTo } = useScrollToElements({ offset: 16 });
  <div ref={register('section-1')} />;
  scrollTo('section-1');
  ```

- f75d003: Redesigned `useClickOutside` to take the "inside" ref(s) as an argument instead of creating and returning one:
  - Accepts a single ref or an array of refs — lets you exclude both a trigger element and a separately-mounted panel (e.g. a portaled dropdown/popover), which fixes the classic bug where clicking the trigger to close something re-opens it because the trigger itself registers as an "outside" click.
  - Switched the default listened event from `mousedown` + `touchstart` (which can double-fire a handler on touch devices) to `pointerdown` alone; still configurable via the new `events` option.
  - Added an `escape` option (default `true`) to also close on the Escape key.

  ```ts
  // before
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open);
  <div ref={ref} />
  
  // after
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useClickOutside([triggerRef, panelRef], () => setOpen(false), { enabled: open });
  <button ref={triggerRef} />
  <div ref={panelRef} />
  ```

- d851c93: Redesigned `useIntersectionObserver`'s return shape and added missing capabilities:
  - Returns `[ref, { entry, isIntersecting }]` instead of `[ref, entry]` — nearly every consumer only read `entry?.isIntersecting` anyway (ui-kit's infinite scroll included).
  - Added `freezeOnceVisible` — disconnects for good the first time the target becomes intersecting, covering the common "seen once, that's enough" case (lazy loading, entrance animations, infinite-scroll triggers) that previously needed the consumer to track their own "already fired" flag.
  - `options` (threshold/rootMargin/root) is now actually reactive — previously captured once and never reconnected, so it could never be changed at runtime despite looking like a normal prop.

  ```ts
  // before
  const [ref, entry] = useIntersectionObserver({ threshold: 0.5 });
  entry?.isIntersecting;
  
  // after
  const [ref, { isIntersecting }] = useIntersectionObserver({
    threshold: 0.5,
    freezeOnceVisible: true,
  });
  ```

### Minor Changes

- 43f5a21: Added `useDebouncedValue(value, delay)` and `useThrottledCallback(callback, delay, options)`, rounding out the value/callback pairing for both debounce and throttle:
  - `useDebouncedValue` is the value-shaped counterpart to `useDebounce` (which is callback-shaped), symmetric with `useThrottle`'s `(value, delay) => value` signature — the common "just give me the debounced value" case previously needed two pieces of state and an effect built on `useDebounce` by hand.
  - `useThrottledCallback` throttles a callback directly instead of a value, with `leading`/`trailing` options (both default `true`).
  - `useThrottle` also gains the same optional `leading`/`trailing` options (defaulting to its existing fixed behavior) — it's now implemented on top of `useThrottledCallback` internally instead of duplicating the same windowing logic a second time.

- a28a574: Added `useEventListener`, `usePrevious`, and `useToggle` — following the issue's recommended order (these first since the other small-utility candidates, `useForceUpdate`/`useIsMounted`, don't build on them the way the rest of this library does).

  ```ts
  useEventListener('resize', () => setWidth(window.innerWidth));
  useEventListener('error', onError, { target: window, capture: true });
  
  const previous = usePrevious(value);
  
  const [open, toggle, setOpen] = useToggle(false);
  ```

  - `useEventListener` resolves `target` (default `window`, or a `RefObject`/raw `EventTarget`) and (de)registers the listener — the addEventListener/removeEventListener pair duplicated across ui-kit (marquee item) and live-editor (error handlers). Handler is read through a ref so a fresh function every render doesn't tear down and re-add it.
  - `usePrevious` returns the value from the previous render, for comparisons like detecting a false-to-true transition.
  - `useToggle` is the boolean-toggle-with-a-direct-setter shape ui-kit's dropdown/collapse/drawer/modal all reimplement.

- f6df4cb: Added `useFileDrop`, pairing with `useFileToDataUrl` to cover a drag-and-drop upload area end to end:

  ```ts
  const { dropRef, isDragging } = useFileDrop({
    onDrop: files => addFiles(files),
    accept: 'image/*',
    multiple: true,
    disabled,
  });
  ```

  - `isDragging` is tracked with an enter/leave counter rather than a plain boolean, since `dragleave` also fires when the pointer moves onto a child element — a plain boolean would flicker `isDragging` off and back on as the pointer crosses child boundaries.
  - `accept` filters dropped files using the same format as the native `<input accept>` attribute (extensions, MIME types, or wildcard subtypes like `image/*`).
  - `multiple: false` truncates to the first accepted file.

- e748350: Added `useKeyPress`, binding a key combo to a handler:

  ```ts
  useKeyPress('Escape', () => setOpen(false));
  useKeyPress(['Enter', ' '], handleSelect, { preventDefault: true });
  useKeyPress('mod+z', undo, { ignore: '.cm-editor' });
  ```

  - Accepts a single combo or an array, e.g. `'mod+shift+z'` or `['Enter', ' ']`. `mod` normalizes to Cmd on macOS / Ctrl elsewhere.
  - Modifiers not named in a combo are required to be _absent_, not just ignored, so `'mod+z'` and `'mod+shift+z'` registered as separate bindings only ever fire one of them for a given keypress.
  - `target` (default `window`), `enabled`, `preventDefault`, and `ignore` (a CSS selector — skip keydowns whose target is inside a matching element, e.g. a code editor with its own undo) options.

- 80cf67b: Added `useMergedRef`, merging any number of refs (forwarded function refs, `RefObject`s, or `null`/`undefined`) into a single callback ref. Handles React 19's optional per-ref cleanup return value.
- cac1a83: Added `useResizeObserver` and `useMutationObserver`.

  `useResizeObserver` returns a `[ref, size]` tuple (same convention as `useIntersectionObserver`) reporting an element's own width/height — the unprocessed primitive behind `useResponsiveSize`/`useElementScroll`/`useElementPosition`, which each shape the value for their own purpose instead of exposing it directly.

  `useMutationObserver(target, callback, options)` takes its target directly — a `RefObject`, or a plain `Node` like `document.head` that isn't behind any React ref — and reads `callback` through a ref so passing a fresh inline function every render doesn't tear down and resubscribe the observer.

- 081e563: Added `useTimeout` and `useInterval` — the basic single-shot and repeating timer hooks this library was missing (only the polling-oriented `useRecursiveTimeout` existed before).

  Both treat `delay === null` as "inactive" and `0` as a valid delay, same rule `useRecursiveTimeout` follows — a bare `if (!delay)` guard is the classic bug this exists to avoid, since it silently no-ops for a delay of `0` too. Both read their callback through a ref, so a fresh function every render doesn't reset the timer.

  ```ts
  const { reset, clear } = useTimeout(() => setOpen(false), open ? 2000 : null);
  useInterval(() => setCount(c => c + 1), running ? 1000 : null);
  ```

  `useTimeout` additionally returns `reset`/`clear` for imperative control — e.g. pausing a toast's auto-dismiss while hovered, then restarting it on mouse leave.

## 2.11.0

### Minor Changes

- 934163e: Added support for curved-easing steps and improved performance by memoizing derived values and clearing applied styles on unmount.
- 2611ebf: Added support for tracking scroll position and viewport size of a specific element, allowing for more accurate and flexible use of the `useWindowScroll` hook.
- f3d2c8d: The `useElementPosition` hook now supports string selectors and handles cases where the target element may not exist yet when the hook first runs, or where the DOM node behind a ref gets swapped out.
- e2f7d69: Added support for range selection in the useMultiSelect hook, allowing users to select multiple items by holding down the shift key and clicking on a range of indices.
- f9e6857: The `useElementScroll` hook now accepts an optional `threshold` option to customize the 'at bottom' detection, and it also observes child elements and their size changes to accurately track scroll positions.
- 1e91121: A new `useControllableState` hook with improved behavior and warnings for switching between controlled and uncontrolled modes has been added.
- 10163cd: Add support for measuring the viewport instead of an element/document.body, useful when no container/ref is attached and the breakpoint should reflect the viewport rather than document.body's box.

## 2.10.0

### Minor Changes

- 6ca529a: Add support for scrolling to elements with an offset from the top of the viewport.
- 0133b47: Add `takeLast` and `takeFirst` functions to handle edge cases for history state truncation, allowing for more robust handling of undo/redo limits.
- db4a95b: Add a new `useBodyScrollLock` hook with improved iOS support, using a Set of per-instance tokens instead of a raw counter to prevent drift in the lock count.

## 2.9.0

### Minor Changes

- 43c4420: Add a new `leading` option to `useDebounce` to control whether the first invocation fires immediately or after the specified delay.
- 1e2d465: useViewport now returns a fresh, plain-object snapshot of the viewport on every read, rather than the mutable window.visualViewport instance, to ensure accurate re-renders on changes.
- 24d1299: useLocalStorage now supports same-tab sync for shared cache and subscriber lists, enabling seamless updates across related components in the same tab.
- 77aba46: Add a new `stopOnError` option to `useRecursiveTimeout` to control whether a rejected callback stops the polling loop or schedules the next tick.

## 2.8.0

### Minor Changes

- bc0779b: Add the useControllableState hook to support both controlled and uncontrolled component state patterns seamlessly.
- 895e8ae: Add a `targetRef` option to `useWindowScroll` to allow tracking of scroll position within an iframe or other nested window.

## 2.7.0

### Minor Changes

- 926b366: Add a new hook useMultiSelect for checkbox-style multi-selection with shift-click range selection.
- 926b366: Add `useMultiSelect`: checkbox-style multi-select for a list, with shift-click range selection. Selection is clamped against the current item count (via `useMemo`, not an effect) so it stays valid as the backing list shrinks or grows.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 2.6.0

### Minor Changes

- 9d1cba1: Add a new hook useFileToDataUrl to read a File as a data URL using FileReader.

## 2.5.0

### Minor Changes

- 7fd35a9: Add a new hook useIntersectionObserver to track element visibility in the viewport using the IntersectionObserver API.

## 2.4.0

### Minor Changes

- 0913c44: Add a GitHub navigation link to the demo layout.
- 6d09947: Add a theme toggle feature to the demo application, allowing users to switch between light and dark themes.
- 17e3879: Add a useEffect hook to update the document title based on the current route in the application.
- 27603b2: Replace SVG icons with Radix UI icons for theme toggle and GitHub link.
- 1e37318: Add support for dark mode by toggling the 'dark' class on the document element based on the theme.
- 4c1e6e6: Add a new hook useHistoryState for managing state with undo/redo support.

### Patch Changes

- 313b12a: Update demo components to improve layout and styling for better responsiveness.
- a72c804: Update styles for demo components to improve layout and spacing.

## 2.3.0

### Minor Changes

- add cross-tab synchronization to useLocalStorage via the storage event
- add useClickOutside hook
- add ClickOutsideDemo component
- add one file per hook pattern for better organization
- add demo file naming convention for consistency

### Patch Changes

- rename hook directories to kebab-case (e.g. useScrollToElements -> use-scroll-to-elements); hook export names remain camelCase
- update README to reflect 13 hooks
- change demo imports to match new file naming convention
- fix a race condition in useImage where a stale image load or pending retry timer could overwrite state after src changed or the component unmounted
- fix useScrollToElements to release refs to unmounted elements instead of holding stale DOM nodes
- fix useBodyScrollLock to ref-count nested locks (e.g. stacked modals) so styles restore correctly regardless of unmount order, and compensate for scrollbar width to avoid layout shift
- fix useTimeline to cancel a pending requestAnimationFrame on cleanup, preventing a stale callback from mutating the DOM after an effect was cleaned up
- fix useLocalStorage to use the current initialValue instead of a stale one captured at first mount when seeding a newly-changed key

## 2.2.0

### Minor Changes

- Add useTimeline hook and export it from hooks index.

## 2.1.0

### Minor Changes

- Add useThrottle hook.

### Patch Changes

- Switch package output to ESM-only.
- Refresh documentation to match current hooks and build outputs.

## 2.0.2

### Patch Changes

- Improve element reference handling in useResponsiveSize.

## 2.0.1

### Patch Changes

- Update hooks count and add useDebounce description in README.

## 2.0.0

### Major Changes

- Simplify autoInvoke logic in useDebounce.

## 1.1.3

### Patch Changes

- Align function name with folder name (useResponsiveSize).

## 1.1.2

### Patch Changes

- Update bilingual README and add language selector.

## 1.1.1

### Patch Changes

- Migrate from npm to pnpm with lock file generation.
- Add GitHub Actions workflows (CI, publish, release, docs deploy).
- Establish commit message conventions (Korean/English).
- Update prettier and development dependencies.
- Improve package.json with English description.

## 1.1.0

### Minor Changes

- Add delay and container options to useElementSize hook.
