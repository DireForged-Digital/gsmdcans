#!/usr/bin/env bash
# Runs check.sh when Claude tries to finish. If it fails, Claude is sent back to fix it.
# After 3 tries, Claude may finish and the user is told the checks still fail.
# Exit 2 sends Claude back with the stderr text. Any other failure code would let it finish.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 2

max_tries=3
input="$(cat)"
session="$(jq -r '.session_id' <<< "$input")"
tries_file="${TMPDIR:-/tmp}/gsmdcans-stop-$session"

# False means a new turn, so start counting again.
if [ "$(jq -r '.stop_hook_active' <<< "$input")" = "false" ]; then rm -f "$tries_file"; fi

if output="$(./scripts/check.sh 2>&1)"; then
  rm -f "$tries_file"
  exit 0
fi

tries="$(cat "$tries_file" 2>/dev/null || echo 0)"
if [ "$tries" -ge "$max_tries" ]; then
  rm -f "$tries_file"
  printf '{"systemMessage": "Checks still fail after %s tries. Run ./scripts/check.sh to see why."}\n' "$max_tries"
  exit 0
fi

tries=$((tries + 1))
echo "$tries" > "$tries_file"
{
  echo "$output"
  echo
  echo "check.sh failed (try $tries of $max_tries). Fix the cause, never the check."
  echo "If you can't fix it, or the problem isn't from your changes, tell the user what fails and why."
} >&2
# Keep this line: Claude Code can ignore the block when stdout is empty.
echo "Checks failed"
exit 2
