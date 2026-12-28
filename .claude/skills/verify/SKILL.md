---
name: verify
description: Runs the app on iOS, Android and web to see a screen change working. Tries the change, tries something that should fail, and takes screenshots, including at 200% text size and in landscape. Use after changing a screen, before review-before-pr.
---

# Verify a screen

Goal: proof from the running app. Jest has no layout, so it misses wrong positions, scrolling and platform bugs.

Keep screenshots and test schedules in a temporary folder, never in the repo.

## 1. Start

Run the first two in the background, and stop them when you're done:

```sh
pnpm emulator   # local Firestore
pnpm start      # don't set CI=1: it stops the app from picking up changes
pnpm schedule:publish scripts/schedule.example.json
```

To see "In progress" and "Ended", publish a made-up file with dates around today instead.

If native packages or `app.json` changed, rebuild with `pnpm ios` and `pnpm android`. The dev app is `digital.direforged.gsmdcans.dev`.

**Android 17 and later:** the app asks to use the local network. If that was turned down, the app says it needs a connection. Ask the user before changing it.

## 2. Look

On each platform, open the screen and take a screenshot. Read every one.

| | iOS simulator | Android emulator |
| --- | --- | --- |
| Screenshot | `xcrun simctl io booted screenshot <file>` | `adb exec-out screencap -p > <file>` |
| Dark | `xcrun simctl ui booted appearance dark` | `adb shell cmd uimode night yes` |
| Large text | `xcrun simctl ui booted content_size accessibility-large` | `adb shell settings put system font_scale 2.0` |
| Landscape | Rotate it by hand: Device, Rotate Left | `adb shell settings put system user_rotation 1`, with `accelerometer_rotation 0` |

On web, use a phone-sized and a wide window, and go through the screen with only the keyboard.

Check:

- [ ] The change does what its acceptance test says
- [ ] Light and dark
- [ ] 200% text, upright and landscape: nothing cut off or overlapping
- [ ] It opens in the right place, three times in a row. Some bugs only show up sometimes

## 3. Try to break it

- Publish a change while the screen is open.
- Stop the emulator and restart the app. Mobile shows the saved schedule with a note.
- Try whatever this change should refuse.

## 4. Finish

Put text size, dark mode and rotation back, and stop only what you started. Report what you saw on each platform, and what you couldn't check.
