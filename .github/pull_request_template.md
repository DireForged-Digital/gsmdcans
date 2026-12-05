<!--
Title: the verify.md commit subject. Link every file at this PR's head commit
(https://github.com/DireForged-Digital/gsmdcans/blob/SHA/path), so links still work after the branch is deleted.
-->
Lands OpenSpec change
[`change-name`](https://github.com/DireForged-Digital/gsmdcans/tree/SHA/openspec/changes/archive/DATE-change-name).

## What changes

<!-- What was missing or wrong, what it does now, and why. -->

## Screenshots

<!-- Before and after on iOS and Android (and web when it changes); a short recording for a flow. "None" when no
screen changes. -->

## How it was verified

Verify report:
[`verify.md`](https://github.com/DireForged-Digital/gsmdcans/blob/SHA/openspec/changes/archive/DATE-change-name/verify.md)
(run N, LANE lane). CI's `checks` job shows in this PR's Checks tab.

<!-- Copy each stage's result and its key numbers from verify.md. -->

| Stage | Result |
| --- | --- |
| Constraints | RESULT: coverage N%, mutation N% (or no `src/` change) |
| Review | RESULT: N blocking, N advisory |
| Spec and docs | RESULT |

## Not checked

<!-- From verify.md: what was not checked, and any risk the reader must know. "None" is a valid answer. -->
