#!/usr/bin/env bash
# Repack the engine's shared lint configuration (@glyphz/eslint, not published to npm) from ../glyphz-engine into
# vendor/glyphz/ and record which engine commit it came from. Run `pnpm install` afterwards and commit vendor/ and
# pnpm-lock.yaml together.
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
engine="${GLYPHZ_ENGINE_DIR:-$here/../glyphz-engine}"

if [ -n "$(git -C "$engine" status --porcelain)" ]; then
	echo "The engine at $engine has uncommitted changes. Commit them first, so the vendored copy matches a commit." >&2
	exit 1
fi

(cd "$engine" && bash scripts/pack-engine-tarballs.sh)
rm -f "$here"/vendor/glyphz/*.tgz
cp "$engine"/tmp/engine-tarballs/glyphz-eslint-*.tgz "$here/vendor/glyphz/"
git -C "$engine" rev-parse HEAD > "$here/vendor/glyphz/ENGINE_COMMIT"
echo "Vendored @glyphz/eslint from engine $(cat "$here/vendor/glyphz/ENGINE_COMMIT")."
