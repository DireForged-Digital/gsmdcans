#!/usr/bin/env bash
# Is an artifact skipped? Exit 0 when its first line that is neither blank nor a heading starts with
# `Skipped — <reason-prefix>`. Matches `# <Title>`, blank line, `Skipped — <reason>`, and the older one-line form.
# Usage: skipped.sh <file> [<reason-prefix>]
f=${1:?usage: skipped.sh <file> [<reason-prefix>]}
[ -f "$f" ] || exit 1
awk -v p="Skipped — ${2:-}" 'NF && !/^#/ { hit = index($0, p) == 1; exit } END { exit !hit }' "$f"
