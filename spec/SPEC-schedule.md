# Spec: Schedule (V1)

Status: approved 2026-12-24

Module: `schedule` in the [capability map](capability-map.md). Everything in the [app-wide spec](SPEC-app.md) applies too.

## Objective

Anyone with the app can see what's happening at the Specialty, when and where, and trust that it's current. No account needed.

1. **Agenda:** all events, grouped by day, in time order.
2. **Event screen:** tap an event for its details.
3. **Publishing:** the developer updates the schedule from a laptop, and open apps change without a refresh.

## Behavior

### Agenda

- Each day has a header. Each event shows its start time and title, plus its location if there is one.
- Events can start at the same time or overlap, and several can be in progress at once. Each gets its own row.
- During the Specialty, opens at the first event in progress, or the next event if there isn't one. Before it, opens at the first day. After it, opens at the last day until the archive replaces this view.
- Shows one year only: the latest year that has events. Publishing next year's first events switches the agenda to that year.
- The next event is the first one in the list that hasn't started.
- An event with an end time says "In progress" between its start and end. One without an end time never says so.
- Past events stay in the list, marked with the word "Ended", in a quieter style that still meets the contrast rule. An event is past after its end time, or after its day if it has no end time.
- While the app is open, "In progress", past events and the next event update at least once a minute, and right away when someone returns to the app. The list doesn't scroll by itself, and screen readers read the new label when someone reaches it instead of interrupting.
- An event whose time changes moves to its new place right away. What's on screen stays put when something above it changes. If the top event is the one that moves, the list doesn't follow it. Nothing marks the event as changed: announcements cover that.
- Cancelled events stay in place, marked with the word "Cancelled". They're never "In progress" or the next event.

### Event screen

- Shows title, day, time and status, plus end time, location, judge and description when there are any.
- Everything on it updates while open, including the time and status. Screen readers announce a new time or "Cancelled".
- Leaves room for the event's results. They show below the other details once they're entered, after the event ends. The `results` module adds them, and its spec covers what they show.
- An unknown event ID shows "Event not found" and a way back to the agenda.

With no events published, the agenda says "The schedule isn't posted yet".

### Look

Approved by the user on 2026-12-25. The same on iOS, Android and web, using this year's Secretariat theme from the [sponsorship site](https://sponsors-gsmdcans.com/).

- **Status colors:** each event is a card. Its color and words show its status:

| Status | Card | Words |
| --- | --- | --- |
| Not started, or started with no end time | White, or navy in dark mode | None |
| In progress | Green | "In progress" |
| Ended | Gray, with lighter text | "Ended" |
| Cancelled | Red | "Cancelled" |

- **Agenda cards:** time on the left, then title, status and location. At large text sizes, the time moves above the title. No arrows or icons.
- **Day headers:** the day stays at the top while its events scroll, until the next day pushes it away. It has a line under it only while it's pinned. The app's header scrolls away. If the day needs more than a fifth of the screen's height, such as on a phone in landscape with 200% text, it scrolls away too, to leave room for events.
- **Offline note:** stays at the bottom of the screen, because the agenda often opens partway down.
- **Wide screens:** the day stays on the left, beside its events, with no line.
- **Event screen:** the title and status sit above the Blue Ridge mountains. Day, time, location and judge each have an icon and a bold label, with the detail under it in regular text. Then the description under "About", then results.
- **Fonts:** Source Serif 4 for headings, Atkinson Hyperlegible for everything else.

## Data

Firestore collection `events`. The document ID is the event ID. It starts with the year, such as `2027-rally`. It never changes and is never reused, because results will point to it.

Events from past years stay in the collection for the archive. An event's year comes from its `startsAt`, so there's no separate field to keep in sync.

| Field | Type | Required |
| --- | --- | --- |
| `title` | Text | Yes |
| `startsAt` | Venue local date and time as text, such as `2027-11-16T08:00` | Yes |
| `endsAt` | Same form, after `startsAt` | No |
| `location` | Text | No |
| `judge` | Text. Public, like every field here | No |
| `description` | Text | No |
| `status` | `scheduled` or `cancelled` | Yes |

**Rules:** anyone can read `events`. Nobody can write from the app.

## Publishing

`pnpm schedule:publish` follows the app-wide publishing rules. Also:

- It refuses an event with no start time.
- It warns about events with no `location` or `endsAt`. Both are expected on every event in the final schedule, but optional so a draft can be published without them.
- It never deletes. To remove an event, set `status` to `cancelled`. It warns about events that are in Firestore but not in the file.
- Each file covers one year. It refuses a file with mixed years, or an event ID that doesn't start with that year, and never touches other years.

## Screens

```text
src/app/_layout.tsx        Navigation
src/app/index.tsx          Agenda
src/app/events/[id].tsx    Event screen
```

## Success criteria

- [ ] With the real schedule loaded, every event shows on the right day at the right time, on iOS, Android and web.
- [ ] With two years of events stored, the agenda shows only the latest, and publishing one year leaves the other unchanged.
- [ ] Times follow the device's 12 or 24-hour setting.
- [ ] A device set to another time zone shows the same times.
- [ ] "In progress" appears and clears within a minute of an event's start and end, without reopening the app.
- [ ] A published change shows in an open, connected app within 10 seconds.
- [ ] VoiceOver and TalkBack read each event's time, title, location and status, including "In progress", "Ended" and "Cancelled".
- [ ] Tapping an event and going back to the agenda has a passing end-to-end test.
- [ ] Rules tests prove clients can read `events` and can't write.

## Out of scope (deferred)

- **Event types:** no color, label or filter. The user decided on 2026-12-25 that status is more useful, so events don't store a type.
- **Favoriting an event to get its notifications:** the top stretch goal after the MVP. Needs push notifications from `announcements` first.
- **Archive:** after the Specialty, the app shows that year's results instead of the agenda, and people can browse and search past years. Gets its own module and spec, because it needs `results`.
- **Adding events to a phone calendar:** personal schedules aren't in the MVP.
- **Editing the schedule in the app:** the script covers it.
- **A "tentative" label on the schedule:** the live schedule isn't published until it's ready to share.
- **Search:** not needed to answer "what's next?"
- **Tabs:** added with `venue-info`, when there's a second one.

## Risks to check first

- "In progress", past and next event need the current time at the venue, and the Expo docs don't confirm that time zone support works on mobile. Test it on iOS and Android first.
- React Native Firebase lists its own Xcode and iOS build requirements. Prove a build on iOS and Android, and that web builds without it, before writing features.

## Decisions

- **Firebase:** the project exists, with nothing set up in it yet. Setup is part of this module.
- **Judge names:** shown on events.
- **Placeholder test:** the user agreed on 2026-12-24 to delete `App.test.tsx` when the real screens replace `App.tsx`. That commit needs the `Floor-approved` line from `CONSTRAINTS.md`.

## Open questions

None.
