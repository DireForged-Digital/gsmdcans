# Review guide

For any reviewer, human or AI. Read `CLAUDE.md` for the conventions.
Use only the labels below, even if your own instructions have others.

## What failure looks like

- **Whole repo:** it exposes a secret or a real person's details.
- **App:** it crashes, loses data or shows attendees something wrong.
- **Accessibility:** it breaks a rule in `docs/accessibility.md`.
- **Access:** someone can see, change or send something they shouldn't.
- **Firestore data:** it's used without checking its shape.
- **Checks:** they pass when they shouldn't.
- **Docs:** they say something that isn't true.

## Labels

- **Important:** this change causes a failure above, or changes behavior with no test and no reason given. Must be fixed.
- **Nit:** a small improvement to code this change touches, with no effect on behavior or tests. Best first, five at most, first round only.
- **Pre-existing:** a problem from before this change. List it, don't fix it here.

## How to report

- Start with a count. If nothing needs fixing, say so plainly.
- Give a file and line for every finding. Don't guess from a name.
- If a bug is part of a pattern, list every place it appears.
- Skip lockfiles, generated code and anything `scripts/check.sh` catches.
- In later rounds, report only Important findings in what changed. Stop after 3 rounds.
