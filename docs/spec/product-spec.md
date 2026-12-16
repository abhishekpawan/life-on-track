# Life on Track: product spec

**Last updated:** 2026-12-15 (M3 detail: Progress terms, reminder window)

A personal Android app (React Native, Expo) to plan meals and workouts a week ahead and tick them off day by day.
Built for one user (Abhishek), installed directly (no Play Store yet), on FridgeOwl's engineering standards so that
publishing later is a release task, not a rewrite. The old "Life on Track" app has nothing to do with this one.

## 1. Decisions

| Topic | Decision |
|---|---|
| Users | Personal. Google sign-in only (no guest mode, no payments, no store listing). |
| Backend | New Supabase Cloud project "Life on Track" (free plan, `ap-southeast-1`). |
| Offline | As FridgeOwl: data is read from the saved react-query cache when offline; saving needs a connection (`requireOnline`). No offline write queue. |
| Identity | Name "Life on Track", package and bundle id `com.novarex.lifeontrack`, scheme `lifeontrack`. |
| Look | Minimal and modern: black and white (Tailwind `neutral` greys). Green is used **only for status** ("on track", done), never as a brand colour. Follows the phone's light or dark setting. **No themes and no theme picker.** Nunito font, FridgeOwl's spacing, `BottomSheet` and `SpringPressable`. |
| Logo and motif | A black-and-white **yin-yang** (balance, life). It is the app icon and splash, and the app's one motif: the loading spinner (a slowly turning yin-yang), empty states, and Today's day-balance mark (a yin-yang that fills as the day's slots are checked). One `YinYang` component draws it (SVG), as FridgeOwl's one `Owl` component. |
| Analytics | The PostHog module is wired as in FridgeOwl but **off** (no key). Turning it on later is one env value. |
| Failure log | On, as in FridgeOwl (`log` → `app_logs`). No Telegram alerts. |
| Not included | Themes, owl, photos, camera, AI, widgets, payments, guest accounts, server push, account-deletion flow (needed only before Play). |

## 2. The model

Food and exercise use the same four steps, so they share one planner and one check-off flow:

| | Food | Exercise |
|---|---|---|
| Library | **Food items** (things you eat or make: "Dal", "2 rotis", "Apple") | **Exercises** ("Push-up", "Running") |
| Combos | **Meals**: food items with servings | **Workouts**: exercises in order, with targets |
| Plan | A week grid: each day × the enabled **slots** (Breakfast, Lunch, Snacks, Dinner) | A **Workout** row per day: zero or more workouts; empty is a rest day |
| Track | Each slot: **As planned**, **Swapped** (what you ate instead) or **Skipped**; plus unplanned food | Each workout: **Done**, **Partly** or **Skipped**; optional sets, reps and weight; plus an ad-hoc activity |

## 3. Screens

Bottom tab bar: **Today**, **Week**, **Progress** (from M3), **Library**. Profile opens from an avatar button at the top
right of Today, as FridgeOwl's dashboard does. Screens switch by state in `src/components/App.tsx` (FridgeOwl's navigation),
hidden tabs stay mounted and frozen.

### Today
- Date header (e.g. "Monday, 15 December") and the day's summary line ("3 of 4 on track").
- One card per enabled slot, in slot order: what is planned (meal names, food items, notes) and a check control.
  Tapping the check opens a small sheet: **As planned** / **Swapped…** / **Skipped**. "Swapped…" opens the picker to choose
  what was eaten instead. A checked slot shows its state (tick, swap icon, skipped dash) and can be changed or cleared.
- An empty slot shows "Nothing planned" with **Plan it** (the picker) and **Log what I ate**.
- **+ Add something I ate** at the bottom: unplanned food, in a slot of the user's choice (default: the current slot by time).
- If any food eaten or planned today has nutrition values: "Eaten 1,240 of 2,000 kcal · 62 g protein" (with a thin bar when a
  daily target is set; never green) and "Planned 1,840 kcal · 160 kcal left" under it (M5.1).
- Body section (M5, M5.1): Water, Steps and Weight cards, each when switched on in Profile → Body.
- From M2: the day's workout card (see Exercise).

### Week
- Header: the week's range ("15 – 21 Dec") with previous and next arrows; **This week** jumps back. Weeks start on Monday.
- One card per day (today highlighted): a row per enabled slot with its entries as compact chips, and a **+** to add.
  From M2 a **Workout** row.
- Under each day's rows (M5.1): "Planned 1,840 kcal · 92 g protein", and with a daily target "· 160 kcal left" / "· 120
  kcal over" / "· On target" (within 10). Food slots only; nothing when no planned food has a value.
- Tapping a chip: remove it, or change servings for a food item.
- Day menu (⋯ on the day card): **Copy day to…** (pick days of this or next week), **Clear day**.
- Week menu (⋯ in the header): **Copy last week** (*fill empty slots* or *replace this week*), **Save week as template**,
  **Apply template…**, **Clear week**.
- Past days can be edited (plans and check-offs); future days can be planned but not checked off.

