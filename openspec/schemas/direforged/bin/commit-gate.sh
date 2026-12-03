#!/usr/bin/env bash
# Runs the secret scan, then: exit 0 if the staged diff has a verify.md with DECISION: PASS for its exact hash.
# Commits touching only openspec/, and commits on wip/* branches, pass the hash check. Exit 1 otherwise.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
"$(dirname "$0")/secret-scan.sh" || { echo "direforged: commit blocked by secret scan." >&2; exit 1; }
# Bootstrap: the commit that installs direforged may touch only what init creates: openspec/, the lefthook
# config, CONSTRAINTS.md, AGENTS.md, CLAUDE.md, .claude/, .agents/, and the files init lists in
# openspec/.bootstrap-files (tooling config it set up for CONSTRAINTS.md checks, one path per line).
if ! git cat-file -e HEAD:openspec/schemas/direforged/schema.yaml 2>/dev/null; then
  others=$(git diff --cached --name-only -- . ':(exclude)openspec' | grep -vE '^(\.config/)?\.?lefthook\.ya?ml$|^(CONSTRAINTS|AGENTS|CLAUDE)\.md$|^\.(claude|agents)/' || true)
  if [ -n "$others" ] && [ -f openspec/.bootstrap-files ]; then
    others=$(grep -vxFf <(grep -v '^[[:space:]]*$' openspec/.bootstrap-files) <<<"$others" || true)
  fi
  [ -z "$others" ] && { echo "direforged: bootstrap commit allowed (installs direforged)." >&2; exit 0; }
fi
# Checkpoints: commits on wip/* branches skip the verify check. Verify on the branch; after PASS land it with
# `git merge --squash` and the one commit, which this gate checks against verify's DIFF_SHA and BASE.
case "$(git branch --show-current)" in
  wip/*) echo "direforged: wip branch, verify not required." >&2; exit 0 ;;
esac
hash=$("$(dirname "$0")/diff-hash.sh")
[ "$hash" = EMPTY ] && exit 0
moved=""
while IFS= read -r f; do
  grep -qx 'DECISION: PASS' "$f" || continue
  # Verified on a base: the commit must land on that same base, or the code was never tested on top of it.
  base=$(sed -n 's/^BASE: *\([0-9a-f]\{7,40\}\).*/\1/p' "$f" | tail -1)
  if [ -n "$base" ] && [ "$(git rev-parse HEAD)" != "$(git rev-parse "$base^{commit}" 2>/dev/null)" ]; then moved=$f; continue; fi
  exit 0
done < <(grep -rlx --include=verify.md "DIFF_SHA: $hash" openspec/changes 2>/dev/null || true)
if [ -n "$moved" ]; then
  { echo "✗ direforged: commit blocked"
    echo "  verify   $moved · PASS on base $(sed -n 's/^BASE: *//p' "$moved" | cut -c1-12)"
    echo "  now      $(git rev-parse --short=12 HEAD)   ← the branch moved after verify"
    echo "  next     back on the wip/ branch: git rebase $(git branch --show-current), then /direforged:verify"
  } >&2; exit 1
fi
# Blocked: say why, then what to do.
field() { sed -n "s/^$1: *\([^ <]*\).*/\1/p" "$2" | tail -1; }
{
  echo "✗ direforged: commit blocked"
  same=$(grep -rlx --include=verify.md "DIFF_SHA: $hash" openspec/changes 2>/dev/null | head -1 || true)
  last=$(find openspec/changes -name verify.md -print0 2>/dev/null | xargs -0 ls -t 2>/dev/null | head -1 || true)
  if [ -n "$same" ]; then
    echo "  verify   $same · run $(field Run "$same") · $(field DECISION "$same")"
    echo "  reason   verify did not pass for this diff"
  elif [ -n "$last" ]; then
    echo "  verify   $last · run $(field Run "$last") · $(field DECISION "$last")"
    echo "  for      $(field DIFF_SHA "$last" | cut -c1-12)"
    echo "  staged   $(cut -c1-12 <<<"$hash")   ← differs: the diff changed after verify"
  else
    echo "  reason   no verify.md under openspec/changes/"
  fi
  echo "  files    $(git diff --cached --name-only -- . ':(exclude)openspec' | paste -sd ' ' -)"
  echo "  next     /direforged:verify — any edit after verify needs a re-run"
} >&2
exit 1
