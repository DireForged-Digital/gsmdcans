#!/usr/bin/env bash
# Tests for before-pr.sh. Run after editing it: ./.claude/hooks/before-pr.test.sh
# Uses a small git repo and made-up session records.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

tmp="$(mktemp -d)" || exit 1
trap 'rm -rf "$tmp"' EXIT
hook="$PWD/before-pr.sh"
repo="$tmp/repo"
sessions="$tmp/sessions"
failures=0

in_repo() { git -C "$repo" -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false "$@"; }

# A branch called feat/new that changes one file: new_branch <file>
new_branch() {
  rm -rf "$repo" "$sessions"
  mkdir -p "$repo/.claude/hooks" "$sessions"
  cp "$hook" "$repo/.claude/hooks/"
  in_repo init -q -b main
  in_repo add -A
  in_repo commit -qm base
  in_repo update-ref refs/remotes/origin/main HEAD
  in_repo switch -qc feat/new
  echo change > "$repo/$1"
  in_repo add -A
  in_repo commit -qm change
}

# Adds a step and its result to a session's record: ran <session> <branch> <tool> <skill or agent> [failed]
steps=0
ran() {
  steps=$((steps + 1))
  jq -nc --arg branch "$2" --arg tool "$3" --arg name "$4" --arg id "step$steps" --arg failed "${5:-}" '
    {gitBranch: $branch, message: {content: [{type: "tool_use", id: $id, name: $tool, input: {skill: $name, subagent_type: $name}}]}},
    {gitBranch: $branch, message: {content: [{type: "tool_result", tool_use_id: $id} + if $failed == "" then {} else {is_error: true} end]}}' \
    >> "$sessions/$1.jsonl"
}
simplify=(Skill agent-skills:code-simplification)
review=(Agent agent-skills:code-reviewer)

# Expects a command to be allowed (0) or blocked (2).
expect() {
  local test_name="$1" want="$2" command="${3:-gh pr create --fill}" code
  jq -nc --arg command "$command" --arg transcript "$sessions/now.jsonl" \
    '{transcript_path: $transcript, tool_input: {command: $command}}' |
    "$repo/.claude/hooks/before-pr.sh" > /dev/null 2> "$tmp/err"
  code=$?
  if [ "$code" -eq "$want" ]; then
    echo "ok    $test_name"
  else
    echo "FAIL  $test_name (exit $code)"
    failures=$((failures + 1))
  fi
}

new_branch code.ts
expect "blocks a PR when nothing ran" 2
expect "blocks it inside a longer command" 2 "git push && gh pr create --fill"
expect "blocks it with the repo named first" 2 "gh -R someone/app pr create --fill"
expect "blocks the short name, new" 2 "gh pr new --fill"
expect "blocks it with the repo named second" 2 "gh pr --repo someone/app create --fill"
expect "blocks it split over lines" 2 $'gh pr \\\n  create --fill'
expect "leaves other commands alone" 0 "gh pr view 17"
expect "leaves a new issue alone" 0 "gh issue create --title 'pr'"

ran now feat/new "${review[@]}"
expect "blocks a PR when simplify was skipped" 2
if grep -q "code-simplification" "$tmp/err"; then
  echo "ok    says which step is missing"
else
  echo "FAIL  says which step is missing"
  failures=$((failures + 1))
fi

ran now main "${simplify[@]}"
expect "a step on another branch doesn't count" 2
ran earlier feat/new "${simplify[@]}"
expect "allows a PR when both ran, even in an earlier session" 0

new_branch code.ts
ran now feat/new "${simplify[@]}"
expect "blocks a PR with no review" 2

new_branch code.ts
ran now feat/new "${simplify[@]}" failed
ran now feat/new "${review[@]}" failed
expect "a step that failed doesn't count" 2
if [ "$(grep -c '^  - ' "$tmp/err")" -eq 2 ]; then
  echo "ok    lists both failed steps"
else
  echo "FAIL  lists both failed steps"
  failures=$((failures + 1))
fi

# One command can commit and open the PR, and the hook runs before all of it.
new_branch notes.md
ran now feat/new "${review[@]}"
echo change > "$repo/new.ts"
expect "counts code that isn't committed yet" 2 "git add -A && git commit -m x && gh pr create --fill"

new_branch code.ts
in_repo switch -q main
ran now main "${simplify[@]}"
ran now main "${review[@]}"
expect "blocks a PR from main, where old steps would count" 2 "git switch feat/new && gh pr create --fill"

new_branch notes.md
ran now feat/new "${review[@]}"
expect "docs don't need the simplify step" 0

new_branch check.sh
ran now feat/new "${review[@]}"
expect "shell scripts do" 2

new_branch code.ts
echo "not json" > "$sessions/now.jsonl"
expect "blocks a PR when the record can't be read" 2

if [ "$failures" -gt 0 ]; then
  printf '\n%s failed.\n' "$failures"
  exit 1
fi
printf '\nAll tests passed.\n'
