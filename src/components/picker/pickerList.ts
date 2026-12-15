import type { Exercise, FoodItem, FoodSlot, Meal, Workout } from '../../types/domain';

/** One fixed row height for every row of the picker list, so the list can skip measuring (FlatList `getItemLayout`). */
export const PICKER_ROW_HEIGHT = 62;

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

function matches(name: string, query: string): boolean {
    return query === '' || name.toLowerCase().includes(query);
}

/**
 * The meals to show: those matching the search, favourites first, then (when a slot is set) the meals suggested for that slot,
 * then A to Z.
 */
export function pickerMeals(meals: Meal[], slot: FoodSlot | null, search: string): Meal[] {
    const query = search.trim().toLowerCase();
    const fits = (meal: Meal) => (slot != null && meal.slots.includes(slot) ? 1 : 0);
    return meals
        .filter((meal) => matches(meal.name, query))
        .sort((a, b) => Number(b.is_favourite) - Number(a.is_favourite) || fits(b) - fits(a) || byName(a, b));
}

/** The food items to show: those matching the search, favourites first, then A to Z. */
export function pickerFoods(foods: FoodItem[], search: string): FoodItem[] {
    const query = search.trim().toLowerCase();
    return foods
        .filter((food) => matches(food.name, query))
        .sort((a, b) => Number(b.is_favourite) - Number(a.is_favourite) || byName(a, b));
}

/** The workouts to show: those matching the search, favourites first, then A to Z. */
export function pickerWorkouts(workouts: Workout[], search: string): Workout[] {
    const query = search.trim().toLowerCase();
    return workouts
        .filter((workout) => matches(workout.name, query))
        .sort((a, b) => Number(b.is_favourite) - Number(a.is_favourite) || byName(a, b));
}

/** The exercises to show: those matching the search, favourites first, then A to Z. */
export function pickerExercises(exercises: Exercise[], search: string): Exercise[] {
    const query = search.trim().toLowerCase();
    return exercises
        .filter((exercise) => matches(exercise.name, query))
        .sort((a, b) => Number(b.is_favourite) - Number(a.is_favourite) || byName(a, b));
}
