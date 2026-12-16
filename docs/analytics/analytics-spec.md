# Analytics spec

**Last updated:** 2026-12-15

**Status:** wired, **off**. No `EXPO_PUBLIC_POSTHOG_KEY` is set, so `src/lib/analytics.ts` never creates a client and `track()` does nothing. Events stay typed and catalogued so that turning it on is one value.

- **Turn on:** create a PostHog project (EU cloud, `https://eu.i.posthog.com` is hard-coded in `analytics.ts`), put its public write-only key (`phc_...`) in `.env` as `EXPO_PUBLIC_POSTHOG_KEY`, and make a new release build (the key is baked in at build time). Development builds send nothing unless `EXPO_PUBLIC_ANALYTICS_IN_DEV=1`.
- **Behaviour once on:** the client starts after the first screen is drawn; calls before that wait in a queue of 50. Events go out in batches (20 events or 30 s, and when the app goes to the background). At most 300 events per session, then `analytics_capped`. Autocapture, session replay, surveys and feature flags are off; geoip is discarded; person profiles only for identified users. The SDK's own app lifecycle events (`captureAppLifecycleEvents`) are on and are not in the catalogue below.
- **Identity:** `identify(user id)` after sign-in (the Supabase UUID only, never an email or name); `reset()` on sign-out and when a different account signs in. Person properties: `appearance` (`light` or `dark`), `signed_up_at` and `country` (the phone's region code, set once).
- **"Share usage data" switch:** the code exists (`setAnalyticsEnabled`, device setting `analytics_off`, kept on sign-out) but no screen offers it yet. Add the switch to Profile before turning analytics on for anyone else.
- Failures go to `app_logs`, not here (`docs/logging/logging-spec.md`).

**Screens** (one `$screen` event per change of what the user is looking at, from `App.tsx`; the login screen sends its own): `login`, `today`, `week`, `progress`, `library`, `profile`.

## Event catalogue

| Event | When | Properties |
|---|---|---|
| `app_ready` | Once per cold start, when the first real screen is drawn | `ms` (since JS start), `signed_in` |
| `analytics_capped` | The 300th event of a session (everything after it is dropped) | `count` |
| `signin_started` | The Google button was tapped | none |
| `signin_completed` | Supabase accepted the Google token | `new_user` (account created less than 2 minutes ago) |
| `signin_failed` | Sign-in did not finish | `reason` (`cancelled` or `error`) |
| `signed_out` | Sign-out finished | none |
| `usage_data_changed` | "Share usage data" switched (no switch in the app yet) | `on` |
| `offline_blocked` | A save was refused because the phone is offline | `action` (the fixed phrase passed to `requireOnline`) |
| `slots_changed` | Profile: the enabled meal slots were saved (a time change alone is not sent) | `enabled` (how many slots are on) |
| `food_item_saved` | A food item was created or edited | `op` (`create` or `edit`), `has_nutrition` (kcal or protein set), `from` (`library` or `picker`) |
| `food_item_removed` | A food item was removed (soft delete) | none |
| `meal_saved` | A meal was created or edited | `op` (`create` or `edit`), `items` (food items in it), `from` (`library` or `picker`) |
| `meal_removed` | A meal was removed (soft delete) | none |
| `favourite_changed` | The star of a food item, meal, exercise or workout was switched | `type` (`food`, `meal`, `exercise` or `workout`), `on` |
| `plan_entry_added` | An entry was added to a day's slot in the plan | `kind` (`meal`, `food` or `note`), `slot` (`breakfast`, `lunch`, `snacks` or `dinner`) |
| `plan_entry_removed` | A planned entry was removed | `slot` (`breakfast`, `lunch`, `snacks` or `dinner`) |
| `day_copied` | A day was copied onto other days | `days` (target days), `mode` (`fill` or `replace`) |
| `week_copied` | A week was copied onto another week | `mode` (`fill` or `replace`), `entries` (entries written) |
| `days_cleared` | A day or a week was cleared of plan entries | `days` (days in the range), `entries` (entries removed) |
| `template_saved` | The week was saved as a template | `entries` (entries in the template) |
| `template_applied` | A template was applied to a week | `mode` (`fill` or `replace`), `entries` (entries written) |
| `template_deleted` | A template was deleted | none |
| `slot_checked` | A food slot was checked, changed or cleared on Today (or a past day) | `slot` (`breakfast`, `lunch`, `snacks` or `dinner`), `status` (`as_planned`, `swapped`, `skipped` or `cleared`), `when` (`today` or `past`) |
| `extra_added` | Something eaten that was not planned was logged | `kind` (`meal`, `food` or `note`), `slot` (`breakfast`, `lunch`, `snacks` or `dinner`) |
| `exercise_saved` | An exercise was created or edited | `op` (`create` or `edit`), `measure` (`reps`, `reps_weight`, `time` or `distance`), `from` (`library` or `picker`), `catalogue` (it is linked to a catalogue demo) |
| `exercise_removed` | An exercise was removed (soft delete) | none |
| `workout_saved` | A workout was created or edited | `op` (`create` or `edit`), `exercises` (exercises in it), `from` (`library` or `picker`) |
| `workout_removed` | A workout was removed (soft delete) | none |
| `workout_planned` | A workout or a note was added to the workout row of a day | `kind` (`workout` or `note`) |
| `workout_unplanned` | An entry of the workout row was removed from the plan | none |
| `workout_checked` | A planned workout was checked off (done, partly or skipped) | `status` (`done`, `partial` or `skipped`), `how` (`one_tap`, `sheet` or `session`), `sets` (sets saved) |
| `workout_cleared` | The check-off of a planned workout was cleared | none |
| `activity_logged` | Something done without a plan was logged on Today | `kind` (`workout` or `exercise`), `has_duration` (a duration was entered) |
| `activity_removed` | A logged activity was removed | none |
| `demo_opened` | A catalogue demo (drawings and steps) was opened | `where` (`editor` or `session`) |
| `weight_logged` | A body weight was saved or removed | `op` (`add`, `edit` or `remove`) |
| `water_logged` | The day's water count was saved (after the taps settle) | `glasses` (the count), `goal_met` (it reached the daily goal) |
| `steps_logged` | The day's step count was saved (M5.1) | `goal_met` (it reached the daily goal), `how` (`typed` a total or `added` with a quick-add button) |
| `kcal_target_set` | The daily calorie target was saved or cleared in Profile → Calories (M5.1) | `source` (`typed` or `helper`, the "Work it out" sheet), `cleared` (the target was removed) |
| `reminder_changed` | Profile: a reminder switch was saved | `type` (`slots`, `plan_week` or `workout`), `on` |
| `notification_permission` | The phone's "allow notifications" question was answered (asked when a reminder is first switched on) | `granted` |
| `reminder_opened` | A reminder was tapped and opened the app | `type` (`slots`, `plan_week` or `workout`) |

## Never tracked

Names, emails, anything typed (food, meal, exercise or workout names, notes, search text), tokens, error messages (those are `app_logs`), the user's plans or what they ate or did.

## Rules for adding an event

1. **Is analytics the right place?** If a SQL query on the app's tables or `app_logs` answers it exactly, do not send it. An event is for a step in a funnel, a "how" the database cannot see, or a screen.
2. **Types first:** add the event to `src/constants/analyticsEvents.ts` with its properties. Names are `object_action`, snake case, past tense. A property is a count, a duration, a bucket, a boolean or a **union of fixed values**. Avoid `string`; one that must be a string is added to `REVIEWED` in `scripts/check-analytics.sh` after checking every call site passes only the app's own fixed values.
3. **Never** send a name, anything typed, search text, an email, a token or an error message. The outcome is a word (`reason: 'error'`), the cause is in the log.
4. **Call from handlers and effects only**, never while rendering, in a list row, a scroll handler or a worklet. Never `await` it. Use a literal event name.
5. **Cover the failure and the cancel**, not only the success: a funnel with no `failed` or `cancelled` outcome hides where people stop.
6. **Document in the same change:** one row in the catalogue above (when, properties and their values) and a line in `CHANGELOG.md` if the user notices the flow. A renamed or dropped event breaks its charts: say so in the change.
7. **Run `./scripts/check-analytics.sh`** (the pre-commit hook does). It checks that the types, this catalogue and the code agree, that every event is sent somewhere, and that no free string or personal-sounding property name slips in. It parses three things in this file: the `**Screens**` line, the `## Event catalogue` table (one row per event, backticked name in the first cell) and the `## Never tracked` heading. Keep that format.
8. **Check it is real** once analytics is on: run the flow on the phone and look for the event in PostHog.
