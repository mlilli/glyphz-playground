---
title: Questions and answers
description:
  Short answers about GlyphZ - what it is, what it costs, how big it is, which browsers it runs in, and how to use it
  with React and other frameworks.
---

## What is GlyphZ?

GlyphZ is an open-source TypeScript engine that draws animated scenes out of character cells: ANSI blocks, ASCII, binary
digits, Braille dots, pixels or your own glyphs. You describe a scene in a JSON [manifest](/guides/scene-manifests/),
and GlyphZ simulates it and draws it to a canvas. The hero on [the home page](/) is a GlyphZ scene.

## What can I use GlyphZ for?

Animated backgrounds and heroes, illustrated 404 pages, game rooms, and screens inside other scenes. It suits artwork
that should feel alive: light that follows the time of day, weather, lamps that respond to your application, and text
typed onto a drawn screen. The [playground](/playground/) runs live scenes you can change.

## Is GlyphZ free?

Yes. The four packages on npm are open source under the Apache License 2.0, which allows commercial use. The source is
[on GitHub](https://github.com/mlilli/glyphz-engine).

## Does GlyphZ work with React?

Yes. GlyphZ has no React package and needs none: call `mount()` in an effect and `dispose()` in its cleanup. Create the
canvas inside the effect, because a canvas handed to a worker cannot be mounted a second time, and React's Strict Mode
runs each effect twice in development.

```tsx
import { mount } from '@glyphz/browser';
import { useEffect, useRef } from 'react';
import { createDefinitions } from './glyphz-definitions.js';

export const Scene = () => {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');

    box.current?.append(canvas);

    const handle = mount(canvas, {
      definitions: createDefinitions(),
      execution: {
        createWorker: () => new Worker(new URL('./glyphz.worker.ts', import.meta.url), { type: 'module' }),
      },
      manifest: new URL('/scenes/my-scene.json', location.href),
      seed: 1982,
    });

    return () => {
      handle.dispose();
      canvas.remove();
    };
  }, []);

  return <div aria-hidden="true" ref={box} />;
};
```

[Getting started](/getting-started/) covers the definitions, the worker and the canvas's size.

## Does GlyphZ work with Vue, Svelte, Astro or no framework?

Yes. `mount()` takes a plain canvas element, so GlyphZ works anywhere you can run a browser script. Call it once the
element exists, and call `dispose()` when the element goes away. This site is built with Astro and has no other
framework.

## How big is GlyphZ?

A page that draws an ANSI scene loads about 30 kB of JavaScript, minified and gzipped, and its worker loads about 27 kB
separately. That was measured with the versions this site uses, with every built-in behavior included. Most of the code
is in both files, so that a page can still draw the scene where the worker cannot run. The packages have no third-party
runtime dependencies, and each presentation is its own import, so you ship only the ones you register.

## Will a GlyphZ scene slow my page down?

With a worker, rendering happens off the main thread, so your page stays responsive. Drawing is capped at 30 frames a
second and stops by itself while the tab is hidden or the canvas is out of view. The cost grows with the number of
cells: see [Performance](/guides/performance/) for measurements and ways to keep a scene light.

## Which browsers does GlyphZ support?

Every engine change is tested automatically in Chromium, WebKit and Firefox. Chrome, Safari and Firefox on macOS have
been checked by hand. Mobile Safari and Chrome for Android have not yet been verified on real devices. Where a browser
cannot run the worker, the same scene runs on the main thread. See [Compatibility](/reference/compatibility/).

## Can I use GlyphZ with server-side rendering?

Yes, as long as you call `mount()` in the browser. The packages import safely in Node.js, but a scene needs a canvas to
draw on. Render a still image as the page's normal content, then hide it once the scene is ready. That still image is
also what visitors without JavaScript see.

## Can I turn my own image into ANSI or ASCII art?

Yes. Add the image to a manifest as an asset, draw it with an image layer, and pick a [presentation](/presentations/).
GlyphZ converts it as it draws, so the same picture can switch between ANSI, ASCII, Braille and the rest while it runs.
Images must come from your own site's origin.

## Is a GlyphZ scene accessible?

A scene is decoration, so mark its canvas `aria-hidden` and keep your page's meaning in its text. GlyphZ shows a still
frame to visitors who ask their system for reduced motion, and `pause()` and `resume()` let you offer a pause button.
See [Accessibility](/guides/accessibility/).

## Does GlyphZ draw to a terminal?

No. GlyphZ draws to an HTML canvas. The simulation and rendering code in `@glyphz/core` also runs in Node.js and
produces grids of character cells, but there is no package that prints them to a terminal.

## Is GlyphZ ready for production?

GlyphZ is at version 0.x and already runs on this site and on [mikelilli.com](https://mikelilli.com). Until 1.0, a new
minor version may change the API, so install exact versions and read the [changelog](/reference/changelog/) before you
upgrade.
