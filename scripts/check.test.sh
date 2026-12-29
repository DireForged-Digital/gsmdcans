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
unset GITHUB_STEP_SUMMARY # CI sets it, and these test repos don't belong in the real summary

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
  printf 'node_modules\ncoverage\n' >> .git/info/exclude
  printf 'export const clean = 1;\n' > index.ts
  add_test index clean 1
  # The floor guard compares with origin/main.
  git add -A
  git -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false commit -qm base
  git update-ref refs/remotes/origin/main HEAD
}

# Writes a passing test for one value exported by a file: add_test <file> <export> <value>
add_test() {
  printf 'import { %s } from "./%s";\n\ntest("%s", () => {\n  expect(%s).toBe(%s);\n});\n' \
    "$2" "$1" "$2" "$2" "$3" > "$1.test.ts"
}

fail() {
  echo "FAIL  $1: $2"
  failures=$((failures + 1))
}

# Runs check.sh and compares the checks it lists as failed, comma-separated, with the expected ones.
# Anything after those goes to check.sh.
expect_failed() {
  local test_name="$1" expected="$2" code want_code=0 actual
  shift 2
  output="$(./scripts/check.sh "$@" 2>&1)"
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

# Planted code below is types only, so the coverage check has nothing to report.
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
printf 'export type Count = Missing;\n' > "bad type.ts"
expect_failed "type error fails" "Types"

new_repo
printf 'export declare const double: (n) => number;\n' > untyped.ts
expect_failed "missing type fails in strict mode" "Types"

new_repo
printf 'export type Loose = any;\n' > "bad lint.ts"
expect_failed "lint error fails" "Lint"

new_repo
printf 'export type  Spaced = 1;\n' > "bad format.ts"
expect_failed "unformatted code fails" "Format"

new_repo
printf '// TO''DO: finish\nexport type Later = 1;\n' > unfinished.ts
expect_failed "unfinished work fails" "Floor"

new_repo
printf 'export const clean = 2;\n' > index.ts
expect_failed "failing app test fails" "Tests"
expect_failed "--quick leaves out the tests" "" --quick

new_repo
printf 'export type Count = Missing;\n' > "bad type.ts"
expect_failed "--quick still finds a type error" "Types" --quick

new_repo
mkdir acceptance
printf 'test("SCH-01", () => {\n  expect(1).toBe(2);\n});\n' > acceptance/broken.test.ts
expect_failed "failing acceptance test fails" "Acceptance tests"

# Every name Jest accepts has to run, or a failing test could go unnoticed. The passing one is there
# because a folder with no tests fails anyway.
for name in broken.spec.ts spec.ts __tests__/broken.ts; do
  new_repo
  mkdir -p acceptance/__tests__
  printf 'test("SCH-01", () => {\n  expect(1).toBe(1);\n});\n' > acceptance/good.test.ts
  printf 'test("SCH-02", () => {\n  expect(1).toBe(2);\n});\n' > "acceptance/$name"
  expect_failed "failing acceptance/$name fails" "Acceptance tests"
done

# Jest skips a misspelled name. In a small change, Coverage notices the file too.
new_repo
mkdir acceptance
printf 'test("SCH-01", () => {\n  expect(1).toBe(1);\n});\n' > acceptance/good.test.ts
printf 'test("SCH-02", () => {\n  expect(1).toBe(2);\n});\n' > acceptance/broken.tests.ts
expect_failed "misspelled acceptance test name fails" "Acceptance tests,Coverage"

# Enough covered lines hide the file from Coverage.
for i in $(seq 30); do printf 'export const line%s = %s;\n' "$i" "$i"; done > many.ts
add_test many line1 1
expect_failed "misspelled acceptance test name fails in a large change" "Acceptance tests"

new_repo
mkdir acceptance
printf '# Nothing here\n' > acceptance/README.md
expect_failed "acceptance folder with no tests fails" "Acceptance tests"

# Acceptance tests count toward coverage too.
new_repo
mkdir acceptance
printf 'export const seen = 1;\n' > seen.ts
printf 'import { seen } from "../seen";\n\ntest("SCH-01", () => {\n  expect(seen).toBe(1);\n});\n' > acceptance/seen.test.ts
expect_failed "code only acceptance tests cover passes" ""

for extension in ts js mts; do
  new_repo
  printf 'export const untested = 1;\n' > "untested.$extension"
  expect_failed "new .$extension file with no test fails" "Coverage"
done

# TypeScript accepts this file but Babel doesn't, so Jest leaves it out of the coverage report.
new_repo
printf 'export namespace Shared {\n  export let count = 1;\n}\n' > uncompilable.ts
expect_failed "file Jest can't compile fails" "Tests"

# Every line below runs in the test except the "return", so the constants set the percentage.
unused='export const unused = () => {
  return 0;
};'
new_repo
printf 'export const one = 1;\nexport const two = 2;\n%s\n' "$unused" > lines.ts
add_test lines one 1
expect_failed "75% of changed lines covered fails" "Coverage"

new_repo
printf 'export const one = 1;\nexport const two = 2;\nexport const three = 3;\n%s\n' "$unused" > lines.ts
add_test lines one 1
expect_failed "80% of changed lines covered passes" ""

new_repo
printf 'export const untested = 1;\n' > untested.ts
GITHUB_STEP_SUMMARY="$tmp/summary.md" expect_failed "low coverage still fails in CI" "Coverage"
if grep -q 'untested.*0%' "$tmp/summary.md"; then
  echo "ok    CI summary shows the coverage"
else
  fail "CI summary shows the coverage" "no coverage in the summary"
fi

# The old report must not stand in for the one the tests couldn't write.
new_repo
mkdir coverage
printf 'SF:index.ts\nDA:1,1\nend_of_record\n' > coverage/lcov.info
rm node_modules
expect_failed "missing packages fail" "Format,Types,Lint,Tests,Coverage"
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
