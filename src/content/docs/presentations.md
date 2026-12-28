---
title: Presentations
description: The seven ways GlyphZ draws a scene, the character mappings within each, and how to switch between them.
---

GlyphZ composes a scene into pixels first, then a **rendering strategy** turns those pixels into a grid of character
cells. The presentation picks the strategy; the mapping picks how it chooses characters. Each strategy is its own
import, so a bundle carries only the ones you register.

| Presentation | Import                              | Mappings           | What it draws                                                                  |
| ------------ | ----------------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| `ansi`       | `@glyphz/core/renderers/ansi`       | `quadrant`         | Quadrant blocks: each cell is split into four, in two palette colors           |
| `ascii`      | `@glyphz/core/renderers/ascii`      | `ramp`, `spatial`  | Printable ASCII from an 8 × 8 font, by brightness or by matching shapes        |
| `binary`     | `@glyphz/core/renderers/binary`     | `bits`, `hex`      | `0` and `1`, or hexadecimal digits, by brightness                              |
| `braille`    | `@glyphz/core/renderers/braille`    | `dots`, `contrast` | 2 × 4 Braille dot cells: lit dots, or a split at each cell's contrast          |
| `pixel`      | `@glyphz/core/renderers/pixel`      | `nearest`          | One solid cell per sample, in the nearest palette color                        |
| `custom`     | `@glyphz/core/renderers/custom`     | `ramp`, `spatial`  | Halftone glyphs by default, or any glyph set from `createGlyphZCustomStrategy` |
| `unfiltered` | `@glyphz/core/renderers/unfiltered` | `native`           | The scene's own colors, one solid cell per sample, with no palette             |

Every presentation except `unfiltered` draws in a palette: one of the manifest's `palettes`, named by
`rendering.palette`. Ordered (Bayer) dithering, from 0 to 1, smooths gradients in any of them.

## Monochrome by brightness

By default each sample takes the palette color nearest to it. Set `rendering.colorMatching` to `brightness` and the
palette is ranked from darkest to lightest instead, and each sample takes the step at its own brightness. With a one-hue
palette, such as a ramp from black to amber, any full-color scene comes out monochrome, with its tones spread over every
step. The hero on this site is drawn that way, and its phosphor switch changes only the palette.

```json
"rendering": {
  "presentation": "ansi",
  "palette": "amber",
  "colorMatching": "brightness",
  "grid": { "columns": 160 }
}
```

`unfiltered` has no palette, so it takes no brightness matching. Added in `@glyphz/core` and `@glyphz/schema` 0.2.0.

:::tip

ASCII and binary choose characters by brightness, so dark scenes come out sparse. They show best on bright scenes or
with a lighter palette.

:::

## Choosing in the manifest

```json
"rendering": {
  "presentation": "braille",
  "mapping": "dots",
  "palette": "dusk",
  "grid": { "columns": 160 },
  "dithering": { "algorithm": "bayer", "intensity": 0.35 }
}
```

`grid.columns` sets the width in cells; the height follows from the viewport's aspect ratio. A `resolutionEvolution`
steps the column count up over a duration when the scene starts, so it sharpens from coarse to full density.

## Switching while it runs

Register every strategy you want to offer, then change the running scene:

```ts
import { GLYPHZ_ANSI_STRATEGY } from '@glyphz/core/renderers/ansi';
import { GLYPHZ_BRAILLE_STRATEGY } from '@glyphz/core/renderers/braille';

// Both threads register the same strategies.
const strategies = [GLYPHZ_ANSI_STRATEGY, GLYPHZ_BRAILLE_STRATEGY];

await handle.setRendering({ presentation: 'braille', columns: 160 });
```

`setRendering` accepts `presentation`, `mapping`, `columns`, `palette` (a list of colors), `colorMatching` and
`dithering`. A combination the engine cannot apply, such as a mapping the presentation lacks or a palette for
`unfiltered`, is refused with an `INVALID_INPUT` error naming the first bad field.

The [playground](/playground/) has every presentation and setting on a live scene.
