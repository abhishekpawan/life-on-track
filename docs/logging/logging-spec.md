# Logging spec: what we log and why

**Last updated:** 2026-12-16

**Status:** built and live (migrations 001 and 005, applied to the "Life on Track" project). The app writes to `app_logs` through `log_event`; the nightly clean-up job runs. There are no edge functions, no alerts and no archive: this is the app's own failure log only. Product analytics is separate (`docs/analytics/analytics-spec.md`).

## Goal

When something goes wrong, a person or an AI assistant can open the logs and answer, without asking the user to reproduce it: **who** was affected (user id, app version, platform), **what** failed and **why** (operation, error code, cleaned error text), **when** and how often (first and last time, count), and **what led up to it** (the rows just before, for that user).

## Principles

1. **Log failures; stay silent when things work.** A healthy session writes almost nothing. If a log would fire for every healthy user, it is the wrong log.
2. **Every `catch` that swallows an error logs it**, except the deliberate exceptions below.
3. **The row must say the cause:** a code (status, Postgres or SDK code, error class) and the cleaned start of the real message. A bare `Error`, `unknown` or an empty code is a bug in the log.
4. **No personal data.** User id only (a random UUID). See "Never log".
5. **Logging never breaks the app.** `log.*` never throws, is never awaited and drops its own failures.
6. **Bounded:** per-user cap, duplicate merging, age-based clean-up.

## Record shape

One row in `public.app_logs`. No client can read or write the table; the app writes through `log_event()` (migration 001), which accepts only a signed-in user.

| Field | Notes |
|---|---|
| `level` | `error`, `warn`, `info`. |
| `source` | `app` (from the phone) or `db` (nightly job). A check constraint lists them. |
| `event` | Stable name `area.action.outcome`, lower case, 60 characters at most. What we filter and count by. |
| `message` | Fixed sentence, 200 characters at most. Never variable data (it is also half of the merge key). Crash rows are the exception: their message is the cleaned error text. |
| `user_id` | From `auth.uid()`. No foreign key, so a log survives account deletion. |
| `request_id` | Reserved: the app has no server function yet, so it is always null (`src/lib/requestId.ts`). |
| `app_version`, `platform` | `0.1.0 (1)`, `android 15`. |
| `context` | Allow-listed keys only, strings cut at 300 characters, the object at most 1 KB. |
| `count`, `first_ts`, `last_ts` | Merged repeats. There is no separate `ts` column. |

**Allowed context keys** (the same list in `src/lib/log.ts` `CONTEXT_KEYS` and in `log_event`; a new key goes into both in one change, with a migration; `./scripts/check-logging.sh` compares them): `op, code, status, ms, count, step, screen, stack, which, reason, type, kind, slot, mode`.
`code` is the short machine cause. `reason` is the cleaned error message (`scrubText`, `src/lib/errorText.ts`: emails, tokens, URL queries and quoted values removed, 200 characters at most). `stack` is the first 6 lines, 300 characters (Hermes bytecode offsets, no source maps). `screen` is added to every `error` row from the current route (`setLogScreen`).

**Levels**
- `error`: the user's goal failed or data may be wrong (a crash, a failed save).
- `warn`: failed but the app recovered or the effect is small (a failed load, a sign-in that did not finish).
- `info`: a business or job event worth a trail even when it succeeds. Only the nightly clean-up uses it so far.

**Rows that could not be sent** (not signed in yet, or no connection) wait in memory (newest 25) and go out when a session appears or the next write succeeds. They are stored under the account that signs in next. Lost if the app is killed first.

## What we log

### App (phone), `source = app`

