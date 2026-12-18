# repo-checks Specification

## Purpose

Keeps bad changes out of `main` in a public repo: type errors, lint errors, failing tests, loosened Firestore rules, secrets, insecure code and vulnerable dependencies. Each check counts only after it has been seen to fail on a bad example.

## Requirements

### Requirement: Checks run locally

A developer SHALL be able to run types, lint, unit tests and Firestore rules tests locally, each with one command, in 90 seconds or less in total.

#### Scenario: Clean tree passes

- **GIVEN** a fresh clone with dependencies installed
- **WHEN** the developer runs the four local checks
- **THEN** all pass within 90 seconds in total

### Requirement: Type errors block

The types check SHALL fail on any TypeScript error under strict mode.

#### Scenario: Type error is caught

- **WHEN** a change assigns a string to a number variable
- **THEN** the types check fails locally and in CI

### Requirement: Lint errors block

The lint check SHALL fail on any lint error. Lint SHALL cover type-aware bugs, complexity limits, code smells, doc comments on exported code, and suppression comments.

#### Scenario: Lint error is caught

- **WHEN** a change adds an unused variable
- **THEN** the lint check fails locally and in CI

#### Scenario: Unhandled promise is caught

- **WHEN** a change calls an async function without awaiting or handling its result
- **THEN** the lint check fails

#### Scenario: Overly complex function is caught

- **WHEN** a change adds a function over the complexity, nesting, length or parameter limit
- **THEN** the lint check fails

#### Scenario: Code smell is caught

- **WHEN** a change adds an `if` and `else` branch with identical bodies
- **THEN** the lint check fails

#### Scenario: Undocumented export is caught

- **WHEN** a change exports a function without a doc comment
- **THEN** the lint check fails

#### Scenario: Suppression without a reason is caught

- **WHEN** a change adds an `eslint-disable` comment without a description
- **THEN** the lint check fails

### Requirement: Unformatted code blocks

The lint check SHALL fail when any JavaScript or TypeScript file differs from the formatter's output. The commit hook SHALL format staged files before the secrets scan runs.

#### Scenario: Unformatted file is caught

- **WHEN** a change adds a file that isn't formatted
- **THEN** the lint check fails locally and in CI

#### Scenario: Commit hook formats staged files

- **WHEN** a developer commits an unformatted staged file
- **THEN** the committed content is formatted, and the secrets scan ran on the formatted content

### Requirement: Failing tests block

The unit test check SHALL fail when any test fails, and SHALL fail when no tests are found.

#### Scenario: Failing test is caught

- **WHEN** a change adds a test with a false assertion
- **THEN** the unit test check fails locally and in CI

### Requirement: Loosened Firestore rules block

The rules check SHALL run the Firestore rules tests against a local emulator, with no real Firebase project and no credentials.

#### Scenario: Allow-all rules are caught

- **WHEN** a change makes the rules allow all reads and writes
- **THEN** the rules check fails locally and in CI

### Requirement: Secrets are blocked before they leave the machine

A commit containing a secret SHALL be blocked locally. A push containing a secret SHALL be blocked by GitHub.

#### Scenario: Secret in a commit is caught

- **WHEN** a developer stages a file with a fake API token and commits
- **THEN** the commit hook blocks the commit and names the file and line

#### Scenario: Push protection is on

- **WHEN** the repo's security settings are read
- **THEN** secret scanning and push protection are both enabled

#### Scenario: History is clean before going public

- **WHEN** the full git history is scanned before the first push
- **THEN** no secrets are found

### Requirement: Secrets in a pull request block

CI SHALL scan the git history on every pull request and push to `main` with the same scanner and allowlist as the commit hook, and SHALL fail on any finding. This covers commits made where the hook doesn't run.

#### Scenario: Secret from the web editor is caught

- **WHEN** a pull request has a commit made in GitHub's web editor that contains a made-up generic API key
- **THEN** the secrets check fails and the pull request can't merge

#### Scenario: Allowed public value passes

- **WHEN** a value marked `betterleaks:allow`, such as the Firebase web API key, is in the history
- **THEN** the secrets check passes

### Requirement: Insecure code blocks a pull request

Code scanning SHALL run on every pull request to `main` and SHALL block merging on any high or critical finding.

#### Scenario: Injection is caught

- **WHEN** a pull request adds code that runs untrusted input as code
- **THEN** code scanning reports a high or critical finding and the pull request can't merge

### Requirement: Vulnerable new dependencies block a pull request

Dependency review SHALL run on every pull request to `main` and SHALL block merging when it adds a dependency with a known high or critical vulnerability.

#### Scenario: Vulnerable package is caught

- **WHEN** a pull request adds a package version with a known high or critical vulnerability
- **THEN** dependency review fails and the pull request can't merge

### Requirement: Existing dependencies are watched

The repo SHALL get alerts and update pull requests for vulnerable npm dependencies and outdated GitHub Actions.

#### Scenario: Dependabot is on

- **WHEN** the repo's security settings are read
- **THEN** Dependabot alerts and security updates are enabled, and version updates are configured for npm and GitHub Actions

### Requirement: Main accepts only checked pull requests

`main` SHALL accept changes only through pull requests whose required checks pass. Force pushes and branch deletion SHALL be blocked.

#### Scenario: Direct push is rejected

- **WHEN** someone pushes a commit straight to `main`
- **THEN** GitHub rejects the push

#### Scenario: Owner can break glass

- **GIVEN** CI can't pass for a reason a pull request can't fix
- **WHEN** the owner follows the documented break-glass steps
- **THEN** the `main` rules are off until the owner turns them back on, and both changes show in the repo's audit history

#### Scenario: Failing check blocks merge

- **WHEN** a pull request has a failing required check
- **THEN** the pull request can't merge

### Requirement: Workflows run with least privilege

Workflows SHALL get read-only tokens unless a job declares more, SHALL get no secrets when running pull request code, and SHALL use actions pinned to a full commit SHA.

#### Scenario: Unpinned action is rejected

- **WHEN** a workflow uses an action by tag instead of a full commit SHA
- **THEN** GitHub refuses to run it

#### Scenario: Default token is read-only

- **WHEN** the repo's Actions settings are read
- **THEN** the default workflow token permission is read-only
