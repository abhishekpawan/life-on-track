# Life on Track: notes for Claude

Personal Android app (React Native, Expo SDK 58) to plan meals and workouts a week ahead and tick them off. Supabase
backend. Built on FridgeOwl's foundation and standards (`D:\TheGrid\fridgeowl` on the PC, `~/Documents/TheGrid/fridgeowl`
on the Mac). The old "Life on Track" app is unrelated: never read, import from or reuse it.

- **Scope and screens:** `docs/spec/product-spec.md`. **Database:** `docs/spec/data-model.md` and `supabase/migrations/`.
- **Architecture:** `docs/code-architecture/code-architecture.md` (read before changing app structure).
- **Log of decisions and releases:** `CHANGELOG.md` (Unreleased section) and `ROADMAP.md`.

## Look

Minimal and modern, **black and white** (`gray-*` classes are Tailwind's neutral greys) with green only for status
("on track", done). The yin-yang is the logo and the one motif, drawn only by `src/components/ui/YinYang.tsx`. **No themes,
no theme picker**: the app follows the phone's light or dark setting. Dark surfaces: page `dark:bg-gray-950`, raised
(cards, bars, sheets) `dark:bg-gray-900`, controls inside a card `dark:bg-gray-800`. Colours in JavaScript come from
`useTheme()` (`ink`, `onInk`, `gray[N]`, `success`), never hard-coded hex in components.

## Server actions must go through `runBusy`

Any user action that waits on the server and changes data wraps its server call in `runBusy` from `useBusy()`
(`src/hooks/useBusy.tsx`): a touch shield at once and a spinner after ~0.1 s. Wrap just the server call, keep your own
`try/catch`, no separate per-button spinner. Skip it only where a screen has its own progress UI, and for reads.
Saving needs a connection: call `requireOnline('<what>')` (`src/utils/offline.ts`) first.

## Failures go through `log`

Every new feature, service call or `catch` adds its failure logging in the same change (read "Rules for adding a log" in
`docs/logging/logging-spec.md`; `./scripts/check-logging.sh` runs in the pre-commit hook).
- `log.warn` (recovered) or `log.error` (the user's goal failed) from `src/lib/log.ts`; never a bare `console.warn/error`.
- Pass the caught error: `log.error('meal.save.failed', 'Saving a meal failed', { op: 'edit', error })`. Throw
  `codedError(code, message)` (`src/lib/appError.ts`) instead of a bare `new Error` on a logged path.
- `event` is a stable `area.action.outcome`; `message` a fixed sentence; variable data only in allow-listed `context` keys
  (a new key goes into `src/lib/log.ts` and `log_event` with a migration). Never log emails, tokens, food or meal names,
  or anything the user typed.
- A new event goes into the catalogue in `docs/logging/logging-spec.md` in the same change.

## Product analytics (wired, off)

PostHog is off (no `EXPO_PUBLIC_POSTHOG_KEY`), but events stay typed so turning it on is one env value. A new flow adds its
events: the type in `src/constants/analyticsEvents.ts`, a row in `docs/analytics/analytics-spec.md`, then the `track()`
call (`./scripts/check-analytics.sh` checks). Properties are counts, buckets, booleans or fixed unions; never names or
typed text. Call from handlers and effects only, never while rendering; never `await` it.

## React Compiler is on

`experiments.reactCompiler: true`. Don't add `useCallback` / `useMemo` / `React.memo` for speed. Don't read or write
`ref.current` during render; don't mutate props, state or hook results. Hidden tabs stay mounted and are wrapped in
`Freeze` (`App.tsx`): don't put anything inside a tab that must keep working while it is hidden.

## File size

**No source file over 300 lines** (`src/`, `app/`), except the generated `src/types/database.ts`. Split before the next feature goes in: a hook for logic, small
components for screens, `utils` / `services` for pure parts.
Check: `git ls-files src app | xargs wc -l | sort -rn | head`.

## UI rules

- **Buttons use `SpringPressable`**, never `TouchableOpacity`. `delayMs={0}` for anything that acts at once (a `runBusy`
  action, a toggle, a selector, a sheet action); default 120 ms only for navigation. No `transform` in its `style`; no
  extra press haptic.
- **Icons come from `src/components/ui/icons.ts`**, never from `lucide-react-native` itself (`./scripts/check-icons.sh`).
  A new icon is one line there, from `lucide-react-native/icons/<file>`.
- **Font is Nunito, applied to every `Text` and `TextInput` for you** (`metro.config.js`, `src/theme/fonts`). Never set
  `fontFamily`; use `font-bold` / `font-semibold`. Restart Metro with `--clear` after touching `metro.config.js`,
  `tailwind.config.js` or `global.css`.
- **Text sizes: Tailwind's default scale only.** No `text-[Npx]`, no `fontSize` overrides.
- **Every bottom sheet is a `BottomSheet`** (`src/components/ui/BottomSheet.tsx`), rendered last inside its screen, content
  styled with `src/constants/sheet.ts`. Never a hand-made sheet or a `Modal`.
- Lists use `FlatList` with fixed row heights where they can grow (library, picker).

## Database rules

- **Migrations:** a numbered file in `supabase/migrations/`, applied with `npx supabase db query --linked -f <file>`
  (never `supabase db push`). Dry-run first inside a transaction that ends in an error. Regenerate
  `src/types/database.ts` after each one and update `docs/spec/data-model.md`.
- **Auth and project settings live in `supabase/config.toml`** (Google provider included; its secret only ever as
  `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in the shell). `supabase config push` **applies at once, without asking**, and
  pushes every section: keep the file equal to the live project (the defaults `supabase init` writes are NOT the live
  values), and read its diff output as a record of what changed.
- **Library rows are soft-deleted** (`deleted_at`); clients have no DELETE on them. Reads filter `deleted_at is null` except
  where history must show removed items.
- **`anon` gets nothing; GraphQL stays off.** New functions: parameters only, `set search_path = ''`, revoke from `public`
  and `anon`, grant to `authenticated`, rely on RLS (`security invoker`) unless there is a written reason.
- **Limits live in the database** as check constraints, mirrored in `src/constants/limits.ts`.

## Builds

Android only. `android/` is generated (`npx expo prebuild -p android`) and not committed. Release builds are signed with
the upload key from `~/.gradle/gradle.properties` (`LIFEONTRACK_UPLOAD_*`, see `plugins/withReleaseSigning.js`); the
keystore and `.env` never enter git. Build and install: `docs/release/build.md`.

## Docs and changelog

When a change alters behaviour or a number a doc states, update that doc in the same change. Anything the user will
notice adds a line under "Unreleased" in `CHANGELOG.md`.

## Git

Commit to `main` and push when a piece of work is done (two machines share this repo). No Claude attribution lines.
