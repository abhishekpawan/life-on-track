# M2 (exercise): build contract

**Last updated:** 2026-12-14. Fixed by the orchestrator before the build; agents build against it and report any change they
need instead of making it. Scope: `product-spec.md` ("Exercise"). Database: `data-model.md` and migration 003 (live, nothing
to migrate). Types: `src/types/domain.ts` ("M2: exercise"). The M1 contract (`m1-contract.md`) and every rule in `CLAUDE.md`
still apply; this file only adds to them.

## 0. Already in place (the contract commit)

- `src/types/domain.ts`: `Exercise`, `ExerciseInput`, `ExerciseKind` + labels, `Measure` + labels, `WorkoutTarget`,
  `WorkoutItem`, `Workout`, `WorkoutInput`, `SessionStatus`, `SessionSet`, `WorkoutSession`, `SessionInput`, `SessionHow`,
  `LastNumbers`, `PlanChoice`, `WorkoutPlanChoice`, `ActivityChoice`.
- `src/components/ui/icons.ts`: the M2 set (Activity, ArrowDown, ArrowUp, CircleDashed, Dumbbell, Flag, Footprints, History,
  Play, Timer) next to the M1 set. Nobody edits this file in M2; a missing icon: use the closest and report it.
- `EditorFrame` takes `saveLabel?: string` (default "Save").
- Stubs with the **fixed props** of the four shared components (section 2): `library/ExerciseEditor.tsx`,
  `library/WorkoutEditor.tsx`, `picker/WorkoutPicker.tsx`, `session/SessionScreen.tsx`. Their owners replace the body and
  keep the exported names and props.

## 1. Stage A: data layer (one agent, first)

### Services: `src/services/*.ts` (plain async functions, Supabase client, throw `codedError` / the Postgres error; no UI)
| File | Functions |
|---|---|
| `exercises.ts` | `listExercises(): Promise<Exercise[]>` (all, removed included, by name, through `readAll`), `createExercise(input: ExerciseInput): Promise<Exercise>`, `updateExercise(id, input): Promise<Exercise>`, `setExerciseFavourite(id, on)`, `removeExercise(id)` (sets `deleted_at`) |
| `workouts.ts` | `listWorkouts(): Promise<Workout[]>` (all, removed included, with `workout_exercises` mapped to `items` sorted by position; numeric columns as numbers), `saveWorkout(id: string \| null, input: WorkoutInput): Promise<string>` (RPC `save_workout`; trims name, empty notes → null), `setWorkoutFavourite(id, on)`, `removeWorkout(id)` |
| `sessions.ts` | `listWeekSessions(monday: Day): Promise<WorkoutSession[]>` (7 days, with `session_sets` mapped to `sets` sorted by exercise then set_no), `saveSession(id: string \| null, input: SessionInput): Promise<string>` (RPC `save_session`; empty note → null), `removeSession(id)` (DELETE; sets go by cascade), `lastNumbers(exerciseIds: string[], before: Day): Promise<LastNumbers[]>` (see below) |
| `plan.ts` (change) | `addPlanEntry(day, slot: PlanSlot, choice: PlanChoice)`: through a new `planChoiceFields(choice: PlanChoice)` in `choice.ts` that also sets `workout_id` (`choiceFields` stays as it is for eaten entries, which have no workout) |

`lastNumbers`: two reads, no join ordering tricks. (1) `workout_sessions` with `day < before` and `status in (done, partial)`,
ordered `day desc, updated_at desc`, limit 200 → ids and days. (2) `session_sets` where `session_id in (those)` and
`exercise_id in (exerciseIds)`. For each exercise, the sets of the first session (in that order) that has any → one
`LastNumbers`. Empty `exerciseIds` → `[]` with no request.

### Query keys (react-query, persisted: the roots are already in `PERSISTED_QUERY_ROOTS`)
`['exercises', uid]`, `['workouts', uid]`, `['sessions', uid, monday]`, `['sessions', uid, 'last', before, ids]` (ids sorted
and joined by `,`). Add `'exercises' | 'workouts' | 'sessions'` to `QueryRoot`. `staleTime` 60 s. No `PERSIST_SHAPE_VERSION`
bump (new roots only).

