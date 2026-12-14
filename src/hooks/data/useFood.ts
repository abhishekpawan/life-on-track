import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { createFoodItem, listFoodItems, removeFoodItem, setFoodFavourite, updateFoodItem } from '../../services/foodItems';
import type { FoodItem, FoodItemInput } from '../../types/domain';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_ITEMS: FoodItem[] = [];

/** Food items: `all` includes removed ones (past plans still show their names), `live` does not; `byId` covers `all`. */
export function useFoodItems(): { all: FoodItem[]; live: FoodItem[]; byId: Map<string, FoodItem>; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.foodItems(uid), queryFn: listFoodItems, enabled: !!uid, staleTime: STALE_MS });
    const all = query.data ?? NO_ITEMS;
    const live = all.filter((item) => item.deleted_at == null);
    const byId = new Map(all.map((item) => [item.id, item]));
    return { all, live, byId, isLoading: !!uid && query.isPending };
}

export function useFoodActions(): {
    save: (id: string | null, input: FoodItemInput, from: 'library' | 'picker') => Promise<FoodItem | null>;
    setFavourite: (id: string, on: boolean) => Promise<boolean>;
    remove: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        save: (id, input, from) => {
            const op = id ? 'edit' : 'create';
            return act({
                what: 'Saving a food item',
                roots: ['food-items'],
                run: () => (id ? updateFoodItem(id, input) : createFoodItem(input)),
                failMessage: "Couldn't save the food item. Try again.",
                onError: (error) => log.error('food.save.failed', 'Saving a food item failed', { op, error }),
                onSuccess: () => track('food_item_saved', { op, has_nutrition: input.kcal != null || input.protein_g != null, from }),
            });
        },
        setFavourite: async (id, on) => {
            const result = await act({
                what: 'Changing a favourite',
                roots: ['food-items'],
                run: async () => {
                    await setFoodFavourite(id, on);
                    return true;
                },
                failMessage: "Couldn't change the favourite. Try again.",
                onError: (error) => log.error('food.save.failed', 'Changing a food favourite failed', { op: 'favourite', error }),
                onSuccess: () => track('favourite_changed', { type: 'food', on }),
            });
            return result !== null;
        },
        remove: async (id) => {
            const result = await act({
                what: 'Removing a food item',
                // Meals list their items by food item, and a removed one shows as removed there.
                roots: ['food-items', 'meals'],
                run: async () => {
                    await removeFoodItem(id);
                    return true;
                },
                failMessage: "Couldn't remove the food item. Try again.",
                onError: (error) => log.error('food.remove.failed', 'Removing a food item failed', { error }),
                onSuccess: () => track('food_item_removed'),
            });
            return result !== null;
        },
    };
}
