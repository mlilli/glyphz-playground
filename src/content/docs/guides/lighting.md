---
title: Lighting and time of day
description: Hours, light keyframes, glowing masks and shadows in a GlyphZ scene.
---

A manifest's `environment` gives the scene an hour of the day and the light for each hour. Without one, every layer
shows its own colors.

## The hour

`timeOfDay` takes one of three forms:

| `type`  | Fields                     | The hour                                                                |
| ------- | -------------------------- | ----------------------------------------------------------------------- |
| `fixed` | `hour`                     | Always the same                                                         |
| `cycle` | `startHour`, `dayLengthMs` | Runs from `startHour` through a full day in `dayLengthMs` of scene time |
| `input` | `input`                    | Read from a number input, so your page sets it                          |

Under reduced motion a cycle holds its start hour.

## Light keyframes

`lighting` lists keyframes by hour. Values interpolate between them, across midnight too.

```json
"environment": {
  "timeOfDay": { "type": "cycle", "startHour": 18, "dayLengthMs": 120000 },
  "lighting": [
    { "hour": 12, "ambient": { "color": "#ffffff", "intensity": 1 }, "emissive": 0 },
    { "hour": 19, "ambient": { "color": "#ffb27a", "intensity": 0.8 }, "directional": { "color": "#ff9a5a", "intensity": 0.6, "angle": 260 }, "emissive": 0.6 },
    { "hour": 23, "ambient": { "color": "#3a4f80", "intensity": 0.35 }, "emissive": 1 }
  ]
}
```

- **Ambient** light tints and darkens lit layers. Its intensity runs from 0 to 2.
- **Directional** light adds a ramp toward the light across each lit layer. `angle` is in degrees clockwise from
  straight above, so 90 comes from the right. Its intensity runs from 0 to 1.
- **Emissive** is a factor from 0 to 1 that scales glowing masks, so lights come on at dusk.

## Materials

```json
"material": {
  "emissive": { "mask": "city-lights", "intensity": 1.4 },
  "shadow": "ridge-shadow",
  "opacityByHour": [{ "hour": 6, "opacity": 0 }, { "hour": 8, "opacity": 1 }]
}
```

- `lit` says whether ambient and directional light affect the layer. It defaults to `true`, except for surface layers,
  which give off their own light.
- `emissive.mask` names an image asset whose bright parts glow. `intensity` runs from 0 to 4. With
  `scaling: 'environment'` (the default) the glow follows the keyframes' emissive factor; with `'none'` it stays at full
  strength, as for a screen or an indicator lamp.
- `shadow` names an image asset whose alpha blocks directional light.
- `opacityByHour` fades the layer with the hour, by the same interpolation, so a day painting and a night painting of
  the same view can blend over each other.

`emissiveIntensity` can be [bound to an input](/guides/inputs-and-bindings/), so a switch such as `cityPowered` fades
the lights on and off.