### Hooks: `src/hooks/data/*.ts` (exported from `index.ts`)
```ts
useExercises(): { all: Exercise[]; live: Exercise[]; byId: Map<string, Exercise>; isLoading: boolean }
useWorkouts():  { all: Workout[]; live: Workout[]; byId: Map<string, Workout>; isLoading: boolean }
useWeekSessions(monday: Day): {
    sessions: WorkoutSession[];
    /** The check-off of a planned workout-row entry. */
    sessionOf(planEntryId: string): WorkoutSession | undefined;
    /** Activities done without a plan on that day: plan_entry_id null and status not 'skipped', oldest first. */
    activitiesOn(day: Day): WorkoutSession[];
    isLoading: boolean;
}
useLastNumbers(exerciseIds: string[], before: Day): { lastOf(exerciseId: string): LastNumbers | undefined; isLoading: boolean }
```
Actions (the M1 `useAction` flow: `requireOnline` → `runBusy` → invalidate and await → analytics; failure: `log.error`,
`showError`, return `null`/`false`; `23505` → "You already have one called that." without a log):
```ts
useExerciseActions(): { save(id: string | null, input: ExerciseInput, from: 'library' | 'picker'): Promise<Exercise | null>;
                        setFavourite(id, on): Promise<boolean>; remove(id): Promise<boolean> }        // roots: exercises
useWorkoutActions():  { save(id: string | null, input: WorkoutInput, from: 'library' | 'picker'): Promise<string | null>;
                        setFavourite(id, on): Promise<boolean>; remove(id): Promise<boolean> }        // roots: workouts
useSessionActions():  { save(id: string | null, input: SessionInput, how: SessionHow): Promise<string | null>;
                        remove(id: string, what: 'check' | 'activity'): Promise<boolean> }            // roots: sessions
```
`usePlanActions` changes: `add(day, slot, choice: PlanChoice)`; tracking by slot (food slot → `plan_entry_added` as now;
`workout` → `workout_planned`); `remove` of a workout-row entry → `workout_unplanned`. `remove`, `copyDay`, `copyWeek`,
`clearDays` and `applyTemplate` invalidate `['plan', 'sessions']`: deleting a plan entry sets its session's
`plan_entry_id` to null, so a checked-off workout that leaves the plan shows as an activity (a skipped one disappears).

### Helpers
- `src/utils/exercise.ts` (pure):
  ```ts
  formatDuration(seconds: number): string   // 45 → "45 s", 90 → "1:30", 1800 → "30 min", 4500 → "1 h 15 min"
  formatDistance(metres: number): string    // 800 → "800 m", 5000 → "5 km", 5250 → "5.25 km"
  formatKg(kg: number): string              // 40 → "40 kg", 42.5 → "42.5 kg"
  parseDuration(text: string): number | null // "90" → 90, "1:30" → 90, "30:00" → 1800, "" → null, junk → null
  targetText(target: WorkoutTarget, measure: Measure): string
      // reps "3 × 10"; reps_weight "3 × 8 × 40 kg"; time "3 × 45 s" (one set: "30 min"); distance "5 km";
      // a missing part is left out ("3 sets", "10 reps"); nothing set → ""
  setText(set: SessionSet, measure: Measure): string        // "10", "8 × 40 kg", "45 s", "5 km"; nothing set → "Done"
  setsSummary(sets: SessionSet[], measure: Measure): string // all equal → "3 × 10" / "3 × 8 × 40 kg"; else "10, 9, 8" / "8 × 40, 8 × 42.5 kg"
  plannedSets(item: WorkoutTarget & { exercise_id: string }): SessionSet[]
      // target_sets (default 1) rows numbered from 1, each with the target's reps / kg / seconds / metres (or null)
  workoutPlannedSets(workout: Workout): SessionSet[]        // plannedSets of every item, in order
  ```
- `src/utils/entries.ts`: `entryTitle(entry, foods, meals, workouts?: Map<string, Workout>)` and
  `isRemoved(entry, foods, meals, workouts?)`: a workout entry shows the workout's name (removed ones keep it) and is
  removed when the workout is; without `workouts` it stays "Workout" / false. Existing callers unchanged.
- **Moves** (ROADMAP clean-up, done here so stage B starts clean): the two copies of `useKeyboardHeight`
  (`components/library/`, `components/plan/`) become `src/hooks/useKeyboardHeight.ts`; `components/library/parseNumber.ts`
  moves to `src/utils/parseNumber.ts`. Update every import; delete the old files.

