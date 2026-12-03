#!/usr/bin/env bash
# Prints the sha256 of the change's diff outside openspec/, or EMPTY if none.
#   diff-hash.sh                   the staged diff (the commit about to be made)
#   diff-hash.sh --branch <target> what this branch would land on <target>: the diff from <target> to HEAD.
#                                  After `git merge --squash` on an unmoved <target>, the staged diff is the same,
#                                  so both forms give the same hash.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
opts=(--binary --full-index --no-color --no-ext-diff --no-textconv)
if [ "${1:-}" = --branch ]; then
  target=${2:?usage: diff-hash.sh --branch <target>}
  diff=$(git diff "${opts[@]}" "$target" HEAD -- . ':(exclude)openspec')
else
  diff=$(git diff --cached "${opts[@]}" -- . ':(exclude)openspec')
fi
if [ -z "$diff" ]; then echo EMPTY; exit 0; fi
if command -v sha256sum >/dev/null; then
  printf '%s' "$diff" | sha256sum | cut -d' ' -f1
else
  printf '%s' "$diff" | shasum -a 256 | cut -d' ' -f1
fi
