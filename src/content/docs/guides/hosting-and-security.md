---
title: Hosting and security
description: Serving GlyphZ scenes - asset sizes, same-origin rules and a strict Content Security Policy.
---

## Content Security Policy

GlyphZ needs no `unsafe-eval`, no inline script and no `blob:` workers. The worker is your own module on your own
origin, and every manifest and image must be same-origin, so this is enough:

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; worker-src 'self'
```

`img-src` and `connect-src` must allow the origin the scene's files come from, which is your own. This site runs under a
policy like that, with no exceptions for the engine; its only outside hosts are for Cloudflare's analytics beacon.

## Same origin only

Manifests and images are fetched by the page, decoded, and handed to the runtime; the worker never fetches. GlyphZ
refuses URLs on other origins and `data:` URLs, so a manifest from an untrusted source cannot make the page load
something you didn't serve.

## Serve small images

The renderer samples artwork at the grid's resolution: a 220-column ANSI scene reads about 440 pixels across. Serve
images at roughly twice the widest grid you use, not at print size. Let your bundler hash their URLs and pass them
through `mount()`'s `assets` option, and turn off inlining of small files.

## Load after the page

Mount after the page has settled, for example on `requestIdleCallback`, so the scene never competes with your content
for the first paint. Reserve the canvas's box in CSS so nothing moves when it appears.

## Untrusted manifests

Validate any manifest that did not come from your own code with `validateManifest` before mounting it; see
[Scene manifests](/guides/scene-manifests/). A manifest can only name behaviors and strategies you registered.