### Events (stage A adds them all to `src/constants/analyticsEvents.ts`, `docs/analytics/analytics-spec.md` and
`docs/logging/logging-spec.md`; UI agents only call them)
- Log (all `error`, from the action hooks): `exercise.save.failed` (op create, edit, favourite), `exercise.remove.failed`,
  `workout.save.failed` (op create, edit, favourite), `workout.remove.failed`, `session.save.failed` (op = the `SessionHow`),
  `session.remove.failed` (op check, activity). Plan add/remove of the workout row keep `plan.save.failed` and add
  `slot: 'workout'` to the context. One `warn` for the Session agent to call: `session.draft.failed` (op read, write, clear).
  All context keys are already allowed (`op`, `slot`, `kind`, `count`, `type`); no migration.
- Analytics: `exercise_saved {op, measure: Measure, from}`, `exercise_removed`, `workout_saved {op, exercises: number, from}`,
  `workout_removed`, `favourite_changed.type` widens to `'food' | 'meal' | 'exercise' | 'workout'`,
  `workout_planned {kind: 'workout' | 'note'}`, `workout_unplanned`,
  `workout_checked {status: SessionStatus, how: 'one_tap' | 'sheet' | 'session', sets: number}` (save with those `how`),
  `workout_cleared` (remove `check`), `activity_logged {kind: 'workout' | 'exercise', has_duration: boolean}` (save with
  `activity`; kind from `workout_id`), `activity_removed` (remove `activity`). Screens unchanged.

## 2. Stage B: four UI agents in parallel (after A), disjoint files

### Shared components (fixed props: the stubs in the contract commit; the owner builds them, the others import them)
```ts
// Owner: Library. Full-screen editors on EditorFrame (cover the tab bar), own Back handling, own unsaved-changes ask.
ExerciseEditor({ visible, exerciseId, initialName, from, onSaved, onClose })   // src/components/library/ExerciseEditor.tsx
WorkoutEditor({ visible, workoutId, initialName, from, onSaved, onClose })     // src/components/library/WorkoutEditor.tsx

// Owner: Week. A BottomSheet. plan: Workouts | Note. activity: Workouts | Exercises. "+ New workout" / "+ New exercise"
// open the editors above and pick what was saved at once. Never acts or closes by itself.
WorkoutPicker({ visible, title, mode, onPick, onClose })                         // src/components/picker/WorkoutPicker.tsx

// Owner: Session. The full-screen workout session for one planned workout entry; saves through useSessionActions itself.
SessionScreen({ visible, entry, onFinished, onClose })                           // src/components/session/SessionScreen.tsx
```
Library files the Session and Today agents import **read-only** and whose current exports keep their signatures:
`EditorFrame`, `editorParts` (`EditorCard`, `FieldLabel`, `TextField`, `DangerButton`, ...), `ConfirmSheet`, `LibraryEmpty`.
From Week's area, read-only: `week/SheetParts` (`MenuRow`, `ActionButton`, `ConfirmStep`), `plan/EntryChip`, `plan/useSheetBack`.

### Ownership
| Agent | Owns (creates/edits only these) |
|---|---|
| Library | `src/components/views/LibraryView.tsx`, `src/components/library/**` |
| Week | `src/components/views/WeekView.tsx`, `src/components/week/**`, `src/components/picker/**`, `src/components/plan/**` |
| Today | `src/components/views/TodayView.tsx`, `src/components/today/**` |
| Session | `src/components/session/**` |

Nobody in stage B edits stage-A files (`services`, `hooks`, `utils`, `types`, `constants`, the specs); a needed change is
reported, not made. Nobody edits `CHANGELOG.md`, `ROADMAP.md` or the product spec: the orchestrator does.

## 3. Screens (the look: product-spec "Look"; minimal, modern, B&W, green only for done)

