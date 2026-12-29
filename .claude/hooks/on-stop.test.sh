#!/usr/bin/env bash
# Tests for on-stop.sh. Run after editing it: ./.claude/hooks/on-stop.test.sh
# Uses a fake check.sh, so each test controls whether the checks pass.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

tmp="$(mktemp -d)" || exit 1
trap 'rm -rf "$tmp"' EXIT
export TMPDIR="$tmp"
mkdir -p "$tmp/.claude/hooks" "$tmp/scripts"
cp on-stop.sh "$tmp/.claude/hooks/"
touch "$tmp/scripts/check.sh"
chmod +x "$tmp/scripts/check.sh"
failures=0

checks_pass() { printf '#!/bin/bash\nexit 0\n' > "$tmp/scripts/check.sh"; }
checks_fail() { printf '#!/bin/bash\necho "lint: No such file"\nexit 1\n' > "$tmp/scripts/check.sh"; }

# $1 is false for Claude's first try at finishing, true when the hook already sent it back.
stop() {
  printf '{"session_id":"test","stop_hook_active":%s}' "$1" |
    "$tmp/.claude/hooks/on-stop.sh" > "$tmp/out" 2> "$tmp/err"
  code=$?
}

expect() {
  local test_name="$1"
  shift
  if "$@"; then
    echo "ok    $test_name"
  else
    echo "FAIL  $test_name (exit $code)"
    failures=$((failures + 1))
  fi
}

checks_pass
stop false
expect "passing checks let Claude finish" [ "$code" -eq 0 ]

# Passes only when asked for the quick checks.
printf '#!/bin/bash\n[ "$*" = "--quick" ]\n' > "$tmp/scripts/check.sh"
stop false
expect "only the quick checks run" [ "$code" -eq 0 ]

checks_fail
stop false
expect "failing checks send Claude back" [ "$code" -eq 2 ]
expect "Claude sees what failed" grep -q "lint: No such file" "$tmp/err"
# Claude Code ignores the block if stdout is empty and stderr says "No such file".
expect "stdout is never empty when blocking" [ -s "$tmp/out" ]

stop true
stop true
expect "third failure still sends Claude back" [ "$code" -eq 2 ]
stop true
expect "after 3 tries Claude may finish" [ "$code" -eq 0 ]
expect "the user is told checks still fail" grep -q '"systemMessage": ".*check.sh' "$tmp/out"

stop false
stop true
stop true
stop false
expect "a new turn starts the count again" [ "$code" -eq 2 ]

# From here the folder is a git repo, so the hook can tell whether anything changed.
# The checks count their runs in a file outside the repo.
repo="$tmp/repo"
runs="$tmp/runs"
mkdir -p "$repo/scripts" "$repo/node_modules"
cp -R "$tmp/.claude" "$repo/"
tmp_hook="$repo/.claude/hooks/on-stop.sh"
printf '#!/bin/bash\necho run >> "%s"\n[ ! -e "%s/broken" ]\n' "$runs" "$tmp" > "$repo/scripts/check.sh"
chmod +x "$repo/scripts/check.sh"
printf 'node_modules\n' > "$repo/.gitignore"
printf 'one\n' > "$repo/tracked.txt"
printf 'one\n' > "$repo/node_modules/.modules.yaml"
in_repo() { git -C "$repo" -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false "$@"; }
in_repo init -q
in_repo add -A
in_repo commit -qm base
in_repo update-ref refs/remotes/origin/main HEAD

# Did the checks run when Claude stopped?
checks_ran() {
  : > "$runs"
  printf '{"session_id":"test","stop_hook_active":false}' | "$tmp_hook" > "$tmp/out" 2> "$tmp/err"
  code=$?
  [ -s "$runs" ]
}
checks_skipped() { ! checks_ran && [ "$code" -eq 0 ]; }

expect "the first stop runs the checks" checks_ran
expect "nothing changed since they passed, so they're skipped" checks_skipped

printf 'two\n' > "$repo/tracked.txt"
expect "an edit runs them again" checks_ran
expect "the same edit doesn't run them twice" checks_skipped
in_repo add -A
in_repo commit -qm edit
expect "a commit runs them again" checks_ran

printf 'one\n' > "$repo/new file.txt"
expect "a new file runs them again" checks_ran
printf 'two\n' > "$repo/new file.txt"
expect "an edit to a new file runs them again" checks_ran
mv "$repo/new file.txt" "$repo/renamed.txt"
expect "renaming a new file runs them again" checks_ran
rm "$repo/tracked.txt"
expect "a deleted file runs them again" checks_ran

in_repo update-ref refs/remotes/origin/main HEAD
expect "a change to main runs them again" checks_ran
printf 'two\n' > "$repo/node_modules/.modules.yaml"
expect "newly installed packages run them again" checks_ran

touch "$tmp/broken"
printf 'three\n' > "$repo/renamed.txt"
expect "failing checks run" checks_ran
expect "failing checks are never skipped" checks_ran
expect "and still send Claude back" [ "$code" -eq 2 ]

if [ "$failures" -gt 0 ]; then
  printf '\n%s failed.\n' "$failures"
  exit 1
fi
printf '\nAll tests passed.\n'
