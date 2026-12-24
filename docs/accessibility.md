# Accessibility

The app should be comfortable for everyone to use, whatever their age, abilities or experience with apps. Every screen meets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA, plus the stricter rules below.

Lint catches only the common mistakes: an `Image` with no `alt`, some unlabeled `Pressable`s, invalid `role` values and `aria-*` names, and props that stop text growing. It doesn't check `accessibilityRole` or other image components. The `review-before-pr` skill checks every rule, and breaking one is an Important finding.

## See

- Contrast is at least 4.5:1 for text, and 3:1 for large text (24, or 19 bold), icons and control edges (WCAG AA).
- Body text is at least 17, the iOS default. Nothing is under 14, our own minimum for easy reading.
- Text grows with the phone's text size setting. At 200%, nothing is cut off or overlaps (WCAG AA).
- Every screen works in portrait and landscape (WCAG AA). A test keeps the app from being locked to one.
- Color is never the only sign of something, such as an error or a selected tab.

## Tap

- Everything tappable is at least 48 by 48, with 8 between targets. That's Android's advice, and covers Apple's 44 and WCAG's 24.
- Swipes, long presses and drags always have a visible button that does the same thing.

## Understand

- Icon buttons have visible text too. Only back, close and search can go without.
- Words are plain and short. Buttons say what they do: "Save my schedule", not "Submit".
- Errors say what went wrong and how to fix it, in words, next to the problem.
- Anything that deletes or sends asks first, or can be undone.
- Messages stay until dismissed. Nothing important disappears on a timer.
- Navigation and help are in the same place on every screen.
- Sign-in never depends on remembering or retyping something: pasting and password managers work.

## Screen readers (VoiceOver and TalkBack)

- Every control has a label, a role and its state, such as selected or disabled.
- Images that carry meaning have a description. Decorative ones use `alt=""` and `aria-hidden` together, because React Native doesn't hide an image for `alt=""` alone.
- Screen titles and section titles are headings.
- Changes on screen, such as errors and loading, are announced on both iOS and Android. React Native's live regions only work on Android.
  - Exception: live schedule updates are silent, because announcing each one would keep interrupting people. On an open event's screen, a new time or "Cancelled" is still announced.
- Animation stops when the phone's reduce motion setting is on.
