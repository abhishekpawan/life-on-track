# Roadmap

**Last updated:** 2026-12-14
Scope and screens: `docs/spec/product-spec.md`.

| Milestone | Contents | Status | Doc |
|---|---|---|---|
| M0 Backbone | Foundation from FridgeOwl (config, build optimisations, release signing, font, `SpringPressable`, `BottomSheet`, `runBusy`, `log`, analytics off, query cache, check scripts and hooks), Supabase project and migrations, Google sign-in, tab shell with empty Today / Week / Library, Profile with sign out, icon and splash | Shipped 2026-12-14 (release build 0.1.0 (1) signs in with Google on the phone and shows the tabs) | [code-architecture](./docs/code-architecture/code-architecture.md), [build](./docs/release/build.md) |
| M1 Food | Food items, meals, Week planner with copy and templates, picker, Today check-off, unplanned food, slot settings | Built 2026-12-14, installed on the phone, owner testing (checked on the phone: add food, plan it, one-tap tick, long-press sheet, Back closes sheets; not yet: meal editor, copy/templates, swaps, dark mode) | [product-spec](./docs/spec/product-spec.md), [data-model](./docs/spec/data-model.md) |
| M2 Exercise | Exercises, workouts, workout row in Week, workout card and session screen in Today, ad-hoc activity | Planned | [product-spec](./docs/spec/product-spec.md) |
| M3 Progress and reminders | Progress tab, local reminders with switches | Planned | [product-spec](./docs/spec/product-spec.md) |
| M4 Exercise demos | Exercise catalogue with step-by-step instructions and a looping offline demo | Planned | [product-spec](./docs/spec/product-spec.md) |
| Later | Home-screen widget, grocery list, AI nutrition fill, body weight, water | Not Started | |

Cross-cutting docs: [logging](./docs/logging/logging-spec.md), [analytics](./docs/analytics/analytics-spec.md) (off).

**Status vocabulary:** `Not Started` → `Planned` → `In Progress` → `Shipped` → `Blocked` (+ reason) → `Deprecated`.

## Open items (2026-12-14)

- **M2 Exercise is next.** Build it the way M1 was built: a contract doc first (`docs/spec/m1-contract.md` is the model: data-layer API, shared components with fixed props, file ownership, events, screen specs), then one stage-A agent for services and hooks, then parallel UI agents with disjoint files, then a phone check by the orchestrator. The database for M2 is already live (migration 003).
- Owner feedback on M1 from real use may come first: fix it before M2.
- Delete the old app's four unused OAuth clients in Google Cloud project `life-on-track-498817` (needs the browser extension on the PC; only the two "Life on Track 2026" clients are in use). Optional: rotate the web client secret (it appeared in one session's tool output) and push it with `supabase config push`.
- Copy the upload keystore and the three `LIFEONTRACK_UPLOAD_*` lines to the Mac (`scp pc:C:/Users/USER/keys/lifeontrack-upload.jks ~/keys/`).
- Small clean-up: two copies of `useKeyboardHeight` (`src/components/library/`, `src/components/plan/`) should become one shared hook.
- M4 (exercise demos): check licences before choosing a source (free-exercise-db is the first candidate).

