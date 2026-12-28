---
title: Packages
description: The four GlyphZ packages, what each contains, and where it runs.
---

| Package           | Runs in               | Contents                                                                                   |
| ----------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| `@glyphz/schema`  | Anywhere              | Manifest types, the strict validator, migrations, `toTicks()` and the error classes        |
| `@glyphz/core`    | Anywhere              | Deterministic simulation and rendering: scenes, lighting, inputs, behaviors, strategies    |
| `@glyphz/worker`  | Worker or main thread | The runtime: canvas drawing, scheduling and the message protocol                           |
| `@glyphz/browser` | Main thread           | `mount()`: canvas lifecycle, worker probing and fallback, sizing, pause and reduced motion |

Dependencies point one way only, `schema ← core ← worker ← browser`, and there are no third-party runtime dependencies.
Every package is Apache-2.0 and published with npm provenance.

## Entry points

| Import                              | Contents                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `@glyphz/schema`                    | `validateManifest`, `parseManifest`, `toTicks`, manifest types and errors                    |
| `@glyphz/schema/migrations`         | `GlyphZManifestMigrator`                                                                     |
| `@glyphz/core`                      | `GlyphZScene`, `GlyphZBehaviorRegistry`, `GlyphZRandom`, lighting, palettes and cell buffers |
| `@glyphz/core/behaviors`            | `GLYPHZ_BUILT_IN_BEHAVIORS` and each built-in behavior                                       |
| `@glyphz/core/renderers/ansi`       | `GLYPHZ_ANSI_STRATEGY`                                                                       |
| `@glyphz/core/renderers/ascii`      | `GLYPHZ_ASCII_STRATEGY`                                                                      |
| `@glyphz/core/renderers/binary`     | `GLYPHZ_BINARY_STRATEGY`                                                                     |
| `@glyphz/core/renderers/braille`    | `GLYPHZ_BRAILLE_STRATEGY`                                                                    |
| `@glyphz/core/renderers/pixel`      | `GLYPHZ_PIXEL_STRATEGY`                                                                      |
| `@glyphz/core/renderers/custom`     | `GLYPHZ_CUSTOM_STRATEGY` and `createGlyphZCustomStrategy()`                                  |
| `@glyphz/core/renderers/unfiltered` | `GLYPHZ_UNFILTERED_STRATEGY`                                                                 |
| `@glyphz/worker`                    | `serveGlyphZWorker`, `GlyphZRuntime` and the canvas presenter                                |
| `@glyphz/browser`                   | `mount()` and the handle it returns                                                          |

The [API reference](/reference/api/) lists every export, generated from the published packages. The same TSDoc comments
show in your editor.
