---
title: Compatibility
description: What GlyphZ needs from a browser, and what has actually been verified.
---

"Verified" means a test or a person ran it; anything else is a requirement, not a claim.

| Environment                       | Status                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Chromium and Google Chrome        | **Verified automatically** on every engine change: worker and main-thread paths, frame hashes compared |
| WebKit, the engine behind Safari  | **Verified automatically** on every engine change; Safari on macOS also checked by hand                |
| Firefox                           | **Verified automatically** on every engine change; Firefox on macOS also checked by hand               |
| Mobile Safari, Chrome for Android | **Not yet verified on devices.** Layouts checked at phone widths in desktop browsers only              |
| Node.js 24                        | **Verified automatically.** `@glyphz/schema` and `@glyphz/core` run their full test suites under Node  |

## What the browser needs

`@glyphz/browser` uses ES modules, `fetch`, `createImageBitmap`, `ResizeObserver`, `IntersectionObserver`, `matchMedia`,
`requestAnimationFrame` and a 2D canvas context. The worker path also needs module workers, `OffscreenCanvas` and
`transferControlToOffscreen()`. Where any of these is missing, or the worker does not answer, the same runtime runs on
the main thread.

The published JavaScript targets current ECMAScript and is not transpiled. To support older browsers, compile it with
your own bundler.
