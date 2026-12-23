#!/usr/bin/env bash
# Tests for format.sh. Run after editing it: ./.claude/hooks/format.test.sh
# Each test sends the hook an edit, as Claude Code does, and checks the file and the exit code.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 1

root="$PWD"
tmp="$(cd "$(mktemp -d)" && pwd -P)" || exit 1
trap 'chmod -R u+rw "$tmp"; rm -rf "$tmp"' EXIT
export MISE_TRUSTED_CONFIG_PATHS="$tmp"
repo="$tmp/repo"
mkdir -p "$repo/.claude/hooks" "$tmp/outside"
cp "$root/.claude/hooks/format.sh" "$repo/.claude/hooks/"
cp "$root/mise.toml" "$root/rumdl.toml" "$root/.oxfmtrc.json" "$repo/"
ln -s "$root/node_modules" "$repo/node_modules"
failures=0
unformatted=$'# Title\n\n\n\nText\n'

edit() {
  printf '{"tool_input":{"file_path":"%s"}}' "$1" | "$repo/.claude/hooks/format.sh" > /dev/null 2>&1
  code=$?
}

# $2 is the code and file content the test wants. Passes only if both match.
expect() {
  local test_name="$1" want="$2" file="$3"
  if [ "$code:$(cat "$file" 2>/dev/null)" = "$want" ]; then
    echo "ok    $test_name"
  else
    echo "FAIL  $test_name (exit $code)"
    failures=$((failures + 1))
  fi
}

printf '%s' "$unformatted" > "$repo/notes.md"
edit "$repo/notes.md"
expect "formats a markdown file in the repo" $'0:# Title\n\nText' "$repo/notes.md"

# Expo Router puts brackets in file names, which a formatter could read as a pattern.
printf 'export const  id = 1;\n' > "$repo/[id].ts"
edit "$repo/[id].ts"
expect "formats a code file in the repo" "0:export const id = 1;" "$repo/[id].ts"

printf '%s' "$unformatted" > "$tmp/outside/notes.md"
edit "$tmp/outside/notes.md"
expect "skips a file outside the repo" "0:${unformatted%$'\n'}" "$tmp/outside/notes.md"

printf '%s' "$unformatted" > "$repo/notes.txt"
edit "$repo/notes.txt"
expect "skips a file type with no formatter" "0:${unformatted%$'\n'}" "$repo/notes.txt"

printf '%s' "$unformatted" > "$repo/locked.md"
chmod 000 "$repo/locked.md"
edit "$repo/locked.md"
expect "shows Claude the error when formatting fails" "2:" "$repo/locked.md"

if [ "$failures" -gt 0 ]; then
  echo "$failures failed"
  exit 1
fi
echo "All tests passed."
