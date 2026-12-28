<!--
Pull requests are accepted from collaborators only (a GitHub repository setting). See CONTRIBUTING.md; if you are
not a collaborator, open an issue first.

CI already enforces typecheck, lint, Markdown lint, Prettier, cspell, coverage, the build and the built-site check. The checklist below covers only what CI cannot see.
-->

# What changed, and why

## How it was verified

<!-- Name the commands you ran and what they said. -->

---

## Things CI cannot check

- [ ] **If this changed a fact on a page**, it was checked against the published engine.
- [ ] **If this changed the layout**, it was looked at on a phone-width and a desktop screen, in both themes.
- [ ] **If this changed the hero's artwork**, the painting and still have new file names (see `scripts/build-hero.mjs`).
- [ ] **If this changed the playground's configuration format incompatibly**, `CONFIG_VERSION` went up.
