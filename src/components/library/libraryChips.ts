import type { SegmentedOption } from '../ui/SegmentedControl';

export type Chip = 'foods' | 'meals' | 'exercises' | 'workouts';

/** The chips along the top, in order. A new one is a line here, its copy below, and its list in `useLibraryList`. */
export const CHIPS: SegmentedOption<Chip>[] = [
    { value: 'foods', label: 'Foods' },
    { value: 'meals', label: 'Meals' },
    { value: 'exercises', label: 'Exercises' },
    { value: 'workouts', label: 'Workouts' },
];

/** Per chip: what the empty state, the search and the new-item button say. */
export const COPY: Record<Chip, { title: string; text: string; first: string; search: string; add: string; noun: string }> = {
    foods: {
        title: 'No food items yet',
        text: 'The things you eat: dal, 2 rotis, an apple.',
        first: 'Add your first food',
        search: 'Search foods',
        add: 'Add food item',
        noun: 'food item',
    },
    meals: {
        title: 'No meals yet',
        text: 'Put foods together into a meal you can plan in one tap.',
        first: 'Make your first meal',
        search: 'Search meals',
        add: 'Add meal',
        noun: 'meal',
    },
    exercises: {
        title: 'No exercises yet',
        text: 'The moves you do: push-ups, a run, yoga.',
        first: 'Add your first exercise',
        search: 'Search exercises',
        add: 'Add exercise',
        noun: 'exercise',
    },
    workouts: {
        title: 'No workouts yet',
        text: 'Put exercises in order with sets and reps, then plan it in one tap.',
        first: 'Make your first workout',
        search: 'Search workouts',
        add: 'Add workout',
        noun: 'workout',
    },
};

/** The editor that is open: which chip's, the item (null = a new one) and the name a new one starts with. */
export type Editing = { chip: Chip; id: string | null; name?: string };
