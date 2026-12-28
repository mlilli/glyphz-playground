# Contributing

Thank you for your interest in **the GlyphZ website and playground**. This is a solo-maintained project, and it runs on
a simple model:

- **Issues are welcome from everyone**: bug reports, suggestions and questions.
- **Pull requests are accepted from collaborators only.** That is a GitHub repository setting, so if you are not a
  collaborator the way in is an issue.
- **Every merge is my call.** I review each change personally, and nothing lands without that approval.

A problem in the engine itself belongs in [glyphz-engine](https://github.com/mlilli/glyphz-engine/issues).

This repository is licensed under [Apache 2.0](./LICENSE.md). Unless you state otherwise, anything you submit for
inclusion is offered under those same terms; see [`NOTICE.md`](./NOTICE.md).

## Pull requests (collaborators)

1. **Agree on the approach first.** For anything beyond a typo or a clear bug, start from an issue.
2. **Set up.** `corepack enable`, then `pnpm install`. Node comes from [`.nvmrc`](./.nvmrc) and pnpm from the
   `packageManager` field. The install also sets up the Git hooks.
3. **Run the gates CI runs** ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)):

   ```bash
   pnpm typecheck
   pnpm lint
   pnpm lint:markdown
   pnpm prettier:check
   pnpm cspell
   pnpm test:coverage
   pnpm build
   pnpm check:site
   ```

4. **Open the PR against `main`** and fill in the template.

## Standards

- **Facts match the published engine.** Check a claim against the engine's source before writing it, and say plainly
  when something is reserved or not yet verified.
- **Public exports only.** Import the engine through its package exports, never from `dist/`.
- **Strict Content Security Policy.** No inline script or style the build cannot hash, no new external origin, no
  `unsafe-eval`. `pnpm check:site` fails on any violation.
- **Accessible at every size.** Every control has a visible label, and every page works at 375 px wide without sideways
  scrolling.
- **100% unit coverage** on the measured files; see [`vitest.config.ts`](./vitest.config.ts).
- **Lint clean, zero warnings.** Every `eslint-disable` needs a `-- reason`.
- **Spelling.** American English, checked by cspell.
- **Clean room.** Contribute only code and assets you have the right to license under Apache-2.0. Reference scenes are
  procedural and CC0.

## Code of conduct

Participation here is covered by [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md), the Contributor Covenant 2.1, adopted
unmodified.
