import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { createExercise, listExercises, removeExercise, setExerciseFavourite, updateExercise } from '../../services/exercises';
import type { Exercise, ExerciseInput } from '../../types/domain';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_EXERCISES: Exercise[] = [];

/** Exercises: `all` includes removed ones (workouts and history still show their names), `live` does not; `byId` covers `all`. */
export function useExercises(): { all: Exercise[]; live: Exercise[]; byId: Map<string, Exercise>; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.exercises(uid), queryFn: listExercises, enabled: !!uid, staleTime: STALE_MS });
    const all = query.data ?? NO_EXERCISES;
    const live = all.filter((exercise) => exercise.deleted_at == null);
    const byId = new Map(all.map((exercise) => [exercise.id, exercise]));
    return { all, live, byId, isLoading: !!uid && query.isPending };
}

export function useExerciseActions(): {
    save: (id: string | null, input: ExerciseInput, from: 'library' | 'picker') => Promise<Exercise | null>;
    setFavourite: (id: string, on: boolean) => Promise<boolean>;
    remove: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        save: (id, input, from) => {
            const op = id ? 'edit' : 'create';
            return act({
                what: 'Saving an exercise',
                roots: ['exercises'],
                run: () => (id ? updateExercise(id, input) : createExercise(input)),
                failMessage: "Couldn't save the exercise. Try again.",
                onError: (error) => log.error('exercise.save.failed', 'Saving an exercise failed', { op, error }),
                onSuccess: () => track('exercise_saved', { op, measure: input.measure, from, catalogue: input.catalogue_id != null }),
            });
        },
        setFavourite: async (id, on) => {
            const result = await act({
                what: 'Changing a favourite',
                roots: ['exercises'],
                run: async () => {
                    await setExerciseFavourite(id, on);
                    return true;
                },
                failMessage: "Couldn't change the favourite. Try again.",
                onError: (error) => log.error('exercise.save.failed', 'Changing an exercise favourite failed', { op: 'favourite', error }),
                onSuccess: () => track('favourite_changed', { type: 'exercise', on }),
            });
            return result !== null;
        },
        remove: async (id) => {
            const result = await act({
                what: 'Removing an exercise',
                // Workouts and history look exercises up by id in this list, where a removed one shows as removed.
                roots: ['exercises'],
                run: async () => {
                    await removeExercise(id);
                    return true;
                },
                failMessage: "Couldn't remove the exercise. Try again.",
                onError: (error) => log.error('exercise.remove.failed', 'Removing an exercise failed', { error }),
                onSuccess: () => track('exercise_removed'),
            });
            return result !== null;
        },
    };
}
