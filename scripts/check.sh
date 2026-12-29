#!/usr/bin/env bash
# Runs every check and lists what failed. Exits 1 if anything did.
# --quick leaves out the tests. The Stop hook uses it, so keep that part to a few seconds.
# Keep the whole run under 90 seconds. Slower checks go in CI.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

failed=""

report() {
  if [ -n "$failed" ]; then
    printf '\nFAILED:\n%s' "$failed"
    return 1
  fi
  printf '\n%s\n' "$1"
}

check() {
  local name="$1"
  shift
  echo "== $name"
  "$@" || failed="$failed  - $name"$'\n'
}

# Files git tracks or would add. Skips anything .gitignore ignores.
repo_files() {
  local file
  git ls-files -z --cached --others --exclude-standard -- "$@" |
    while IFS= read -r -d '' file; do
      # A deleted file stays listed until the deletion is staged.
      if [ -f "$file" ]; then printf '%s\0' "$file"; fi
    done
}

# Checks only read. Without these, pnpm could install packages or write its own version to the lockfile.
export pnpm_config_verify_deps_before_run=false
export pnpm_config_pm_on_fail=ignore # mise already picks the pnpm version.

# ----- Checks -----
# To add one: write a function that exits non-zero on failure, then call `check "Name" function`.

# --- Format and Lint ---

# Markdown (Rumdl): formatting and structure (rules in rumdl.toml)
markdown() { mise exec -- rumdl check .; }
check "Markdown" markdown

# Format (Oxfmt): code and config files, not Markdown (rules in .oxfmtrc.json). To fix: pnpm fmt
format() { mise exec -- pnpm fmt:check; }
check "Format" format

# Shell scripts (Shellcheck): bugs and unsafe quoting in every .sh file
shell_scripts() { repo_files '*.sh' | xargs -0 mise exec -- shellcheck; }
check "Shell scripts" shell_scripts

# Secrets (Betterleaks): keys and tokens in any file git would publish
secrets() { repo_files | xargs -0 mise exec -- betterleaks dir --no-banner --redact --verbose; }
check "Secrets" secrets

# Types (TypeScript): the typecheck script in package.json (rules in tsconfig.json)
types() { mise exec -- pnpm typecheck; }
check "Types" types

# Lint (Oxlint): likely bugs in code (rules in .oxlintrc.json)
lint() { mise exec -- pnpm lint; }
check "Lint" lint

# Floor (Custom): suppressed checks, unfinished work, easier tests and a lowered bar (rules in CONSTRAINTS.md)
floor() { mise exec -- node scripts/floor-guard.mjs; }
check "Floor" floor

if [ "${1:-}" = "--quick" ]; then
  report "Quick checks passed. Tests not run."
  exit
fi

# --- Tests ---

# Jest Helper Function. Coverage reads the report it leaves in the folder given first.
jest() {
  local report="$1" output code
  shift
  rm -f "$report/lcov.info" # so Coverage can't pass on an old report
  output="$(mise exec -- pnpm test --ci --coverage --coverageDirectory="$report" "$@" 2>&1)"
  code=$?
  printf '%s\n' "$output"
  # Jest still passes when it finds no tests. It also passes when it can't compile a file, and leaves
  # the file out of the report.
  case "$output" in *"No tests found"* | *"Failed to collect coverage from"*) return 1 ;; esac
  return "$code"
}

# Unit Tests (Jest): every test file outside acceptance/ (settings under "jest" in package.json)
unit_tests() {
  jest coverage --testPathIgnorePatterns /node_modules/ '\.emulator\.test\.ts$' '<rootDir>/acceptance/'
}
check "Tests" unit_tests

# Acceptance tests (Jest): what people see and do, from spec/ACCEPTANCE-*.md. Ones that need a device run elsewhere.
acceptance() {
  jest coverage/acceptance --testPathPatterns /acceptance/ || [ ! -d acceptance ] || return 1
  [ ! -d acceptance ] || no_skipped_files
}

# Jest skips a file with a misspelled name, such as agenda.tests.ts, so a failing test could go unnoticed.
no_skipped_files() {
  local listed file code=0
  listed="$(mise exec -- pnpm test --listTests --testPathPatterns /acceptance/)" || return 1
  while IFS= read -r -d '' file; do
    if ! grep -qF "/$file" <<< "$listed"; then
      echo "Jest doesn't run $file. Name it like agenda.test.tsx, or move it out of acceptance/."
      code=1
    fi
  done < <(repo_files 'acceptance/*.ts' 'acceptance/*.tsx' 'acceptance/*.js' 'acceptance/*.jsx' 'acceptance/*.[cm][jt]s')
  return "$code"
}
check "Acceptance tests" acceptance

# Coverage (diff-cover): enough of the lines changed since main ran in the tests (limit in --fail-under)
coverage() {
  mise exec -- diff-cover coverage/lcov.info coverage/acceptance/lcov.info \
    --include-untracked --show-uncovered --fail-under=80 \
    ${GITHUB_STEP_SUMMARY:+"--format=markdown:$GITHUB_STEP_SUMMARY"}
}
check "Coverage" coverage

report "All checks passed."
