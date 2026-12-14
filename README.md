# Life on Track

**Last updated:** 2026-12-14

A personal Android app (React Native, Expo SDK 58) to plan meals and workouts a week ahead and tick them off day by day. Built for one user, installed directly (no store listing), on Supabase with Google sign-in. Black and white with a yin-yang as its one motif; follows the phone's light or dark setting.

**Status:** M0 (backbone) in progress: Google sign-in, the three tabs (Today, Week, Library) as empty screens, Profile with sign out, icon and splash. Food planning is M1. See `ROADMAP.md`.

## Run it

Build and install on the phone: `docs/release/build.md` (`.env`, `npx expo prebuild -p android --clean`, `./gradlew assembleRelease`, `adb install -r`). Development build with Metro: `npm run android`. Google Sign-In needs a development or release build, not Expo Go.

## Docs

| What | Where |
|---|---|
| Rules for working in the repo | `CLAUDE.md` |
| Product scope, screens, milestones | `docs/spec/product-spec.md` |
| Database | `docs/spec/data-model.md`, `supabase/migrations/` |
| Architecture | `docs/code-architecture/code-architecture.md` |
| Build, signing, Google Sign-In | `docs/release/build.md` |
| Failure log | `docs/logging/logging-spec.md` |
| Product analytics (off) | `docs/analytics/analytics-spec.md` |
| What changed, what is next | `CHANGELOG.md`, `ROADMAP.md` |

Checks (also run by the pre-commit hook in `.githooks/`): `./scripts/check-logging.sh`, `check-analytics.sh`, `check-icons.sh`, `check-secrets.sh`.

## Two computers

The repo is worked on from the home PC and the MacBook: pull before starting, commit and push when done. `.env` and the signing keystore never go into git; copy them between machines by hand.