**Library.** Chips **Foods | Meals | Exercises | Workouts** (the chip row is built for this). Same list, search, favourites
first, star toggle, empty states and editors as M1. Rows: exercise "Strength · Reps + weight"; workout "5 exercises"
(removed exercises still count). Empty copy: exercises "No exercises yet" / "The moves you
do: push-ups, a run, yoga." / "Add your first exercise"; workouts "No workouts yet" / "Put exercises in order with sets and
reps, then plan it in one tap." / "Make your first workout". LibraryView stays under 300 lines: per-chip copy and row building
move to small files.
- **Exercise editor:** name (counter), **Type** (5 single-select chips, wrapping, like `SlotChips`), **Measured by**
  (`SegmentedControl`: Reps, Reps + kg, Time, Distance), favourite, notes (1000). Editing an exercise used in live workouts
  shows under Measured by: "Used in N workouts." Delete (soft) with a confirm; used in live workouts: "Used in N workouts.
  They keep it, marked as removed."
- **Workout editor:** name, the exercises in order, notes (500), favourite, Delete with confirm ("Plans that use it keep it,
  marked as removed."). Each exercise row: name (removed ones struck through), its target inputs by measure in one compact
  line (reps: Sets × Reps; reps_weight: Sets × Reps × kg; time: Sets × Time (`m:ss` or seconds, `parseDuration`);
  distance: km with up to 2 decimals → metres), an optional Rest (s) field for sets measures, ↑ / ↓ to move, × to remove.
  Numeric keyboards, values checked against `limits.ts` with an inline error. "+ Add exercise" → a searchable sheet of live
  exercises (already added ones shown as added and not tappable; at most `WORKOUT_EXERCISES_MAX`) with "+ New exercise"
  (opens `ExerciseEditor`, adds it on save). A new row starts with: reps 3 × 10, reps_weight 3 × 10 (kg empty), time 1 set
  (time empty), distance empty. A short line under the list: "5 exercises · about 15 sets". Pure draft logic in
  `workoutDraft.ts` / `exerciseDraft.ts` as for meals.

**Week.** Each day card gets a **Workout** row after the food slots (same hairline, label "Workout"): its entries as
`EntryChip`s (`kind 'workout'` with the `Dumbbell` icon; notes as in M1) and the dashed **+** (→ `WorkoutPicker` mode plan,
title "Workout · Tue 16"). An empty row on a past day shows "Rest" muted before the +. A planned workout with a session shows
its state on the chip: `EntryChip` gets `status?: SessionStatus` (done: a small `success` check before the title; partial: a
small `CircleDashed` in `success`; skipped: title muted). Tapping a workout chip opens `EntrySheet` with the workout's
exercises and targets (`targetText`, muted, compact), the session line when there is one ("Done · 45 min · 12 sets"), and
Remove (with a session: "It stays in your log as an activity."). The week shows a skeleton while workouts or sessions load
the first time. **WorkoutPicker:** like `FoodPicker`: search, favourites first then A–Z, fixed-height rows (workout: name +
"5 exercises"; exercise: name + "Strength · Reps"), a "+ New workout" / "+ New exercise" row with the typed text, the Note
segment (plan mode) reusing `NoteForm` ("Rest", "Football"). Double-tap guard as in `FoodPicker`.

**Today.** Below the meal slots and the nutrition line, a **Workout** section:
- One **WorkoutCard** per workout-row entry of today, in order. Header: `Dumbbell` + the workout's name (a note entry: its
  text in italic), and on the right the same round check control as the meal slots (empty; done: filled `success` ✓;
  partial: `success` ring with `CircleDashed`; skipped: grey dash). Body (workout entries): the exercises, one muted line each
  "Push-up · 3 × 12" (`targetText`), at most 4, then "and 2 more". With a session: "Done · 45 min · 12 sets" /
  "Partly · 8 of 12 sets" / "Skipped". A **Start** pill (ink, `Play`) when not checked; "Edit sets" (plain) when done or
  partial. Removed workout: name struck through, no Start.
- The check control: unchecked + a tap → **done as planned** at once (`workoutPlannedSets`, duration null, how `one_tap`;
  a note entry: done with no sets); checked, or a long press → `WorkoutCheckSheet`: **Done as planned**, **Partly…** (opens
  the session screen), **Skipped**, and **Clear** when checked (remove `check`). A note entry: Done, Skipped, Clear. The
  meal hint text appears once for the workout card too if the meal hint is not showing.
- Start / Partly… / Edit sets → `SessionScreen` with the entry; `onFinished` needs nothing more than a haptic.
- No workout planned: a quiet card "Rest day" with **Plan a workout** (`WorkoutPicker` plan → `plan.add(today, 'workout', …)`).
- **Activities** done today (`activitiesOn(today)`) as small rows under the section: "Running · 30 min" / "Push day · 45 min"
  (`Activity` icon) with a small × (remove `activity`, no confirm, as M1 extras).
