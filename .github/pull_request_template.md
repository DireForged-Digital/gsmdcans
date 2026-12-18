## Change

`<name>`

Folder: `openspec/changes/<name>/` (moves to `openspec/changes/archive/<date>-<name>/` after archive)

Review in this order:

1. `proposal.md`: is this the right problem and scope?
2. `specs/`: is "done" defined right?
3. The code

<!-- No change folder (a small fix)? Replace this section with:
- What was wrong:
- What it does now: -->

## How it was verified

<!-- One line each:
- the failing-then-passing test, or the bad example that failed
- link to the change's evidence.md, if there is one -->

-
- Risk: <!-- what could break, or "docs only" -->
- Revert: <!-- how to undo it, such as "revert this commit" -->

---

- [ ] `pnpm check` passes
- [ ] No secrets or personal details
- [ ] No new suppressions without a `CONSTRAINTS.md` exception
- [ ] New Firestore `allow` rules have allow and deny tests
- [ ] `/code-review` and `/security-review` run, every finding fixed or answered
