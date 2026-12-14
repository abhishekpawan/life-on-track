# Code architecture

**Last updated:** 2026-12-14

Current state at M0. Product scope is in `docs/spec/product-spec.md`, the database in `docs/spec/data-model.md`, the rules every change follows in `CLAUDE.md`. The app is built on FridgeOwl's foundation; nothing here depends on FridgeOwl's code.

## Stack

From `package.json` (Android only for now; `ios` config and Podfile plugin are kept so iOS is a build task later).

| Part | Version |
|---|---|
| Expo SDK / React Native / React | `expo ~58.0`, `react-native 0.88.0`, `react 19.3.0` (Hermes, New Architecture) |
| Routing | `expo-router ~58.0` (file routes in `app/`) |
| Styling | `nativewind ^4.2` + `tailwindcss ^3.4`; Nunito font through `expo-font` |
| Animation | `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0`; SVG `react-native-svg 15.16` |
| Data | `@tanstack/react-query ^5` with the AsyncStorage persister; `@supabase/supabase-js ^2.89` |
| Auth | `@react-native-google-signin/google-signin ^16` |
| Analytics | `posthog-react-native ^4.85` (off, see the analytics spec) |
| Icons | `lucide-react-native ^0.577`, one icon per import |
| Language | TypeScript `~6.0.3`; Node `>=22.13` |

Android build settings come from React Native itself (see `docs/release/build.md`).

## Folder layout

```
app/                    expo-router routes: _layout.tsx (providers, auth guard, splash), index.tsx (the app), auth/login.tsx
src/components/App.tsx  the signed-in app: tabs and the Profile overlay, switched by state
src/components/nav/     TabBar, TabPane (freeze), ScreenHeader, ProfileButton
src/components/views/   TodayView, WeekView, LibraryView, ProfileView
src/components/ui/      BottomSheet, SpringPressable, YinYang, EmptyState, Skeleton (the auth loader), SettingsPage and rows,
                        Avatar, OfflineBanner, UndoBar, SegmentedControl, AppErrorBoundary, ThemedStatusBar, icons.ts
src/components/auth/    GoogleSignInButton
src/hooks/              useAuth, useBusy, useTheme, useAppBackHandler, useSpringPress, useScreenTracking, useAnalyticsSession, ...
src/lib/                supabase, queryClient, log, errorText, appError, analytics, authFlows, googleAuth, savedLogin,
                        clearLocalAccountData, crashHandlers, fetchWithTimeout, requestId
src/constants/          analyticsEvents, limits (mirrors database checks), sheet, tokens
src/theme/fonts/        Nunito wrappers for Text and TextInput
src/utils/              offline (requireOnline), haptics, springAnimation, timeout, appVersion, hiddenView
src/types/database.ts   generated Supabase types (regenerate after each migration)
plugins/                withReleaseSigning.js
scripts/                check-*.sh (pre-commit), generate-icons.cjs (yin-yang icon and splash PNGs)
supabase/migrations/    numbered SQL, applied by hand (CLAUDE.md, "Database rules")
```

## Two navigation layers

1. **Router layer (`app/`).** `app/_layout.tsx` wraps everything in `AppErrorBoundary` > `PersistQueryClientProvider` > `ThemeProvider` > `AuthProvider` > `BusyProvider`. `InitialLayout` is the auth guard: while the session is unknown (`initializing`) nothing redirects; then a signed-out user is sent to `/auth/login` and a signed-in one away from it (`router.replace`). **`<Slot />` is always mounted**; the loader (`AuthTransitionLoader`, a turning yin-yang) is laid over it as an absolute view while the session is checked, a redirect is pending, or a sign-in or sign-out runs. Unmounting the Slot for a loader once made expo-router remount the root layout and lose the sign-in in progress. The native splash is held with `preventAutoHideAsync()` and hidden once a real screen (the app or the login screen) is what is drawn, not a loader.
2. **In-app layer (`src/components/App.tsx`).** No navigator. State holds the tab (`today`, `week`, `library`) and an optional overlay (`profile`). Each tab view sits in a `TabPane`: hidden, it takes no space (`display: none`) and, one render later, is wrapped in `Freeze` so React skips it. Switching is instant and each tab keeps its scroll position. Consequence: nothing inside a tab may need to keep working while hidden. Profile is drawn over the tabs and the tab bar, padded above the Android navigation bar. A `BottomSheet` inside a tab covers that tab's area, above the tab bar.

### Back button (`useAppBackHandler`)

Active only on the route `/` (the login screen answers Back itself). Order: close the open overlay; else a tab other than Today goes back to Today; else on Today the first press shows "Press back again to exit" and a second press within 2 s exits. While `runBusy` holds the shield, Back is swallowed (`useBusy`).

## Auth (`useAuth`, `lib/authFlows`, `lib/googleAuth`, `lib/savedLogin`)

