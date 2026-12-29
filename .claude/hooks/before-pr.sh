#!/usr/bin/env bash
# Blocks `gh pr create` until the review-before-pr steps have run on this branch.
# Claude Code records each skill and agent it runs, with the branch, so this reads that record.
# It's a reminder: it can't tell whether a review finished, or whether code changed after it.
# Exit 2 blocks the command and shows Claude the stderr text. Any other failure code would allow it.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 2

input="$(cat)"
# Joins a command split over lines, because grep below reads one line at a time.
command="$(jq -r '.tool_input.command | gsub("\\\\\n"; " ")' <<< "$input")" || exit 2
repo='((-R|--repo)[= ]*[^ ]+ +)?'
if ! grep -qE "(^|[^[:alnum:]_-])gh +${repo}pr +${repo}(create|new)([^[:alnum:]_-]|\$)" <<< "$command"; then exit 0; fi

# This runs before the whole command, so a branch the command switches to can't be checked yet.
branch="$(git branch --show-current)"
if [ -z "$branch" ] || [ "$branch" = "main" ]; then
  echo "Switch to the PR's branch first, then open the PR in a separate command." >&2
  exit 2
fi

# Every skill and agent that ran on this branch without an error, in this session or an earlier one.
# Lines that can't be read are skipped, so they never count as done.
sessions="$(dirname "$(jq -r '.transcript_path' <<< "$input")")"
steps="$(
  cat "$sessions"/*.jsonl 2> /dev/null | jq -rR --arg branch "$branch" '
    fromjson? | .gitBranch? as $on | .message?.content? | arrays | .[] | objects
    | if .type == "tool_use" and $on == $branch and .name == "Skill" then "ran \(.id) \(.input.skill)"
      elif .type == "tool_use" and $on == $branch and .name == "Agent" then "ran \(.id) \(.input.subagent_type)"
      elif .type == "tool_result" and .is_error != true then "ok \(.tool_use_id)"
      else empty end' |
    awk '$1 == "ran" { name[$2] = $3 } $1 == "ok" { ok[$2] = 1 } END { for (id in name) if (id in ok) print name[id] }'
)"
ran() { grep -qxF "$1" <<< "$steps"; }

# Committed or not, because the same command may commit first.
base="$(git merge-base origin/main HEAD)" || exit 2
changed="$(git diff --name-only "$base" && git ls-files --others --exclude-standard)" || exit 2

missing=""
# Only code needs simplifying, as the skill says.
if grep -qE '\.([cm]?[jt]sx?|sh)$' <<< "$changed" && ! ran "agent-skills:code-simplification"; then
  missing="$missing  - the agent-skills:code-simplification skill"$'\n'
fi
if ! ran "agent-skills:code-reviewer"; then
  missing="$missing  - the agent-skills:code-reviewer agent"$'\n'
fi
if [ -z "$missing" ]; then exit 0; fi

{
  echo "This PR can't open yet. These haven't run on $branch:"
  printf '%s' "$missing"
  echo "Run the review-before-pr skill with the Skill tool, and follow every step."
} >&2
exit 2
