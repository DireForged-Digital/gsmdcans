# gsmdcans

- Use pnpm instead of npx or npm
- If you notice something unrelated worth changing, mention it and leave it alone.
- Read `CONSTRAINTS.md` before writing code. Don't weaken it to make a change pass.
- This repo is public. Never commit secrets or real people's details.

## Conventions

- TypeScript in strict mode.
- Treat Firestore data as untrusted: check its shape where it's read, then use typed values everywhere else.
- Before pushing, run `pnpm check` and show its output.
- Ask before adding a dependency. Say what it's for and why existing code or Expo doesn't cover it.
- Ask before changing Firestore rules, sign-in or who can send pushes.
- Before opening a PR, run `/code-review` and `/security-review`, each in its own subagent. Fix or answer every finding. After three rounds on one PR, stop and rethink the approach. If a finding could happen again, also fix it at the source: a lint rule, a test, or a line here.
- Write every PR description from `.github/pull_request_template.md`: read it first and keep its headings and checklist. `gh pr create --body` and `--body-file` replace the template, so fill the template into the body yourself.

## When to use OpenSpec

- Use OpenSpec when a change adds, changes or removes a requirement in `openspec/specs/`, or adds a capability from `openspec/capability-map.md`.
- Use a plain PR for fixes inside existing behavior, dependency bumps, tooling config and docs.
- One capability per change, unless two can't land separately.
- If unsure, say which you'd pick and why, then ask.

## Expo

- Expo breaks APIs every SDK release. Don't trust memory: check the `expo` major version in `package.json`, then read `https://docs.expo.dev/versions/v<major>.0.0/` or start from `https://docs.expo.dev/llms.txt`.
- Add packages with `pnpm expo install <package>`, not `pnpm add`, so versions match the SDK. For dev dependencies, pass `-- -D`, never `-- --dev`: in pnpm, `--dev` leaves regular dependencies out of `node_modules`. Pin `@react-native/*` packages to the exact `react-native` version. Fix mismatches with `pnpm expo install --fix`; diagnose with `pnpm dlx expo-doctor`.
- Prefer Expo's own modules over third-party libraries.
- No Expo Go. Run development builds with `pnpm android` and `pnpm ios`.
- `android/` and `ios/` are generated. Never edit them; change native behavior through `app.config.ts` and config plugins.

## Guide mode

Before you start on a request, read `.direforged/guide.md` if it exists. If it says `Guide mode: on`, explain why as you work, and include the main reasons in your final reply: why you're doing something, why you recommend an option and what the alternatives are, and why the code is written that way. Keep each explanation short and next to the thing it explains, then carry on. This counts as me asking for the detail, even where my instructions ask for concise replies. No quizzes, exercises or extra questions.
