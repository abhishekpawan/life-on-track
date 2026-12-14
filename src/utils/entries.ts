import type { EatenEntry, FoodChoice, FoodItem, Meal, PlanEntry, Workout } from '../types/domain';
import { formatServings } from './format';

type Foods = Map<string, FoodItem>;
type Meals = Map<string, Meal>;
type Workouts = Map<string, Workout>;

const UNKNOWN = 'Unknown item';

/** The shown name, with the servings in front when it is not exactly one: "2 × Roti", "½ × Roti". */
function withServings(name: string, servings: number | null | undefined): string {
    return servings != null && servings !== 1 ? `${formatServings(servings)} × ${name}` : name;
}

/** The title of a pick (what the picker returned). Maps hold removed items too, so a removed item keeps its name. */
export function choiceTitle(choice: FoodChoice, foods: Foods, meals: Meals): string {
    if (choice.kind === 'meal') return meals.get(choice.meal_id)?.name ?? UNKNOWN;
    if (choice.kind === 'food') return withServings(foods.get(choice.food_item_id)?.name ?? UNKNOWN, choice.servings);
    return choice.note;
}

/**
 * The title of a planned or eaten entry: the meal or food name ("2 × Roti" for servings other than one), the workout's name
 * (removed ones keep it; "Workout" when `workouts` is not given or does not know it), or the note.
 */
export function entryTitle(entry: PlanEntry | EatenEntry, foods: Foods, meals: Meals, workouts?: Workouts): string {
    if (entry.kind === 'meal') return (entry.meal_id ? meals.get(entry.meal_id)?.name : null) ?? UNKNOWN;
    if (entry.kind === 'food') return withServings((entry.food_item_id ? foods.get(entry.food_item_id)?.name : null) ?? UNKNOWN, entry.servings);
    if (entry.kind === 'note') return entry.note ?? '';
    return (entry.kind === 'workout' && 'workout_id' in entry && entry.workout_id ? workouts?.get(entry.workout_id)?.name : null) ?? 'Workout';
}

/** True when the entry points at a meal, food item or workout that has been removed (it still shows by name). */
export function isRemoved(entry: PlanEntry | EatenEntry, foods: Foods, meals: Meals, workouts?: Workouts): boolean {
    if (entry.kind === 'meal') return !!entry.meal_id && meals.get(entry.meal_id)?.deleted_at != null;
    if (entry.kind === 'food') return !!entry.food_item_id && foods.get(entry.food_item_id)?.deleted_at != null;
    if (entry.kind === 'workout') return 'workout_id' in entry && !!entry.workout_id && workouts?.get(entry.workout_id)?.deleted_at != null;
    return false;
}
