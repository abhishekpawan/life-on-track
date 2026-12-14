import { supabase } from '../lib/supabase';
import type { FoodSlot, Meal, MealInput, MealItem } from '../types/domain';
import { readAll } from './paging';

type MealRow = Omit<Meal, 'slots' | 'items'> & { slots: string[]; meal_items: MealItem[] | null };

/** The one cast per service: `slots` narrowed to the food slots, `meal_items` renamed to `items` and put in order. */
function toMeal({ meal_items, slots, ...rest }: MealRow): Meal {
    const items = [...(meal_items ?? [])].sort((a, b) => a.position - b.position);
    return { ...rest, slots: slots as FoodSlot[], items };
}

/** Every meal, removed ones included, with its items in order. */
export async function listMeals(): Promise<Meal[]> {
    const rows = await readAll<MealRow>((from, to) =>
        supabase
            .from('meals')
            .select('*, meal_items(food_item_id, servings, position)')
            .order('name', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to)
    );
    return rows.map(toMeal);
}

/** Creates (`id` null) or updates a meal and replaces its items in one call (RPC `save_meal`). Returns the meal id. */
export async function saveMeal(id: string | null, input: MealInput): Promise<string> {
    const { data, error } = await supabase.rpc('save_meal', {
        p_id: id,
        p_name: input.name.trim(),
        p_slots: input.slots,
        p_notes: input.notes?.trim() || null,
        p_is_favourite: input.is_favourite,
        p_items: input.items.map((i) => ({ food_item_id: i.food_item_id, servings: i.servings })),
    });
    if (error) throw error;
    return data as string;
}

export async function setMealFavourite(id: string, on: boolean): Promise<void> {
    const { error } = await supabase.from('meals').update({ is_favourite: on }).eq('id', id);
    if (error) throw error;
}

/** Soft delete: sets `deleted_at`. Plans that use it keep it, marked as removed. */
export async function removeMeal(id: string): Promise<void> {
    const { error } = await supabase.from('meals').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
