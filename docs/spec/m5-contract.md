# M5 (body weight and water): build contract

**Last updated:** 2026-12-16. Fixed by the orchestrator before the build; agents build against it and report any change they
need instead of making it. Scope decided with the owner on 2026-12-16: the "Later" items become M5 body weight and water,
M6 grocery list (from ingredients), M7 home-screen widget (shows today, tap opens the app), M8 AI nutrition fill (Claude
through a Supabase Edge Function), each with its own contract. The earlier contracts and every rule in `CLAUDE.md` still
apply.

## 0. Already in place (the contract commit)

- **Migration 006 is applied** (dry-run first, then live, 2026-12-16): `body_weights` (key user_id + day; `kg` numeric(4,1),
  20–400), `water_days` (key user_id + day; `glasses` 0–40), and in `user_settings`: `track_weight`, `track_water` (default
  true), `water_goal` (glasses, 1–30, default 8), `glass_ml` (50–1000, default 250). RLS own rows; `authenticated` has
  select, insert, update, delete on both tables; `anon` nothing. `src/types/database.ts` regenerated; `data-model.md` updated.
- `src/types/domain.ts` (M5): `BodyWeight`, `WaterDay`; `SettingsPatch` takes the four new columns.
- `src/constants/limits.ts`: `BODY_WEIGHT_KG`, `WATER_GLASSES`, `WATER_GOAL`, `GLASS_ML` (`WEIGHT_KG` stays the lifted
  weight).
- Icons `Droplet` (water) and `Scale` (weight) in `icons.ts`.
- Keys under one new root `body` (persisted): `keys.weights(uid, from, to)`, `keys.water(uid, from, to)`.
- `useSettingsActions().update` saves the four columns (log `which` `body`, "Couldn't save your settings. Try again.").
- `src/hooks/data/useBody.ts`: stubs with the fixed API (exported from `hooks/data/index.ts`):
  ```ts
  useWeights(from: Day, to: Day): { weights: BodyWeight[]; isLoading: boolean }            // oldest first
  useWaterDays(from: Day, to: Day): { glassesOn: (day: Day) => number; isLoading: boolean } // 0 for a day with no row
  useBodyActions(): { setWeight(day, kg): Promise<boolean>; removeWeight(day): Promise<boolean>;
                      setGlasses(day, glasses): Promise<boolean> }
  ```

## 1. Two agents in parallel, disjoint files

| Agent | Owns (creates/edits only these) |
|---|---|
| Body | `src/services/body.ts` (new), `src/hooks/data/useBody.ts`, `src/utils/body.ts` (new), `src/components/today/body/**` (new), `src/components/views/TodayView.tsx`, `src/components/profile/BodySection.tsx` (new), `src/components/views/ProfileView.tsx`; the events below in `src/constants/analyticsEvents.ts`, `docs/analytics/analytics-spec.md` and `docs/logging/logging-spec.md`, added with the calls that send them |
| Progress | `src/components/progress/**`, `src/components/views/ProgressView.tsx` |

The Progress agent imports `useWeights`, `useWaterDays` and `src/utils/body.ts`'s functions (section 2) as read-only; they
are stubs or in progress while it works (build against the signatures). Nobody else edits CHANGELOG, ROADMAP, other docs,
types, constants (except the event lines), or other files.

### Events (Body agent)
- Analytics (section I "Body", after the reminders): `weight_logged: { op: 'add' | 'edit' | 'remove' }`,
  `water_logged: { glasses: number; goal_met: boolean }` (one per save, not per tap). Spec rows: "A body weight was saved or
  removed" (`op`), "The day's water count was saved (after the taps settle)" (`glasses`, `goal_met`).
- Log: `body.save.failed` (error; `op` `weight`, `weight_remove`, `water`) from `useBodyActions`, row in the logging spec's
  catalogue ("Body" area). No migration: `op` is allowed.

## 2. Body agent

- **`src/services/body.ts`:** `listWeights(from, to): Promise<BodyWeight[]>` (by day; `kg` as a number),
  `upsertWeight(day, kg)` (`onConflict: 'user_id,day'`, the user id from the session as `settings.ts` does),
  `deleteWeight(day)`, `listWater(from, to): Promise<WaterDay[]>`, `upsertWater(day, glasses)`. Ranges of at most 400 days.
- **`useBody.ts`:** queries with `STALE_MS`, enabled when signed in; actions through `useAction` (roots `['body']`,
  `requireOnline`, `runBusy`, log, `showError`). `setWeight` tracks `weight_logged` add or edit (edit when that day had a
  weight in the cache), `removeWeight` remove, `setGlasses` `water_logged` with `goal_met` from the settings' goal. Rounds kg
  to one decimal before saving.
