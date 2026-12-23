#!/usr/bin/env bash
# Tests for floor-guard.mjs. Run after editing it: ./scripts/floor-guard.test.sh
# Each test makes one change on top of a clean base and expects only the rule it breaks.
# Banned text is split in two, so the guard doesn't flag this file.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

root="$PWD"
tmp="$(cd "$(mktemp -d)" && pwd -P)" || exit 1
trap 'rm -rf "$tmp"' EXIT
export MISE_TRUSTED_CONFIG_PATHS="$tmp"
failures=0

commit() {
  git add -A
  git -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false commit -q --allow-empty -m "$1"
}

new_repo() {
  repo="$(mktemp -d "$tmp/repo.XXXXXX")"
  cd "$repo" || exit 1
  git init -q
  cp "$root/mise.toml" .
  printf 'export const clean = 1;\n' > app.ts
  printf 'test("a", () => {\n  expect(1).toBe(1);\n  expect(2).toBe(2);\n});\n' > app.test.ts
  cat > CONSTRAINTS.md <<'EOF'
# Constraints

## Floor

- No stubs

## Enforced

All of these block.

| Dimension | Rule |
| --- | --- |
| Coverage | at least 80% |
| Lint | No errors |

## Watched, not blocking

| Bundle | 1.5 MB |

## Exceptions

| ID | Rule |
| --- | --- |
EOF
  commit "base"
  git update-ref refs/remotes/origin/main HEAD
}

# Compares the exit code and the rules reported, sorted and comma-separated.
expect_rules() {
  local name="$1" want_code="$2" want="$3" output code actual
  output="$(mise exec -- node "$root/scripts/floor-guard.mjs" 2>&1)"
  code=$?
  actual="$(printf '%s\n' "$output" | sed -n 's/^  \[\([a-z-]*\)\].*/\1/p' | sort -u | paste -sd, -)"
  if [ "$code" -eq "$want_code" ] && [ "$actual" = "$want" ]; then
    echo "ok    $name"
  else
    echo "FAIL  $name: expected [$want] exit $want_code, got [$actual] exit $code"
    printf '%s\n' "$output"
    failures=$((failures + 1))
  fi
}

new_repo
expect_rules "no change passes" 0 ""

new_repo
printf 'export const more = 2;\n' >> app.ts
printf 'Never use @ts-''ignore.\n' > notes.md
expect_rules "clean code and docs that name a banned comment pass" 0 ""

for comment in '// @ts-''ignore' '// @ts-expect-''error' '// oxlint-''disable-next-line' '// eslint-''disable-line' '# shellcheck ''disable=SC2016' '// betterleaks'':allow' '// prettier-''ignore'; do
  new_repo
  printf '%s\n' "$comment" > new.ts
  expect_rules "blocks $comment" 1 "silenced-checker"
done

for marker in 'gitleaks'':allow' 'betterleaks'':allow'; do
  new_repo
  printf 'key = "x" # %s\n' "$marker" > notes.md
  expect_rules "blocks $marker in any file" 1 "silenced-checker"
done

new_repo
printf '<!-- rumdl-''disable -->\n' > notes.md
expect_rules "blocks a silenced Markdown check" 1 "silenced-checker"

for code in 'try { go(); } catch'' {}' 'try { go(); } catch'' (e: unknown) {}' 'throw new Error("Not ''Implemented");' '// to''do: finish' '// FIX''ME' '/** TO''DO: finish */' ' * to''do: finish' '// later: TO''DO'; do
  new_repo
  printf '%s\n' "$code" >> app.ts
  expect_rules "blocks $code" 1 "unfinished-work"
done

new_repo
printf '// TO''DO: finish\n' >> app.ts
commit "change"
expect_rules "blocks unfinished work after a commit" 1 "unfinished-work"

# Ways a change could hide from git diff.
new_repo
printf '*.ts -diff\n' > .gitattributes
printf '// @ts-''ignore\n' >> app.ts
expect_rules "blocks code marked as binary" 1 "silenced-checker"

new_repo
printf '// @ts-''ignore\n' > 'a"b.ts'
expect_rules "a file name it can't read is an error, not a pass" 2 ""

new_repo
printf '// @ts-''ignore\n' > '--output=x.ts'
expect_rules "a file name can't act as a git option" 1 "silenced-checker"

for test in 'test.''skip("b", go);' 'test.''only("b", go);' 'test.''skipIf(true)("b", go);' 'test.''failing("b", go);' 'f''it("b", go);' 'x''describe("b", go);'; do
  new_repo
  printf '%s\n' "$test" >> app.test.ts
  expect_rules "blocks $test" 1 "test-made-easier"
done

new_repo
printf 'rows.''skip(5);\n' >> app.ts
expect_rules "skip() outside tests passes" 0 ""

new_repo
rm app.test.ts
expect_rules "blocks a deleted test file" 1 "test-deleted"

new_repo
mkdir __tests__
printf 'expect(1).toBe(1);\n' > __tests__/home.tsx
commit "base"
git update-ref refs/remotes/origin/main HEAD
rm __tests__/home.tsx
expect_rules "blocks a deleted file in __tests__" 1 "test-deleted"

