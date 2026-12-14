# Roadmap

**Last updated:** 2026-12-14
Scope and screens: `docs/spec/product-spec.md`.

| Milestone | Contents | Status | Doc |
|---|---|---|---|
| M0 Backbone | Foundation from FridgeOwl (config, build optimisations, release signing, font, `SpringPressable`, `BottomSheet`, `runBusy`, `log`, analytics off, query cache, check scripts and hooks), Supabase project and migrations, Google sign-in, tab shell with empty Today / Week / Library, Profile with sign out, icon and splash | Shipped 2026-12-14 (release build 0.1.0 (1) signs in with Google on the phone and shows the tabs) | [code-architecture](./docs/code-architecture/code-architecture.md), [build](./docs/release/build.md) |
| M1 Food | Food items, meals, Week planner with copy and templates, picker, Today check-off, unplanned food, slot settings | Planned | [product-spec](./docs/spec/product-spec.md), [data-model](./docs/spec/data-model.md) |
| M2 Exercise | Exercises, workouts, workout row in Week, workout card and session screen in Today, ad-hoc activity | Planned | [product-spec](./docs/spec/product-spec.md) |
| M3 Progress and reminders | Progress tab, local reminders with switches | Planned | [product-spec](./docs/spec/product-spec.md) |
| M4 Exercise demos | Exercise catalogue with step-by-step instructions and a looping offline demo | Planned | [product-spec](./docs/spec/product-spec.md) |
| Later | Home-screen widget, grocery list, AI nutrition fill, body weight, water | Not Started | |

Cross-cutting docs: [logging](./docs/logging/logging-spec.md), [analytics](./docs/analytics/analytics-spec.md) (off).

**Status vocabulary:** `Not Started` → `Planned` → `In Progress` → `Shipped` → `Blocked` (+ reason) → `Deprecated`.
