import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { removeSession, saveSession } from '../../services/sessions';
import type { SessionHow, SessionInput } from '../../types/domain';
import { useAction } from './useAction';

export function useSessionActions(): {
    save: (id: string | null, input: SessionInput, how: SessionHow) => Promise<string | null>;
    remove: (id: string, what: 'check' | 'activity') => Promise<boolean>;
} {
    const act = useAction();
    return {
        // A planned workout has one session: saving again for the same plan entry updates it (the database finds it).
        save: (id, input, how) =>
            act({
                what: 'Saving your workout',
                roots: ['sessions'],
                run: () => saveSession(id, input),
                failMessage: "Couldn't save the workout. Try again.",
                onError: (error) => log.error('session.save.failed', 'Saving a workout session failed', { op: how, error }),
                onSuccess: () => {
                    if (how === 'activity') {
                        track('activity_logged', { kind: input.workout_id ? 'workout' : 'exercise', has_duration: input.duration_min != null });
                    } else {
                        track('workout_checked', { status: input.status, how, sets: input.sets.length });
                    }
                },
            }),
        remove: async (id, what) => {
            const result = await act({
                what: what === 'check' ? 'Clearing the workout' : 'Removing the activity',
                roots: ['sessions'],
                run: async () => {
                    await removeSession(id);
                    return true;
                },
                failMessage: what === 'check' ? "Couldn't clear the workout. Try again." : "Couldn't remove the activity. Try again.",
                onError: (error) => log.error('session.remove.failed', 'Removing a workout session failed', { op: what, error }),
                onSuccess: () => {
                    if (what === 'check') track('workout_cleared');
                    else track('activity_removed');
                },
            });
            return result !== null;
        },
    };
}
