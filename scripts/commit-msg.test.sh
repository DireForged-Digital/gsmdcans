#!/usr/bin/env bash
# Tests for the commit-msg Git hook (lefthook.yml + commitlint.config.mjs).
# Each test commits in a small repo with the hooks installed and checks the commit is kept or rejected.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

root="$PWD"
tmp="$(cd "$(mktemp -d)" && pwd -P)" || exit 1
trap 'rm -rf "$tmp"' EXIT
export MISE_TRUSTED_CONFIG_PATHS="$tmp"
failures=0

cd "$tmp" || exit 1
git init -q
git config user.name "Test"
git config user.email "test@example.com"
cp "$root/lefthook.yml" "$root/mise.toml" "$root/commitlint.config.mjs" . || exit 1
mise exec -- lefthook install >/dev/null || exit 1

expect() {
  local want="$1" message="$2" got=accepted
  git commit -q --allow-empty -m "$message" >/dev/null 2>&1 || got=rejected
  if [ "$got" = "$want" ]; then
    echo "ok    $want: $message"
  else
    echo "FAIL  expected $want, got $got: $message"
    failures=$((failures + 1))
  fi
}

expect accepted "feat: add the schedule screen"
expect accepted "fix(auth): handle an expired token"
expect accepted "feat!: drop the old schedule format"
expect rejected "added the schedule screen"
expect rejected "wip: schedule screen"
expect rejected "feat:"

if [ "$failures" -gt 0 ]; then
  echo "$failures failed"
  exit 1
fi
echo "All tests passed."
