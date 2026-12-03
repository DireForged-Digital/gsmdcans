#!/usr/bin/env bash
# Is the change's plan review still valid? Exit 0 when review.md is `Skipped — patch tier`, or has
# `VERDICT: APPROVE` and a `REVIEWED_SHA` equal to the current hash of what review read: proposal.md, specs/,
# mocks.md, mocks/ and design.md. Exit 1 with the reason otherwise.
# Usage: review-fresh.sh <change>            check
#        review-fresh.sh --hash <change>     print the current hash (written to review.md on APPROVE)
set -euo pipefail
mode=check; [ "${1:-}" = --hash ] && { mode=hash; shift; }
change=${1:?usage: review-fresh.sh [--hash] <change>}
here=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)"
d=openspec/changes/$change
[ -d "$d" ] || { echo "review-fresh: no change folder $d" >&2; exit 1; }

hash_inputs() {
  { echo "$d/proposal.md"; echo "$d/design.md"; echo "$d/mocks.md"
    if [ -d "$d/specs" ]; then find "$d/specs" -type f -name '*.md'; fi
    if [ -d "$d/mocks" ]; then find "$d/mocks" -type f; fi
  } | LC_ALL=C sort -u | while IFS= read -r f; do
    [ -f "$f" ] || continue
    printf '== %s\n' "${f#"$d"/}"; cat "$f"
  done | { command -v sha256sum >/dev/null && sha256sum || shasum -a 256; } | cut -d' ' -f1
}
now=$(hash_inputs)
[ "$mode" = hash ] && { echo "$now"; exit 0; }

r=$d/review.md
[ -f "$r" ] || { echo "review-fresh: no review.md yet" >&2; exit 1; }
"$here/skipped.sh" "$r" 'patch tier' && exit 0
grep -qx 'VERDICT: APPROVE' "$r" || { echo "review-fresh: review.md has no VERDICT: APPROVE" >&2; exit 1; }
was=$(sed -n 's/^REVIEWED_SHA: *\([0-9a-f]\{64\}\).*/\1/p' "$r" | tail -1)
[ -n "$was" ] || { echo "review-fresh: review.md has no REVIEWED_SHA (approved before this check existed): run a new review round" >&2; exit 1; }
[ "$was" = "$now" ] && exit 0
echo "review-fresh: stale. proposal, specs, mocks or design changed after APPROVE (reviewed ${was:0:12}, now ${now:0:12}): run a new review round" >&2
exit 1
