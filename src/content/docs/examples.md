---
title: Examples
description:
  Three small, complete apps that put a GlyphZ scene on a page - a minimal Vite page, an Astro hero with a still image
  as its fallback, and a live presentation switcher.
---

The [glyphz-examples](https://github.com/mlilli/glyphz-examples) repository has three small, complete apps. Each one is
a few dozen lines on top of the engine, ready to run or to copy from.

| Example                                           | Built with          | Start here if you want                               |
| ------------------------------------------------- | ------------------- | ---------------------------------------------------- |
| [The smallest page](#the-smallest-page)           | Vite and TypeScript | One scene on a page, with as little code as it takes |
| [A hero with a fallback](#a-hero-with-a-fallback) | Astro               | A scene behind your content that can fail safely     |
| [Presentation switcher](#presentation-switcher)   | Vite and TypeScript | To change how a scene is drawn while it runs         |

## Run one

You need Git, Node.js 24.18 or later and pnpm 12.

```sh
git clone https://github.com/mlilli/glyphz-examples.git
cd glyphz-examples
pnpm install
pnpm --filter @glyphz-examples/vite-basic dev
```

Then open the address it prints. For the other two, change the last line to `@glyphz-examples/astro-fallback` or
`@glyphz-examples/presentation-switcher`.

## The smallest page

<img src="/examples/night-ridge.png" alt="A dithered night sky full of stars above a dark ridge with one amber light, drawn in ANSI blocks." width="720" height="300" loading="lazy" decoding="async" />

One canvas, one scene in a module worker and a pause button. Its `main.ts` mounts the scene, says which thread it runs
on, and disposes it when the page goes away. This is the code from [Getting started](/getting-started/) as a finished
app.

[Browse the smallest page on GitHub](https://github.com/mlilli/glyphz-examples/tree/main/examples/vite-basic)

## A hero with a fallback

The same scene behind an Astro page's heading. A still image shows first, and the scene fades in over it once its first
frame is ready. If the scene cannot start, or the visitor has no JavaScript, the still simply stays.

Copy this one for a real site. It also:

- waits until the page has loaded and gone idle before it starts the scene;
- sizes the hero before anything loads, so nothing on the page moves;
- shows the pause button only once there is something to pause;
- disposes the scene on Astro's view transitions as well as on page unload.

[Browse the hero with a fallback on GitHub](https://github.com/mlilli/glyphz-examples/tree/main/examples/astro-fallback)

## Presentation switcher

<img src="/examples/test-card.png" alt="A television test card with color bars, gray and color ramps, and the letters and digits, drawn in ANSI blocks." width="720" height="360" loading="lazy" decoding="async" />

A test card with a list of all seven [presentations](/presentations/). Choosing one calls `handle.setRendering()`, and
the running scene changes without starting over. Its `presentations.ts` pairs each presentation with a mapping that
suits it, which is a good list to start your own from.

[Browse the presentation switcher on GitHub](https://github.com/mlilli/glyphz-examples/tree/main/examples/presentation-switcher)

## What they have in common

- **One `definitions.ts`** registers the scene's behaviors and strategies, and both the page and the worker import it.
- **The worker is the page's own module**, so a strict [Content Security Policy](/guides/hosting-and-security/) needs no
  exceptions for it.
- **The seed is fixed**, so every visit plays the same frames. See [Determinism](/guides/determinism/).
- **They are tested in a real browser**, under a strict policy: each scene starts in its worker without errors.

The apps are open source under the Apache License 2.0, and the scenes they run are CC0. To try those scenes without
installing anything, open the [playground](/playground/).
