# M5.1 (calorie target, day totals, steps, Profile pages): build contract

**Last updated:** 2026-12-17. Plan approved by the owner on 2026-12-17: `docs/spec/m5-1-plan.md` (defaults: steps typed and
added, goal 8,000; pace 0.5 kg a week; Profile menu as listed). Fixed by the orchestrator before the build; agents build
against it and report any change they need instead of making it. Every rule in `CLAUDE.md` applies. **The look does not
change**: no new colours or surfaces; only the existing classes, `useTheme()` and the existing UI parts. The switch is not
part of this round. Motion is a later round (round 2), not this one.

## 0. Already in place (the contract commit)

- **Migrations 007 and 008 are applied** (dry-run first, then live). `user_settings`: `kcal_target` (800–6000, null = not set),
  `height_cm` (100–250, one decimal), `birth_date`, `sex` (`female` `male`), `activity_level` (`sedentary` `light` `moderate`
  `active` `very_active`), `goal_weight_kg` (20–400), `weekly_loss_kg` (0.10–1.00), all nullable; `track_steps` (default
  true), `step_goal` (500–100,000, default 8000). Table `step_days` (key user_id + day, `steps` 0–100,000, RLS own rows).
  `src/types/database.ts` regenerated; `data-model.md` updated.
- `src/types/domain.ts`: `Sex`, `SEXES`, `ActivityLevel`, `ACTIVITY_LEVELS`, `StepDay`; `UserSettings.sex` / `.activity_level`
  narrowed; `SettingsPatch` takes all nine new columns.
- `src/constants/limits.ts`: `KCAL_TARGET`, `HEIGHT_CM`, `BIRTH_DATE_MIN`, `WEEKLY_LOSS_KG`, `STEPS_DAY`, `STEP_GOAL` (the target
  weight uses `BODY_WEIGHT_KG`).
- `useSettingsActions().update`: every new column is `which` `body` (one patch may carry the target and all helper inputs).
- Steps data: `services/body.ts` `listSteps`, `upsertSteps`; `hooks/data/useBody.ts` (exported):
  ```ts
  useStepDays(from: Day, to: Day): { stepsOn: (day: Day) => number; isLoading: boolean }   // key keys.steps, root 'body'
  useBodyActions().setSteps(day: Day, steps: number, how: 'typed' | 'added'): Promise<boolean>
      // rounds and clamps to 0..100,000; requireOnline + runBusy via useAction; logs body.save.failed op 'steps';
      // tracks steps_logged { goal_met, how }
  ```
- Analytics: `steps_logged` (type, spec row; sent by `setSteps`). Logging spec: `op` `steps` and the new `body` settings.
- **Agent P adds** `kcal_target_set: { source: 'typed' | 'helper'; cleared: boolean }` itself, in one change: the line in
  `src/constants/analyticsEvents.ts` (section J, after `steps_logged`), the row in `docs/analytics/analytics-spec.md` after
  `steps_logged` ("The daily calorie target was saved or cleared in Profile → Calories (M5.1)" | "`source` (`typed` or
  `helper`, the \"Work it out\" sheet), `cleared` (the target was removed)"), and the `track()` calls (2.3, 2.4).

## 1. Two agents in parallel, disjoint files

| Agent | Owns (creates/edits only these) |
|---|---|
| **P** Profile pages and calories | `src/components/profile/**`, `src/components/views/ProfileView.tsx`, `src/utils/calories.ts` (new); the `kcal_target_set` line and spec row (section 0) |
| **T** Totals and steps | `src/utils/nutrition.ts`, `src/components/week/DayCard.tsx` (+ a new `week/DayTotal.tsx`), `src/components/views/WeekView.tsx`, `src/components/today/**`, `src/components/views/TodayView.tsx`, `src/components/progress/**`, `src/components/views/ProgressView.tsx` |

Read-only for both: everything else (types, limits, hooks, services, ui parts, docs). Nobody edits CHANGELOG, ROADMAP, docs,
types, constants, hooks or services; ask the orchestrator if one needs to change.

## 2. Agent P: Profile becomes a menu of pages; the Calories page and helper

