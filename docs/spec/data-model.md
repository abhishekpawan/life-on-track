# Data model

**Last updated:** 2026-12-16. Source of truth: `supabase/migrations/001`–`006`. Generated types: `src/types/database.ts`
(regenerate after every migration). Supabase project: "Life on Track", ref `exuaaicsclftithfjubz`, `ap-southeast-1`.

## Rules

- Every table has `user_id` (default `auth.uid()`) and an RLS policy `user_id = auth.uid()`. A row may only point at the
  user's own rows (checked in the policies). `anon` has no privileges; GraphQL is off.
- Library rows (`food_items`, `meals`, `exercises`, `workouts`) are **soft-deleted**: set `deleted_at`. Clients have no
  DELETE on them. Names are unique per user among live rows (case-insensitive): Postgres error `23505` → "You already have
  one called that".
- A **day** is the user's local date (`YYYY-MM-DD`, computed in the app). Weeks start on **Monday**.
- Every text and number has a check constraint; `src/constants/limits.ts` mirrors them (`maxLength`, steppers).

## Tables

| Table | What | Written by |
|---|---|---|
| `user_settings` | One row per user: `slots_enabled` (default lunch, dinner), slot times, reminder switches; `track_weight`, `track_water` (default on), `water_goal` (glasses, default 8), `glass_ml` (default 250); M5.1: `track_steps` (default on), `step_goal` (500–100,000, default 8,000), `kcal_target` (800–6,000, null = not set) and the calorie helper's inputs, all optional: `height_cm` (100–250, one decimal), `birth_date`, `sex` (`female` `male`), `activity_level` (`sedentary` `light` `moderate` `active` `very_active`), `goal_weight_kg` (20–400), `weekly_loss_kg` (0.10–1.00) | upsert |
| `food_items` | name, serving, kcal, protein_g, notes, is_favourite | insert / update |
| `meals` + `meal_items` | name, suggested `slots`, notes, is_favourite; items = food item + servings, in order (≤ 30) | `save_meal` |
| `plan_entries` | day, slot (`breakfast` `lunch` `snacks` `dinner` `workout`), position, kind (`meal` `food` `note` `workout`) + its reference; `servings` only for `food` | insert / update / delete, copy functions |
| `slot_checks` | day + food slot → `as_planned` / `swapped` / `skipped` | `set_slot_check` |
| `eaten_entries` | day, food slot, reason `swap` (what replaced the plan) or `extra` (unplanned), kind + reference | `set_slot_check` (swaps); insert / delete (extras) |
| `exercises` | name, kind, measure (`reps` `reps_weight` `time` `distance`), notes, catalogue_id (M4: the bundled catalogue entry it shows as its demo, e.g. `ek-0042`; not a foreign key, the catalogue lives in the app) | insert / update |
| `workouts` + `workout_exercises` | name, notes; exercises in order with targets (sets, reps, kg, seconds, metres, rest) | `save_workout` |
| `workout_sessions` + `session_sets` | a planned workout checked off (one per plan entry) or an ad-hoc activity; status `done` / `partial` / `skipped`; sets | `save_session` |
| `week_templates` + `template_entries` | a saved week (weekday 1–7 + slot + entry) | `save_week_as_template`, delete |
| `body_weights` | one weight a day (`kg`, 20–400, one decimal); key (user_id, day) | upsert / delete |
| `water_days` | glasses drunk on a day (0–40); key (user_id, day) | upsert |
| `step_days` | steps typed for a day (0–100,000); key (user_id, day) (M5.1, migration 008) | upsert |
| `app_logs` | failure log (no client access; `log_event` writes) | `log_event` |

**Eaten in a food slot** = its plan entries if checked `as_planned`; its `swap` entries if `swapped`; nothing if `skipped`;
plus all `extra` entries of the slot. An unchecked slot counts as not tracked (Progress, M3).

## Functions (all `security invoker`, RLS applies)

| Function | Does |
|---|---|
| `save_meal(p_id, p_name, p_slots, p_notes, p_is_favourite, p_items)` → uuid | create (`p_id` null) or update a meal and replace its items `[{food_item_id, servings}]` |
| `set_slot_check(p_day, p_slot, p_status, p_swap)` | set / change / clear (`p_status` null) a slot's check; replaces its swap entries; `swapped` needs 1–10 entries `[{kind, meal_id, food_item_id, servings, note}]` |
| `save_workout(p_id, p_name, p_notes, p_is_favourite, p_items)` → uuid | create or update a workout and replace its exercises |
| `save_session(p_id, p_day, p_plan_entry_id, p_workout_id, p_status, p_duration_min, p_note, p_sets)` → uuid | create or update a session (a planned workout has at most one) and replace its sets |
| `copy_day(p_from, p_to[], p_mode)` → count | copy a day to 1–14 days; mode `fill` (only empty slots) or `replace` (clear target days first) |
| `copy_week(p_from_monday, p_to_monday, p_mode)` → count | the same for 7 days |
| `clear_days(p_from, p_to)` → count | remove plan entries in a range (≤ 31 days); check-offs and sessions stay |
| `save_week_as_template(p_monday, p_name)` → uuid | save a week as a template (same name overwrites) |
| `apply_template(p_template_id, p_monday, p_mode)` → count | fill or replace a week from a template |

Copies and templates skip entries whose meal, food item or workout was removed.

Verified 2026-12-14 on a local Postgres 17 with a stand-in `auth` schema: shapes and slot/kind checks, unique names, swap
replace and clear, one session per planned workout, copy fill / fill again / replace with a removed item, copy day,
template save and apply, clear; a second user sees and references nothing; `anon` is refused tables and functions;
DELETE on `food_items` is refused.
