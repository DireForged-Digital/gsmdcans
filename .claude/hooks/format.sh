#!/usr/bin/env bash
# Formats a file right after Claude edits it. Claude Code sends the edit as JSON on stdin.
# Exit 2 shows Claude the error. The edit itself is already saved.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 2

file="$(jq -r '.tool_input.file_path // empty')" || exit 2

# Skip files outside this repo, such as Claude's own notes.
case "$file" in
  "$PWD"/*) ;;
  *) exit 0 ;;
esac

# To add a formatter: add its file type here.
case "$file" in
  *.md) mise exec -- rumdl fmt "$file" >&2 || exit 2 ;;
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs | *.json | *.jsonc | *.yml | *.yaml | *.toml)
    mise exec -- node_modules/.bin/oxfmt --no-error-on-unmatched-pattern "$file" >&2 || exit 2
    ;;
esac
