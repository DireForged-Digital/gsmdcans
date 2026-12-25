# MVP intent

What we're building first, and why. Specs come from this.

Confirmed: 2026-12-24

## Outcome

One universal app for iOS, Android and web: one up-to-date place for the National Specialty's schedule, venue info, announcements and results.

| | Mobile | Web |
| --- | --- | --- |
| Schedule, with a screen for each event | Yes | Yes |
| Venue info: map, RV info, nearest vet and similar | Yes | Yes |
| Results | Yes | Yes |
| Announcements | Yes | No |
| Dashboard: announcements, next event, last event | Yes | No |

The schedule is an agenda, like the agenda view in Google Calendar.

The app follows the device's light or dark mode.

## Users

- **Attendees and loved ones at home:** read everything without an account.
- **Organizers:** up to 5, with accounts the developer creates. They send announcements from mobile.
- **Developer:** publishes results from a laptop with a script.

## Success

- During the week, people check the app or web page instead of asking around or searching Facebook.
- Results appear on the event's screen about an hour after each event.

## Constraints

- Ready for November 13-19, 2027. App store approval has to come before people travel.
- One developer.
- Registration data stays out of this public repo and the public database. Only fields chosen for display get published.

## Out of scope

- A results-entry screen
- Announcements on the web
- Registration in the app, which a separate form handles
- Attendee accounts, personal schedules, chat and payments

## After the MVP

- **Archive, by November 20, 2027:** when the Specialty ends, the app becomes read-only and shows that year's results until the next year starts. Later, people can browse and search past years. It's organized around results, not an agenda.
- **Stretch goal:** favoriting an event to get its notifications.

## For the results spec

- Armband numbers differ by event, so match on event and armband together, never armband alone.
- Decide which dog and owner fields are shown publicly.
