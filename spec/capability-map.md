# Capability Map: GSMDCA Nationals app

Approved 2026-12-03. Intent: [docs/intent/gsmdca-nationals-app.md](../docs/intent/gsmdca-nationals-app.md).

Each module is specified in its own OpenSpec change, in build order. No module specs live here.

## Modules

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `event-info` | Each year's specialty: dates, venue, info pages. Switches between live and read-only, and lets anyone pick a year. | — |
| `organizer-access` | Organizer sign-in, which unlocks the organizer screens. Attendees stay anonymous. | — |
| `announcements` | In the mobile app only, an organizer writes an announcement and pushes it to everyone. Attendees see the announcement list. | `event-info`, `organizer-access` |
| `schedule` | The year's schedule of competitions, viewable on mobile and web. The admin loads it into Firestore with an import script; there is no organizer screen. | `event-info` |
| `roster` | The admin imports dogs and their entries (AKC number, armband, competitions) with an import script, from CSV. | `schedule` |
| `results` | On the website only, an organizer types an armband, the dog is looked up, and the organizer assigns a placement. Results show live on mobile and web and stay searchable by year. | `roster` |
| `topic-subscriptions` *(stretch)* | A device subscribes to a competition and receives only its announcements. | `schedule`, `announcements` |

## Roles

- **Admin** (the developer): loads data with TypeScript import scripts run with Node against the Firebase Admin SDK.
  Has full write access. No admin UI.
- **Organizer**: writes announcements (mobile only) and enters an armband and placement (web only). Nothing more.
  Organizer screens follow the attendee usability rules: plain English, large targets, a confirmation step before
  anything is posted.
- **Attendee and people at home**: anonymous and read-only.

## Build order

1. Scaffold
2. `openspec init`, then `/direforged:init`
3. CI: run the `CONSTRAINTS.md` checks on every push (`agent-skills:ci-cd-and-automation`)
4. `event-info`
5. `organizer-access`
6. Release pipeline: EAS Build and Submit, TestFlight and Play internal testing, store accounts and signing
   (`agent-skills:ci-cd-and-automation`). Needed before `announcements`, because push works only in real builds on
   real devices.
7. `announcements`
8. `schedule`
9. `roster`
10. `results`
11. `topic-subscriptions` (stretch)
12. Launch, about September 2027: store listings and review, privacy labels, monitoring, a dry run with organizers
    before 2027-10-13 (`agent-skills:shipping-and-launch`)

`announcements` is early because push depends on Apple and Google setup, signing and real devices, which carry the
most unknowns.

## Stack

Versions are the npm `latest` as of 2026-12-03. Pin them and check again at scaffold.

| Choice | Version | Main alternative, and why not |
| --- | --- | --- |
| Expo with Expo Router (iOS, Android, web from one codebase) | `expo` 58.1.1, `expo-router` 58.0.34 | Next.js plus Expo in a monorepo: two frameworks for one developer |
| React Native | 0.88.1 | — |
| React | 19.3.1 | — |
| TypeScript | at scaffold | Plain JS: gives up type safety |
| Firebase: Firestore, Auth, Cloud Functions (Blaze plan) | `firebase` 13.4.0 | Supabase: free projects pause after about a week of low activity, which breaks the year-round archive |
| Push: `expo-notifications` with Expo's push service | 58.1.11 | `@react-native-firebase/messaging`: native FCM topics, but more native configuration |
| Testing and lint | chosen at `/direforged:init` | — |

To check in the `results` spec: whether React Native Web's accessibility output reaches WCAG 2.2 AA on the
results-entry pages.

Not yet checked: EAS free-tier limits and store-account costs. They get checked in the release-pipeline change.

## Sources

- [Supabase: Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
- `npm view <package> version`, 2026-12-03
