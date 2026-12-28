---
title: Performance
description: What a GlyphZ scene costs and how to keep it light - grid size, presentations, workers and frame rate.
---

## Where the time goes

Each frame, the scene composes its layers into pixels, the strategy turns the pixels into cells, and the runtime draws
the cells to the canvas. Simulation is cheap; rendering grows with the number of cells.

Measured on one development machine (Apple M3 Max, Node 24) with the night ridge scene in ANSI:

| Columns | Render a frame | Draw it to pixels |
| ------: | -------------: | ----------------: |
|      80 |         1.4 ms |            0.3 ms |
|     120 |         3.1 ms |            0.6 ms |
|     220 |        10.4 ms |            2.1 ms |

At 220 columns, ANSI is the most expensive presentation; unfiltered (1.1 ms), pixel (1.8 ms) and binary (2.0 ms) cost a
fraction of it. These figures show relative cost, not guarantees for any device.

## Keeping it light

- **Run in the worker.** With `createWorker`, rendering happens off the main thread and no frame crosses between
  threads.
- **Choose the grid for the space.** Fewer columns on small screens cost less and often read better.
- **Frames are capped.** The runtime presents at most 30 frames a second, while simulation keeps its 60 Hz ticks.
- **Paused means idle.** Hidden tabs and scrolled-out canvases stop drawing by themselves.
- **Small assets.** Images about twice the grid's width decode fast and use little memory; see
  [Hosting and security](/guides/hosting-and-security/).
- **Load late.** Mount after the page's first paint.
