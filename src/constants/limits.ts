/**
 * The limits the database enforces as check constraints, mirrored here so forms can stop a bad value before the server
 * does (supabase/migrations/002_food_and_plans.sql, 003_exercise.sql, 004_templates_and_copy.sql). Change both together:
 * a number here that is looser than the database gives the user a server error, a stricter one a needless refusal.
 * Constants only; the forms that use them arrive from M1.
 */

/** A range with both ends inclusive, as in `BETWEEN min AND max`. */
export type Range = { readonly min: number; readonly max: number };

// ---- Library: food items and meals (002) ----
export const FOOD_NAME_MAX = 60;
export const FOOD_SERVING_MAX = 30;
export const FOOD_NOTES_MAX = 500;
export const KCAL: Range = { min: 0, max: 5000 };
export const PROTEIN_G: Range = { min: 0, max: 500 };

export const MEAL_NAME_MAX = 60;
export const MEAL_NOTES_MAX = 500;
/** Food items in one meal: `position` is 0 to 29. */
export const MEAL_ITEMS_MAX = 30;
/** Servings of a food item in a meal or a plan entry: more than 0, at most 20 (steps of 0.5 in the stepper). */
export const SERVINGS_MAX = 20;
export const SERVINGS_STEP = 0.5;

// ---- Plan (002) ----
/** A note in a plan, a swap or an extra ("Eating out"): 1 to 60 characters after trimming. */
export const PLAN_NOTE_MAX = 60;
/** Entries in one day and slot: `position` is 0 to 19. */
export const PLAN_ENTRIES_PER_SLOT_MAX = 20;
/** Days the app accepts (`day BETWEEN '2024-01-01' AND '2100-01-01'`). */
export const DAY_MIN = '2024-01-01';
export const DAY_MAX = '2100-01-01';

// ---- Exercise (003) ----
export const EXERCISE_NAME_MAX = 60;
export const EXERCISE_NOTES_MAX = 1000;
export const EXERCISE_CATALOGUE_ID_MAX = 80;
export const WORKOUT_NAME_MAX = 60;
export const WORKOUT_NOTES_MAX = 500;
/** Exercises in one workout: `position` is 0 to 29. */
export const WORKOUT_EXERCISES_MAX = 30;
export const TARGET_SETS: Range = { min: 1, max: 20 };
export const TARGET_REPS: Range = { min: 1, max: 500 };
export const WEIGHT_KG: Range = { min: 0, max: 500 };
/** A timed target, in seconds (up to 6 hours). */
export const TARGET_SECONDS: Range = { min: 1, max: 21_600 };
/** A distance target, in metres (up to 200 km). */
export const TARGET_DISTANCE_M: Range = { min: 1, max: 200_000 };
export const REST_SECONDS: Range = { min: 0, max: 900 };

// ---- Workout sessions (003) ----
export const SESSION_DURATION_MIN: Range = { min: 1, max: 600 };
export const SESSION_NOTE_MAX = 200;
/** Sets logged for one exercise in a session. */
export const SESSION_SET_NO: Range = { min: 1, max: 50 };
export const SET_REPS: Range = { min: 0, max: 1000 };
export const SET_SECONDS: Range = { min: 0, max: 21_600 };
export const SET_DISTANCE_M: Range = { min: 0, max: 200_000 };

// ---- Templates (004) ----
export const TEMPLATE_NAME_MAX = 40;

// ---- Body weight and water (006) ----
/** A body weight in kilograms, one decimal (WEIGHT_KG above is a lifted weight). */
export const BODY_WEIGHT_KG: Range = { min: 20, max: 400 };
/** Glasses on one day. */
export const WATER_GLASSES: Range = { min: 0, max: 40 };
/** The daily water goal, in glasses. */
export const WATER_GOAL: Range = { min: 1, max: 30 };
/** The size of one glass, in ml. */
export const GLASS_ML: Range = { min: 50, max: 1000 };

// ---- Calorie target (007) ----
/** The daily calorie target, kcal. */
export const KCAL_TARGET: Range = { min: 800, max: 6000 };
/** Height in cm, one decimal. */
export const HEIGHT_CM: Range = { min: 100, max: 250 };
/** The earliest birth date the database takes ('YYYY-MM-DD'). */
export const BIRTH_DATE_MIN = '1900-01-01';
/** The target weight uses BODY_WEIGHT_KG. Weekly loss pace in kg, two decimals. */
export const WEEKLY_LOSS_KG: Range = { min: 0.1, max: 1 };

// ---- Steps (008) ----
/** Steps on one day. */
export const STEPS_DAY: Range = { min: 0, max: 100_000 };
/** The daily step goal. */
export const STEP_GOAL: Range = { min: 500, max: 100_000 };
