# data-access Specification

## Purpose

Controls who can read and write which Firestore data. The app's Firebase config is public, so these rules are the only access control.

## Requirements

### Requirement: Deny all access by default

The system SHALL deny every read and write to Firestore unless a rule for that collection allows it. No collection is open yet.

#### Scenario: Signed-out read is denied

- **WHEN** a client that isn't signed in reads any document
- **THEN** the read is denied

#### Scenario: Signed-in read is denied

- **WHEN** a signed-in client reads any document
- **THEN** the read is denied

#### Scenario: Write is denied

- **WHEN** any client, signed in or not, creates, updates or deletes any document
- **THEN** the write is denied

#### Scenario: Nested path is denied

- **WHEN** any client reads or writes a document in a subcollection
- **THEN** the request is denied

### Requirement: Every rule is tested both ways

Every rule that allows access SHALL have a test that shows the allowed case succeeds and a test that shows a disallowed case fails. Deny-only rules SHALL have deny tests.

#### Scenario: Loosened rule is caught

- **GIVEN** the deny-all rules and their tests
- **WHEN** the rules are changed to allow any read or write
- **THEN** the rules tests fail
