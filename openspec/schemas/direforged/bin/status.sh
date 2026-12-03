#!/usr/bin/env bash
# Prints where an OpenSpec change stands: a map (default), one line (--line) or JSON (--json).
# Usage: status.sh [--line|--json] [change]. No change → the one with the most recently edited file.
# Nothing to show (no repo, no openspec/changes, no change) → no output, exit 0.
set -euo pipefail
mode=map
case "${1:-}" in --line|--json) mode=${1#--}; shift ;; esac
root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
cd "$root"
[ -d openspec/changes ] || exit 0
change=${1:-}
if [ -z "$change" ]; then
  newest=$(find openspec/changes -mindepth 2 -type f -not -path 'openspec/changes/archive/*' -print0 2>/dev/null |
    xargs -0 ls -t 2>/dev/null | head -1 || true)
  [ -n "$newest" ] || exit 0
  change=$(cut -d/ -f3 <<<"$newest")
fi
d=openspec/changes/$change
[ -d "$d" ] || exit 0

skipped() { [ -f "$1" ] && head -1 "$1" | grep -q '^Skipped — '; }
field() { sed -n "s/^$1: *\([^ <]*\).*/\1/p" "$2" 2>/dev/null | tail -1 || true; } # last `Key: value`, placeholders dropped

tier=$(awk '/^## Tier/{f=1;next} /^## /{f=0} f && NF && !/^<!--/{t=tolower($1); gsub(/[^a-z]/,"",t); print t; exit}' "$d/proposal.md" 2>/dev/null || true)
round=$(field Round "$d/review.md"); verdict=$(field VERDICT "$d/review.md")
rstale=no
[ "$verdict" = APPROVE ] && ! "$(dirname "$0")/review-fresh.sh" "$change" >/dev/null 2>&1 && rstale=yes
done_n=0; todo_n=0; group=""; next=""
if [ -f "$d/tasks.md" ]; then
  done_n=$(grep -cE '^[[:space:]]*- \[[xX]\]' "$d/tasks.md" || true)
  todo_n=$(grep -cE '^[[:space:]]*- \[ \]' "$d/tasks.md" || true)
  group=$(awk '/^## /{g=substr($0,4)} /^[[:space:]]*- \[ \]/{print g; exit}' "$d/tasks.md")
  next=$(awk '/^[[:space:]]*- \[ \]/{sub(/^[[:space:]]*- \[ \] */,""); print; exit}' "$d/tasks.md")
fi
total=$((done_n + todo_n))
run=$(field Run "$d/verify.md"); decision=$(field DECISION "$d/verify.md"); vsha=$(field DIFF_SHA "$d/verify.md")
vtarget=$(field TARGET "$d/verify.md")
if [ -n "$vtarget" ] && [[ "$(git branch --show-current)" == wip/* ]]; then
  staged=$("$(dirname "$0")/diff-hash.sh" --branch "$vtarget" 2>/dev/null || true)
else
  staged=$("$(dirname "$0")/diff-hash.sh" 2>/dev/null || true)
fi
stale=no; [ -n "$vsha" ] && [ "$vsha" != "$staged" ] && stale=yes

# Step states: done | skip | fail | now | todo. The first todo becomes now unless a step failed.
steps=(proposal specs mock design review test-plan tasks apply verify)
st() {
  case $1 in
    proposal) [ -f "$d/proposal.md" ] && echo done || echo todo ;;
    specs) if grep -qE '^skip_specs: *true' "$d/.openspec.yaml" 2>/dev/null; then echo skip
           elif find "$d/specs" -name spec.md 2>/dev/null | grep -q .; then echo done; else echo todo; fi ;;
    mock) if skipped "$d/mocks.md"; then echo skip; elif [ -f "$d/mocks.md" ]; then echo done; else echo todo; fi ;;
    design) if skipped "$d/design.md"; then echo skip; elif [ -f "$d/design.md" ]; then echo done; else echo todo; fi ;;
    review) if skipped "$d/review.md"; then echo skip
            elif [ "$verdict" = APPROVE ] && [ "$rstale" = yes ]; then echo fail
            elif [ "$verdict" = APPROVE ]; then echo done
            elif [ "$verdict" = REVISE ]; then echo fail; else echo todo; fi ;;
    test-plan) [ -f "$d/test-plan.md" ] && echo done || echo todo ;;
    tasks) [ -f "$d/tasks.md" ] && echo done || echo todo ;;
    apply) [ "$total" -gt 0 ] && [ "$todo_n" -eq 0 ] && echo done || echo todo ;;
    verify) if [ "$decision" = PASS ] && [ "$stale" = no ]; then echo done
            elif [ -n "$decision" ]; then echo fail; else echo todo; fi ;;
  esac
}
states=(); focus=""
for s in "${steps[@]}"; do states+=("$(st "$s")"); done
for i in "${!steps[@]}"; do [ "${states[$i]}" = fail ] && { focus=${steps[$i]}; break; }; done
if [ -z "$focus" ]; then
  for i in "${!steps[@]}"; do [ "${states[$i]}" = todo ] && { states[$i]=now; focus=${steps[$i]}; break; }; done
fi

label() { # short state of the focus step
  case $1 in
    review) if [ "$rstale" = yes ]; then echo "review${round:+ r$round} stale"
            else echo "review${round:+ r$round}${verdict:+ $verdict}"; fi ;;
    apply) echo "apply $done_n/$total" ;;
    verify) if [ -z "$decision" ]; then echo verify
            elif [ "$stale" = yes ]; then echo "verify $decision stale"; else echo "verify $decision"; fi ;;
    "") echo "verify PASS" ;;
    *) echo "$1" ;;
  esac
}
line="$change · $(label "$focus")"

if [ "$mode" = line ]; then echo "$line"; exit 0; fi

if [ "$mode" = json ]; then
  j() { local s=${1//\\/\\\\}; s=${s//\"/\\\"}; printf '"%s"' "$(tr -d '\000-\037' <<<"$s")"; }
  printf '{"change":%s,"tier":%s,"focus":%s,"line":%s,"steps":[' "$(j "$change")" "$(j "$tier")" "$(j "$focus")" "$(j "$line")"
  for i in "${!steps[@]}"; do [ "$i" -gt 0 ] && printf ','; printf '{"name":%s,"state":%s}' "$(j "${steps[$i]}")" "$(j "${states[$i]}")"; done
  printf '],"review":{"round":%s,"verdict":%s,"stale":%s},' "$(j "$round")" "$(j "$verdict")" "$([ "$rstale" = yes ] && echo true || echo false)"
  printf '"tasks":{"done":%d,"total":%d,"group":%s,"next":%s},' "$done_n" "$total" "$(j "$group")" "$(j "$next")"
  printf '"verify":{"run":%s,"decision":%s,"diff_sha":%s,"staged_sha":%s,"stale":%s}}\n' \
    "$(j "$run")" "$(j "$decision")" "$(j "$vsha")" "$(j "$staged")" "$([ "$stale" = yes ] && echo true || echo false)"
  exit 0
fi

# Map. Brand colors (truecolor) on a tty unless NO_COLOR is set.
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  B=$'\e[1m'; R=$'\e[0m'; ok=$'\e[38;2;134;166;126m'; now=$'\e[38;2;216;138;59m'
  bad=$'\e[38;2;208;96;79m'; dim=$'\e[38;2;94;90;82m'; bronze=$'\e[38;2;199;122;47m'; stone=$'\e[38;2;156;150;138m'
else B=; R=; ok=; now=; bad=; dim=; bronze=; stone=; fi
mark() {
  case $2 in
    done) printf '%s◆ %s%s' "$ok" "$1" "$R" ;;  now) printf '%s%s◈ %s%s' "$B" "$now" "$1" "$R" ;;
    fail) printf '%s✗ %s%s' "$bad" "$1" "$R" ;; skip) printf '%s– %s%s' "$dim" "$1" "$R" ;;
    *) printf '%s◇ %s%s' "$dim" "$1" "$R" ;;
  esac
}
row() { local out="" i; for i in "$@"; do out+="${out:+ ─ }$(mark "${steps[$i]}" "${states[$i]}")"; done; printf '   %s\n' "$out"; }

printf '\n %s%s◆ %s%s%s\n\n' "$B" "$bronze" "$change" "$R" "${tier:+  $stone$tier$R}"
row 0 1 2 3 4; row 5 6 7 8; echo
[ "$verdict" = REVISE ] && printf '   %sreview%s  round %s · %sREVISE%s\n' "$stone" "$R" "${round:-?}" "$bad" "$R"
[ "$rstale" = yes ] && printf '   %sreview%s  round %s · %s✗ stale — proposal, specs, mocks or design changed after APPROVE%s\n' "$stone" "$R" "${round:-?}" "$bad" "$R"
if [ "$total" -gt 0 ] && [ "$todo_n" -gt 0 ]; then
  w=12; f=$((done_n * w / total)); bar=""
  for ((i = 0; i < w; i++)); do [ "$i" -lt "$f" ] && bar+="▰" || bar+="▱"; done
  printf '   %sapply%s   %s%s%s  %d/%d\n' "$stone" "$R" "$bronze" "$bar" "$R" "$done_n" "$total"
  [ -n "$group" ] && printf '           %s\n' "$group"
  printf '   %snext%s    %s\n' "$stone" "$R" "$next"
fi
if [ -n "$decision" ]; then
  if [ "$stale" = yes ]; then s="${bad}✗ stale — staged diff changed since verify$R"
  else s="${ok}matches staged diff$R"; fi
  c=$ok; [ "$decision" = PASS ] || c=$bad
  printf '   %sverify%s  run %s · %s%s%s · %s\n' "$stone" "$R" "${run:-?}" "$c" "$decision" "$R" "$s"
fi
echo
