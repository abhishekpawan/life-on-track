import type { Day } from '../../types/domain';

/**
 * Query keys of the app's data (all persisted: the roots are in `PERSISTED_QUERY_ROOTS`, src/lib/queryClient.ts). Every key
 * starts `[root, userId]`, so one `invalidateQueries({ queryKey: [root, uid] })` reaches all of a root's queries.
 */
export const keys = {
    settings: (uid: string | undefined) => ['settings', uid] as const,
    foodItems: (uid: string | undefined) => ['food-items', uid] as const,
    meals: (uid: string | undefined) => ['meals', uid] as const,
    plan: (uid: string | undefined, monday: Day) => ['plan', uid, monday] as const,
    checks: (uid: string | undefined, monday: Day) => ['checks', uid, monday] as const,
    templates: (uid: string | undefined) => ['templates', uid] as const,
    exercises: (uid: string | undefined) => ['exercises', uid] as const,
    workouts: (uid: string | undefined) => ['workouts', uid] as const,
    sessions: (uid: string | undefined, monday: Day) => ['sessions', uid, monday] as const,
    /** "Last time's numbers": `exerciseIds` are sorted and joined by ',' so the same set of exercises is one key. */
    lastNumbers: (uid: string | undefined, before: Day, exerciseIds: readonly string[]) =>
        ['sessions', uid, 'last', before, [...exerciseIds].sort().join(',')] as const,
    /** Progress: the plan, checks, eaten entries and sessions of `from`..`to` (at most 100 days). Not invalidated by actions. */
    progress: (uid: string | undefined, from: Day, to: Day) => ['progress', uid, from, to] as const,
    /** Body weights and water glasses of `from`..`to` (M5); one root, so a body action refreshes Today and Progress alike. */
    weights: (uid: string | undefined, from: Day, to: Day) => ['body', uid, 'weights', from, to] as const,
    water: (uid: string | undefined, from: Day, to: Day) => ['body', uid, 'water', from, to] as const,
    /** Steps of `from`..`to` (M5.1), same `body` root. */
    steps: (uid: string | undefined, from: Day, to: Day) => ['body', uid, 'steps', from, to] as const,
};

/** The first part of a key; what an action invalidates. */
export type QueryRoot = 'settings' | 'food-items' | 'meals' | 'plan' | 'checks' | 'templates' | 'exercises' | 'workouts' | 'sessions' | 'progress' | 'body';

/** How long loaded data counts as fresh (it is refetched in the background after this). */
export const STALE_MS = 60_000;
