# Security Policy

## Supported versions

Fixes land on `main` and are deployed to <https://glyphz.mikelilli.com>. Only the live version is supported.

The engine itself has its own policy: report a problem in an `@glyphz/*` package at
<https://github.com/mlilli/glyphz-engine/security/advisories/new>.

## Reporting a vulnerability

**Please do not open a public GitHub issue for security problems.** Public disclosure before a fix is available puts
people at risk.

Report privately through **GitHub Security Advisories**: the "Report a vulnerability" button under this repository's
**Security** tab, or directly at <https://github.com/mlilli/glyphz-playground/security/advisories/new>.

Please include the page or the playground link, the browser and its version, and the steps that show the problem.

## What to expect

This is a solo-maintained project, so there is no guaranteed response time, but security reports come first. You can
expect an acknowledgment, a good-faith assessment of severity, a fix once the problem is confirmed, and credit in the
advisory if you would like it (or anonymity if you prefer).

## Scope

In scope: the website at <https://glyphz.mikelilli.com> and the code in this repository. The playground loads settings
from the page's address and from pasted JSON, and treats both as untrusted: a link or a paste that runs code or escapes
the page's Content Security Policy is in scope.

## Dependency policy

- **Release-age quarantine.** pnpm installs no version younger than 7 days (`minimumReleaseAge` in
  [`pnpm-workspace.yaml`](./pnpm-workspace.yaml)), and Dependabot waits the same 7 days before proposing one. The
  project's own `@glyphz/*` packages are exempt.
- **Weekly audit.** [`.github/workflows/audit.yml`](./.github/workflows/audit.yml) runs `pnpm audit` every week.

### Accepted advisories

`pnpm audit` passes only when every advisory against a resolved version is fixed or listed under `audit.ignore` in
[`pnpm-workspace.yaml`](./pnpm-workspace.yaml), next to the reason it is accepted. Every accepted advisory is in
development tooling:

- **GHSA-238p-pmpm-9mq7** (katex, low): reached through the Markdown linter, which never renders math.
- **GHSA-g3hv-75wg-m249** and **GHSA-c859-jr93-m5j4** (minimatch, moderate): reached through typedoc, which builds the
  API reference. It uses neither affected feature and cannot move to the patched major yet.
