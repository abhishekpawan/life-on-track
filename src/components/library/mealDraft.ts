import { FOOD_SLOTS, type FoodSlot, type Meal, type MealInput } from '../../types/domain';
import { MEAL_ITEMS_MAX, SERVINGS_MAX, SERVINGS_STEP } from '../../constants/limits';

export type MealLine = { food_item_id: string; servings: number };
export type MealDraft = { name: string; slots: FoodSlot[]; items: MealLine[]; notes: string; favourite: boolean };

const inDayOrder = (slots: readonly FoodSlot[]): FoodSlot[] => FOOD_SLOTS.filter((s) => slots.includes(s));

export function mealDraftFrom(meal: Meal | undefined, initialName?: string, initialSlots?: FoodSlot[]): MealDraft {
    return {
        name: meal?.name ?? initialName?.trim() ?? '',
        slots: inDayOrder(meal?.slots ?? initialSlots ?? []),
        items: meal ? meal.items.map(({ food_item_id, servings }) => ({ food_item_id, servings })) : [],
        notes: meal?.notes ?? '',
        favourite: meal?.is_favourite ?? false,
    };
}

/** The input to save, or null while there is no name or no item. */
export function mealDraftToInput(d: MealDraft): MealInput | null {
    const name = d.name.trim();
    if (!name || d.items.length === 0 || d.items.length > MEAL_ITEMS_MAX) return null;
    return {
        name,
        slots: inDayOrder(d.slots),
        notes: d.notes.trim() || null,
        is_favourite: d.favourite,
        items: d.items.map(({ food_item_id, servings }) => ({ food_item_id, servings })),
    };
}

export function sameMealDraft(a: MealDraft, b: MealDraft): boolean {
    return (
        a.name.trim() === b.name.trim() &&
        a.notes.trim() === b.notes.trim() &&
        a.favourite === b.favourite &&
        a.slots.join() === b.slots.join() &&
        a.items.length === b.items.length &&
        a.items.every((line, i) => line.food_item_id === b.items[i].food_item_id && line.servings === b.items[i].servings)
    );
}

export function toggleSlot(slots: FoodSlot[], slot: FoodSlot): FoodSlot[] {
    return inDayOrder(slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot]);
}

/** Adds a food item to the meal, or one more serving of it when it is already there. */
export function addLine(items: MealLine[], foodId: string): MealLine[] {
    const at = items.findIndex((line) => line.food_item_id === foodId);
    if (at === -1) return items.length >= MEAL_ITEMS_MAX ? items : [...items, { food_item_id: foodId, servings: 1 }];
    return items.map((line, i) => (i === at ? { ...line, servings: Math.min(SERVINGS_MAX, line.servings + 1) } : line));
}

/** The servings after one stepper press, kept between one step and the maximum. */
export function stepServings(servings: number, direction: 1 | -1): number {
    return Math.min(SERVINGS_MAX, Math.max(SERVINGS_STEP, servings + direction * SERVINGS_STEP));
}
