# M3 (progress and reminders): build contract

**Last updated:** 2026-12-15. Fixed by the orchestrator before the build; agents build against it and report any change they
need instead of making it. Scope: `product-spec.md` ("Progress" and "Reminders"). Database: nothing to migrate
(`user_settings` already has `remind_slots`, `remind_plan_week`, `remind_workout`, `workout_reminder_time`; Progress reads the
existing tables). The M1 and M2 contracts and every rule in `CLAUDE.md` still apply; this file only adds to them.

## 0. Already in place (the contract commit)

- **Package:** `expo-notifications` ~58.1.11, with its plugin in `app.config.js` (local only, `enableRemoteNotifications:
  false`, small icon `assets/notification-icon.png`, tint `#0A0A0A`). It adds `POST_NOTIFICATIONS` and
  `RECEIVE_BOOT_COMPLETED`. No exact-alarm permission: reminders use the default `bestEffort` delivery. No other new package.
- `src/types/domain.ts` ("M3"): `SessionSummary`, `RangeData`, `DayResult`, `DaySummary`, `WeekSummary`, `Month`,
  `ReminderType`, `PlannedReminder`; `SettingsPatch` takes the four reminder columns.
- `keys.progress(uid, from, to)` (`['progress', uid, from, to]`), `'progress'` in `QueryRoot` and in
  `PERSISTED_QUERY_ROOTS` (new root: no shape bump). **No action invalidates `progress`**: the Progress tab refetches its
  ranges itself when it is shown, so a tick on Today stays fast.
- `useSettingsActions().update(patch)` saves the reminder columns too: log `which` `reminder` / `reminder_time`, user text
  "Couldn't save your reminders. Try again.", and tracks `reminder_changed {type, on}` after a switch is saved. Callers
  change one switch per patch.
- Icons: `Bell`, `BellOff`, `ChartColumn` (the tab), `Flame` (streak). Nobody edits `icons.ts`.
- **App:** `Tab` is `'today' | 'week' | 'progress' | 'library'`; the tab bar shows Today, Week, Progress, Library; Back from
  Progress goes to Today. `App.tsx` renders `<ProgressView active={tab === 'progress'} onPlanWeek={() => setTab('week')} />`,
  `<ReminderSync />` (after the tab bar) and calls `useReminderTaps({ setTab, setOverlay })`. `ProfileView` renders
  `<RemindersSection />` after the meal slots. `AnalyticsScreen` has `'progress'`.
- `src/hooks/useReminderTaps.ts` is built (orchestrator): a tapped reminder closes the overlay and opens Today (`slots`,
  `workout`) or Week (`plan_week`) from the notification's data `{ type, day }`, tracks `reminder_opened`, once per
  notification. It and `src/lib/notifications.ts` are the only importers of `expo-notifications`.
- Events (types and both specs): analytics `reminder_changed`, `reminder_opened {type}`, screen `progress`; logs `reminders.sync.failed` (error; `op` `channel` / `cancel` / `schedule`, `count`),
  `reminders.permission.failed` (warn; `op` `read` / `request`), `auth.signout.failed` gets `step` `reminders`,
  `settings.save.failed` gets `which` `reminder` / `reminder_time`. All context keys already exist; no migration.
- Stubs with fixed signatures: `views/ProgressView.tsx`, `hooks/data/useProgress.ts` (`useProgressRange`, exported from
  `hooks/data/index.ts`), `reminders/ReminderSync.tsx`, `profile/RemindersSection.tsx`.

## 1. Two agents in parallel, disjoint files

| Agent | Owns (creates/edits only these) |
|---|---|
| Progress | `src/components/views/ProgressView.tsx`, `src/components/progress/**`, `src/services/progress.ts`, `src/hooks/data/useProgress.ts`, `src/utils/progress.ts` |
| Reminders | `src/lib/notifications.ts`, `src/lib/clearLocalAccountData.ts`, `src/utils/reminders.ts`, `src/components/reminders/**`, `src/components/profile/RemindersSection.tsx`; plus one event: `notification_permission: { granted: boolean }` in `src/constants/analyticsEvents.ts` (section H) and its row in `docs/analytics/analytics-spec.md` ("The phone's "allow notifications" question was answered (asked when a reminder is first switched on)", `granted`), added with the call that sends it (the analytics check refuses an event nothing sends) |

