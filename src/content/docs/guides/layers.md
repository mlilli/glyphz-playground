---
title: Layers and assets
description: How a GlyphZ scene stacks layers, places them, and loads its images.
---

A scene is a stack of **layers**, drawn back to front in the order the manifest lists them. GlyphZ composes them into
pixels, then the rendering strategy turns the pixels into character cells.

## Placing a layer

Every layer has a `transform` in normalized coordinates: `x`, `y`, `width` and `height` as fractions of the scene, with
`0, 0` at the top left. Positions may lie outside 0–1 for overscan, so a drifting layer can start off-screen.

```json
{
  "id": "haze",
  "source": { "type": "solid", "color": "#4f7aa3" },
  "opacity": 0.35,
  "behaviors": ["haze-drift"],
  "transform": { "x": -0.2, "y": 0.55, "width": 0.8, "height": 0.08 }
}
```

`opacity` runs from 0 to 1, and `visible: false` hides a layer without removing it.

## Sources

| `source.type` | Draws                                                                   |
| ------------- | ----------------------------------------------------------------------- |
| `image`       | An image asset, by its id in `assets`                                   |
| `sprite`      | An animation, from an image asset that holds every frame                |
| `solid`       | One color                                                               |
| `procedural`  | Pixels from a behavior's `draw`, such as a gradient sky or a starfield  |
| `surface`     | A [surface](/guides/surfaces/), such as a CRT screen the host writes to |

## Sprites

A sprite plays a **sheet**: one image cut into equal cells by `columns` and `rows`. Cells are numbered from 0, left to
right and then down.

```json
{
  "id": "gull",
  "source": { "type": "sprite", "asset": "gull", "columns": 4, "frames": [0, 1, 2, 3, 2, 1], "frameDurationMs": 120 },
  "transform": { "x": 0.6, "y": 0.2, "width": 0.1, "height": 0.08 }
}
```

- `frames` lists the cells to play, in order. Without it, every cell plays once.
- `frameDurationMs` is how long each frame shows. Without it, the sprite holds its first frame.
- `loop: false` stops on the last frame.

The sheet has to divide evenly into its grid. To choose the frame yourself,
[bind an input](/guides/inputs-and-bindings/) to the layer's `frame`, which counts positions in `frames` from 0: that is
how a door can open and close when a switch changes.

Added in `@glyphz/core` 0.4.0 and `@glyphz/schema` 0.3.0.

## Assets

```json
"assets": {
  "ridge": { "type": "image", "src": "ridge.webp", "width": 880, "height": 367 }
}
```

`src` resolves against the manifest's URL, or against the document when you pass the manifest as an object. To use your
bundler's hashed URLs, pass them by id through `mount()`'s `assets` option. Every manifest and image must come from the
page's own origin, and `data:` URLs are refused, so turn off your bundler's inlining of small files (in Vite,
`build.assetsInlineLimit: 0`).

The host decodes images and hands them to the runtime, so the worker never fetches. Each image may be at most 4096 ×
4096 pixels, and a whole scene twice that.

## Behaviors on layers

A layer lists behavior instance ids in `behaviors`, in tick order. Each can move the layer or change its opacity every
frame: `glyphz.motion.drift`, for example, slides a layer at a steady speed. See [Behaviors](/guides/behaviors/).

## Materials

A layer's `material` decides how light affects it: whether it is `lit`, which mask glows (`emissive`), which mask blocks
directional light (`shadow`), and how its opacity follows the hour (`opacityByHour`). See [Lighting](/guides/lighting/).

## Reserved fields

`depth` (parallax depth) and `renderGroup` are accepted by the schema and reserved for later versions; the 0.1 runtime
does not use them yet.
