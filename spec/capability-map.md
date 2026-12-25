# Capability map: MVP

How the MVP splits into parts, and the order to build them. Each part gets its own spec in this folder, named `SPEC-<module id>.md`. What they share is in [SPEC-app.md](SPEC-app.md).

"App", "mobile" and "web" are defined there. `announcements` and `dashboard` are mobile only.

Status: approved 2026-12-24

Intent: [docs/intent/mvp.md](../docs/intent/mvp.md)

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `schedule` | Event data, the agenda and a screen for each event in the app. Includes the first Firebase setup | None |
| `venue-info` | Info tab in the app: map, RV info, nearest vet and similar | `schedule`, for the Firebase setup only |
| `results` | Result data, the publishing script, and results on each event's screen | `schedule` |
| `web-page` | Puts the web version online: hosting, address, navigation and link previews | `schedule`, `venue-info`, `results` |
| `announcements` | Organizer sign-in, sending and reading announcements in the app, and push notifications | `schedule`, for the Firebase setup only |
| `dashboard` | Mobile home screen with announcements, next event and last event | `schedule`, `results`, `announcements` |

Build order: `schedule` → `venue-info` → `results` → `web-page` → `announcements` → `dashboard`

## After the MVP

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `archive` | After the Specialty, replaces the active schedule with that year's results. Later, browsing and searching past years | `schedule`, `results` |

Target: ready by November 20, 2027. If it's late, the agenda stays on the last day and results stay on their events.

## Boundaries

- `schedule` owns events. Other modules point to an event by its ID and don't copy its details.
- `venue-info` owns info about the Specialty as a whole. Details about one event belong to `schedule`.
- `results` owns matching armbands to dogs. Registration data never leaves the laptop, except the fields chosen for display.
- `announcements` owns organizer accounts and who can send. Nothing else in the MVP needs sign-in.
- `dashboard` only shows data the other modules own.
- `archive` is read-only. It shows past events and results that `schedule` and `results` own.