new_repo
printf 'export const news = 1;\n' > latest_news.ts
commit "base"
git update-ref refs/remotes/origin/main HEAD
rm latest_news.ts
expect_rules "deleting a file that only sounds like a test passes" 0 ""

new_repo
git mv app.test.ts app.old.ts
expect_rules "blocks renaming a test so it stops running" 1 "test-deleted"

new_repo
mkdir src
git mv app.test.ts src/app.test.ts
expect_rules "blocks moving a test, which looks like a deletion" 1 "test-deleted"

# Two tests with the same file name in different folders.
two_index_tests() {
  new_repo
  mkdir a b c
  printf 'expect(1).toBe(1);\nexpect(2).toBe(2);\n' > a/index.test.ts
  printf 'expect(3).toBe(3);\n' > b/index.test.ts
  commit "base"
  git update-ref refs/remotes/origin/main HEAD
}

two_index_tests
printf 'expect(1).toBe(1);\n' > a/index.test.ts
printf 'expect(4).toBe(4);\n' >> b/index.test.ts
expect_rules "another test with the same name can't hide a removed assertion" 1 "assertion-removed"

two_index_tests
printf 'expect(1).toBe(1);\n' > a/index.test.ts
printf 'expect(4).toBe(4);\n' > c/index.test.ts
expect_rules "a new test with the same name can't hide a removed assertion" 1 "assertion-removed"

two_index_tests
rm a/index.test.ts
printf 'expect(5).toBe(5);\nexpect(6).toBe(6);\n' > c/index.test.ts
expect_rules "a new test with the same name can't hide a deleted one" 1 "test-deleted"

two_index_tests
printf 'expect(1).toBe(1);\n' > a/index.test.ts
rm b/index.test.ts
commit "$(printf 'test: drop b\n\nFloor-approved: test-deleted: b is gone')"
expect_rules "approving a deleted test doesn't cover a removed assertion" 1 "assertion-removed"

new_repo
printf 'test("a", () => {\n  expect(1).toBe(1);\n  // expect(2).toBe(2);\n});\n' > app.test.ts
expect_rules "blocks a commented-out assertion" 1 "assertion-removed"

new_repo
printf 'test("a", () => {\n  expect(1).toBe(1);\n});\n' > app.test.ts
expect_rules "blocks a removed assertion" 1 "assertion-removed"

new_repo
printf 'test("a", () => {\n  expect(1).toBe(1);\n  expect(3).toBe(3);\n});\n' > app.test.ts
expect_rules "an edited assertion passes" 0 ""

# Edits CONSTRAINTS.md with a sed command.
edit_constraints() {
  sed "$1" CONSTRAINTS.md > edited.txt
  mv edited.txt CONSTRAINTS.md
}

new_repo
edit_constraints 's/80%/70%/'
expect_rules "blocks a changed number" 1 "rule-changed"

new_repo
edit_constraints 's/No errors/Optional/'
expect_rules "blocks a reworded rule" 1 "rule-changed"

new_repo
edit_constraints 's/All of these/None of these/'
expect_rules "blocks reworded text around the rules" 1 "rule-changed"

new_repo
edit_constraints '/No stubs/d'
expect_rules "blocks a removed rule" 1 "rule-changed"

new_repo
edit_constraints '/^| Lint/d'
printf '\n## Later\n\n| Lint | No errors |\n' >> CONSTRAINTS.md
expect_rules "blocks moving a rule out of Enforced" 1 "rule-changed"

new_repo
rm CONSTRAINTS.md
expect_rules "blocks deleting the constraints" 1 "rule-changed"

new_repo
mkdir docs
git mv CONSTRAINTS.md docs/old.md
expect_rules "blocks moving the constraints" 1 "rule-changed"

new_repo
edit_constraints 's/^- No stubs/- No stubs\
- No secrets/; s/1.5 MB/2 MB/'
expect_rules "a new rule or a watched number passes" 0 ""

new_repo
printf '| 1 | no-stubs |\n' >> CONSTRAINTS.md
expect_rules "blocks a new exception" 1 "new-exception"

new_repo
git rm -q --cached CONSTRAINTS.md
mv CONSTRAINTS.md later.txt
commit "base"
git update-ref refs/remotes/origin/main HEAD
mv later.txt CONSTRAINTS.md
expect_rules "adding the constraints for the first time passes" 0 ""

new_repo
rm app.test.ts
commit "$(printf 'test: drop old test\n\nFloor-approved: test-deleted: the feature is gone')"
expect_rules "an approved rule with a reason passes" 0 ""

new_repo
rm app.test.ts
commit "$(printf 'test: drop old test\n\nFloor-approved: test-deleted:')"
expect_rules "an approval without a reason is ignored" 1 "test-deleted"

new_repo
rm app.test.ts
printf '// TO''DO: finish\n' >> app.ts
commit "$(printf 'test: drop old test\n\nFloor-approved: test-deleted: the feature is gone')"
expect_rules "an approval covers only the rule it names" 1 "unfinished-work"

new_repo
git update-ref -d refs/remotes/origin/main
expect_rules "nothing to compare with is an error, not a pass" 2 ""

if [ "$failures" -gt 0 ]; then
  printf '\n%s failed.\n' "$failures"
  exit 1
fi
printf '\nAll tests passed.\n'
