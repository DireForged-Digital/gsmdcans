# Acceptance tests: schedule

What people should see and be able to do, in plain words. Each ID is also in the name of the automated test. Rules behind them: [SPEC-schedule.md](SPEC-schedule.md) and [SPEC-app.md](SPEC-app.md).

Status: approved 2026-12-24

Events here are made up. Unless a test says otherwise, it's Tuesday, November 16, 2027 at the venue, the schedule is loaded, and Rally runs 8:00 to 11:00 AM.

**Runs in:** Jest (`check.sh`), Emulator (CI), Maestro (laptop, on iOS, Android and web) or by hand, with the date recorded.

## Agenda

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-01 | Events on several days | I open the app | A header for each day, with that day's events in time order. Each shows its start time and title, and its location if it has one | Jest |
| SCH-02 | Rally and Herding both start at 8:00 AM | I open the app | Two separate rows | Jest |
| SCH-03 | It's 9:30 AM, and Herding runs 8:00 AM to 3:00 PM | I open the app | Rally and Herding both say "In progress" | Jest |
| SCH-04 | It's exactly 8:00 AM, then exactly 11:00 AM | I look at Rally | "In progress" at 8:00, "Ended" at 11:00 | Jest |
| SCH-05 | It's noon | I scroll up | Rally is still listed, and says "Ended" | Jest |
| SCH-06 | RV parking starts at 8:00 AM with no end time | I look at it at noon, then the next day | No label at noon. "Ended" the next day | Jest |
| SCH-07 | Rally is cancelled, and it's 9:30 AM | I open the app | Rally is in its usual place and says "Cancelled", not "In progress" | Jest |
| SCH-08 | An event has a detail this version of the app doesn't know | I open the app | The event shows like any other | Jest |
| SCH-09 | 2027 and 2028 events are both stored | I open the app | Only 2028's events | Jest |

## Where the agenda opens

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-10 | It's October 2027 | I open the app | The first day | Jest |
| SCH-11 | It's 9:30 AM, and Rally is on | I open the app | The first event in progress | Jest |
| SCH-12 | It's 11:30 AM, nothing is on, the 12:00 event is cancelled, and the Puppy Match is at 1:00 PM | I open the app | The Puppy Match | Jest |
| SCH-13 | It's 10:00 PM, and today's events are over | I open the app | Tomorrow's first event | Jest |
| SCH-14 | It's the day after the Specialty, and the archive isn't built yet | I open the app | The last day | Jest |

## Staying current

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-15 | The app is open at 7:59 AM | Rally starts | Rally says "In progress" within a minute, and the list doesn't move | Jest |
| SCH-16 | I left the app at 9:00 AM | I come back at 11:30 AM | Rally says "Ended" right away | Jest |
| SCH-17 | The app is open and connected | The developer publishes a new time for Rally | The new time within 10 seconds, without a refresh | Maestro |
| SCH-49 | I'm reading Wednesday's events | Rally moves from 8:00 AM to 2:00 PM on Tuesday | Wednesday stays where it is on my screen. When I scroll up, Rally is at 2:00 PM, in time order | Maestro |

## Event screen

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-18 | Rally has every detail | I tap Rally, then go back | Title, day, start and end times, location, judge, description and status, then the agenda again | Maestro |
| SCH-19 | An event has no end time, location, judge or description | I open it | Only what it has. No blank lines or empty labels | Jest |
| SCH-20 | Rally's screen is open | Rally moves to 2:00 PM, then gets cancelled | The new time appears, then "Cancelled", without leaving the screen. Screen readers announce each one | Jest |
| SCH-21 | A link points to an event that doesn't exist | I open the link | "Event not found", and a way to the agenda | Jest |
| SCH-22 | I'm on web | I open Rally's address directly | Rally's screen | Maestro |

## Times

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-23 | My device is on Pacific time, and it's 9:30 AM at the venue | I open the app | Rally at 8:00 AM and "In progress", with the venue's time zone named | Jest, and by hand on iOS and Android |
| SCH-24 | My device uses 24-hour time | I look at a 1:00 PM event | 13:00. On a 12-hour device, 1:00 PM | Jest |
| SCH-25 | My browser doesn't say which it uses | I look at a 1:00 PM event | 1:00 PM | Jest |

## Loading, offline and errors

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-26 | First time opening the app | The schedule is loading | A loading message | Jest |
| SCH-27 | On mobile, I've loaded the schedule before | I restart the app in airplane mode | The full schedule, with a note that it may be out of date | Jest, and by hand on iOS and Android |
| SCH-28 | On web, the page is open | I lose my connection | The schedule stays, with the same note | Jest, and by hand |
| SCH-29 | I've never loaded the schedule, and I'm offline | I open the app, then connect | A message that I need a connection, then the schedule by itself | Jest |
| SCH-30 | No events are published | I open the app | "The schedule isn't posted yet" | Jest |
| SCH-31 | Loading the schedule fails | I see the error, then tap retry | What went wrong and what to do, then the schedule once it works | Jest |
| SCH-32 | One of 10 events is stored wrong | I open the app | The other 9 | Jest |

## Looks and accessibility

| ID | Starting point | What happens | What people see | Runs in |
| --- | --- | --- | --- | --- |
| SCH-33 | The app is open in light mode | I switch my device to dark mode | Both screens turn dark and stay readable | Jest, and by hand |
| SCH-34 | I use VoiceOver or TalkBack | I move through the agenda and open an event | Each row reads as one sentence with time, title, location and status. Days are headings. Loading and errors are announced | Jest, and by hand |
| SCH-35 | My text size is 200% | I use both screens in portrait and landscape | Nothing cut off or overlapping | By hand |
| SCH-36 | I'm on web with only a keyboard | I open an event and go back | I can always see where I am, and reach everything | By hand |
| SCH-37 | I'm on web on a wide screen | I use both screens | A layout that fits the screen | By hand |

## Publishing

The developer runs the publishing script on a laptop.

| ID | Starting point | What happens | What the developer sees | Runs in |
| --- | --- | --- | --- | --- |
| SCH-38 | A valid schedule file | I publish it | Every event is stored, in the emulator, because I didn't ask for the live project | Emulator |
| SCH-39 | One event has no start time, or ends before it starts | I publish the file | Nothing is stored, and the message names the event and the problem | Emulator |
| SCH-40 | A file with one new and one changed event | I do a dry run | Both are listed, and nothing is stored | Emulator |
| SCH-41 | An event has no location or no end time | I publish the file | It's stored, with a warning that names the event | Emulator |
| SCH-42 | An event is stored but no longer in the file | I publish the file | The event is still stored, with a warning that names it | Emulator |
| SCH-43 | A file mixes 2027 and 2028, or an ID doesn't start with the file's year | I publish the file | Nothing is stored, and the message says why | Emulator |
| SCH-44 | 2027 events are stored | I publish 2028's file | 2027's events haven't changed | Emulator |

## Access

| ID | Starting point | What happens | Result | Runs in |
| --- | --- | --- | --- | --- |
| SCH-45 | No account | Someone reads the schedule | Allowed | Emulator |
| SCH-46 | With or without an account | Someone tries to add, change or delete an event from the app | Refused | Emulator |
| SCH-47 | With or without an account | Someone tries to read or write anything else in the database | Refused | Emulator |

## Waiting for going live

| ID | Starting point | What happens | Result | Runs in |
| --- | --- | --- | --- | --- |
| SCH-48 | The real schedule | It's published to the live project | Every event is on the right day at the right time, on iOS, Android and web | By hand |
