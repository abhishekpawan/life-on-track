import type { FoodChoice, FoodEntryKind, PlanChoice, PlanEntryKind } from '../types/domain';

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

/** The columns of a plan entry: the food ones plus `workout_id`, and a kind that may be 'workout'. */
export type PlanChoiceFields = Omit<ChoiceFields, 'kind'> & { kind: PlanEntryKind; workout_id: string | null };

/** A plan pick as table columns: `choiceFields` for food and notes, `workout_id` for a workout. Eaten entries keep `choiceFields`. */
export function planChoiceFields(choice: PlanChoice): PlanChoiceFields {
    if (choice.kind === 'workout') {
        return { kind: 'workout', meal_id: null, food_item_id: null, servings: null, note: null, workout_id: choice.workout_id };
    }
    return { ...choiceFields(choice), workout_id: null };
}
