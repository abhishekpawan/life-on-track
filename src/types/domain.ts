/**
 * The app's own types for M1 (food), M2 (exercise) and the shared plan. Rows come from the generated `database.ts`; the text columns that the
 * database restricts with check constraints are narrowed here to their unions. This file is the contract between the data
 * layer (src/services, src/hooks/data) and the screens: change it only on purpose, with the migrations.
 */
import type { Tables } from './database';

/** A local calendar date, 'YYYY-MM-DD' (the user's own day, never UTC). */
export type Day = string;

export type FoodSlot = 'breakfast' | 'lunch' | 'snacks' | 'dinner';
/** The food slots in the order of a day. */
export const FOOD_SLOTS: readonly FoodSlot[] = ['breakfast', 'lunch', 'snacks', 'dinner'];
export const SLOT_LABEL: Record<FoodSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', snacks: 'Snacks', dinner: 'Dinner' };

/** Every slot of plan_entries: the four food slots and the workout row (M2). */
export type PlanSlot = FoodSlot | 'workout';

export type FoodEntryKind = 'meal' | 'food' | 'note';
export type PlanEntryKind = FoodEntryKind | 'workout';

export type CheckStatus = 'as_planned' | 'swapped' | 'skipped';
export type CopyMode = 'fill' | 'replace';

export type UserSettings = Omit<Tables<'user_settings'>, 'slots_enabled' | 'sex' | 'activity_level'> & {
    slots_enabled: FoodSlot[];
    /** M5.1: the calorie helper's inputs (null = not set). */
    sex: Sex | null;
    activity_level: ActivityLevel | null;
};
/** What Profile may change. Times are 'HH:MM' (the database returns 'HH:MM:SS'; both are accepted on write). */
export type SettingsPatch = Partial<
    Pick<
        UserSettings,
        | 'slots_enabled'
        | 'breakfast_time'
        | 'lunch_time'
        | 'snacks_time'
        | 'dinner_time'
        | 'remind_slots'
        | 'remind_plan_week'
        | 'remind_workout'
        | 'workout_reminder_time'
        | 'track_weight'
        | 'track_water'
        | 'water_goal'
        | 'glass_ml'
        | 'kcal_target'
        | 'height_cm'
        | 'birth_date'
        | 'sex'
        | 'activity_level'
        | 'goal_weight_kg'
        | 'weekly_loss_kg'
        | 'track_steps'
        | 'step_goal'
    >
>;

/** A food item; `deleted_at` set means removed (still shown by name in past plans). */
export type FoodItem = Tables<'food_items'>;
export type FoodItemInput = {
    name: string;
    serving: string | null;
    kcal: number | null;
    protein_g: number | null;
    notes: string | null;
    is_favourite: boolean;
};

export type MealItem = { food_item_id: string; servings: number; position: number };
export type Meal = Omit<Tables<'meals'>, 'slots'> & { slots: FoodSlot[]; items: MealItem[] };
export type MealInput = {
    name: string;
    slots: FoodSlot[];
    notes: string | null;
    is_favourite: boolean;
    /** In display order. */
    items: { food_item_id: string; servings: number }[];
};

export type PlanEntry = Omit<Tables<'plan_entries'>, 'slot' | 'kind'> & { slot: PlanSlot; kind: PlanEntryKind };

/** What the picker returns, and what a plan entry, a swap or an extra is made from. */
export type FoodChoice =
    | { kind: 'meal'; meal_id: string }
    | { kind: 'food'; food_item_id: string; servings: number }
    | { kind: 'note'; note: string };

export type SlotCheck = Omit<Tables<'slot_checks'>, 'slot' | 'status'> & { slot: FoodSlot; status: CheckStatus };
export type EatenEntry = Omit<Tables<'eaten_entries'>, 'slot' | 'kind' | 'reason'> & {
    slot: FoodSlot;
    kind: FoodEntryKind;
    reason: 'swap' | 'extra';
};

export type WeekTemplate = Tables<'week_templates'>;

/** Anything a plan entry is made from: a food pick, or a workout (the workout row only). */
export type PlanChoice = FoodChoice | { kind: 'workout'; workout_id: string };

/** Calories and protein of an entry, a meal or a day. `partial` is true when some food in it has no value. */
export type Nutrition = { kcal: number; protein_g: number; partial: boolean; any: boolean };

