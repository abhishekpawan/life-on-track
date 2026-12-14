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
};

export type AnalyticsEvent = keyof AnalyticsEvents;

/** The screens sent with `screen()`. */
export type AnalyticsScreen = 'login' | 'today' | 'week' | 'library' | 'profile';

/** Person properties (set on sign-in and when they change). */
export type AnalyticsPerson = Partial<{
    /** The phone's light or dark setting. */
    appearance: 'light' | 'dark';
}>;
