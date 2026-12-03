#!/usr/bin/env bash
# Mechanical check of a change's mocks.md before plan review. Exit 0 when:
# - every spec scenario is named in a state line, or listed on the `Not on screen:` line;
# - every state line's artboard file exists under mocks/<screen>/;
# - every screen block has Status, Flow, Leads to and Baseline, and a `### Design system changes` section;
# - every decision has an answer (`<question> → <answer>`);
# - a modified screen accounts for every state the screen library has for it: re-mocked, `- <state>: unchanged`
#   (keep the library's artboard) or `- <state>: removed`.
# Exit 1 listing every problem. Usage: mock-check.sh <change>
set -euo pipefail
change=${1:?usage: mock-check.sh <change>}
here=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)"
d=openspec/changes/$change; m=$d/mocks.md
[ -f "$m" ] || { echo "mock-check: no $m" >&2; exit 1; }
"$here/skipped.sh" "$m" && exit 0
problems=$(awk -v d="$d" '
  function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
  function norm(s) { s = tolower(s); gsub(/[^a-z0-9]+/, " ", s); return " " trim(s) " " }
  { file = (FILENAME == ARGV[1]) ? 1 : 2 }
  file == 1 && /^#### Scenario:/ { s = $0; sub(/^#### Scenario: */, "", s); scen[trim(s)] = 1; next }
  file == 2 && /^Not on screen:/ { x = $0; sub(/^Not on screen: */, "", x); names = names norm(x); next }
  file == 2 && /^## Screen: / { id = $3; sect = ""; screens[id] = 1; next }
  file == 2 && /^### / { sect = $0; sub(/^### */, "", sect); if (sect == "Design system changes") dsc[id] = 1; next }
  file == 2 && id != "" && /^- (Status|Flow|Leads to|Baseline):/ { k = $0; sub(/^- /, "", k); sub(/:.*/, "", k); has[id, k] = 1
    if ($0 ~ /^- Status: *removed/) removed[id] = 1; next }
  file == 2 && id != "" && sect == "States" && /^- [^:]*: *(unchanged|removed) *$/ { next }
  file == 2 && id != "" && sect == "States" && /^- / {
    line = $0; f = line; sub(/.* — /, "", f); sub(/.*\//, "", f)
    if (f !~ /\.dc\.html$/) print "state line has no artboard file: " line
    else if ((getline tmp < (d "/mocks/" id "/" f)) < 0) print "missing artboard: mocks/" id "/" f
    else close(d "/mocks/" id "/" f)
    body = line; sub(/^- [^:]*: */, "", body); sub(/ — [^ ]*$/, "", body); names = names norm(body); next }
  file == 2 && id != "" && sect == "Decisions" && /^- / && !/^- Not mocked:/ && ($0 !~ / → / || $0 ~ / → *$/) { print "decision without an answer: " $0; next }
  END {
    for (s in scen) if (index(names, norm(s)) == 0) print "scenario not on any state line or the Not on screen line: " s
    for (i in screens) {
      if (i in removed) continue
      split("Status Flow Baseline", ks, " ")
      for (j = 1; j <= 3; j++) if (!((i, ks[j]) in has)) print "screen " i ": no " ks[j] " line"
      if (!((i, "Leads to") in has)) print "screen " i ": no Leads to line"
      if (!(i in dsc)) print "screen " i ": no ### Design system changes section"
    }
  }' <(cat "$d"/specs/*/spec.md "$d"/specs/*/*/spec.md 2>/dev/null) "$m")
# Library states a modified screen must account for.
while IFS= read -r sid; do
  lib=openspec/design/screens/$sid/screen.md; [ -f "$lib" ] || continue
  named=$(awk -v id="$sid" '/^## Screen: /{cur=$3; s=0; next} cur==id && /^### States/{s=1; next} /^### /{s=0}
    s && /^- /{sub(/^- /,""); sub(/:.*/,""); print}' "$m")
  while IFS= read -r st; do
    [ -n "$st" ] && ! grep -qxF "$st" <<<"$named" &&
      problems+="${problems:+$'\n'}screen $sid: library state '$st' not accounted for: re-mock it, or list '- $st: unchanged' or '- $st: removed'"
  done < <(awk '/^### States/{s=1; next} /^### /{s=0} s && /^- /{sub(/^- /,""); sub(/:.*/,""); print}' "$lib")
done < <(awk '/^## Screen: /{id=$3} /^- Status: *modified/{print id}' "$m")
[ -z "$problems" ] && exit 0
echo "mock-check: mocks.md needs fixing before review:" >&2
sed 's/^/  - /' <<<"$problems" >&2
exit 1
