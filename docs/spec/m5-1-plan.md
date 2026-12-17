# M5.1 Calorie target, day totals and step tracker: plan (draft, awaiting the owner's approval)

**Last updated:** 2026-12-17. From the owner's feedback while using build 0.1.0 (5). Nothing here is built except migration 007.
Decided: **hybrid** calorie target (a typed number, plus an optional "Work it out" helper); a **separate step tracker** with its
own goal, steps logged by hand. More items may be added before approval.

## A. Calorie target and day totals

**Planned total per day (Week).** Each day card shows what the plan adds up to: "Planned 1,840 kcal · 92 g protein" (the same
"+" when some food has no value). With a target: "160 kcal left" or "120 kcal over" (plain text; no red, green only for status).
Counts food slots only (workout and notes add nothing). Uses `entryNutrition` / `sumNutrition` already in `utils/nutrition.ts`.

**Today.** The line "Today so far" becomes "Eaten 1,240 of 2,000 kcal" with a thin bar, and a second line "Planned 1,840".
Without a target it stays as now.

**Progress.** The week's "kcal a day" average also reads "target 2,000".

**Target in Profile → new "Calories" section.**
- Always: the target as one number (800 to 6,000), typed or stepped. This is all the app needs.
- Optional "Work it out for me" sheet. Inputs: sex, birth date, height, activity level, latest weight (from the weight log, or
  typed), target weight, pace (0.25 / 0.5 / 0.75 / 1 kg a week). Output, shown before saving:
  - BMI and its band, and the healthy weight range for the height (BMI 18.5 to 24.9, WHO).
  - Daily burn = Mifflin-St Jeor resting rate x activity factor (1.2 / 1.375 / 1.55 / 1.725 / 1.9).
  - Suggested target = burn minus (pace x 7,700 / 7). Safety: never below 1,200 (female) or 1,500 (male); pace capped at 1% of
    body weight a week; a warning if the target weight is under BMI 18.5. If the floor applies, the sheet says the pace is slower.
  - Date you reach the target weight at that pace.
  - Suggested water goal (about 35 ml per kg, in glasses of the saved glass size), with a switch to apply it.
  - **Use this target** saves the number and the inputs; it can be overwritten by hand at any time. A note: "A guide, not medical advice."
- Steps are not added to the target: the activity level already covers movement (no double counting).

**Data.** Migration 007 (applied 2026-12-17, additive, all columns optional): `user_settings.kcal_target`, `height_cm`,
`birth_date`, `sex`, `activity_level`, `goal_weight_kg`, `weekly_loss_kg`.

## B. Step tracker

- **Data (migration 008):** table `step_days` (user_id, day, `steps` int 0 to 100,000; key user_id + day; RLS own rows, same as
  `water_days`); `user_settings.track_steps` (default on) and `step_goal` (default 8,000; 500 to 100,000).
- **Today:** a **Steps** card in the Body area: "6,240 of 8,000 steps", a thin bar (green once the goal is met), tap to log.
  Log sheet: a number field for the day's total, plus quick add buttons (+500, +1,000); **Save**.
- **Profile → Body:** a Steps switch and the daily goal (typed, steps of 500).
- **Progress:** a Steps part in the Body card: this week's average and days the goal was met, last week muted, like water.
- Analytics event `steps_logged`, failure log `body.save.failed` with `op` `steps`.
- Not now: reading steps from the phone (Health Connect) is a later option; for now they are typed.

## C. Look: the current theme stays exactly as it is

Decided 2026-12-17 after three preview rounds: **no accent colour and no theme change** (an accent may be looked at again
later). No colours, surfaces or text styles change; new screens use the existing classes and `useTheme()` colours only.

Only open point: the on switch blends into the dark page on the phone. The code already asks Android for the theme's `ink`
track, so this is a rendering fix, not a new colour. It is looked at on the phone first; any change is shown to the owner
before it goes in.

## D. Settings split into pages (as in FridgeOwl)

Profile becomes a short menu; each group is its own page with the same header and back arrow (`SettingsPage` exists).
- **Profile (menu):** the account card, then rows with an icon, a title and a one-line summary: **Meal slots** ("Lunch,
  Dinner"), **Reminders** ("2 on"), **Body, water and steps** ("Water 8 glasses · Steps 8,000"), **Calories** ("2,000 kcal a
  day" or "Not set"), **Credits**, **Sign out**, and the version.
- Each page holds what is in its section today (the Calories page is the new target and helper; Body holds weight, water and
  steps). Back from a page returns to the menu, then Today (the Android Back button does the same).
- A small `ProfileScreens` switch like FridgeOwl's `SettingsScreens` keeps the page state; the sections already exist as
  components, so this is mostly moving them under pages and adding the summary lines.

## E. Subtle motion (a few places, all off under "reduce motion")

Built 2026-12-17 (round 2, `m5-1-contract.md` section 5). The switches stay the phone's own: Android already slides and
fades them, so they did not change. Today's cards also slide when one grows, like Week's.

The app already has: spring press on buttons, the day-balance ring fill, the check animation, sheets and toasts. Added, each
about 150 to 350 ms and only where it explains a change:
- **Switches** slide and change colour; **selected tab** gets a short colour and icon lift.
- **Progress bars and rings** (water, steps, calories) ease to the new value; the number counts up a little when it changes.
- **Reaching a goal** (water, steps, calories) gives one quick pulse of the bar and a light haptic, once.
- **Lists:** cards and rows fade up in a short stagger the first time a screen shows; a removed or added chip fades and
  slides rather than jumping; the Week day card grows smoothly when a chip is added.
- **Profile pages** slide in from the right and back.
- No looping or decorative motion beyond the existing yin-yang spin on loading.

## F. Order and who does what

1. Owner approves this plan (and adds anything missing). Then I write the contracts and apply migration 008.
2. Build in rounds so builds stay small: **0** motion helpers and
   the Profile pages; **A** calories (utils for BMI, burn, target and totals; Calories page and helper sheet; Week, Today and
   Progress lines); **B** steps. The rounds touch different files, so 0 and A can run side by side only where the files
   differ; Profile files are shared, so they go in order.
3. Sonnet agents build against fixed interfaces, files kept apart (calculator and Profile / Week and Today and Progress lines /
   steps); I review every diff and run the checks (type check, check scripts, self-tests of the pure functions, 300-line rule).
   Haiku runs the scripted checks. I commit, push and build the phone release.
4. Docs updated with the code: data-model, product-spec, logging and analytics specs, CHANGELOG, ROADMAP.

## Open questions for the owner

1. Steps: type the day's total, or add to it as you walk (or both, as drafted)?
2. Default step goal 8,000 (your own can replace it)? Is a weekly pace of 0.5 kg a sensible default?
3. Anything else to add before this is approved?
