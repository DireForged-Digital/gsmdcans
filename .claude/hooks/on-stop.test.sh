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

if [ "$failures" -gt 0 ]; then
  printf '\n%s failed.\n' "$failures"
  exit 1
fi
printf '\nAll tests passed.\n'
