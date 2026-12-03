#!/usr/bin/env bash
# Exit 0 if every staged file outside openspec/ is Markdown (*.md, *.mdx) and none is an
# agent-instruction or constraints file; exit 1 otherwise or if none.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
files=$(git diff --cached --name-only -- . ':(exclude)openspec')
[ -n "$files" ] || exit 1
if grep -qvE '\.mdx?$' <<<"$files"; then exit 1; fi
! grep -qE '(^|/)(CONSTRAINTS|AGENTS|CLAUDE|SKILL)\.md$|(^|/)\.claude/|(^|/)skills/' <<<"$files"
