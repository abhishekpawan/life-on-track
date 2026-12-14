import { supabase } from '../lib/supabase';
import type { FoodItem, FoodItemInput } from '../types/domain';
import { readAll } from './paging';

/** The columns a form writes, cleaned: trimmed text, empty text as null. */
function fields(input: FoodItemInput) {
    return {
        name: input.name.trim(),
        serving: input.serving?.trim() || null,
        kcal: input.kcal,
        protein_g: input.protein_g,
        notes: input.notes?.trim() || null,
        is_favourite: input.is_favourite,
    };
}

/** Every food item, removed ones included (past plans still show their names), by name. */
export async function listFoodItems(): Promise<FoodItem[]> {
    return readAll<FoodItem>((from, to) =>
        supabase.from('food_items').select('*').order('name', { ascending: true }).order('id', { ascending: true }).range(from, to)
    );
}

export async function createFoodItem(input: FoodItemInput): Promise<FoodItem> {
    const { data, error } = await supabase.from('food_items').insert(fields(input)).select('*').single();
    if (error) throw error;
    return data as FoodItem;
}

export async function updateFoodItem(id: string, input: FoodItemInput): Promise<FoodItem> {
    const { data, error } = await supabase.from('food_items').update(fields(input)).eq('id', id).select('*').single();
    if (error) throw error;
    return data as FoodItem;
}

export async function setFoodFavourite(id: string, on: boolean): Promise<void> {
    const { error } = await supabase.from('food_items').update({ is_favourite: on }).eq('id', id);
    if (error) throw error;
}

/** Soft delete: sets `deleted_at`. Meals and plans that use it keep it, marked as removed. */
export async function removeFoodItem(id: string): Promise<void> {
    const { error } = await supabase.from('food_items').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