### 2.1 Pages
- `ProfileView` keeps the account card on top, then **one `SettingsGroup` of rows** (`SettingsRow` with `opens="page"`, default
  120 ms delay since they navigate), each with an icon from `icons.ts` and a one-line live summary as `subtitle`:
  - **Meal slots** — the enabled slots, "Lunch, Dinner".
  - **Reminders** — "2 on" / "Off" (count of the three reminder switches); keep `RemindersSection`'s amber `warning` when
    notifications are blocked, if it has one.
  - **Body** — what is on, e.g. "Water 8 glasses · Steps 8,000 · Weight"; "Off" when all three are off.
  - **Calories** — "2,000 kcal a day" or "Not set".
  - **Credits** — as now (opens its sheet).
  - Then the Account group with **Sign out** and the version line, as now.
- Each page is a `SettingsPage` (existing frame: title, back arrow) holding today's section content unchanged in look:
  `MealSlotsSection`, `RemindersSection`, `BodySection` (+ steps, 2.2), new `CaloriesSection` (2.3). Drop the section's own
  `SettingsSectionLabel` where the page title already says it.
- Page state lives in `ProfileView` (`useState<ProfilePage | null>`); a small `profile/ProfilePages.tsx` (like FridgeOwl's
  `SettingsScreens`) may render the open page. **Android Back** on a page returns to the menu: while a page is open, register
  a `BackHandler` listener in that page component (registered after App's, so it runs first) that closes the page and returns
  true. App.tsx and `useAppBackHandler` are not edited.

### 2.2 Body page: steps
After Water, before Weight: switch row "Steps" / "Log your steps on Today" (`track_steps`), and when on, "Daily goal" with
− / + in steps of 500 (`STEP_GOAL` limits, one save per tap, as the water goal), the value shown "8,000".

### 2.3 Calories page (`CaloriesSection` + `CalorieHelperSheet`)
- **Daily target**: the number large ("2,000 kcal a day") or "Not set"; − / + by 50 (`KCAL_TARGET`, one save per tap; from
  "Not set" the first tap starts at 2,000); tapping the number opens a small numeric field to type it (saved on submit; inline
  error outside 800–6,000). **Clear target** (quiet text button) when set. Each save tracks `kcal_target_set { source:
  'typed', cleared }` after `update` returns true.
- Row **Work it out for me** ("From your height, age, activity and goal") opens the helper `BottomSheet` (rendered last in the
  page, content styled with `constants/sheet.ts`).
- Under it, muted: "Steps and workouts are not added on top: the activity level already counts them."

### 2.4 The helper sheet
- Inputs, prefilled from saved settings; current weight from `useWeights(today - 60, today)` `latestWeight` (editable here,
  not written to the weight log):
  Sex (`SegmentedControl` Female / Male); Birth date (`DateTimePickerAndroid`, date mode, min `BIRTH_DATE_MIN`, max today);
  Height (decimal field, cm); Current weight (kg); Activity (five rows, one selected: Sedentary "Desk job, little exercise",
  Light "Exercise 1–3 days a week", Moderate "Exercise 3–5 days a week", Active "Hard exercise 6–7 days a week", Very active
  "Physical job or training twice a day"); Target weight (kg); Pace (`SegmentedControl` 0.25 / 0.5 / 0.75 / 1 kg a week,
  default 0.5). Parse decimals with `utils/parseNumber.ts` or the same comma rule as `parseWeight`.
- **Result**, live once every input is valid (`workOutCalories`, 2.5), as plain text rows:
  "BMI 27.4 · Overweight", "Healthy weight for your height: 59.9 – 80.7 kg", "You burn about 2,450 kcal a day",
  **"Target: 1,900 kcal a day"** (large), "At 0.5 kg a week you reach 75 kg around 12 Mar 2027". Notes when they apply:
  the floor ("This is the lowest we suggest, so the pace is slower: about 0.4 kg a week"), the 1 % cap ("Pace kept to 1 % of
  your weight a week"), at or below goal ("You are at your target weight: this keeps you there"), target under healthy BMI
  ("Your target weight is under the healthy range for your height").
- **Water**: "Suggested water: 11 glasses (2.75 L)" with a switch "Also set my water goal" (default off).
- **Use 1,900 kcal a day** (primary button, `delayMs={0}`): one `update` with `kcal_target` and all seven inputs (`height_cm`,
  `birth_date`, `sex`, `activity_level`, `goal_weight_kg`, `weekly_loss_kg`) plus `water_goal` if the switch is on; then
  `kcal_target_set { source: 'helper', cleared: false }` and close. Footer muted: "A guide, not medical advice."

### 2.5 `src/utils/calories.ts` (pure, no React; self-tested)
```ts
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> // 1.2, 1.375, 1.55, 1.725, 1.9
export const KCAL_FLOOR: Record<Sex, number>                // female 1200, male 1500
export const KCAL_PER_KG = 7700;
export type BmiBand = 'under' | 'healthy' | 'over' | 'obese';   // <18.5, <25, <30, else (WHO)
export function ageOn(birthDate: Day, today: Day): number       // full years
export function bmi(kg: number, heightCm: number): number        // one decimal
export function bmiBand(value: number): BmiBand
export function healthyWeightRange(heightCm: number): { min: number; max: number } // BMI 18.5 and 24.9, one decimal
export type CalorieInputs = { sex: Sex; birthDate: Day; heightCm: number; weightKg: number; activity: ActivityLevel;
    goalWeightKg: number; weeklyLossKg: number; glassMl: number; today: Day };
export type CaloriePlan = { age: number; bmi: number; band: BmiBand; healthy: { min: number; max: number };
    bmr: number; burn: number; target: number; paceKg: number; goalDate: Day | null;
    floored: boolean; capped: boolean; atGoal: boolean; goalUnderHealthy: boolean; waterGlasses: number };
export function workOutCalories(i: CalorieInputs): CaloriePlan
```
Rules: `bmr` = 10·kg + 6.25·cm − 5·age + (male +5, female −161), rounded; `burn` = round(bmr × factor). `atGoal` when weight ≤
goal → pace 0, target = burn. Else pace = min(chosen, 1 % of weight) (`capped` when lowered), raw = burn − pace × 7700 / 7.
Floor = min(KCAL_FLOOR[sex], burn); if raw < floor: target = floor, `floored`, pace = (burn − target) × 7 / 7700. Target
rounded to the nearest 10 and kept inside `KCAL_TARGET`; `paceKg` rounded to 0.05. `goalDate` = today + ceil((weight − goal)
/ pace × 7) days, null when pace is 0. `goalUnderHealthy` = bmi(goal) < 18.5. `waterGlasses` = round(weight × 35 / glassMl)
kept inside `WATER_GOAL`. Self-test (throwaway script in the scratchpad, e.g. with `npx sucrase-node`): the formula on a
worked example (male, 30 y, 175 cm, 85 kg, moderate, goal 75, 0.5 → bmr 1799, burn round(1799 × 1.55) = 2788, target 2240), the floor, the cap,
at goal, ageOn around a birthday, BMI bands at their edges, water clamp.

## 3. Agent T: totals and steps

### 3.1 `src/utils/nutrition.ts` additions (pure; self-tested)
```ts
/** The food-slot plan entries of one day summed (workout and note entries add nothing). */
export function plannedNutrition(entries: PlanEntry[], foods: Map<string, FoodItem>, meals: Map<string, Meal>): Nutrition
/** Against a target: "160 kcal left", "120 kcal over", "On target" (within 10). */
export function kcalGap(kcal: number, target: number): string
```

### 3.2 Week
Under the rows of each `DayCard`, a quiet line (`week/DayTotal.tsx`, `text-xs` or `text-sm`, muted grey): "Planned 1,840
kcal · 92 g protein" ("+" after a number when partial, as `NutritionLine`), and with a target " · 160 kcal left" (`kcalGap`).
Nothing when the day has no planned food with a value. `WeekView` passes `settings.kcal_target`.

### 3.3 Today
- `NutritionLine` becomes the day's calories, at the same place: with a target, "Eaten 1,240 of 2,000 kcal · 62 g protein"
  and a thin bar (as the water card's: `ink`, capped full; **no green**: being under a calorie target is not a goal met),
  "Planned 1,840 kcal · 160 kcal left" muted under it. Without a target: "Eaten 1,240 kcal · 62 g protein" and "Planned
  1,840 kcal". Nothing when nothing is eaten or planned with a value. Planned = `plannedNutrition` of today's food slots.
- **Steps card** in the Body section, between Water and Weight, when `track_steps` (the section shows when any of the three
  switches is on): "Steps", "6,240 of 8,000 steps", a thin bar like water's (`success` once the goal is met), and a **Log**
  pill; tapping the card or the pill opens **StepsSheet** (`BottomSheet`, last in the screen): a whole-number field with
  today's count (empty when 0), quick-add buttons +500, +1,000, +2,000 that add to the field, inline error outside
  0–100,000, **Save** → `setSteps(today, n, how)` (`how` `added` when a quick-add was the last change, else `typed`).
  Reads `useStepDays(today, today)`. Pull to refresh already covers the `body` root.

### 3.4 Progress
- The week's nutrition text (`progress/text.ts`): " · target 2,000" after the kcal average when a target is set.
- The Body card gains **Steps** (when `track_steps` or any steps in range), like Water: "This week: goal met 3 of 4 days ·
  7,420 steps a day" (days up to today; the goal is today's `step_goal`, history not stored: say so in a code comment) and
  last week muted. `useStepDays(lastMonday, thisSunday)`.

## 4. Checks every agent passes
`npx tsc --noEmit` (errors only in files the other agent owns and is still building are allowed, listed); the check scripts
(`check-logging`, `check-analytics`, `check-icons`,
`check-secrets`, with a temporary `GIT_INDEX_FILE` that adds untracked files); the self-tests above; no source file over 300
lines (split first); React Compiler rules; `SpringPressable` with `delayMs={0}` for actions; `BottomSheet` for every sheet;
colours from `useTheme()` / `gray-*` only, green only for a goal met; Tailwind text sizes; icons from `icons.ts` (a missing
one: tell the orchestrator, who adds the line). No new packages; no commits, builds, database changes or device use.
Report: files changed, checks run with results, and every decision made on your own.

## 5. Round 2: subtle motion (plan section E)

Fixed by the orchestrator on 2026-12-17 before the build. No new packages: Reanimated 4 (already used by the day-balance ring
and the check animation). Every animation is 150 to 350 ms, eases out, never loops, and is skipped under the phone's "remove
animations" setting. The look does not change: no colours, sizes or spacing move, only how changes arrive.

**Shared helpers (in place, agents use them and do not change them):**
- `src/constants/motion.ts`: `MOTION` (`fast` 150, `base` 250, `slow` 350, `stagger` 40, `staggerMax` 6, `enterWindow` 900)
  and `EASE_OUT`.
- `src/utils/motion.ts`: `fadeUp(index)`, `chipEnter`, `chipExit`, `layoutChange`, `pageEnter`, `pageExit` (Reanimated layout
  animations with `ReduceMotion.System`). Put them on a Reanimated `Animated.View` that carries only `style` and animation
  props: wrap the existing view (no `className` on it, never on a `SpringPressable`).
- `src/hooks/useStaggerIn.ts`: `useStaggerIn(ready)` returns `enter(index)` for a screen's first-show fade-up.
- `src/hooks/useCountUp.ts`: `useCountUp(value)`, a whole number that eases to a new value (display only).
- `src/components/ui/ProgressBar.tsx`: the thin bar, easing to its new fill; `goalMet` (undefined while loading) pulses once
  with a light haptic when the goal is reached.

**Who does what (disjoint files):**
- **Orchestrator:** the helpers; `WaterCard`, `StepsCard`, `NutritionLine` (bars become `ProgressBar`, numbers `useCountUp`;
  calories get no pulse); docs.
- **Agent N (navigation):** `nav/TabBar.tsx` (selected tab: indicator grows in, icon and label lift 2 px and change colour);
  `App.tsx` (Profile slides in from the right and out); `views/ProfileView.tsx`, `profile/ProfilePages.tsx`,
  `profile/ProfilePage.tsx` (a page slides in over the menu, and out on Back).
- **Agent L (lists):** `views/TodayView.tsx`, `views/WeekView.tsx`, `views/ProgressView.tsx`, `views/LibraryView.tsx` and the
  row or card files they render, `week/DayCard.tsx`, `week/DayRow.tsx`, `today/SlotCard.tsx` (first-show stagger; chips fade
  in and out and the rest slide; a Week day card grows smoothly).

**Not in this round:** the switches stay the phone's own (Android already slides and fades them); a change to their look is
shown to the owner first. The yin-yang spin stays the only looping motion.
