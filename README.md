# GlyphZ website

The website for the [GlyphZ engine](https://github.com/mlilli/glyphz-engine), at
[glyphz.mikelilli.com](https://glyphz.mikelilli.com): guides, reference, and the playground.

The playground runs a GlyphZ scene in a worker and lets you:

- switch between the seven presentations: ANSI quadrant blocks, ASCII, binary digits, Braille dots, custom glyphs, pixel
  art and unfiltered;
- change the grid width, mapping, palette and dithering, or start from a preset;
- drive the scene's inputs and seed;
- pause the scene and inspect any cell's glyph and colors, with a check that the page reproduces the worker's frame
  exactly;
- copy the setup as JSON, or paste one in, to recreate the same frame anywhere.

The settings live in the page's URL, so a link carries the setup with it.

## Running it

```bash
pnpm install
pnpm dev
```

The site is built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build). Pages are in
`src/content/docs/`; the playground is `src/pages/playground.astro` with its app in `src/playground/`.

## Checks

```bash
pnpm typecheck && pnpm lint && pnpm test:coverage && pnpm build && pnpm check:site
```

`pnpm check:site` opens every built page in a real browser behind the real response headers, and fails on a console
error, a policy violation or a broken link.

## Hosting

The site deploys to Cloudflare at `glyphz.mikelilli.com` with `pnpm run deploy`. Every page gets its own Content
Security Policy at build time, allowing inline scripts and styles only by hash, with no `eval` or `blob:` workers; the
other headers are in [`public/_headers`](./public/_headers).

## Reference scenes

| Scene        | Shows                                                                     |
| ------------ | ------------------------------------------------------------------------- |
| Test card    | Flat colors, gray and color ramps and small text: what each mode keeps    |
| Storm signal | A night ridge with a beacon, signal rings, drifting code and falling snow |
| Night ridge  | A simple layered landscape                                                |

## License

Apache-2.0. See [`LICENSE.md`](./LICENSE.md) and [`NOTICE.md`](./NOTICE.md). The reference scenes and the home page's
lighthouse artwork are CC0-1.0.
