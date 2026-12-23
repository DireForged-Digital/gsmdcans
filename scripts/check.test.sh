#!/usr/bin/env bash
# Tests for check.sh. Run after editing it: ./scripts/check.test.sh
# Each test builds a small clean repo, breaks one thing and expects only that check to fail.
# Adding a check to check.sh? Add a test here first and watch it fail.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

root="$PWD"
tmp="$(cd "$(mktemp -d)" && pwd -P)" || exit 1
trap 'rm -rf "$tmp"' EXIT
export MISE_TRUSTED_CONFIG_PATHS="$tmp"

# Fake token, split so the secret scan doesn't flag this file.
token="ghp_""x7Kq2Vn9Rb4Tz8Wm""3Lp6Yc1Hd5Js0Fg2AeUi"
failures=0

new_repo() {
  repo="$(mktemp -d "$tmp/repo.XXXXXX")"
  cd "$repo" || exit 1
  git init -q
  mkdir scripts
  cp "$root/scripts/check.sh" "$root/scripts/floor-guard.mjs" scripts/
  cp "$root/mise.toml" "$root/rumdl.toml" .
  printf '# Clean\n' > README.md
  # The real script and tsconfig, so these tests also catch strict mode being turned off.
  cp "$root/package.json" "$root/tsconfig.json" "$root/.oxlintrc.json" "$root/.oxfmtrc.json" .
  ln -s "$root/node_modules" node_modules
  echo node_modules >> .git/info/exclude
  printf 'export const clean = 1;\n' > index.ts
  # The floor guard compares with origin/main.
  git add -A
  git -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false commit -qm base
  git update-ref refs/remotes/origin/main HEAD
}

fail() {
  echo "FAIL  $1: $2"
  failures=$((failures + 1))
}

# Runs check.sh and compares the checks it lists as failed, comma-separated, with the expected ones.
expect_failed() {
  local test_name="$1" expected="$2" code want_code=0 actual
  output="$(./scripts/check.sh 2>&1)"
  code=$?
  actual="$(printf '%s\n' "$output" | sed -n '/^FAILED:$/,$s/^  - //p' | paste -sd, -)"
  if [ -n "$expected" ]; then want_code=1; fi
  if [ "$actual" = "$expected" ] && [ "$code" -eq "$want_code" ]; then
    echo "ok    $test_name"
  else
    fail "$test_name" "expected [$expected] exit $want_code, got [$actual] exit $code"
  fi
}

new_repo
expect_failed "clean repo passes" ""

new_repo
printf '# Title\n### Skipped level\n' > "bad file.md"
expect_failed "bad markdown fails" "Markdown"

new_repo
# shellcheck disable=SC2016 # the unexpanded $1 is the bug being planted
printf '#!/bin/bash\necho $1\n' > "bad script.sh"
expect_failed "bad shell script fails" "Shell scripts"

new_repo
printf 'token = "%s"\n' "$token" > "leak file.txt"
expect_failed "leaked token fails" "Secrets"
case "$output" in
  *"leak file.txt"*) echo "ok    leak report names the file" ;;
  *) fail "leak report names the file" "file name missing" ;;
esac
case "$output" in
  *"$token"*) fail "leak report hides the token" "token was printed" ;;
  *) echo "ok    leak report hides the token" ;;
esac

new_repo
printf 'export const count: number = "one";\n' > "bad type.ts"
expect_failed "type error fails" "Types"

new_repo
printf 'export const double = (n) => n * 2;\n' > untyped.ts
expect_failed "missing type fails in strict mode" "Types"

new_repo
printf 'debugger;\n' > "bad lint.ts"
expect_failed "lint error fails" "Lint"

new_repo
printf 'export const  spaced = 1;\n' > "bad format.ts"
expect_failed "unformatted code fails" "Format"

new_repo
printf '// TO''DO: finish\nexport const later = 1;\n' > unfinished.ts
expect_failed "unfinished work fails" "Floor"

new_repo
rm node_modules
expect_failed "missing packages fail" "Format,Types,Lint"
if [ -e node_modules ] || [ -e pnpm-lock.yaml ]; then
  fail "checks never install or write a lockfile" "pnpm wrote files"
else
  echo "ok    checks never install or write a lockfile"
fi

new_repo
printf '# Title\n### Skipped level\n' > bad.md
printf 'token = "%s"\n' "$token" > leak.txt
expect_failed "every failure is listed" "Markdown,Secrets"

new_repo
printf '.env\n' > .gitignore
printf 'token = "%s"\n' "$token" > .env
expect_failed "ignored files are skipped" ""

new_repo
printf '#!/bin/bash\necho hi\n' > old.sh
git add old.sh
rm old.sh
expect_failed "deleted tracked file is skipped" ""

if [ "$failures" -gt 0 ]; then
  printf '\n%s failed.\n' "$failures"
  exit 1
fi
printf '\nAll tests passed.\n'
