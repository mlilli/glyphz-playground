---
title: Accessibility
description:
  Making a page with a GlyphZ scene work for everyone - decorative canvases, pause controls, reduced motion and
  contrast.
---

A GlyphZ scene is decoration: the meaning of your page belongs in its text. These are the practices the engine is built
around.

## Mark the canvas decorative

```html
<canvas aria-hidden="true"></canvas>
```

Keep anything the scene shows that matters, such as a message on a screen, in the page's own text as well.

## Offer a pause control

Motion that runs for more than five seconds needs a way to stop it. Wire a visible button to `pause()` and `resume()`,
and label it for screen readers:

```ts
button.addEventListener('click', () => {
  const paused = handle.state === 'paused';

  paused ? handle.resume() : handle.pause();
  button.setAttribute('aria-pressed', String(!paused));
});
```

The scene also pauses by itself while the tab is hidden or the canvas is scrolled out of view. Those reasons are
independent: `resume()` clears only the user's pause.

## Reduced motion

Under `prefers-reduced-motion: reduce`, the scene shows a still frame and its state becomes `still`. Inputs still update
that frame, transitions apply at once, and a day cycle holds its start hour. `setReducedMotion()` overrides the system
setting, for example from a site-wide preference.

## Contrast

Check text contrast over every lighting state and presentation the scene can show, including its darkest hour and its
brightest. A scrim or a fade behind the text keeps it readable when the scene changes.

## Without JavaScript

Render a still image or illustration as the page's normal content. GlyphZ never removes it; you hide it once
`handle.ready` resolves, and show it again on an error.
