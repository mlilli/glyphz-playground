---
title: Surfaces
description: Small displays inside a GlyphZ scene, such as a CRT screen your page writes text to.
---

A **surface** is a small display with its own resolution and colors, such as the screen of a computer in a painted room.
Layers show it through a `surface` source, and your page changes what it shows while the scene runs.

## Declaring a surface

```json
"surfaces": {
  "crt-screen": {
    "type": "bitmap-text",
    "width": 256,
    "height": 192,
    "colors": { "background": "#2f9fbf", "foreground": "#0b0e14" },
    "initial": { "type": "text", "lines": ["READY"], "cursor": true }
  }
},
"layers": [
  { "id": "screen", "source": { "type": "surface", "surface": "crt-screen" }, "transform": { "x": 0.4, "y": 0.3, "width": 0.2, "height": 0.2 } }
]
```

- `width` and `height` are in pixels; `height` is a multiple of 8, because text cells are 8 pixels tall.
- `cellWidth` is 8 (the default) or 6 for narrow 1980s-style text.
- `scanlines` darkens every other pixel row, from 0 to 1, for a CRT look.

## Writing to it

```ts
await handle.updateSurface('crt-screen', {
  type: 'text',
  lines: ['10 PRINT "HELLO"', '20 GOTO 10', 'RUN'],
  cursor: true,
});
```

When there are more lines than fit, the last ones show, as on a terminal; long lines are cut at the right edge. `cursor`
draws a solid block after the last character, and you blink it by sending the same lines with `cursor` on and off. A
surface can also show an image asset: `{ type: 'image-asset', assetId: 'boot-screen' }`.

## Cells or native

- `presentation: 'cells'` (the default) renders the surface through the scene's strategy, like any image.
- `presentation: 'native'` draws it over the finished frame at the canvas's own resolution, so small text stays sharp.
  Its layers still set where it goes and how opaque it is.

A native surface can be drawn in perspective with the layer's `quad`: four corners within the layer's rectangle, for a
screen seen at an angle. Its `screen` effects add `curvature`, `cornerRadius`, `vignette`, `glare`, `scanlines` and
`ditherLevels` for a picture-tube look.