Everything else is read-only (import it, don't change it): a needed change is reported. Nobody edits `CHANGELOG.md`,
`ROADMAP.md`, the specs (except that one analytics row) or `code-architecture.md`; the orchestrator does.

## 2. Progress

### Data (Progress agent)
- `src/services/progress.ts`: `listRange(from: Day, to: Day): Promise<RangeData>`. More than 100 days → throw
  `codedError('range_too_long', ...)`. Four reads in parallel, each through `readAll` (order ends with `id`):
  `plan_entries` (day in range), `slot_checks`, `eaten_entries` (as `listWeekChecks` does, by range), and
  `workout_sessions` selecting only `id, day, plan_entry_id, workout_id, status` (no sets). Casts as the existing services do.
- `useProgressRange(from, to)`: `useQuery({ queryKey: keys.progress(uid, from, to), queryFn: () => listRange(from, to),
  staleTime: STALE_MS })`; summaries from `summariseDays(data, from, to, today, foods, meals)` with `useToday()`,
  `useFoodItems().byId`, `useMeals().byId`. `isLoading` = first load only. `refetch` = the query's.
- `src/utils/progress.ts` (pure, no React; self-test it with a throwaway script as M2 did, not committed):
  ```ts
  summariseDays(data: RangeData, from: Day, to: Day, today: Day, foods: Map<string, FoodItem>, meals: Map<string, Meal>): DaySummary[]
      // one per day from..to in order. Food slot planned = it has >= 1 plan entry (enabled slots are not used: they change
      // over time). Its check's status counts in asPlanned / swapped / skipped; a check on an unplanned slot counts nothing.
      // Workout row: every plan entry with slot 'workout'; its session (sessions by plan_entry_id) done/partial ->
      // workoutsDone, skipped -> workoutsSkipped. activities: plan_entry_id null and status not skipped.
      // nutrition: per food slot eatenInSlot(planned, check, eaten) -> entryNutrition, summed (utils/nutrition.ts).
      // result: day > today 'future'; no planned items 'empty'; followed = asPlanned + swapped + workoutsDone;
      // all followed 'on_track'; today otherwise 'open'; past: some 'partly', none 'missed'.
  summariseWeek(days: DaySummary[], monday: Day, today: Day): WeekSummary
      // the seven days from monday that are in `days`; counting rule in WeekSummary's comment (today: a food slot counts
      // once checked, any status; a workout entry once it has a session). Percentages Math.round.
  streak(days: DaySummary[], today: Day): { days: number; sinceStart: boolean }
      // consecutive 'on_track' days ending yesterday, plus today when today is 'on_track'; any other result ends it
      // (an 'empty' day too). sinceStart: the run reaches the first day of `days` (show "63+").
  monthOf(day: Day): Month; addMonths(month: Month, n: number): Month
  monthGrid(month: Month): Day[]          // Monday of the week of the 1st .. Sunday of the week of the last day (28–42 days)
  formatMonth(month: Month): string       // "December 2026"
  formatWeekStart(monday: Day): string    // "8 Dec"
  ```

### Screen (`ProgressView` + `src/components/progress/`, each file under 300 lines)
Look: product-spec "Look". Black and white; **green only for "followed" status**; colours from `useTheme()`.
- `ScreenHeader` "Progress", subtitle the week range (`formatWeekRange` of this Monday). A `ScrollView` with pull to refresh
  (refetches both ranges, foods and meals) and bottom padding `useTabBarInset()`.
- **Ranges:** weeks = `addDays(thisMonday, -56)` .. `addDays(thisMonday, 6)` (9 weeks, 63 days); month = the shown month's
  `monthGrid`. Two `useProgressRange` calls. When `active` turns true, refetch both (skip one already fetching). Skeleton
  (`ui/Skeleton`) on the first load only; cached data shows at once.
- **This week card** (raised card as Today's): a large "85%" with "followed" beside it and "70% on plan" muted; a row
  `Dumbbell` "Workouts 3 of 4" (no workouts planned: "No workouts planned") and `Flame` "5-day streak" ("No streak yet" at 0,
  "63+ days" when `sinceStart`); a muted line "About 1,850 kcal · 92 g protein a day" (`+` after kcal when partial; left out
  when `kcalAvg` is null). Nothing counted yet this week (slotsPlanned and workoutsPlanned 0): "Nothing to count yet this
  week." instead of the percentage.
- **Weeks chart**: title "Last 9 weeks". Nine columns, oldest left, this week right. Each a bar in a fixed-height track
  (about 96): total height = followedPct; the lower part (onPlanPct) in `ink`, the rest (swapped) in `gray[400]`; a null
  week shows a 2 px `gray[300]` stub. Under each: the Monday's day number, and the short month name under the first column and
  wherever the month changes. Tapping a column selects it (default: this week; its label in `ink`, others muted) and shows a
  detail line above the chart: "8 – 14 Dec · 85% followed · 70% on plan · workouts 3 of 4" plus "· 1,850 kcal · 92 g a day"
  when there are values. A small key under the chart: ink square "As planned", grey square "Swapped".
- **Month calendar**: header `formatMonth` with `ChevronLeft` / `ChevronRight` (`SpringPressable delayMs={0}`; right
  disabled on the current month, left stops 12 months back). Weekday letters M T W T F S S. Day cells in a 7-column grid,
  round, about 40 px: `on_track` filled `success` with the number in white; `partly` a 2 px `success` ring; `missed` filled
  `gray[200]` (dark: `gray[800]`); `open` (today) a 2 px `ink` ring; `empty` and `future` just the number, muted (future
  lighter). Today's number bold. Days of other months in the grid: blank. Key under it: "On track", "Partly", "Missed".
  Tapping a day up to today shows one line under the key: "Mon 8 Dec · 3 of 4 followed" (`formatDayShort` and the month),
  "· 1 activity" / "· 2 activities" when any; an empty day "Mon 8 Dec · Nothing planned"; a future day: not tappable.
- **Empty state**: the 63 days have no planned item and no activity → `EmptyState` "Nothing to show yet" / "Plan your week
  and tick it off. Each day you follow shows up here." and under it a pill button "Plan this week" (`onPlanWeek`).
- Accessibility: each bar and day cell has an `accessibilityLabel` with its line of text.

## 3. Reminders (Reminders agent)

Local notifications only: the app schedules one-off notifications for **the next 7 days** (today included) from the data it
has, and re-plans whenever that data changes, so a condition ("not checked yet") is applied at scheduling time and a tick
cancels its reminder. If the app is not opened for a week, the reminders stop until it is opened again (say so in Profile's
footer line).

- `src/utils/reminders.ts` (pure, self-tested):
  ```ts
  type ReminderInput = {
      settings: UserSettings; today: Day;
      plan: PlanEntry[];               // this week and next week
      checks: SlotCheck[];             // this week
      sessions: WorkoutSession[];      // this week
      workouts: Map<string, Workout>;  // all, removed included
  };
  planReminders(input: ReminderInput, now: Date): PlannedReminder[]   // sorted by `at`; only those at least 1 min after now
  reminderSignature(list: PlannedReminder[]): string                  // ids and times; equal lists -> equal strings
  ```
  - `slots` (when `remind_slots`): each day of the window × each enabled food slot, at the slot's time + 90 min (built from
    local date parts; past midnight rolls into the next day). Skipped when that day's slot has a check. id
    `slot:<day>:<slot>`, title "How did lunch go?" (lower-case slot name), body "Tap to tick it off.". Enabled slots with no
    plan still remind (it may be logged).
  - `workout` (when `remind_workout`): each day of the window whose workout row has entries, at `workout_reminder_time`.
    Names: workout entries by the workout's name (a removed workout is left out), notes by their text; none left → no
    reminder. Today: skipped when every entry already has a session. id `workout:<day>`, title "Today: Push day" (two
    names "Push day and Run"; more: "Push day, Run +1"), body "Tap to start when you're ready.".
  - `plan_week` (when `remind_plan_week`): this week's Sunday at 19:00, if next week has fewer than half its slots planned:
    planned = distinct (day, slot) of next week's plan with slot an enabled food slot; total = enabled slots × 7; remind when
    planned × 2 < total. id `plan_week:<sunday>`, title "Plan next week", body "3 of 14 meals planned so far.".
- `src/lib/notifications.ts` (wraps `expo-notifications`; nothing else imports it):
  ```ts
  setupNotifications(): void                         // once at module load of ReminderSync: setNotificationHandler (show
                                                     // banner and list, no sound in the foreground, no badge)
  ensureReminderChannel(): Promise<void>             // Android channel 'reminders', name "Reminders", importance HIGH
  notificationPermission(): Promise<'granted' | 'denied' | 'undetermined'>
  askNotificationPermission(): Promise<boolean>      // ensureReminderChannel first (Android 13 needs a channel before asking);
                                                     // tracks notification_permission {granted} when the dialog was shown
  replaceReminders(list: PlannedReminder[]): Promise<void>  // cancel every scheduled notification of the app, then schedule
                                                     // the list: DATE trigger at `at`, channelId 'reminders', data {type, day}
                                                     // (useReminderTaps reads that data: keep the shape)
  cancelReminders(): Promise<void>
  ```
  Failures inside: `reminders.permission.failed` (warn) for permission calls, then treat as not granted; the scheduling
  ones throw to the caller.
- `src/components/reminders/ReminderSync.tsx` + `useReminderSync.ts`: renders nothing. Reads `useSettings()`,
  `useWeekPlan(thisMonday)`, `useWeekPlan(nextMonday)`, `useWeekChecks(thisMonday)`, `useWeekSessions(thisMonday)`,
  `useWorkouts()`, `useToday()`. About 1 s after the inputs settle (and when the app comes to the foreground, `AppState`), it
  plans: no switch on → `cancelReminders()` once; else permission not granted → nothing (Profile shows why); else
  `planReminders` and, when the signature differs from the last one scheduled in this run of the app, `replaceReminders`.
  Waits until settings and the plan/check/session queries have data (never plans from empty loading data). Failures:
  `log.error('reminders.sync.failed', ..., { op, count, error })`, no user message, try again on the next change. Data reads
  only: no `runBusy`.
- `src/lib/clearLocalAccountData.ts`: on sign-out also `cancelReminders()` (best effort; failure:
  `log.warn('auth.signout.failed', ..., { step: 'reminders', error })`).
- **Profile → `RemindersSection`** (`SettingsSectionLabel` "Reminders", `SettingsGroup`, rows as `MealSlotsSection`, switches
  `InkSwitch`, `Bell` / `BellOff` icons):
  - "Meal check-ins" / "90 minutes after a meal's time, if it isn't ticked" (switch `remind_slots`).
  - "Plan next week" / "Sunday at 7 pm, if next week is less than half planned" (switch `remind_plan_week`).
  - "Workout days" / "On days with a workout planned" (switch `remind_workout`), and when on a row "Reminder time" with the
    time ("7:00 am") that opens `DateTimePickerAndroid` as the slot times do (saves `workout_reminder_time` 'HH:MM').
  - Switching one **on**: permission granted → save; undetermined → ask, granted → save, refused → don't save; denied (or
    refused): an `Alert` "Notifications are off" / "Allow notifications for Life on Track in the phone's settings to get
    reminders." with "Not now" and "Open settings" (`Linking.openSettings()`). Switching **off** always saves.
  - When any switch is on and the permission is not granted: a row `BellOff` "Notifications are blocked on this phone" /
    "Tap to open settings" at the top of the group (`Linking.openSettings()`). Re-read the permission when the app returns to
    the foreground.
  - Footer line (small, muted): "Reminders are set for the next 7 days each time you open the app."
  - Each save through `useSettingsActions().update` (one key per patch; it does `runBusy`, `requireOnline`, the log and
    `reminder_changed`).

## 4. Checks every agent passes
`npx tsc --noEmit` (errors only in files the other agent owns and is still building are allowed, listed in the report);
`./scripts/check-logging.sh`, `./scripts/check-analytics.sh`, `./scripts/check-icons.sh` (with a temporary
`GIT_INDEX_FILE` if files are untracked); the pure utils' self-test; no file over 300 lines; React Compiler rules;
`SpringPressable` with `delayMs={0}` for actions; `BottomSheet` for any sheet; colours from `useTheme()` / `gray-*` classes;
no hard-coded hex; text sizes from Tailwind's scale. No new packages, no commits, no builds, no database changes, no
notification shown or scheduled on a device.
