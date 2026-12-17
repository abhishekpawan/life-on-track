# Roadmap

**Last updated:** 2026-12-17
Scope and screens: `docs/spec/product-spec.md`.

| Milestone | Contents | Status | Doc |
|---|---|---|---|
| M0 Backbone | Foundation from FridgeOwl (config, build optimisations, release signing, font, `SpringPressable`, `BottomSheet`, `runBusy`, `log`, analytics off, query cache, check scripts and hooks), Supabase project and migrations, Google sign-in, tab shell with empty Today / Week / Library, Profile with sign out, icon and splash | Shipped 2026-12-14 (release build 0.1.0 (1) signs in with Google on the phone and shows the tabs) | [code-architecture](./docs/code-architecture/code-architecture.md), [build](./docs/release/build.md) |
| M1 Food | Food items, meals, Week planner with copy and templates, picker, Today check-off, unplanned food, slot settings | Built 2026-12-14, installed on the phone, owner testing (checked on the phone: add food, plan it, one-tap tick, long-press sheet, Back closes sheets; not yet: meal editor, copy/templates, swaps, dark mode) | [product-spec](./docs/spec/product-spec.md), [data-model](./docs/spec/data-model.md) |
| M2 Exercise | Exercises, workouts, workout row in Week, workout card and session screen in Today, ad-hoc activity | Built 2026-12-15 (build 0.1.0 (2)), owner testing on the phone | [m2-contract](./docs/spec/m2-contract.md), [product-spec](./docs/spec/product-spec.md) |
| M3 Progress and reminders | Progress tab, local reminders with switches | Built 2026-12-15 (build 0.1.0 (3)), owner testing on the phone | [m3-contract](./docs/spec/m3-contract.md), [product-spec](./docs/spec/product-spec.md) |
| M4 Exercise demos | Exercise catalogue with step-by-step instructions and a looping offline demo | Built 2026-12-15 (build 0.1.0 (4)), owner testing on the phone; source Everkinetic, CC BY-SA 4.0 | [m4-contract](./docs/spec/m4-contract.md), [product-spec](./docs/spec/product-spec.md) |
| M5 Body weight and water | Weight and water cards on Today, Body settings in Profile, weight trend and water in Progress | Built 2026-12-16 (build 0.1.0 (5)), owner testing on the phone; migration 006 applied | [m5-contract](./docs/spec/m5-contract.md) |
| M5.1 Owner feedback round | Planned kcal per day in Week, a calorie target (typed, or worked out from height, age, activity and goal) shown in Today and Progress, a step tracker with its own goal, Profile split into pages, then subtle motion (round 2) | In Progress: round 1 built 2026-12-17 (build 0.1.0 (6)); round 2 (subtle motion) built 2026-12-17 (build 0.1.0 (7), on the phone, owner testing). Plan approved 2026-12-17; migrations 007 and 008 applied. Accent colour: decided against for now, may be revisited | [m5-1-plan](./docs/spec/m5-1-plan.md), [m5-1-contract](./docs/spec/m5-1-contract.md) |
| M6 Grocery list | Ingredients on food items; a week's shopping list from the plan, merged, with extras and ticks | Planned (decided 2026-12-16: from ingredients); on hold until M5.1 ships | |
| M7 Home-screen widget | Today's slots and workout with their ticks and the day balance; tap opens Today (read-only) | Planned (decided 2026-12-16) | |
| M8 AI nutrition fill | "Fill with AI" for kcal and protein in the food item editor: Claude Haiku through a Supabase Edge Function holding the API key | Planned (decided 2026-12-16; needs the owner's Anthropic API key) | |

Cross-cutting docs: [logging](./docs/logging/logging-spec.md), [analytics](./docs/analytics/analytics-spec.md) (off).

**Status vocabulary:** `Not Started` → `Planned` → `In Progress` → `Shipped` → `Blocked` (+ reason) → `Deprecated`.

## Open items (2026-12-16)

- **M1 to M5 built** (build 0.1.0 (5) on the phone). Next contract: M6 grocery list. Next: the owner's real use on the phone, then fixes
  from that feedback.
  - M1/M2: plan and tick off a week of meals and workouts (meal editor, copy and templates, swaps, dark mode and the session
    screen are not yet checked on the phone).
  - M3: switch a reminder on in Profile and see it fire (the milestone's "done when"); Progress with real data.
  - M4: start exercises from the catalogue; "How to" in a session.
- Copy the upload keystore and the three `LIFEONTRACK_UPLOAD_*` lines to the Mac, from the Mac
  (`scp pc:C:/Users/USER/keys/lifeontrack-upload.jks ~/keys/`); the PC cannot reach the Mac (its hotspot address changes).
- Google web client secret: the owner decided on 2026-12-16 not to rotate it.
- Done 2026-12-16: the old app's four OAuth clients deleted in Google Cloud project `life-on-track-498817` (restorable until
  about 2027-01-15); only "Life on Track 2026 - Web (Supabase)" and "- Android upload key" remain.
- M4 source: Everkinetic (CC BY-SA 4.0); free-exercise-db's photos are not cleared (its issue 13), so it is not used.
  Rebuild the catalogue with `node scripts/build-catalogue.cjs <extracted dist folder>` (pinned commit in the script).
