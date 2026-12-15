import { useExerciseActions, useExercises, useFoodActions, useFoodItems, useMealActions, useMeals, useWorkoutActions, useWorkouts } from '../../hooks/data';
import type { Chip } from './libraryChips';
import type { LibraryRowData } from './LibraryRow';
import { exerciseSubtitle, foodSubtitle, matchesQuery, mealSubtitle, sortFavouritesFirst, workoutSubtitle } from './libraryList';

/**
 * What the Library list of one chip shows: its rows (live items matching the search, favourites first), how many live items
 * the chip has with no search, whether its first load is still running, and the star toggle of its kind.
 */
export function useLibraryList(chip: Chip, query: string): {
    rows: LibraryRowData[];
    total: number;
    loading: boolean;
    setFavourite: (id: string, on: boolean) => void;
} {
    const foods = useFoodItems();
    const meals = useMeals();
    const exercises = useExercises();
    const workouts = useWorkouts();
    const foodActions = useFoodActions();
    const mealActions = useMealActions();
    const exerciseActions = useExerciseActions();
    const workoutActions = useWorkoutActions();

    const search = (name: string) => matchesQuery(name, query);
    switch (chip) {
        case 'foods':
            return {
                rows: sortFavouritesFirst(foods.live)
                    .filter((item) => search(item.name))
                    .map((item) => ({ id: item.id, name: item.name, subtitle: foodSubtitle(item), favourite: item.is_favourite })),
                total: foods.live.length,
                loading: foods.isLoading,
                setFavourite: (id, on) => void foodActions.setFavourite(id, on),
            };
        case 'meals':
            return {
                rows: sortFavouritesFirst(meals.live)
                    .filter((meal) => search(meal.name))
                    .map((meal) => ({ id: meal.id, name: meal.name, subtitle: mealSubtitle(meal, foods.byId), favourite: meal.is_favourite })),
                total: meals.live.length,
                loading: meals.isLoading,
                setFavourite: (id, on) => void mealActions.setFavourite(id, on),
            };
        case 'exercises':
            return {
                rows: sortFavouritesFirst(exercises.live)
                    .filter((exercise) => search(exercise.name))
                    .map((exercise) => ({ id: exercise.id, name: exercise.name, subtitle: exerciseSubtitle(exercise), favourite: exercise.is_favourite })),
                total: exercises.live.length,
                loading: exercises.isLoading,
                setFavourite: (id, on) => void exerciseActions.setFavourite(id, on),
            };
        case 'workouts':
            return {
                rows: sortFavouritesFirst(workouts.live)
                    .filter((workout) => search(workout.name))
                    .map((workout) => ({ id: workout.id, name: workout.name, subtitle: workoutSubtitle(workout), favourite: workout.is_favourite })),
                total: workouts.live.length,
                loading: workouts.isLoading,
                setFavourite: (id, on) => void workoutActions.setFavourite(id, on),
            };
    }
}