| Area | Event | Level | Where and context |
|---|---|---|---|
| Crash | `app.crash` | error | Global handler (`code` `fatal` or `non_fatal`, `stack`; fatal ones are flushed before exit by `logBeforeExit`) and the error boundary (`code` `render`). `src/lib/crashHandlers.ts`, `AppErrorBoundary.tsx` |
| Crash | `app.unhandled_rejection` | error | An unhandled promise rejection (`stack`) |
| Auth | `auth.session.failed` | warn | Start-up session check (`step` `check`, `get`, `cache`). `useAuth.tsx` |
| Auth | `auth.signin.failed` | warn | Supabase rejected the Google token, or Google sign-in threw; also `step` `google_reset` (clearing the previous Google account failed). `authFlows.ts`, `googleAuth.ts` |
| Auth | `auth.signout.failed` | warn | `step` `signout`, `google`, `google_fallback`, `storage`, `cache`, `reminders` (the scheduled reminders could not be cancelled). `authFlows.ts`, `googleAuth.ts`, `clearLocalAccountData.ts` |
| Data | `data.load.failed` | warn | Any react-query load, after its one retry (`op` = the first part of the query key). One `QueryCache.onError` in `queryClient.ts` |
| Settings | `settings.save.failed` | warn | `which` `analytics` (the usage data switch could not be saved) |
| Settings | `settings.save.failed` | error | `which` `slots` (the enabled meal slots), `slot_time` (a slot's time), `reminder` (a reminder switch), `reminder_time` (the workout reminder time) or `body` (the weight, water and steps switches, the water goal, the glass size, the step goal, the calorie target and its helper inputs) could not be saved. `useSettingsActions` (the same event is a `warn` for `which` `analytics`) |
| Library | `food.save.failed` | error | `op` `create`, `edit` or `favourite`. `useFoodActions` |
| Library | `food.remove.failed` | error | Removing a food item failed. `useFoodActions` |
| Library | `meal.save.failed` | error | `op` `create`, `edit` or `favourite`. `useMealActions` |
| Library | `meal.remove.failed` | error | Removing a meal failed. `useMealActions` |
| Library | `exercise.save.failed` | error | `op` `create`, `edit` or `favourite`. `useExerciseActions` |
| Library | `exercise.remove.failed` | error | Removing an exercise failed. `useExerciseActions` |
| Library | `workout.save.failed` | error | `op` `create`, `edit` or `favourite`. `useWorkoutActions` |
| Library | `workout.remove.failed` | error | Removing a workout failed. `useWorkoutActions` |
| Plan | `plan.save.failed` | error | `op` `add`, `servings`, `remove`, `copy_day`, `copy_week`, `clear`, `template_save`, `template_apply`, `template_delete`; `slot` `workout` when adding to the workout row. `usePlanActions` |
| Checks | `check.save.failed` | error | `op` `set`, `clear`, `extra_add`, `extra_remove`. `useCheckActions` |
| Sessions | `session.save.failed` | error | Checking off or logging a workout failed; `op` = how it was saved: `one_tap`, `sheet`, `session`, `activity`. `useSessionActions` |
| Sessions | `session.remove.failed` | error | Clearing a check-off or removing an activity failed; `op` `check` or `activity`. `useSessionActions` |
| Sessions | `session.draft.failed` | warn | The in-progress workout draft on the phone could not be read, written or cleared (`op` `read`, `write`, `clear`); the session carries on without it. Session screen (`src/components/session/`) |
| Reminders | `reminders.sync.failed` | error | The phone's reminders could not be brought in step with the data, so some may be missing or stale: `op` `channel` (creating the Android channel), `cancel`, `schedule`; `count` = reminders it tried to schedule. `src/components/reminders/` |
| Reminders | `reminders.permission.failed` | warn | Reading or asking for the notification permission threw (`op` `read`, `request`); the reminders stay as they were. `src/lib/notifications.ts` |
| Body | `body.save.failed` | error | A body weight, the day's water count or the day's steps could not be saved or removed: `op` `weight`, `weight_remove`, `water`, `steps`. `useBodyActions` |
| Other | `analytics.start.failed` | warn | the caught error (PostHog could not start; nothing is logged when there is no key, which is the normal state) |

### Database, `source = db`

| Event | Level | Notes |
|---|---|---|
| `logs.cleanup.done` | info | The nightly clean-up ran (`count` removed, `kept` rows). Its absence for more than a day means the job stopped. |
| `log.rate_limited` | warn | Written by `log_event` (source `app`) when one account passes its hourly cap. |

**Deliberately not logged:** a name that already exists (Postgres `23505`: the user is told "You already have one called that"), cancelling the Google account picker (not a failure; it is an analytics event), a second tap while sign-in is open, haptics, the saved-login read (`savedLogin.ts`), the offline notice (`requireOnline`; analytics `offline_blocked`).

## Never log

- Email, name, Google profile data.
- Access or refresh tokens, API keys, the service role key.
- Food, meal, exercise or workout names, notes, or anything the user typed.
- Free-form `context`: only allow-listed keys go through, and the database drops the rest.

An error message is user-influenced text, so it only reaches a row through `scrubText`; `log.*` applies it itself when given `{ error }`.

## Volume and retention

- **Per-user cap:** 30 rows an hour from one account (`log_per_user_per_hour`); beyond it one merged `log.rate_limited` row.
- **Merge:** same user + same `event` + same `message` within 10 minutes (`log_merge_minutes`) becomes one row with a higher `count`; the row's `context` is replaced by the newest. Unlike FridgeOwl's later version it does not also compare `op`, `code` or `step`, so two different loads that fail within 10 minutes show as one row (the latest `op`).
- **Clean-up:** the `cleanup-app-logs` job (pg_cron, 03:15 UTC daily; migration 001 defines it, migration 005 enables `pg_cron` and schedules it) deletes `info` rows older than 3 days, `warn` older than 14, `error` older than 30 (`log_keep_days_*` in `app_config`). Above 100,000 rows (`log_max_rows`) it also removes the oldest `info`, then `warn` rows.
- **Size:** about 0.4 KB a row; a healthy user writes none.

## Reading the logs

Run SQL with `npx supabase db query --linked "<sql>"` (Supabase CLI, linked to the project) or the Supabase MCP `execute_sql`. Useful queries:

- Errors and warnings in the last 24 hours grouped by `event`, `context->>'code'`, `context->>'reason'`, `app_version`, with `sum(count)`.
- Everything for one `user_id` in the last hour, ordered by `last_ts`.
- "Did the clean-up run?": the latest `logs.cleanup.done` row.
- A new `event` that did not exist last week, or a count that doubled after a release.

## Rules for adding a log

1. Stable `event` name (`area.action.outcome`). Never put ids or text in the name, and never variable text in `message`.
2. Level by the definitions above. Unsure between `warn` and `error`: did the user's goal fail? Then `error`.
3. **The row must name the cause:** pass the caught error (`{ error }`) so the helper records the `code` and the cleaned `reason`. Throw `codedError(code, message)` (`src/lib/appError.ts`) where you would otherwise throw a plain `Error`; a timeout is `timeout`, a dropped connection is `network`.
4. Variable data goes in allow-listed `context` keys. A new key is added to `CONTEXT_KEYS` in `src/lib/log.ts` and to `log_event` (a migration) in the same change.
5. A new feature that calls a service logs its failure path in the same change (the same rule as `runBusy`).
6. Add the event to "What we log" above in the same change.
7. Use `log.warn` / `log.error` from `src/lib/log.ts`, never a bare `console.warn` or `console.error`.

`./scripts/check-logging.sh` (pre-commit hook) enforces: no bare `console.warn/error`, no old `code: errorCode(...)` call style, event name and message shape, and equal context key lists in the app and the database. What no script can check, and a reviewer must: that a new `catch` logs at all, and that the level is right.
