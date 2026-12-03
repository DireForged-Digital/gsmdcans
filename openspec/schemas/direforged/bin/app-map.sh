#!/usr/bin/env bash
# Builds openspec/design/app-map.html: every screen in the library, grouped by flow, each state side by side,
# with links along each screen's `Leads to` routes. Open it in a browser.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
lib=openspec/design/screens; out=openspec/design/app-map.html
[ -d "$lib" ] || exit 0
h() { printf '%s' "$1" | sed -e 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g; s/"/\&quot;/g'; }
field() { sed -n "s/^- $1: *//p" "$2" | head -1; }
s=0.4 # artboard scale on the map
{
cat <<'HTML'
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>App map</title>
<style>
body{margin:0;background:#1e1e1e;color:#e8e6e3;font:14px/1.45 system-ui,sans-serif}
header{padding:20px 28px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:baseline}
header h1{margin:0;font-size:18px;font-weight:600}header span{color:#9a968f;font-size:12px}
section{padding:24px 28px;border-bottom:1px solid #2c2c2c}
section h2{margin:0 0 16px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#9a968f}
.row{display:flex;gap:40px;flex-wrap:wrap;align-items:flex-start}
.screen{background:#262626;border:1px solid #333;border-radius:8px;padding:14px;scroll-margin:16px}
.screen:target{outline:2px solid #0d99ff}
.screen h3{margin:0 0 2px;font-size:14px}.meta{font-size:11px;color:#9a968f;margin-bottom:10px}
.meta a{color:#9a968f}
.states{display:flex;gap:14px;flex-wrap:wrap}
.state{display:flex;flex-direction:column;gap:6px}
.frame{overflow:hidden;border-radius:4px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.frame iframe{border:0;transform-origin:0 0;pointer-events:none}
.cap{font-size:11px;color:#c9c5bf;max-width:180px}.cap small{display:block;color:#8a867f}
.routes{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}
.routes a{font-size:11px;color:#e8e6e3;text-decoration:none;border:1px solid #444;border-radius:999px;padding:2px 9px}
.routes a:hover{border-color:#0d99ff}
.empty{padding:28px;color:#9a968f}
</style></head><body>
HTML
n=$(ls "$lib"/*/screen.md 2>/dev/null | wc -l | tr -d ' ')
printf '<header><h1>App map</h1><span>%s screens · built %s from openspec/design/screens/</span></header>\n' "$n" "$(date +%Y-%m-%d)"
[ "$n" -gt 0 ] || echo '<p class="empty">No screens yet. A change that touches a screen adds it at archive.</p>'
for flow in $( (for f in "$lib"/*/screen.md; do [ -f "$f" ] && { x=$(field Flow "$f"); echo "${x:-other}"; }; done) | sort -u ); do
  printf '<section><h2>%s</h2><div class="row">\n' "$(h "$flow")"
  for f in "$lib"/*/screen.md; do
    [ -f "$f" ] || continue; x=$(field Flow "$f"); [ "${x:-other}" = "$flow" ] || continue
    id=$(basename "$(dirname "$f")"); d=$(dirname "$f")
    canvas=$(field Canvas "$f"); last=$(field 'Last change' "$f")
    printf '<div class="screen" id="screen-%s"><h3>%s</h3><div class="meta">%s' "$id" "$(h "$id")" "$(h "$last")"
    [ -n "$canvas" ] && printf ' · <a href="%s">canvas</a>' "$(h "$canvas")"
    printf ' · <a href="screens/%s/screen.md">screen.md</a></div><div class="states">\n' "$id"
    grep -E '^- [^:]+: .* — [A-Za-z0-9_./-]+\.dc\.html$' "$f" | while IFS= read -r line; do
      state=${line#- }; state=${state%%:*}; file=${line##* — }; file=${file##*/}; scen=${line#*: }; scen=${scen% — *}
      w=$(jq -r --arg k "$file" '.boards[$k].w // 390' "$d/canvas.json" 2>/dev/null || echo 390)
      hh=$(jq -r --arg k "$file" '.boards[$k].h // 844' "$d/canvas.json" 2>/dev/null || echo 844)
      sw=$(awk -v a="$w" -v s=$s 'BEGIN{printf "%d", a*s}'); sh=$(awk -v a="$hh" -v s=$s 'BEGIN{printf "%d", a*s}')
      printf '<div class="state"><div class="frame" style="width:%spx;height:%spx"><iframe src="screens/%s/%s" title="%s" style="width:%spx;height:%spx;transform:scale(%s)"></iframe></div><div class="cap">%s<small>%s</small></div></div>\n' \
        "$sw" "$sh" "$id" "$(h "$file")" "$(h "$id $state")" "$w" "$hh" "$s" "$(h "$state")" "$(h "$scen")"
    done
    printf '</div>'
    routes=$(field 'Leads to' "$f")
    if [ -n "$routes" ] && [ "$routes" != none ]; then
      printf '<div class="routes">'
      IFS=',' read -ra rs <<<"$routes"
      for r in "${rs[@]}"; do r=$(sed 's/^ *//; s/ *$//' <<<"$r"); t=${r%% *}
        printf '<a href="#screen-%s">→ %s</a>' "$(h "$t")" "$(h "$r")"; done
      printf '</div>'
    fi
    printf '</div>\n'
  done
  printf '</div></section>\n'
done
echo '</body></html>'
} > "$out"
echo "app map: $out"
