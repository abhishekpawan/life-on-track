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
- **Three tabs:** Today, Week and Library. They are empty for now; planning arrives with M1.
- **Profile** (the avatar button on Today): your account, Sign out, and the app version. Back closes it; on Today, Back twice exits.
- **Library (M1):** food items (serving, calories and protein optional, favourites) and meals made of food items with servings, "good for" slots and a live calorie and protein total. Search, favourites first, soft delete that keeps removed items in past plans.
- **Week (M1):** plan each day's enabled meal slots with meals, food items or a note; change servings or remove an entry; copy a day to other days, copy last week (fill empty slots or replace), save and apply week templates, clear a day or the week.
- **Today (M1):** one tap ticks a slot as eaten as planned; long press for swapped (pick what you had instead) or skipped; log extras; plan an empty slot in place; a day-balance yin-yang ring and a calorie and protein line.
- **Meal slots in Profile (M1):** switch Breakfast, Lunch, Snacks and Dinner on or off (Lunch and Dinner by default) and set their times.
- **Exercises and workouts in Library (M2):** exercises with a type and how they are measured (reps, reps + weight, time, distance); workouts that put exercises in order with sets, reps, weight, time or distance and an optional rest. Search, favourites, soft delete.
- **Workout row in Week (M2):** plan a workout or a note ("Rest", "Football") on any day; a done, partly done or skipped workout shows on its chip; tap it to see its exercises and result. Copy, clear and templates include workouts.
- **Workouts on Today (M2):** one tap marks a planned workout done as planned; long press for partly or skipped. **Start** opens the session screen: each exercise with its target and last time's numbers, sets to tick and adjust, a rest countdown, and Finish with the duration and a note. A half-done workout survives the app being closed. A rest day can be planned in place, and **Log activity** records anything done without a plan.
- **Sheets cover the tab bar.** A bottom sheet (and the editors that come with M1) now slides over the tab bar instead of stopping above it.
- **Yin-yang icon, start screen and loader.** The app follows the phone's light or dark setting.

### Behind the scenes
- Failure log (`app_logs`), product analytics wired but off, saved data copy for offline reading, build optimisations and release signing.
