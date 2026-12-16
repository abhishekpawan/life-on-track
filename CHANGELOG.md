# Life on Track changelog

**Last updated:** 2026-12-15

One section per version installed on the phone, newest first.

## How versions work

- **Version** (`version` in `app.config.js`, shown in Profile) changes once per release:
  - **patch** (0.1.0 to 0.1.1): fixes and small polish only;
  - **minor** (0.1.x to 0.2.0): a new feature or a visible change to a flow;
  - **major** (0.x to 1.0.0): a redesign or anything that breaks saved data or habits.
- **Build number** (`android.versionCode`) goes up by one for every build installed over the last one.
- Every change the user will notice adds a line under **Unreleased** in the same commit. On release, rename Unreleased to the new version with its date and build number, and bump `version` and `versionCode`.

## Unreleased (M0, first build: 0.1.0)

### New
- **Sign in with Google.** The app opens straight into your last session, also offline.
- **Tabs:** Today, Week, Progress (M3) and Library.
- **Profile** (the avatar button on Today): your account, Sign out, and the app version. Back closes it; on Today, Back twice exits.
- **Library (M1):** food items (serving, calories and protein optional, favourites) and meals made of food items with servings, "good for" slots and a live calorie and protein total. Search, favourites first, soft delete that keeps removed items in past plans.
- **Week (M1):** plan each day's enabled meal slots with meals, food items or a note; change servings or remove an entry; copy a day to other days, copy last week (fill empty slots or replace), save and apply week templates, clear a day or the week.
- **Today (M1):** one tap ticks a slot as eaten as planned; long press for swapped (pick what you had instead) or skipped; log extras; plan an empty slot in place; a day-balance yin-yang ring and a calorie and protein line.
- **Meal slots in Profile (M1):** switch Breakfast, Lunch, Snacks and Dinner on or off (Lunch and Dinner by default) and set their times.
- **Exercises and workouts in Library (M2):** exercises with a type and how they are measured (reps, reps + weight, time, distance); workouts that put exercises in order with sets, reps, weight, time or distance and an optional rest. Search, favourites, soft delete.
- **Workout row in Week (M2):** plan a workout or a note ("Rest", "Football") on any day; a done, partly done or skipped workout shows on its chip; tap it to see its exercises and result. Copy, clear and templates include workouts.
- **Workouts on Today (M2):** one tap marks a planned workout done as planned; long press for partly or skipped. **Start** opens the session screen: each exercise with its target and last time's numbers, sets to tick and adjust, a rest countdown, and Finish with the duration and a note. A half-done workout survives the app being closed. A rest day can be planned in place, and **Log activity** records anything done without a plan.
- **Progress tab (M3):** a fourth tab between Week and Library. This week so far (% of planned meals followed and % as planned, workouts done, the streak of days on track, kcal and protein a day), the last 9 weeks as bars, and a month calendar coloured by how each day went (back up to 12 months; tap a day or a week for its numbers).
- **Reminders (M3):** three switches in Profile: a meal check-in 90 minutes after a meal's time if it isn't ticked, "Plan next week" on Sunday at 7 pm if next week is less than half planned, and a workout-day reminder at a time you choose. Tapping one opens Today (or Week). The first switch asks for the notification permission; the app sets the next 7 days of reminders each time it opens.
- **Exercise demos (M4):** a built-in catalogue of 268 exercises with step-by-step instructions and start and end drawings that loop, all offline. Start a new exercise from the catalogue (name, type and measure filled in) or add a demo to one you have; **How to** on each exercise in a workout session shows it. Credits for the drawings in Profile.
- **Body weight and water (M5):** a Water card on Today (tap + and − ; the bar turns green at your daily goal) and a Weight card (log today's weight, see the change over 7 days). Profile → Body switches each on or off and sets the daily goal and glass size. Progress shows a 12-week weight chart and how many days you met the water goal.
- **Sheets cover the tab bar.** A bottom sheet (and the editors that come with M1) now slides over the tab bar instead of stopping above it.
- **Yin-yang icon, start screen and loader.** The app follows the phone's light or dark setting.

### Behind the scenes
- Failure log (`app_logs`), product analytics wired but off, saved data copy for offline reading, build optimisations and release signing.
