#!/usr/bin/env bash
# Runs the quick checks on any changes when Claude tries to finish. If one fails, Claude is sent back to fix it.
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

# Prints a short code for the project's current state. Same code as last time means nothing changed.
# These change it, in the order below:
#   - a new commit, or an update to main
#   - an edit to a file git tracks
#   - a new file, unless .gitignore ignores it
#   - installing packages
# If any part can't be read, such as outside a git repo, it fails and the checks run.
fingerprint() {
  {
    git rev-parse HEAD origin/main &&
      git diff --binary --no-ext-diff --no-textconv HEAD &&
      git ls-files -z --others --exclude-standard | xargs -0 shasum -- /dev/null &&
      shasum node_modules/.modules.yaml
  } 2> /dev/null | shasum
}

# Taken before the checks run, so an edit made during them counts as a change.
passed_file="$(git rev-parse --git-path checks-passed 2> /dev/null)"
now="$(fingerprint)" || now=""
if [ -n "$now" ] && [ "$now" = "$(cat "$passed_file" 2> /dev/null)" ]; then
  rm -f "$tries_file"
  exit 0
fi

if output="$(./scripts/check.sh --quick 2>&1)"; then
  rm -f "$tries_file"
  if [ -n "$now" ]; then echo "$now" > "$passed_file"; fi
  exit 0
fi

tries="$(cat "$tries_file" 2>/dev/null || echo 0)"
if [ "$tries" -ge "$max_tries" ]; then
  rm -f "$tries_file"
  printf '{"systemMessage": "Checks still fail after %s tries. Run ./scripts/check.sh --quick to see why."}\n' "$max_tries"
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
