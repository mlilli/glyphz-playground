# Vendored lint configuration

The engine's packages come from npm. Its shared lint configuration, `@glyphz/eslint`, is not published, so this folder
carries a packed copy. `pnpm-workspace.yaml` points `@glyphz/eslint` at the tarball, and the lockfile records its
integrity hash, so an install either gets exactly this file or fails.

- `ENGINE_COMMIT` names the engine commit it was packed from.
- To update it, commit the engine change first, then run `pnpm vendor:engine` and `pnpm install`, and commit `vendor/`
  and `pnpm-lock.yaml` together.
