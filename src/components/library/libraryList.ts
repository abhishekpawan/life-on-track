import { formatKcal, formatProtein } from '../../utils/format';
import { foodNutrition, mealNutrition } from '../../utils/nutrition';
import { EXERCISE_KIND_LABEL, MEASURE_LABEL, type Exercise, type FoodItem, type Meal, type Workout } from '../../types/domain';

/** Row height of every library-style list (Library, the add-food sheet): fixed, so the lists can use getItemLayout. */
export const LIST_ROW_HEIGHT = 68;

/** Favourites first, then A to Z. A new array; the input is not touched. */
export function sortFavouritesFirst<T extends { name: string; is_favourite: boolean }>(list: readonly T[]): T[] {
    return [...list].sort(
        (a, b) => Number(b.is_favourite) - Number(a.is_favourite) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );
}

/** Case-insensitive "contains" on a name; an empty query matches everything. */
export function matchesQuery(name: string, query: string): boolean {
    const q = query.trim().toLowerCase();
    return q === '' || name.toLowerCase().includes(q);
}

/** The muted line under a food item: "1 bowl · 250 kcal · 12 g protein" with what is set. */
export function foodSubtitle(item: FoodItem): string {
    const parts: string[] = [];
    if (item.serving) parts.push(item.serving);
    if (item.kcal != null) parts.push(formatKcal(item.kcal));
    if (item.protein_g != null) parts.push(formatProtein(item.protein_g));
    return parts.join(' · ');
}

/** The muted line under a meal: "3 items · 520 kcal" ("520 kcal+" when some food has no values). */
export function mealSubtitle(meal: Meal, foods: Map<string, FoodItem>): string {
    const count = meal.items.length;
    const parts = [`${count} ${count === 1 ? 'item' : 'items'}`];
    const total = mealNutrition(meal, foods);
    if (total.any) parts.push(`${formatKcal(total.kcal)}${total.partial ? '+' : ''}`);
    return parts.join(' · ');
}

/** The muted line under an exercise: "Strength · Reps + weight". */
export function exerciseSubtitle(exercise: Exercise): string {
    return `${EXERCISE_KIND_LABEL[exercise.kind]} · ${MEASURE_LABEL[exercise.measure]}`;
}

/** The muted line under a workout: "5 exercises" (removed exercises still count). */
export function workoutSubtitle(workout: Workout): string {
    const count = workout.items.length;
    return `${count} ${count === 1 ? 'exercise' : 'exercises'}`;
}

/** "Total: 520 kcal · 62 g protein" for a meal being edited, or null while no food in it has values. */
export function totalLine(items: { food_item_id: string; servings: number }[], foods: Map<string, FoodItem>): string | null {
    let kcal = 0;
    let protein = 0;
    let any = false;
    let partial = false;
    for (const line of items) {
        const food = foods.get(line.food_item_id);
        if (!food) {
            partial = true;
            continue;
        }
        const n = foodNutrition(food, line.servings);
        kcal += n.kcal;
        protein += n.protein_g;
        any = any || n.any;
        partial = partial || n.partial;
    }
    if (!any) return null;
    const plus = partial ? '+' : '';
    return `${formatKcal(kcal)}${plus} · ${formatProtein(protein)}${plus}`;
}
