import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { listWorkouts, removeWorkout, saveWorkout, setWorkoutFavourite } from '../../services/workouts';
import type { Workout, WorkoutInput } from '../../types/domain';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_WORKOUTS: Workout[] = [];

/** Workouts with their exercises in order: `all` includes removed ones (plans still show their names), `live` does not. */
export function useWorkouts(): { all: Workout[]; live: Workout[]; byId: Map<string, Workout>; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.workouts(uid), queryFn: listWorkouts, enabled: !!uid, staleTime: STALE_MS });
    const all = query.data ?? NO_WORKOUTS;
    const live = all.filter((workout) => workout.deleted_at == null);
    const byId = new Map(all.map((workout) => [workout.id, workout]));
    return { all, live, byId, isLoading: !!uid && query.isPending };
}

export function useWorkoutActions(): {
    save: (id: string | null, input: WorkoutInput, from: 'library' | 'picker') => Promise<string | null>;
    setFavourite: (id: string, on: boolean) => Promise<boolean>;
    remove: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        save: (id, input, from) => {
            const op = id ? 'edit' : 'create';
            return act({
                what: 'Saving a workout',
                roots: ['workouts'],
                run: () => saveWorkout(id, input),
                failMessage: "Couldn't save the workout. Try again.",
                onError: (error) => log.error('workout.save.failed', 'Saving a workout failed', { op, error }),
                onSuccess: () => track('workout_saved', { op, exercises: input.items.length, from }),
            });
        },
        setFavourite: async (id, on) => {
            const result = await act({
                what: 'Changing a favourite',
                roots: ['workouts'],
                run: async () => {
                    await setWorkoutFavourite(id, on);
                    return true;
                },
                failMessage: "Couldn't change the favourite. Try again.",
                onError: (error) => log.error('workout.save.failed', 'Changing a workout favourite failed', { op: 'favourite', error }),
                onSuccess: () => track('favourite_changed', { type: 'workout', on }),
            });
            return result !== null;
        },
        remove: async (id) => {
            const result = await act({
                what: 'Removing a workout',
                roots: ['workouts'],
                run: async () => {
                    await removeWorkout(id);
                    return true;
                },
                failMessage: "Couldn't remove the workout. Try again.",
                onError: (error) => log.error('workout.remove.failed', 'Removing a workout failed', { error }),
                onSuccess: () => track('workout_removed'),
            });
            return result !== null;
        },
    };
}
