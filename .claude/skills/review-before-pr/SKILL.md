---
name: review-before-pr
description: Reviews a finished change before its PR opens. Simplifies it, runs the checks, gets a review from agents that didn't write it, and fixes findings within set limits. Use when a branch is ready for a PR, or when the user asks for a review of the current change.
---

# Review before PR

Goal: a reviewed change, with every finding fixed or answered, without waiting on the user.

## 1. Simplify

If code changed, run the `agent-skills:code-simplification` skill on the change. Skip this when only docs or config changed. It goes first because it edits the change.

## 2. Check

Run `./scripts/check.sh`. Fix every failure before going on.

## 3. Review

The change is everything on this branch that isn't on `main`, committed or not.

Start a new agent for each review, so the reviewer isn't the author:

- **Always:** the `agent-skills:code-reviewer` agent
- **Also, when the change touches** sign-in, Firestore rules, pushes, private data, dependencies, hooks or CI: the `agent-skills:security-auditor` agent
- **Also, when the change touches** screens, components, colors or text people see: the `agent-skills:accessibility-auditor` agent. Tell it this is a React Native app, and to check the rules in `docs/accessibility.md`

Tell each agent to read `REVIEW.md` and any `REVIEW.md` in a folder the change touches, and to use only those labels. Give it the diff. Don't give it your opinion of the change.

If these agents aren't available, stop and tell the user. Don't review the change yourself.

## 4. Fix

- **Important:** fix every one.
- **Nit:** fix it only in round 1, and only if it's small and doesn't change behavior or tests. Otherwise skip it and note why.
- **Pre-existing:** don't fix it in this change. Note it for the user.

Then run `./scripts/check.sh` again.

## 5. Repeat, at most 3 rounds

If you fixed anything, review again with new agents. Give them only what changed since the last round, and ask for Important findings only.

After round 3, stop, even if findings are still open.

## 6. Report

If an Important finding is still open after round 3, or its fix needs the user's decision, stop and tell the user. Don't open the PR.

Otherwise, write "reviewed" in the PR's "How it was verified" section. Tell the user the rest: rounds run, skipped Nits with a reason each, and Pre-existing findings.
