# Roadmap

**Last updated:** 2026-12-15
Scope and screens: `docs/spec/product-spec.md`.

| Milestone | Contents | Status | Doc |
|---|---|---|---|
| M0 Backbone | Foundation from FridgeOwl (config, build optimisations, release signing, font, `SpringPressable`, `BottomSheet`, `runBusy`, `log`, analytics off, query cache, check scripts and hooks), Supabase project and migrations, Google sign-in, tab shell with empty Today / Week / Library, Profile with sign out, icon and splash | Shipped 2026-12-14 (release build 0.1.0 (1) signs in with Google on the phone and shows the tabs) | [code-architecture](./docs/code-architecture/code-architecture.md), [build](./docs/release/build.md) |
| M1 Food | Food items, meals, Week planner with copy and templates, picker, Today check-off, unplanned food, slot settings | Built 2026-12-14, installed on the phone, owner testing (checked on the phone: add food, plan it, one-tap tick, long-press sheet, Back closes sheets; not yet: meal editor, copy/templates, swaps, dark mode) | [product-spec](./docs/spec/product-spec.md), [data-model](./docs/spec/data-model.md) |
| M2 Exercise | Exercises, workouts, workout row in Week, workout card and session screen in Today, ad-hoc activity | Built 2026-12-15 (build 0.1.0 (2)), owner testing on the phone | [m2-contract](./docs/spec/m2-contract.md), [product-spec](./docs/spec/product-spec.md) |
| M3 Progress and reminders | Progress tab, local reminders with switches | Built 2026-12-15 (build 0.1.0 (3)), owner testing on the phone | [m3-contract](./docs/spec/m3-contract.md), [product-spec](./docs/spec/product-spec.md) |
| M4 Exercise demos | Exercise catalogue with step-by-step instructions and a looping offline demo | Built 2026-12-15 (build 0.1.0 (4)), owner testing on the phone; source Everkinetic, CC BY-SA 4.0 | [m4-contract](./docs/spec/m4-contract.md), [product-spec](./docs/spec/product-spec.md) |
| Later | Home-screen widget, grocery list, AI nutrition fill, body weight, water | Not Started | |

Cross-cutting docs: [logging](./docs/logging/logging-spec.md), [analytics](./docs/analytics/analytics-spec.md) (off).

**Status vocabulary:** `Not Started` → `Planned` → `In Progress` → `Shipped` → `Blocked` (+ reason) → `Deprecated`.

## Open items (2026-12-15)

- **M2 Exercise built** to `docs/spec/m2-contract.md` (data layer, then Library, Week, Today and the session screen); the owner's phone test of planning and logging a workout week is still open.
- **M3 built** 2026-12-15 to `docs/spec/m3-contract.md` (no migration; new package `expo-notifications`; Progress and Reminders built in parallel). Next: the owner switches reminders on in Profile and checks they fire on the phone; then M4.
- Owner feedback on M1 from real use may come first: fix it before M2.
- Delete the old app's four unused OAuth clients in Google Cloud project `life-on-track-498817` (needs the browser extension on the PC; only the two "Life on Track 2026" clients are in use). Optional: rotate the web client secret (it appeared in one session's tool output) and push it with `supabase config push`.
- Copy the upload keystore and the three `LIFEONTRACK_UPLOAD_*` lines to the Mac (`scp pc:C:/Users/USER/keys/lifeontrack-upload.jks ~/keys/`).
- Small clean-up: two copies of `useKeyboardHeight` become one shared hook (in M2 stage A).
- **M4 built** 2026-12-15 to `docs/spec/m4-contract.md`: 268 bundled exercises (5.4 MB of drawings), editor and session demos, Credits in Profile. Rebuild the catalogue with `node scripts/build-catalogue.cjs <extracted dist folder>` (pinned commit in the script).
- M4 licence check done 2026-12-15: Everkinetic (CC BY-SA 4.0, drawings and steps) chosen by the owner; free-exercise-db's photos are not cleared (its issue 13), so it is not used.

