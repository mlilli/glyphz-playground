---
title: Determinism
description: Why the same GlyphZ manifest, seed and inputs always give the same frames, and the rules that keep it so.
---

GlyphZ is deterministic: the same manifest, seed and inputs give the same frames on the worker, on the main thread, at
any frame rate and in every browser. That makes scenes testable by frame hash, repeatable for screenshots, and safe to
restore from a snapshot.

## How it holds

- **Whole ticks.** Time is counted in fixed 60 Hz ticks. Wall-clock time becomes ticks through an accumulator that
  catches up at most 15 ticks at a time. Behaviors update once per tick whether or not a frame is drawn, so a slow
  device skips frames, never simulation.
- **Inputs at tick boundaries.** Changes take effect at the next tick, so what the scene does depends only on the tick.
- **Seeded random streams.** Random numbers come only from `GlyphZRandom`, and each behavior instance gets its own
  stream derived from the scene seed and the instance id. Adding a behavior never changes another's numbers.
- **Rendering never feeds back.** `evaluate` and `draw` read state and get no random stream.
- **Exact arithmetic.** Color matching, easing and light directions avoid functions such as `Math.sin` that may differ
  in the last bit between JavaScript engines.

The random generator, the stream derivation and these rules are frozen: changing any of them changes every scene, so it
would need a new major version.

## Using it

- **Tests.** Mount with a manual clock, `clock: { mode: 'manual' }`, and step with `advance()`. `getDiagnostics()`
  reports a frame hash you can compare.
- **Restoring.** `replaceInputs` hydrates saved input values with no transitions, and `clock.initialTick` starts the
  scene at a given tick.
- **Speed.** `clock.speed` (up to 4) changes how fast scene time runs against wall time without changing what happens:
  at 0.8, a 120-second scene day lasts 150 seconds.