- **`src/utils/body.ts`** (pure, self-tested; the Progress agent uses it too):
  ```ts
  latestWeight(weights: BodyWeight[], onOrBefore: Day): BodyWeight | undefined
  weightChange(weights: BodyWeight[], today: Day, days: number): number | null
      // latest on or before today minus the latest on or before (today - days); null when either is missing
  formatWeight(kg: number): string          // "72.4 kg"
  formatChange(kg: number): string          // "-0.6 kg", "+1.2 kg", "no change" (rounded to 0.1)
  formatLitres(glasses: number, glassMl: number): string  // 5 × 250 -> "1.25 L", 3 × 200 -> "600 ml"
  parseWeight(text: string): number | null  // "72,4" or "72.4" -> 72.4; outside BODY_WEIGHT_KG or junk -> null
  ```
- **Today** (`TodayView` stays under 300 lines; parts in `today/body/`): a **Body** section after the workout section and
  its buttons, with the same section label style ("BODY"), shown only when `track_water` or `track_weight` is on.
  - **Water card** (`track_water`): "Water", "5 of 8 glasses · 1.25 L"; a thin progress bar (ink, `success` once the goal is
    met; full at the goal); round − and + buttons (`SpringPressable delayMs={0}`, light haptic). Taps change a local count at
    once (0–40); about 800 ms after the last tap it saves with `setGlasses(today, n)` (one busy shield for the burst). A
    failed save returns the count to the saved value (the action already showed the error). The local count follows the
    saved one when no taps are pending.
  - **Weight card** (`track_weight`): logged today: "72.4 kg" large and "-0.6 kg in 7 days" muted (`weightChange(.., 7)`;
    left out when null), tap opens the sheet. Not logged today: "Not logged today" and "Last: 72.4 kg on Mon 8" when there
    is an earlier one, with a **Log weight** pill. **WeightSheet** (`BottomSheet`, last in the screen): a decimal field
    prefilled with today's or the last weight, "kg" suffix, inline error outside 20–400; **Save**; and **Remove today's
    weight** when today has one (no confirm: it is one number). Reads: `useWeights(today - 60 days, today)`,
    `useWaterDays(today, today)`.
  - Pull to refresh adds the `body` root.
- **Profile → `BodySection`** (after Reminders, before About): label "Body"; switch rows "Water" / "A glasses counter on
  Today" and, when on, "Daily goal" with − / + (1–30 glasses, one save per tap) and "Glass size" (a `SegmentedControl`:
  200, 250, 300, 500 ml; a saved size not in the list shows as its own value until changed); switch row "Weight" / "Log
  your weight on Today". All through `useSettingsActions().update` (one key per patch).

## 3. Progress agent

- A **Body card** after the month calendar (nothing when both switches are off and there is no data in the range):
  - **Weight** (when there are weights in the last 12 weeks, `useWeights(thisMonday - 77 days, today)`): the latest
    ("72.4 kg") and its change over 4 weeks (`weightChange(.., 28)`, `formatChange`); a small line chart (react-native-svg,
    already installed): x = the 12 weeks, y = min..max of the values padded by 0.5 kg, an `ink` line through the logged days
    with a dot on each, light `gray` guide lines at min and max with their values (xs), month initials under the x axis.
    Fewer than two weights: just the number and "Log a few more days to see the trend." Accessibility label: the latest
    and the change.
  - **Water** (when `track_water` or any water in the range, `useWaterDays(lastMonday, thisSunday)`): "This week: goal met 4
    of 6 days · 1.6 L a day" (days up to today; the average over those days, `formatLitres` of the average glasses rounded
    to one glass) and the same for last week, muted. The goal is today's `water_goal` (history is not stored per day: say so
    in a code comment).
  - Refetch on `active` and pull to refresh as the rest of the screen (the `body` root is refreshed by its own actions, so
    only pull to refresh needs it).
- Files under 300 lines; `ProgressView` gains one line for the card.

## 4. Checks every agent passes
`npx tsc --noEmit` (errors only in files the other agent owns and is still building are allowed, listed); the check scripts
(`check-logging`, `check-analytics`, `check-icons`, `check-secrets`, temporary `GIT_INDEX_FILE` for untracked files); the
self-test of the pure utils (Body: every function, including comma decimals, rounding, null cases, ml/L switch); no source
file over 300 lines; React Compiler rules; `SpringPressable` with `delayMs={0}` for actions; `BottomSheet` for every sheet;
colours from `useTheme()` / `gray-*`, green only for "goal met"; Tailwind text sizes; icons from `icons.ts` (a missing one:
the closest existing, reported). No new packages; no commits, builds, database changes or device use.
