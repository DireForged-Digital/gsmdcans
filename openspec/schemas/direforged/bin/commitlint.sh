#!/usr/bin/env bash
# Runs commitlint. Config: the repo's own if it has one, else direforged's default
# (Conventional Commits). Binary: the project's install if present, else a pinned npx
# package (works in non-Node repos; needs Node >= 22.12).
# Usage: commitlint.sh --edit <msg-file>   |   printf '%s' "<msg>" | commitlint.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
shopt -s nullglob
own=(.commitlintrc* commitlint.config.*)
cfg=()
if [ ${#own[@]} -eq 0 ] && ! grep -qs '"commitlint"' package.json; then
  cfg=(--config openspec/schemas/direforged/commitlint.config.mjs)
fi
if [ -x node_modules/.bin/commitlint ]; then exec node_modules/.bin/commitlint ${cfg[@]+"${cfg[@]}"} "$@"; fi
command -v npx >/dev/null || { echo "direforged: Node/npx not installed; commitlint is required." >&2; exit 1; }
exec npx --yes -p @commitlint/cli@21 -p @commitlint/config-conventional@21 commitlint ${cfg[@]+"${cfg[@]}"} "$@"
