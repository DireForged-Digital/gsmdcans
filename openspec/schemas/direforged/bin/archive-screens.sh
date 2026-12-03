#!/usr/bin/env bash
# After `openspec archive <change>`: merge the change's approved mockups into the screen library
# (openspec/design/screens/<id>/: artboard files, canvas.json, screen.md), drop removed screens, then rebuild the
# app map. On a modified screen, `- <state>: unchanged` keeps the library's artboard for that state and
# `- <state>: removed` drops it (mock-check.sh makes the change account for every library state).
# Usage: archive-screens.sh <change>
set -euo pipefail
change=${1:?usage: archive-screens.sh <change>}
here=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)"
src=$(ls -d openspec/changes/archive/*-"$change" 2>/dev/null | tail -1 || true)
[ -n "$src" ] || src=openspec/changes/$change
m=$src/mocks.md
[ -f "$m" ] || { echo "archive-screens: no mocks.md in $src" >&2; exit 1; }
"$here/skipped.sh" "$m" && exit 0
lib=openspec/design/screens; mkdir -p "$lib"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
canvas=$(sed -n 's/^Canvas: *//p' "$m" | head -1)
# One block per `## Screen:`, headed with its canvas and the change that last set it.
awk -v dir="$tmp" -v change="$change" -v day="$(date +%Y-%m-%d)" -v canvas="$canvas" '
  /^## Screen: / { if (out) close(out); id=$3; out=dir "/" id
    print "# Screen: " id "\n\n- Canvas: " canvas "\n- Last change: " change " (" day ")" > out; next }
  out && /^- Status: *removed/ { print "REMOVED" > (dir "/" id ".removed") }
  out && !/^- Status:/ { print > out }' "$m"

state_name() { sed -n 's/^- \([^:]*\):.*/\1/p' <<<"$1"; }
for f in "$tmp"/*; do
  id=$(basename "$f"); case $id in *.removed) continue ;; esac
  [[ $id =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "archive-screens: bad screen id '$id'" >&2; exit 1; }
  dest=$lib/$id
  if [ -f "$tmp/$id.removed" ]; then rm -rf "${dest:?}"; echo "removed $dest"; continue; fi
  [ -d "$src/mocks/$id" ] || { echo "archive-screens: no $src/mocks/$id/" >&2; exit 1; }
  mkdir -p "$dest"
  # Earlier state lines this change did not mention carry over, with their artboards.
  new_states=$(awk '/^### States/{s=1;next} /^### /{s=0} s && /^- /' "$f" | grep -vE ': *unchanged *$' || true)
  kept=""
  if [ -f "$dest/screen.md" ]; then
    while IFS= read -r line; do
      [ -n "$line" ] || continue
      n=$(state_name "$line")
      grep -q "^- $n:" <<<"$new_states" && continue
      kept+="$line"$'\n'
    done < <(awk '/^### States/{s=1;next} /^### /{s=0} s && /^- /' "$dest/screen.md")
  fi
  # Removed states: drop their artboards.
  while IFS= read -r line; do
    [[ $line =~ :\ *removed$ ]] || continue
    n=$(state_name "$line")
    old=$(grep "^- $n:" "$dest/screen.md" 2>/dev/null | sed 's/.* — //; s#.*/##' || true)
    [ -n "$old" ] && rm -f "$dest/$old"
  done <<<"$new_states"
  # Artboards: this change's files win; canvas.json boards merge, this change's win.
  for a in "$src/mocks/$id"/*; do [ "$(basename "$a")" = canvas.json ] || cp "$a" "$dest/"; done
  if [ -f "$dest/canvas.json" ] && [ -f "$src/mocks/$id/canvas.json" ]; then
    jq -s '.[1] + {boards: ((.[0].boards // {}) + (.[1].boards // {}))}' "$dest/canvas.json" "$src/mocks/$id/canvas.json" > "$tmp/c.json"
    mv "$tmp/c.json" "$dest/canvas.json"
  elif [ -f "$src/mocks/$id/canvas.json" ]; then cp "$src/mocks/$id/canvas.json" "$dest/canvas.json"; fi
  # screen.md: this change's block, with the kept states appended and removed states left out.
  KEPT="$kept" awk '
    BEGIN { kept = ENVIRON["KEPT"] }
    /^### States/ { print; s=1; next }
    s && /^### / { printf "%s", kept; if (kept != "") print ""; s=0 }
    s && /^- [^:]*: *(removed|unchanged) *$/ { next }
    { print }
    END { if (s) printf "%s", kept }' "$f" > "$dest/screen.md"
  echo "updated $dest"
done
"$(dirname "$0")/app-map.sh"
