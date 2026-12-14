import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { lastNumbers, listWeekSessions } from '../../services/sessions';
import type { Day, LastNumbers, WorkoutSession } from '../../types/domain';
import { keys, STALE_MS } from './keys';

const NO_SESSIONS: WorkoutSession[] = [];
const NO_LAST: LastNumbers[] = [];

/**
 * The sessions of the seven days starting at `monday`. `sessionOf` is the check-off of a planned workout-row entry;
 * `activitiesOn` is what was done without a plan that day (no plan entry, not skipped), oldest first.
 */
export function useWeekSessions(monday: Day): {
    sessions: WorkoutSession[];
    sessionOf: (planEntryId: string) => WorkoutSession | undefined;
    activitiesOn: (day: Day) => WorkoutSession[];
    isLoading: boolean;
} {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.sessions(uid, monday), queryFn: () => listWeekSessions(monday), enabled: !!uid, staleTime: STALE_MS });
    const sessions = query.data ?? NO_SESSIONS;
    return {
        sessions,
        sessionOf: (planEntryId) => sessions.find((s) => s.plan_entry_id === planEntryId),
        // The service orders by day then creation, so this stays oldest first.
        activitiesOn: (day) => sessions.filter((s) => s.day === day && s.plan_entry_id == null && s.status !== 'skipped'),
        isLoading: !!uid && query.isPending,
    };
}

/** What each exercise did the last time it was logged (done or partial) before `before`. Nothing is requested for no exercises. */
export function useLastNumbers(exerciseIds: string[], before: Day): { lastOf: (exerciseId: string) => LastNumbers | undefined; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const enabled = !!uid && exerciseIds.length > 0;
    const query = useQuery({
        queryKey: keys.lastNumbers(uid, before, exerciseIds),
        queryFn: () => lastNumbers(exerciseIds, before),
        enabled,
        staleTime: STALE_MS,
    });
    const found = query.data ?? NO_LAST;
    return { lastOf: (exerciseId) => found.find((l) => l.exercise_id === exerciseId), isLoading: enabled && query.isPending };
}
