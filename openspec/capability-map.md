# Capability map: GSMDCA National Specialty

An Android, iOS and web project for attendees and organizers of the Greater Swiss Mountain Dog Club of America's annual, week-long National Specialty.

This file holds ids, responsibilities, dependencies and build order. Requirements go in `openspec/specs/<id>/spec.md`.

| Id | Responsibility | Depends on |
|---|---|---|
| `event-schedule` | Agenda view of the week and details for each event | none |
| `attendee-info` | Specialty-wide info, such as venue, parking and contacts | none |
| `organizer-access` | Organizer sign-in and permissions | none |
| `announcements` | Write, send by push and read past announcements | `organizer-access` |
| `dashboard` | Recent announcements plus past, current and future events | `event-schedule`, `announcements` |
| `event-results` | Enter results and show them live on the web | `event-schedule`, `organizer-access` |

## Build order

1. `event-schedule`
2. `attendee-info`
3. `organizer-access`
4. `announcements`
5. `dashboard`
6. `event-results`

## Decisions

- Attendees don't need accounts. Only organizers sign in.
- The schedule is entered through a spreadsheet or the Firebase console.
- Target: ready about 11 months from 2026-12-14.

## Deferred

- Editing the schedule in the app. It would make `event-schedule` depend on `organizer-access`.