- **Sign-in:** Google account picker (`GoogleSignin.signIn`, web client ID from `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) returns an ID token; `supabase.auth.signInWithIdToken({ provider: 'google', token })` makes the session. The previous Google account is revoked first so the picker always shows. Cancelling is not an error. In Expo Go (no native module) the button explains that a development build is needed.
- **Fast start:** `readSavedUser()` reads the user from Supabase's own saved login in AsyncStorage (`sb-<project>-auth-token`, no network) and opens the app at once. `getSession()` (8 s limit) then confirms it. A network error keeps the saved login; a dead refresh token comes back as a sign-out through `onAuthStateChange` and the guard returns to login. The saved user proves nothing to the server: row level security does.
- **Sign-out:** revoke Google, `supabase.auth.signOut({ scope: 'local' })` (this phone only), then `clearLocalAccountData()`: `AsyncStorage.clear()` (the "Share usage data" device setting is put back), clear the query cache in memory and the persisted copy. Each step is best effort and logs `auth.signout.failed`.
- Every Supabase request goes through `fetchWithTimeout` (15 s, 90 s for storage).

## Data layer

- **react-query** (`src/lib/queryClient.ts`): one retry, `gcTime` infinite, online state from NetInfo. Every failed load logs `data.load.failed` with the query's first key part as `op`.
- **Persistence:** the cache is saved to AsyncStorage (`lifeontrack-query-cache`, throttled 1 s) and restored at launch, so screens show the last data at once. Only successful queries whose key root is in `PERSISTED_QUERY_ROOTS` are saved (`settings, food-items, meals, plan, checks, exercises, workouts, sessions, templates`), and lists over 3000 rows are skipped (Android reads back about 2 MB per value at most). No such query exists yet; features add theirs from M1. The saved copy never expires by age; `PERSIST_BUSTER` (`<app version>-<shape version>`) discards it when the version changes: **bump `PERSIST_SHAPE_VERSION` when the shape of a saved query changes** during development. Sign-out removes it.
- **Offline:** reads come from the saved cache; **saving needs a connection**. A change calls `requireOnline('<what>')` (`src/utils/offline.ts`) first: offline it shows an alert, sends `offline_blocked` and returns false. No write queue.
- **`runBusy`** (`useBusy`): wraps the server call of an action that changes data. A full-screen touch shield goes up at once (and swallows Back), a spinner after 120 ms, kept at least 400 ms. Errors are re-thrown; keep your own `try/catch`. `hold()` raises the shield before the server call when an animation comes first. Not for reads, and not where a screen has its own progress UI.

## Look

- **No themes, no picker.** `ThemeProvider` follows the phone's light or dark setting and gives NativeWind the same (`darkMode: 'class'`). `useTheme()` returns `isDarkMode`, `ink` / `onInk` (black on white, or the reverse), `gray[50..950]` (Tailwind's neutral ramp as hex, the same as the `gray-*` classes) and `success` (status green, `#16A34A` light, `#22C55E` dark). Never hard-code hex in components. Dark surfaces: page `dark:bg-gray-950`, raised `dark:bg-gray-900`, controls in a card `dark:bg-gray-800`. Green only for status.
- **Yin-yang:** drawn only by `src/components/ui/YinYang.tsx` (SVG on a 100-unit grid; colours swap on a dark page; `spinning` turns once per 6 s and stands still under reduced motion). Used on the login screen, the auth loader and empty states. `scripts/generate-icons.cjs` draws the same shapes into the app icon, adaptive icon and splash PNGs in `assets/`; keep the two in step.
- **Font:** Nunito, five weights in `assets/fonts`, copied in by the `expo-font` plugin. `metro.config.js` resolves every import of React Native's `Text` and `TextInput` (the app's, NativeWind's and libraries') to `src/theme/fonts` wrappers that add the family from the style's weight, through private `rn-original/...` names. Never set `fontFamily`; use `font-bold` and friends. Restart Metro with `--clear` after touching `metro.config.js`, `tailwind.config.js` or `global.css`.
- **Icons:** `src/components/ui/icons.ts` imports each from `lucide-react-native/icons/<file>`; `metro.config.js` maps that path to the icon's own module (lucide 0.577 has no single-icon exports; importing the package root bundles all of them). `lucide-icons.d.ts` types it; `check-icons.sh` stops a root import. When lucide moves to 1.x, drop the mapping (check the icons that change shape).
- Text sizes: Tailwind's default scale only. Buttons: `SpringPressable`. Sheets: `BottomSheet`.

## React Compiler

`experiments.reactCompiler: true` (compiles `src/` and `app/` through `babel-preset-expo`). Do not add `useCallback`, `useMemo` or `React.memo` for speed; do not read or write `ref.current` during render; do not mutate props, state or hook results. The `reanimated` block in `package.json` turns on the synchronous UI-props feature flags.

## File size

No source file over 300 lines in `src/` or `app/` (except `src/types/database.ts`). Split before the next feature: a hook for logic, small components for screens, `utils` or `services` for pure parts. Largest today: `useBusy.tsx` (198 lines).

## Known gaps

- **`requestId` is not sent to the server yet.** `src/lib/requestId.ts` and the `request_id` column exist, but no server function exists and `fetchWithTimeout` sets no `x-request-id` header, so log rows have none. Wire it in with the first server function.
- **`useSpringPress` writes `optionsRef.current = options` during render**, kept from FridgeOwl. It works with the compiler today; the clean fix is to update the ref in an effect.
- **Today's date label is computed at render** (`todayLabel()` in `TodayView`). The tab is frozen while hidden, so after midnight it shows the old date until something re-renders it. Fix when Today gets real data (M1): derive the day from a clock that ticks.
- **Whether the tab bar hides under bottom sheets is undecided.** Today a sheet covers its tab's area above the tab bar.
- `PERSISTED_QUERY_ROOTS` names queries that do not exist yet.
- The "Share usage data" switch has no screen; analytics is off anyway.
- A failed load merges with an earlier different failed load within 10 minutes in `app_logs` (see the logging spec).
