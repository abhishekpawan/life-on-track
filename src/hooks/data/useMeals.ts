import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { listMeals, removeMeal, saveMeal, setMealFavourite } from '../../services/meals';
import type { Meal, MealInput } from '../../types/domain';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_MEALS: Meal[] = [];

/** Meals with their items in order: `all` includes removed ones (past plans still show their names), `live` does not. */
export function useMeals(): { all: Meal[]; live: Meal[]; byId: Map<string, Meal>; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.meals(uid), queryFn: listMeals, enabled: !!uid, staleTime: STALE_MS });
    const all = query.data ?? NO_MEALS;
    const live = all.filter((meal) => meal.deleted_at == null);
    const byId = new Map(all.map((meal) => [meal.id, meal]));
    return { all, live, byId, isLoading: !!uid && query.isPending };
}

export function useMealActions(): {
    save: (id: string | null, input: MealInput, from: 'library' | 'picker') => Promise<string | null>;
    setFavourite: (id: string, on: boolean) => Promise<boolean>;
    remove: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        save: (id, input, from) => {
            const op = id ? 'edit' : 'create';
            return act({
                what: 'Saving a meal',
                roots: ['meals'],
                run: () => saveMeal(id, input),
                failMessage: "Couldn't save the meal. Try again.",
                onError: (error) => log.error('meal.save.failed', 'Saving a meal failed', { op, error }),
                onSuccess: () => track('meal_saved', { op, items: input.items.length, from }),
            });
        },
        setFavourite: async (id, on) => {
            const result = await act({
                what: 'Changing a favourite',
                roots: ['meals'],
                run: async () => {
                    await setMealFavourite(id, on);
                    return true;
                },
                failMessage: "Couldn't change the favourite. Try again.",
                onError: (error) => log.error('meal.save.failed', 'Changing a meal favourite failed', { op: 'favourite', error }),
                onSuccess: () => track('favourite_changed', { type: 'meal', on }),
            });
            return result !== null;
        },
        remove: async (id) => {
            const result = await act({
                what: 'Removing a meal',
                roots: ['meals'],
                run: async () => {
                    await removeMeal(id);
                    return true;
                },
                failMessage: "Couldn't remove the meal. Try again.",
                onError: (error) => log.error('meal.remove.failed', 'Removing a meal failed', { error }),
                onSuccess: () => track('meal_removed'),
            });
            return result !== null;
        },
    };
}