### Picker (a `BottomSheet`)
- Segments **Meals** / **Food items** / **Note** (Note: a short text such as "Eating out").
- Search box; favourites first, then meals that suit the slot (a meal's suggested slots), then the rest A–Z.
- **+ New meal** / **+ New food item** inside the picker, so planning never sends the user away.

### Library
- Chips at the top: **Foods**, **Meals** (M1), **Exercises**, **Workouts** (M2). A search box, a list, a **+** button.
- Food item form: name, serving ("1 bowl", optional), kcal and protein per serving (optional), favourite, notes.
- Meal form: name, suggested slots (chips), food items with a servings stepper (0.5 steps), notes, favourite;
  shows the meal's kcal and protein when its items have them.
- Deleting is a soft delete. A food item used in meals warns first ("Used in 3 meals. They keep it as 'removed'.").
  Removed items still show in past plans and history.

### Profile
- A menu (M5.1): the account card, then **Meal slots**, **Reminders**, **Body**, **Calories** and **Credits**, each with a
  one-line summary and its own page (Back returns to the menu), then Sign out and the version.
- Calories (M5.1): the daily target (800–6,000 kcal; typed, stepped by 50 or cleared) and **Work it out for me**: Mifflin-St
  Jeor resting need × activity factor, minus the chosen pace (0.25–1 kg a week, capped at 1 % of body weight) at 7,700 kcal
  per kg; never below 1,200 (female) or 1,500 (male); BMI with the WHO bands, the healthy weight range, the goal date and a
  suggested water goal (35 ml per kg). Steps are not added on top (the activity level covers them). Detail: `m5-1-contract.md`.
- Slots: switch Breakfast, Lunch, Snacks and Dinner on or off (default: Lunch and Dinner on), each with a time
  (used by reminders from M3, and to pick "the current slot").
- Signed-in account, sign out, app version. (Appearance follows the phone; nothing to set.)

### Exercise (M2)
- Exercise form: name, type (Strength, Cardio, Mobility, Sport, Other), measured by (**Reps**, **Reps + weight**, **Time**,
  **Distance**), notes. From week 2: a demo (animation and step-by-step instructions, see M4).
- Workout form: name, exercises in order (move up and down) with targets by measure: sets × reps (× kg), minutes, km;
  rest seconds optional.
- Week: the Workout row per day takes workouts from a picker; empty means rest.
- Today: the workout card has **Start**, **Done as planned** (one tap) and **Skip**. Start opens the session screen: each
  exercise with its target and **last time's numbers**; sets can be ticked as planned or edited; **Finish** saves Done or
  Partly. **+ Log activity**: an exercise or workout done without a plan, with duration.

### Progress (M3)
- A fourth tab, between Week and Library. **Followed** = a planned meal slot checked *as planned* or *swapped*, a planned
  workout done or partly; **on plan** = as planned only. A day is **on track** when everything planned was followed.
- This week so far: % followed and % on plan, workouts done of planned, the streak of days on track, kcal and protein a day
  when values exist. The last 9 weeks as bars (as planned and swapped). A month calendar coloured by day result (on track,
  partly, missed), back up to 12 months. Detail: `docs/spec/m3-contract.md`.

### Reminders (M3, local notifications on the phone, no server push)
- After each enabled slot's time + 90 min, if that slot is not checked: "How did lunch go?". Tap opens Today.
- Sunday 19:00, if next week has fewer than half its slots planned: "Plan next week". Tap opens Week.
- On a day with a planned workout, at a chosen time: "Today: Push day". Each type has its own switch in Profile.
- The app schedules the next 7 days each time it opens or the data changes; the first switch turned on asks for the
  notification permission.

## 4. Milestones

| | Contents | Done when |
|---|---|---|
| **M0 Backbone** | Repo from FridgeOwl's foundation (config, build optimisations, release signing, font, `SpringPressable`, `BottomSheet`, `runBusy`, `log`, analytics off, react-query cache, check scripts and hooks), Supabase project and migrations, Google sign-in, tab shell with empty Today / Week / Library, Profile with sign out, app icon and splash | A release build signs in with Google on the phone and shows the tabs |
| **M1 Food** | Food items, meals, Week planner with copy and templates, picker, Today check-off, unplanned food, slot settings | Plan a week, tick a day, on the phone |
| **M2 Exercise** | Exercises, workouts, workout row in Week, workout card and session screen in Today, ad-hoc activity | Plan and log a workout week on the phone |
| **M3 Progress and reminders** | Progress tab, local reminders with switches | Reminders fire on the phone |
| **M4 Exercise demos** (week 2) | A catalogue of exercises with step-by-step instructions and a looping demo (frames or animation), stored for offline use; "add from catalogue" in the exercise form. Source (licence check 2026-12-15): **Everkinetic**, CC BY-SA 4.0, 268 exercises with start and end line drawings and steps, bundled; credit in Profile. Not free-exercise-db (its photos are not cleared). Detail: `m4-contract.md` | Pick an exercise and watch its demo offline |
| **M5 Body weight and water** | Weight and water on Today, settings in Profile, trends in Progress (`m5-contract.md`) | Log a week of weight and water |
| **M5.1 Owner feedback** | Planned kcal per day, a calorie target with a helper, steps with a goal, Profile pages, then subtle motion (`m5-1-plan.md`, `m5-1-contract.md`) | Plan a week against the target and log steps |
| **M6 Grocery list** | Ingredients on food items; a week's shopping list from the plan | Shop from the list |
| **M7 Home-screen widget** | Today at a glance; tap opens Today | See today on the home screen |
| **M8 AI nutrition fill** | kcal and protein filled by Claude through a Supabase Edge Function | Fill a home dish's nutrition |

## 5. Rules carried over from FridgeOwl

Server actions through `runBusy`; failures through `log`; analytics events typed and catalogued (even while off);
`SpringPressable` for buttons; icons from `src/components/ui/icons.ts`; Tailwind's default text scale; every sheet is a
`BottomSheet`; no source file over 300 lines; React Compiler on; database limits as check constraints mirrored in the app;
`anon` gets nothing; migrations applied with `npx supabase db query --linked -f <file>`. See `CLAUDE.md`.
