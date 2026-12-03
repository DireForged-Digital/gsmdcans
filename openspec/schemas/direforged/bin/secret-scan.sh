#!/usr/bin/env bash
# Scans the staged diff for secrets with betterleaks (v1 or v2). Exit 0 clean, 1 leak/error/missing.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if ! command -v betterleaks >/dev/null; then
  echo "direforged: betterleaks not installed; secret scan is required." >&2; exit 1
fi
# v1 and v2 use incompatible pre-commit commands (each project's own .pre-commit-hooks.yaml).
case "$(betterleaks version 2>/dev/null)" in
  1.*) betterleaks git --pre-commit --redact --staged --verbose --no-banner --log-level warn >&2 ;;
  *)   git diff --cached --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ \
         | betterleaks stdin --git-diff --redact --no-banner --log-level warn >&2 ;;  # v2: -v means validate (network); not used
esac || { echo "direforged: secret scan failed (leak found or betterleaks error)." >&2; exit 1; }
