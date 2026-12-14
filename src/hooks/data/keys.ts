import type { Day } from '../../types/domain';

/**
 * Query keys of the M1 data (all persisted: the roots are in `PERSISTED_QUERY_ROOTS`, src/lib/queryClient.ts). Every key
 * starts `[root, userId]`, so one `invalidateQueries({ queryKey: [root, uid] })` reaches all of a root's queries.
 */
export const keys = {
    settings: (uid: string | undefined) => ['settings', uid] as const,
    foodItems: (uid: string | undefined) => ['food-items', uid] as const,
    meals: (uid: string | undefined) => ['meals', uid] as const,
    plan: (uid: string | undefined, monday: Day) => ['plan', uid, monday] as const,
    checks: (uid: string | undefined, monday: Day) => ['checks', uid, monday] as const,
    templates: (uid: string | undefined) => ['templates', uid] as const,
};

/** The first part of a key; what an action invalidates. */
export type QueryRoot = 'settings' | 'food-items' | 'meals' | 'plan' | 'checks' | 'templates';

/** How long loaded data counts as fresh (it is refetched in the background after this). */
export const STALE_MS = 60_000;
