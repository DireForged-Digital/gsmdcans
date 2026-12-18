# app-environments Specification

## Purpose

Lets the team run a development build next to the production app on the same device, so testing never touches what attendees use.

## Requirements

### Requirement: Variant is chosen at start or build time

The app SHALL build as either the development or the production variant, chosen when it is started or built. With no variant chosen, it SHALL build as development.

#### Scenario: No variant chosen

- **WHEN** the app is started without choosing a variant
- **THEN** it builds as the development variant

#### Scenario: Production chosen

- **WHEN** the app is built with the production variant chosen
- **THEN** it builds with production identity only, with no development values

#### Scenario: Unknown variant

- **WHEN** the app is started with a variant other than development or production
- **THEN** it fails to start and the error names the allowed variants

### Requirement: Variants install side by side

Each variant SHALL have its own app name, iOS bundle id, Android package and URL scheme, so both can be installed on one device. The development app's name SHALL show that it is the development build.

#### Scenario: Both installed

- **GIVEN** the production app is installed on a device
- **WHEN** the development app is installed on the same device
- **THEN** both stay installed, and the home screen shows them under different names
