import type { CheckStatus, CopyMode, FoodEntryKind, FoodSlot } from '../types/domain';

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
    // D. Library (food items and meals)
    food_item_saved: { op: 'create' | 'edit'; has_nutrition: boolean; from: 'library' | 'picker' };
    food_item_removed: undefined;
    meal_saved: { op: 'create' | 'edit'; items: number; from: 'library' | 'picker' };
    meal_removed: undefined;
    favourite_changed: { type: 'food' | 'meal'; on: boolean };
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
};

export type AnalyticsEvent = keyof AnalyticsEvents;

/** The screens sent with `screen()`. */
export type AnalyticsScreen = 'login' | 'today' | 'week' | 'library' | 'profile';

/** Person properties (set on sign-in and when they change). */
export type AnalyticsPerson = Partial<{
    /** The phone's light or dark setting. */
    appearance: 'light' | 'dark';
}>;
