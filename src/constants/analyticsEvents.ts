import type { CheckStatus, CopyMode, FoodEntryKind, FoodSlot, Measure, ReminderType, SessionStatus } from '../types/domain';

/**
 * Every analytics event and its properties (spec: docs/analytics/analytics-spec.md). A typo in a name or a property that
 * isn't listed here does not compile. Properties are counts, durations and fixed values only: never a food or exercise name,
 * anything typed, an email or a token. Renaming or dropping an event breaks its charts: add a changelog line to the spec.
 */
export type AnalyticsEvents = {
    // A. App
    app_ready: { ms: number; signed_in: boolean };
    analytics_capped: { count: number };
    // B. Sign-in
    signin_started: undefined;
    signin_completed: { new_user: boolean };
    signin_failed: { reason: 'cancelled' | 'error' };
    signed_out: undefined;
    // C. Settings
    usage_data_changed: { on: boolean };
    offline_blocked: { action: string };
    slots_changed: { enabled: number };
    // D. Library (food items, meals, and the favourite star of exercises and workouts)
    food_item_saved: { op: 'create' | 'edit'; has_nutrition: boolean; from: 'library' | 'picker' };
    food_item_removed: undefined;
    meal_saved: { op: 'create' | 'edit'; items: number; from: 'library' | 'picker' };
    meal_removed: undefined;
    favourite_changed: { type: 'food' | 'meal' | 'exercise' | 'workout'; on: boolean };
    // E. Week plan
    plan_entry_added: { kind: FoodEntryKind; slot: FoodSlot };
    plan_entry_removed: { slot: FoodSlot };
    day_copied: { days: number; mode: CopyMode };
    week_copied: { mode: CopyMode; entries: number };
    days_cleared: { days: number; entries: number };
    template_saved: { entries: number };
    template_applied: { mode: CopyMode; entries: number };
    template_deleted: undefined;
    // F. Today
    slot_checked: { slot: FoodSlot; status: CheckStatus | 'cleared'; when: 'today' | 'past' };
    extra_added: { kind: FoodEntryKind; slot: FoodSlot };
    // G. Exercise (library, workout row of the plan, sessions)
    exercise_saved: { op: 'create' | 'edit'; measure: Measure; from: 'library' | 'picker'; catalogue: boolean };
    exercise_removed: undefined;
    workout_saved: { op: 'create' | 'edit'; exercises: number; from: 'library' | 'picker' };
    workout_removed: undefined;
    workout_planned: { kind: 'workout' | 'note' };
    workout_unplanned: undefined;
    workout_checked: { status: SessionStatus; how: 'one_tap' | 'sheet' | 'session'; sets: number };
    workout_cleared: undefined;
    activity_logged: { kind: 'workout' | 'exercise'; has_duration: boolean };
    activity_removed: undefined;
    demo_opened: { where: 'editor' | 'session' };
    // H. Reminders (Progress has no events of its own: its screen view is enough)
    reminder_changed: { type: ReminderType; on: boolean };
    notification_permission: { granted: boolean };
    reminder_opened: { type: ReminderType };
    // I. Body (weight and water)
    weight_logged: { op: 'add' | 'edit' | 'remove' };
    water_logged: { glasses: number; goal_met: boolean };
    // J. Calories and steps (M5.1)
    steps_logged: { goal_met: boolean; how: 'typed' | 'added' };
    kcal_target_set: { source: 'typed' | 'helper'; cleared: boolean };
};

export type AnalyticsEvent = keyof AnalyticsEvents;

/** The screens sent with `screen()`. */
export type AnalyticsScreen = 'login' | 'today' | 'week' | 'progress' | 'library' | 'profile';

/** Person properties (set on sign-in and when they change). */
export type AnalyticsPerson = Partial<{
    /** The phone's light or dark setting. */
    appearance: 'light' | 'dark';
}>;
