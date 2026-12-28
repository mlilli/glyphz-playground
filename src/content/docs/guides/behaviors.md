---
title: Behaviors
description: The registered code that animates GlyphZ scenes, the built-in behaviors, and how to write your own.
---

A manifest never carries code. It names a behavior by type and version, and your page registers the implementation.
Nothing registers itself on import, so a bundle carries only the behaviors you choose.

## Built-in behaviors

`GLYPHZ_BUILT_IN_BEHAVIORS` from `@glyphz/core/behaviors` holds all seven:

| Type                            | What it does                                                                              |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| `glyphz.procedural.gradient`    | Draws a two-color gradient, top to bottom or left to right                                |
| `glyphz.procedural.starfield`   | Draws twinkling stars                                                                     |
| `glyphz.light.beam`             | A lighthouse's turning beam, seen from the side                                           |
| `glyphz.particles.snow`         | Falling snow and haze, thickened by a 0–1 intensity input                                 |
| `glyphz.particles.signal-rings` | Rings from a point: steady from a boolean input, a burst each time a number input changes |
| `glyphz.particles.code-bits`    | Brief binary digits that appear, rise a little and fade                                   |
| `glyphz.motion.drift`           | Moves the layers it is attached to at a steady speed                                      |

## Using one

```json
"behaviors": [
  { "id": "haze-drift", "type": "glyphz.motion.drift", "version": 1, "config": { "velocityX": 0.02 } }
],
"layers": [
  { "id": "haze", "source": { "type": "solid", "color": "#4f7aa3" }, "behaviors": ["haze-drift"], "transform": { "x": -0.2, "y": 0.55, "width": 0.8, "height": 0.08 } }
]
```

A procedural layer names its behavior in `source.behavior` instead, and shows what the behavior draws.

## A turning beam

`glyphz.light.beam` lights the lighthouse on this site's [home page](/). Give it a procedural layer of its own above the
picture, and place the lamp with fractions of that layer:

```json
"behaviors": [
  { "id": "beam", "type": "glyphz.light.beam", "version": 1, "config": { "originX": 0.73, "originY": 0.26, "periodMs": 9000 } }
],
"layers": [
  { "id": "beam", "source": { "type": "procedural", "behavior": "beam" }, "transform": { "x": 0, "y": 0, "width": 1, "height": 1 } }
]
```

| Setting              | Default      | Limits     | What it sets                                                        |
| -------------------- | ------------ | ---------- | ------------------------------------------------------------------- |
| `originX`, `originY` | `0.5`, `0.3` | 0–1        | The lamp's place, as fractions of the layer                         |
| `length`             | `0.7`        | 0.05–2     | How far the beam reaches to either side, as a fraction of the width |
| `spread`             | `3`          | 0.5–20     | Half the beam's angle, in degrees                                   |
| `glow`               | `0.05`       | 0–0.5      | The lamp's glow, as a fraction of the height; it flares toward you  |
| `periodMs`           | `8000`       | 1000–60000 | The time for a full turn, in milliseconds                           |
| `color`              | `#ffd27a`    | `#rrggbb`  | The color of the beam and its glow                                  |

To switch the lamp off, bind an input to the layer's opacity: see [Inputs and bindings](/guides/inputs-and-bindings/).
Added in `@glyphz/core` 0.3.0.

## Writing your own

A behavior is an object with a namespaced `type`, a `version` and a few functions:

```ts
import type { GlyphZBehavior } from '@glyphz/core';

interface PulseConfig {
  readonly period: number;
}
interface PulseState {
  tick: number;
  readonly period: number;
}

export const PULSE: GlyphZBehavior<PulseConfig, PulseState> = {
  type: 'example.motion.pulse',
  version: 1,
  configure(config) {
    const period = config?.['period'] ?? 120;

    if (typeof period !== 'number' || period < 1) throw new RangeError('period must be a number of ticks, 1 or more');

    return { period };
  },
  initialize(configuration) {
    return { period: configuration.period, tick: 0 };
  },
  update(state) {
    state.tick += 1;
  },
  evaluate(state) {
    const phase = (state.tick % state.period) / state.period;

    return { opacity: 0.5 + Math.abs(phase - 0.5) };
  },
};
```

| Function     | When it runs                                | What it may do                                                                     |
| ------------ | ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `configure`  | Once, when the scene loads                  | Check `config` and return its checked form; throw a `RangeError` to refuse it      |
| `initialize` | Once, per instance                          | Create the state; may draw random numbers                                          |
| `update`     | Every tick, whether or not a frame is drawn | Change the state; may draw random numbers and read inputs                          |
| `evaluate`   | Every frame                                 | Return `offsetX`, `offsetY` and `opacity` changes for its layers; reads state only |
| `draw`       | Every frame, for a procedural layer         | Paint pixels into the layer's image; reads state only                              |
| `reads`      | Once                                        | Name the inputs it reads and the type each needs                                   |

Register it alongside the built-ins on both threads:

```ts
new GlyphZBehaviorRegistry([...GLYPHZ_BUILT_IN_BEHAVIORS, PULSE]);
```

Keep the rules in [Determinism](/guides/determinism/): state changes only in `initialize` and `update`, random numbers
come only from the context's `random` stream, and `evaluate` and `draw` never change anything.