// ---- M2: exercise ----

export type ExerciseKind = 'strength' | 'cardio' | 'mobility' | 'sport' | 'other';
export const EXERCISE_KINDS: readonly ExerciseKind[] = ['strength', 'cardio', 'mobility', 'sport', 'other'];
export const EXERCISE_KIND_LABEL: Record<ExerciseKind, string> = {
    strength: 'Strength',
    cardio: 'Cardio',
    mobility: 'Mobility',
    sport: 'Sport',
    other: 'Other',
};

/** How an exercise is counted: which target and set fields mean something for it. */
export type Measure = 'reps' | 'reps_weight' | 'time' | 'distance';
export const MEASURES: readonly Measure[] = ['reps', 'reps_weight', 'time', 'distance'];
export const MEASURE_LABEL: Record<Measure, string> = { reps: 'Reps', reps_weight: 'Reps + weight', time: 'Time', distance: 'Distance' };

/** An exercise; `deleted_at` set means removed (still shown by name in workouts and history). */
export type Exercise = Omit<Tables<'exercises'>, 'kind' | 'measure'> & { kind: ExerciseKind; measure: Measure };
export type ExerciseInput = {
    name: string;
    kind: ExerciseKind;
    measure: Measure;
    notes: string | null;
    is_favourite: boolean;
    /** The catalogue entry whose drawings and steps it shows (M4), or null. */
    catalogue_id: string | null;
};

/**
 * A workout's target for one exercise. Which fields count depends on the exercise's measure (reps: sets, reps; reps_weight:
 * sets, reps, kg; time: sets, seconds; distance: metres); null = not set. Rest applies between sets.
 */
export type WorkoutTarget = {
    target_sets: number | null;
    target_reps: number | null;
    target_weight_kg: number | null;
    target_seconds: number | null;
    target_distance_m: number | null;
    rest_seconds: number | null;
};
/** One exercise of a workout, in order. An exercise is in a workout at most once (set numbers are per exercise). */
export type WorkoutItem = WorkoutTarget & { exercise_id: string; position: number };
export type Workout = Tables<'workouts'> & { items: WorkoutItem[] };
export type WorkoutInput = {
    name: string;
    notes: string | null;
    is_favourite: boolean;
    /** In display order. */
    items: (WorkoutTarget & { exercise_id: string })[];
};

export type SessionStatus = 'done' | 'partial' | 'skipped';
/** One logged set. `set_no` counts from 1 per exercise in a session. Fields as in `WorkoutTarget`. */
export type SessionSet = {
    exercise_id: string;
    set_no: number;
    reps: number | null;
    weight_kg: number | null;
    seconds: number | null;
    distance_m: number | null;
};
/**
 * A planned workout-row entry checked off (`plan_entry_id` set: a workout or a note), or an activity done without a plan
 * (`plan_entry_id` null: a whole workout by `workout_id`, or one exercise named by its one set). Sets sorted by set_no.
 */
export type WorkoutSession = Omit<Tables<'workout_sessions'>, 'status'> & { status: SessionStatus; sets: SessionSet[] };
export type SessionInput = {
    day: Day;
    plan_entry_id: string | null;
    workout_id: string | null;
    status: SessionStatus;
    duration_min: number | null;
    note: string | null;
    sets: SessionSet[];
};
/** How a session was saved (analytics and the failure log's `op`). */
export type SessionHow = 'one_tap' | 'sheet' | 'session' | 'activity';

/** "Last time's numbers": an exercise's sets in the latest done or partial session before a day. */
export type LastNumbers = { exercise_id: string; day: Day; sets: SessionSet[] };

/** What the workout row of a day is planned with (the workout picker in plan mode). */
export type WorkoutPlanChoice = { kind: 'workout'; workout_id: string } | { kind: 'note'; note: string };
/** An activity done without a plan (the workout picker in activity mode). */
export type ActivityChoice = { kind: 'workout'; workout_id: string } | { kind: 'exercise'; exercise_id: string };

// ------------------------------------------------------------------------------------------------------------------------
// M3: progress and reminders (docs/spec/m3-contract.md)
// ------------------------------------------------------------------------------------------------------------------------

