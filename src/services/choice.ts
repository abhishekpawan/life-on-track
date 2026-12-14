import type { FoodChoice, FoodEntryKind } from '../types/domain';

/** The columns a plan entry, an eaten entry and a swap entry share. */
export type ChoiceFields = {
    kind: FoodEntryKind;
    meal_id: string | null;
    food_item_id: string | null;
    servings: number | null;
    note: string | null;
};

/** A pick from the picker as table columns: a meal -> `meal_id`, a food -> `food_item_id` + `servings`, a note -> its trimmed text. */
export function choiceFields(choice: FoodChoice): ChoiceFields {
    if (choice.kind === 'meal') return { kind: 'meal', meal_id: choice.meal_id, food_item_id: null, servings: null, note: null };
    if (choice.kind === 'food') {
        return { kind: 'food', meal_id: null, food_item_id: choice.food_item_id, servings: choice.servings, note: null };
    }
    return { kind: 'note', meal_id: null, food_item_id: null, servings: null, note: choice.note.trim() };
}
