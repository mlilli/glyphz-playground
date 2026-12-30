---
title: Inputs and bindings
description: Values your page changes while a GlyphZ scene runs, and how they drive layers and behaviors.
---

**Inputs** are the scene's controls: values your page can change while it runs. **Bindings** wire an input to a layer
property, with an optional transition. Behaviors can read inputs too.

## Declaring inputs

```json
"inputs": {
  "cityPowered": { "type": "boolean", "default": true },
  "weatherIntensity": { "type": "number", "default": 0.2, "minimum": 0, "maximum": 1 },
  "mood": { "type": "string", "default": "calm", "enum": ["calm", "storm"] }
}
```

## Changing them

```ts
await handle.setInputs({ cityPowered: false, weatherIntensity: 0.6 });
```

A patch is checked as a whole when you set it: an undeclared name, a value of the wrong type, a number out of range or a
string outside its `enum` rejects the whole patch, and nothing changes. Changes take effect at the next tick boundary,
so every frame sees one consistent set of values.

## Bindings

```json
"bindings": [
  {
    "id": "city-power",
    "source": "cityPowered",
    "target": { "layer": "city", "property": "opacity" },
    "mapping": { "false": 0, "true": 1 },
    "transition": { "durationMs": 800, "easing": "ease-in-out", "interrupt": "continue-from-current" }
  }
]
```

- `target.property` is one of `opacity`, `offsetX`, `offsetY`, `frame` (only on a [sprite](/guides/layers/#sprites)) or
  `emissiveIntensity` (only on a layer with an emissive material).
- `mapping` turns values into numbers, looked up by their text (`"true"`, `"storm"`); a value it doesn't list gives 0.
  Without a mapping, a number input's value is used as it is.
- `transition` eases from the old value to the new one. `easing` is `linear`, `ease-in`, `ease-out` or `ease-in-out`. If
  the input changes again mid-way, the new transition continues from wherever the old one had reached.

Under reduced motion, changes apply at once and running transitions finish.

## Inputs in behaviors

A behavior reads only the inputs it declares, each with the type it needs, and the scene checks them against the
manifest before it starts. `glyphz.particles.snow` reads a 0–1 intensity, for example, and
`glyphz.particles.signal-rings` runs steady rings from a boolean and sends a burst each time a number input changes. See
[Behaviors](/guides/behaviors/).

## Restoring a snapshot

`replaceInputs` sets every value at once with no transitions, for example when restoring saved state. One-shot cues
keyed to a change are not replayed, because a replaced snapshot never counts as a change.