/** A session without its sets: all Progress needs. */
export type SessionSummary = Pick<WorkoutSession, 'id' | 'day' | 'plan_entry_id' | 'workout_id' | 'status'>;

/** Everything Progress reads for a range of days (`from` to `to`, both included). */
export type RangeData = { entries: PlanEntry[]; checks: SlotCheck[]; eaten: EatenEntry[]; sessions: SessionSummary[] };

/**
 * How a day went. "Followed" = a planned food slot checked as planned or swapped, a planned workout-row entry done or partly.
 * `future`: after today. `empty`: nothing planned. `open`: today, not everything followed yet. `on_track`: everything planned
 * was followed. `partly`: a past day with some followed. `missed`: a past day with plans and nothing followed.
 */
export type DayResult = 'future' | 'empty' | 'open' | 'on_track' | 'partly' | 'missed';

export type DaySummary = {
    day: Day;
    /** Food slots with at least one plan entry, and how those were checked (an unchecked one is in none of the three). */
    slotsPlanned: number;
    asPlanned: number;
    swapped: number;
    skipped: number;
    /** Workout-row entries (workouts and notes); `workoutsDone` counts done and partial sessions, `workoutsSkipped` skipped ones. */
    workoutsPlanned: number;
    workoutsDone: number;
    workoutsSkipped: number;
    /** Activities logged without a plan (not skipped). */
    activities: number;
    /** What was eaten that day, every food slot (data-model, "Eaten in a food slot"). */
    nutrition: Nutrition;
    result: DayResult;
};

export type WeekSummary = {
    monday: Day;
    /**
     * Counted: the days before today in full, and today's items only once they are checked (so an unchecked item today never
     * lowers the week). Future days count nothing.
     */
    slotsPlanned: number;
    asPlanned: number;
    swapped: number;
    workoutsPlanned: number;
    workoutsDone: number;
    /** (asPlanned + swapped) and asPlanned as a whole percentage of slotsPlanned; null when slotsPlanned is 0. */
    followedPct: number | null;
    onPlanPct: number | null;
    /** Days of the week whose result is `on_track`. */
    daysOnTrack: number;
    /** Average a day over the week's days before today that have any value; null when there are none. */
    kcalAvg: number | null;
    proteinAvg: number | null;
    nutritionDays: number;
    /** Some counted day had food with no value (show "1,850 kcal+"). */
    nutritionPartial: boolean;
};

/** A calendar month, 'YYYY-MM'. */
export type Month = string;

/** The three reminder switches in Profile (user_settings.remind_slots, remind_plan_week, remind_workout). */
export type ReminderType = 'slots' | 'plan_week' | 'workout';

/** One local notification the app wants scheduled. `id` is stable for the same reminder (e.g. "slot:2026-12-15:lunch"). */
export type PlannedReminder = { id: string; type: ReminderType; day: Day; at: Date; title: string; body: string };

// ------------------------------------------------------------------------------------------------------------------------
// M4: exercise demos (docs/spec/m4-contract.md)
// ------------------------------------------------------------------------------------------------------------------------

/**
 * One exercise of the bundled catalogue (Everkinetic, CC BY-SA 4.0): its steps and two drawings (start and end position) that
 * loop as its demo. `id` ("ek-0042") is what `exercises.catalogue_id` stores. Muscles and equipment are lower-case words.
 */
export type CatalogueExercise = {
    id: string;
    name: string;
    kind: ExerciseKind;
    measure: Measure;
    primary: string[];
    secondary: string[];
    equipment: string[];
    steps: string[];
};

// ------------------------------------------------------------------------------------------------------------------------
// M5: body weight and water (docs/spec/m5-contract.md)
// ------------------------------------------------------------------------------------------------------------------------

/** One day's weight (at most one per day), kilograms with one decimal. */
export type BodyWeight = { day: Day; kg: number };
/** The glasses of water drunk on a day (a day with no row counts as 0). */
export type WaterDay = { day: Day; glasses: number };

// M5.1: calorie target and steps (docs/spec/m5-1-contract.md)

export type Sex = 'female' | 'male';
export const SEXES: readonly Sex[] = ['female', 'male'];
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export const ACTIVITY_LEVELS: readonly ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];
/** Steps typed for a day (0 when the day has no row). */
export type StepDay = { day: Day; steps: number };
