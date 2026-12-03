# Intent: GSMDCA National Specialty app

Confirmed 2026-12-03.

- **Outcome:** a GSMDCA National Specialty app for iOS, Android and the web. Organizers push announcements and enter
  live results. Everyone sees results, the schedule and event info.
- **Users:** organizers (a small group who sign in), attendees (anonymous, mobile) and people at home (anonymous, web
  or mobile). Most are exhibitors, breeders and owners, 55 and older, and many aren't confident with technology.
- **Results:** the roster of dogs, their AKC numbers, armbands and events is imported before the event from Jotform
  and the superintendent's entries. Organizers enter results only on the website: type an armband, the app looks up
  the dog, assign a placement. Results then appear live everywhere.
- **Announcements:** organizers compose and send pushes only in the mobile app. MVP pushes go to everyone.
- **Between events:** the app and the website switch to read-only, and past results stay searchable by year. Each
  year's specialty is its own event.
- **Usability:** simple, plain English, guidance at every step. WCAG 2.2 AA at minimum, plus AAA where it helps this
  audience most: larger text, stronger contrast and bigger tap targets.
- **Why now:** organizers and attendees communicate poorly at the event, results are slow to reach people, and the
  developer wants a real project for learning React.
- **Success:** in both stores by about 2027-10-13. During the specialty (starting 2027-11-13), attendees get
  organizer pushes, and results appear within minutes of each placement. Afterwards, past results stay available.
- **Constraints:** a hard date and a single developer. Store, hosting and service accounts are personal accounts.
  Budget is free tier or cheap.
- **Stretch:** device-level topic subscriptions per schedule event (for example, weight pull): announcements such as
  schedule changes and results being posted.
- **Out of scope:** attendee accounts, registration (Jotform and the superintendent keep it), building into the
  club's existing site, payments, and becoming the official AKC record.
