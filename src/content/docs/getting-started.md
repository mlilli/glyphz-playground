---
title: Getting started
description: Install GlyphZ, register what a scene uses, and mount it on a canvas with a worker and a fallback.
---

This page takes you from an empty page to a running scene. Each step links to a guide with the details.

## Install

```sh
npm install @glyphz/schema @glyphz/core @glyphz/worker @glyphz/browser
```

The four packages depend on each other in one direction only, `schema ← core ← worker ← browser`, and have no
third-party runtime dependencies. They are ES modules targeting current browsers, so use a bundler such as Vite.

## Register what the scene uses

A manifest only names behaviors and rendering strategies; your code supplies them. Put the registration in one module
and import it from both the page and the worker, so the two threads always agree:

```ts
// glyphz-definitions.ts
import { GlyphZBehaviorRegistry } from '@glyphz/core';
import { GLYPHZ_BUILT_IN_BEHAVIORS } from '@glyphz/core/behaviors';
import { GLYPHZ_ANSI_STRATEGY } from '@glyphz/core/renderers/ansi';

export const createDefinitions = () => ({
  behaviors: new GlyphZBehaviorRegistry(GLYPHZ_BUILT_IN_BEHAVIORS),
  strategies: [GLYPHZ_ANSI_STRATEGY],
});
```

## Add the worker

The worker is your own module, served from your own origin:

```ts
// glyphz.worker.ts
import { serveGlyphZWorker } from '@glyphz/worker';
import { createDefinitions } from './glyphz-definitions.js';

serveGlyphZWorker(self, createDefinitions());
```

## Mount the scene

Keep your page's normal content, such as a still image, as the fallback. GlyphZ never hides host content, so it stays
visible until the first frame is ready:

```ts
import { mount } from '@glyphz/browser';
import { createDefinitions } from './glyphz-definitions.js';

const handle = mount(canvas, {
  definitions: createDefinitions(),
  execution: { createWorker: () => new Worker(new URL('./glyphz.worker.ts', import.meta.url), { type: 'module' }) },
  manifest: new URL('/scenes/my-scene.json', location.href),
  seed: 1982,
});

handle.ready.then(
  () => fallback.classList.add('is-hidden'),
  () => fallback.classList.remove('is-hidden'),
);
```

The seed is required: any integer from 0 to 4294967295. The same seed always gives the same frames.

Where the browser cannot run the worker, the same runtime runs on the main thread instead, with identical frames. Show
the fallback again if `handle.state` becomes `error`.

## Size the canvas

Give the canvas a box in CSS and fit the picture with `object-fit` and `object-position`, matching the manifest's
`viewport.fit` and `anchor`. Reserve the box's size before the scene loads, so nothing on the page moves when it
appears. `mount()` follows the box's size and the device pixel ratio by itself.

```css
canvas {
  width: 100%;
  aspect-ratio: 2.4;
  object-fit: cover;
}
```

## Clean up

Call `handle.dispose()` when the page or component goes away, including on client-side navigation. It ends the worker
and is safe to call more than once.

## Next

- [Examples](/examples/): this page's code as finished apps, including one with a still image as its fallback.
- [Scene manifests](/guides/scene-manifests/): what goes in the JSON.
- [Accessibility](/guides/accessibility/): pause controls, reduced motion and contrast.
- [Hosting and security](/guides/hosting-and-security/): asset sizes and Content Security Policy.
- [Playground](/playground/): try every setting on a live scene.
