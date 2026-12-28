---
title: Changelog
description: Release notes for the GlyphZ packages.
---

Each package has its own version: a package moves only when it changes or when a package it depends on does. Full notes
are on [GitHub releases](https://github.com/mlilli/glyphz-engine/releases).

## 0.4.0

`@glyphz/core` 0.4.0 and `@glyphz/schema` 0.3.0; `@glyphz/worker` 0.1.3 and `@glyphz/browser` 0.1.4, which take them.

- `sprite` layers now play: one image holds every frame, and an input can pick the frame. Before this, a scene with a
  sprite layer was refused. See [sprites](/guides/layers/#sprites).

## 0.3.0

`@glyphz/core` 0.3.0; `@glyphz/worker` 0.1.2 and `@glyphz/browser` 0.1.3, which take the new core.

- A new built-in behavior, `glyphz.light.beam`: a lighthouse's turning beam. See
  [a turning beam](/guides/behaviors/#a-turning-beam). If you registered your own behavior under that name, rename it.

## Browser 0.1.2

`@glyphz/browser` 0.1.2 only.

- Scenes start sooner: `mount()` loads a scene's images at the same time instead of one after another, and starts the
  worker while they download.

## 0.2.0

`@glyphz/schema` and `@glyphz/core` 0.2.0; `@glyphz/worker` and `@glyphz/browser` 0.1.1, which take the new core.

- Brightness color matching: `rendering.colorMatching: 'brightness'`, or `colorMatching` in `setRendering`, picks each
  palette color by the sample's brightness, so a one-hue palette turns any scene monochrome. See
  [monochrome by brightness](/presentations/#monochrome-by-brightness). The default, `nearest`, is unchanged.

## 0.1.0

The first release.

GlyphZ renders deterministic, animated character-cell scenes to a canvas from a versioned scene manifest: ANSI quadrant
blocks, ASCII, binary, Braille, pixel art, custom glyph sets and unfiltered color. Scenes run in a module worker on a
transferred `OffscreenCanvas` where the browser allows it, and on the main thread otherwise.

- `@glyphz/schema`: the manifest types, a strict validator that reports every problem with its path, and migrations.
- `@glyphz/core`: seeded simulation, layers, lighting by time of day, input bindings, dynamic surfaces, built-in
  behaviors and seven rendering strategies, each on its own subpath.
- `@glyphz/worker`: the runtime and message protocol for the worker or the main thread.
- `@glyphz/browser`: `mount()`, with worker probing, fallback, sizing, pause, reduced motion and disposal.
