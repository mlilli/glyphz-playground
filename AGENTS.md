# AGENTS.md — glyphz-playground

Guidance for coding agents working in this repository. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) first. `CLAUDE.md`
points here; keep guidance in this file only.

## What it is

The GlyphZ website: an Astro site with the Starlight documentation theme. It has the guides and reference pages, and the
playground, an app that runs a GlyphZ scene and lets you switch it between all seven presentations, change every
rendering setting and scene input, inspect single cells, and share the exact setup as JSON. The playground uses only the
engine's public package exports, so it doubles as a check that those exports are enough to build a real host.

## Layout

| Path                              | Contents                                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------------------------- |
| `astro.config.mjs`                | The site: Starlight, the sidebar, the theme files and Vite settings                                |
| `src/content/docs/`               | The pages, in Markdown and MDX                                                                     |
| `src/content/docs/reference/api/` | Generated at build time and not committed: the API reference, from the installed engine packages   |
| `src/styles/theme.css`            | The site's colors (black/white, grays, amber), fonts, ANSI grid and shade bands                    |
| `src/components/Hero.astro`       | Starlight's hero with the live lighthouse scene and the phosphor switch                            |
| `src/hero/`                       | The hero's scene manifest, its small lights (`lights.ts`), phosphor ramps and page script          |
| `src/seo/`, `src/routeData.ts`    | Search, social and JSON-LD tags for every page; the FAQ's are read from `faq.md`, never repeated   |
| `src/analytics/`                  | Cloudflare Web Analytics loader: one per page, live host only; edge injection is off for this host |
| `src/llms/`, `src/navigation.ts`  | `llms.txt` and `llms-full.txt`, built from the docs in the sidebar's order                         |
| `art/lighthouse/`                 | The hero's painting and its four light masks, all 1920 × 800 (CC0)                                 |
| `public/examples/`                | The Examples page's stills, copied from glyphz-examples as they are, so their cells stay crisp     |
| `public/hero/`                    | The hero's images and no-JavaScript still, all written by `pnpm build:hero`                        |
| `src/pages/playground.astro`      | The playground page                                                                                |
| `src/playground/app.ts`           | `startPlayground()`: the controls, the live scene, the inspector, import/export                    |
| `src/playground/config.ts`        | The shareable configuration: defaults, checking, merging overrides, serializing                    |
| `src/playground/inspector.ts`     | Renders a moment again on the page and describes cells                                             |
| `src/playground/presets.ts`       | Named rendering setups, at least one per presentation                                              |
| `src/playground/scenes/`          | The reference scenes (CC0) and their catalog                                                       |
| `src/playground/definitions.ts`   | The behaviors and the seven strategies, registered on both threads                                 |
| `src/playground/glyphz.worker.ts` | The worker entry                                                                                   |
| `src/playground/page.ts`          | The page script: keeps the configuration in the URL hash                                           |
| `tests/`                          | Browser tests of the playground in a real Chromium                                                 |
| `scripts/typedoc-plugin.mjs`      | Names the API reference's modules by import and gives each of its pages a description              |
| `scripts/write-csp.mjs`           | Writes each built page's Content Security Policy, hashing its inline scripts and styles            |
| `scripts/check-site.mjs`          | Loads every built page behind the real headers and fails on errors or violations                   |
| `vendor/glyphz/`                  | The packed `@glyphz/eslint` (not on npm) and the engine commit it came from                        |

## The engine dependency

The engine's packages come from npm at an exact version. To move to a newer engine, change the four `@glyphz/*` versions
in `package.json` together and run `pnpm install`. `@glyphz/eslint` is not published, so it comes from `vendor/glyphz/`;
`pnpm vendor:engine` repacks it from `../glyphz-engine`.

## Hosting

The site is served from Cloudflare Workers static assets at `glyphz.mikelilli.com`: `wrangler.jsonc` names the site and
its domain, `scripts/write-csp.mjs` gives every page its policy at build time, and `public/_headers` sets the rest.
There is no Worker code. Deploy with `pnpm run deploy` only with the maintainer's go-ahead.

## Commands

```bash
pnpm install              # also installs the Git hooks
pnpm dev                  # the site at http://localhost:4321
pnpm typecheck
pnpm lint                 # zero warnings
pnpm test:coverage        # unit and browser tests, 100% thresholds on src/
pnpm build                # the site, then each page's Content Security Policy
pnpm check:site           # every built page behind the real headers
pnpm cspell && pnpm lint:markdown && pnpm prettier:check
```

## Rules that are easy to break

- Work on a branch and open a pull request against `main`. Merging needs the maintainer's go-ahead.
- Import the engine only through its package exports (`@glyphz/schema`, `@glyphz/core` and its `renderers/*` subpaths,
  `@glyphz/worker`, `@glyphz/browser`). Never reach into `dist/` or another file path.
- Reference scenes are procedural and CC0. Never copy artwork from another repository or project.
- A configuration that loads must recreate the frame it was exported from. Change `CONFIG_VERSION` when the format
  changes incompatibly.
- Every control needs a visible label, and every page must work at 375 px wide without sideways scrolling.
- Facts on the site's pages must match the published engine. Check a claim against the engine's source before writing
  it, and say plainly when something is reserved or not yet verified.
- Never add an inline script or style the build cannot hash, an external origin, or `unsafe-eval`: `pnpm check:site`
  fails on any policy violation.