- **+ Log activity** (an outlined pill like "Add something I ate", the two side by side or stacked): `WorkoutPicker`
  activity → `ActivitySheet` (a `BottomSheet`): the name, **Duration (min)** (optional, `SESSION_DURATION_MIN`); for an
  exercise one line by measure (reps: Reps; reps_weight: Reps and kg; distance: km; time: nothing, duration is it), **Note**
  (optional, `SESSION_NOTE_MAX`), **Save** → `save(null, { day: today, plan_entry_id: null, workout_id, status: 'done', ... }, 'activity')`.
  An exercise is saved as one set `{ exercise_id, set_no: 1, reps, weight_kg, seconds: time measure ? duration × 60 : null, distance_m }`
  (that set names the exercise, so it is always written); a workout with no sets.
- **DayBalance** counts workouts: done = checked slots + checked workout entries; total = enabled slots + workout entries
  today. Its line covers both ("3 of 4 on track"; the Today agent words it, no new props beyond what it needs).
- Pull to refresh adds `exercises`, `workouts`, `sessions`. TodayView stays under 300 lines: the section is its own
  component and flow hook in `today/`.

**Session screen** (`SessionScreen`, on `EditorFrame` with `saveLabel="Finish"`; files under `src/components/session/`):
- Title: the workout's name. Under the header a small line: "Started 18:05 · 12:34" (an elapsed clock in its own tiny
  component ticking each second, from a start timestamp, so nothing else re-renders). Editing a saved session: no clock.
- One `EditorCard` per exercise in the workout's order: name; "Target 3 × 10 × 40 kg · rest 90 s" (`targetText`);
  "Last time (Mon 8): 3 × 10 × 40 kg" (`useLastNumbers(ids, entry.day)`, `setsSummary`; none: "First time"). Then a row
  per set: "1", the fields by measure (reps; reps + kg; time `m:ss`; distance km), and a round tick on the right (ticking
  gives a light haptic). Rows start from the targets (`plannedSets`); a field with no target starts from last time's same
  set if any, else empty. "+ Add set" (up to `SESSION_SET_NO.max`) and a small "Remove set" on the last row when there is
  more than one.
- **Rest timer:** ticking a set of an exercise with `rest_seconds` shows a small bar above the bottom inset: "Rest 1:30",
  counting down (tap to dismiss, a haptic at zero, gone at zero). Timestamp based; no notification.
- **Finish** → `FinishSheet` (a `BottomSheet`): the outcome from the ticks ("Done · all 12 sets" when every set of every
  exercise is ticked, "Partly · 8 of 12 sets" when some, "Nothing ticked" when none), **Duration (min)** prefilled with the
  elapsed minutes (1–600; editing keeps the saved value), **Note** (optional). Save: status done / partial; sets = the
  ticked rows only, renumbered from 1 per exercise; how `session`; then `onClose()` and `onFinished(status)`. Nothing ticked:
  **Save as skipped** and **Keep going**.
- Editing a saved session (done or partial): its sets start ticked; planned sets beyond them are added unticked.
- **Back** with changes: ConfirmSheet "Discard this workout?" / "Keep going"; without changes it closes.
- **Draft:** the in-progress state (rows, ticks, start time) is saved to AsyncStorage under `session-draft:<entry id>`
  about 1 s after each change and restored when the same entry opens again (a draft older than 24 h is dropped); cleared on
  save and on discard. Failures: `log.warn('session.draft.failed', ..., { op, error })` and carry on without the draft.
- A removed exercise in the workout still shows (struck through name) and can be logged.

## 4. Checks every agent passes
`npx tsc --noEmit` (errors only in files another stage-B agent owns and is still building are allowed, listed in the
report); `./scripts/check-logging.sh`, `./scripts/check-analytics.sh`, `./scripts/check-icons.sh` (with a temporary
`GIT_INDEX_FILE` if files are untracked); no file over 300 lines; React Compiler rules; `SpringPressable` with `delayMs={0}`
for actions; `BottomSheet` for every sheet; colours from `useTheme()` / `gray-*` classes; no hard-coded hex; text sizes from
Tailwind's scale. No new packages. No commits, no builds, no database changes.
