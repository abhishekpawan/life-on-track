/**
 * The app's own types for M1 (food) and the shared plan. Rows come from the generated `database.ts`; the text columns that the
 * database restricts with check constraints are narrowed here to their unions. This file is the contract between the data
 * layer (src/services, src/hooks/data) and the screens: change it only on purpose, with the migrations.
 */
import type { Tables } from './database';

/** A local calendar date, 'YYYY-MM-DD' (the user's own day, never UTC). */
export type Day = string;

export type FoodSlot = 'breakfast' | 'lunch' | 'snacks' | 'dinner';
/** The food slots in the order of a day. */
export const FOOD_SLOTS: readonly FoodSlot[] = ['breakfast', 'lunch', 'snacks', 'dinner'];
export const SLOT_LABEL: Record<FoodSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', snacks: 'Snacks', dinner: 'Dinner' };

/** Every slot of plan_entries: the four food slots and the workout row (M2). */
export type PlanSlot = FoodSlot | 'workout';

export type FoodEntryKind = 'meal' | 'food' | 'note';
export type PlanEntryKind = FoodEntryKind | 'workout';

export type CheckStatus = 'as_planned' | 'swapped' | 'skipped';
export type CopyMode = 'fill' | 'replace';

export type UserSettings = Omit<Tables<'user_settings'>, 'slots_enabled'> & { slots_enabled: FoodSlot[] };
/** What Profile may change. Times are 'HH:MM' (the database returns 'HH:MM:SS'; both are accepted on write). */
export type SettingsPatch = Partial<
    Pick<UserSettings, 'slots_enabled' | 'breakfast_time' | 'lunch_time' | 'snacks_time' | 'dinner_time'>
>;

/** A food item; `deleted_at` set means removed (still shown by name in past plans). */
export type FoodItem = Tables<'food_items'>;
export type FoodItemInput = {
    name: string;
    serving: string | null;
    kcal: number | null;
    protein_g: number | null;
    notes: string | null;
    is_favourite: boolean;
};

export type MealItem = { food_item_id: string; servings: number; position: number };
export type Meal = Omit<Tables<'meals'>, 'slots'> & { slots: FoodSlot[]; items: MealItem[] };
export type MealInput = {
    name: string;
    slots: FoodSlot[];
    notes: string | null;
    is_favourite: boolean;
    /** In display order. */
    items: { food_item_id: string; servings: number }[];
};

export type PlanEntry = Omit<Tables<'plan_entries'>, 'slot' | 'kind'> & { slot: PlanSlot; kind: PlanEntryKind };

/** What the picker returns, and what a plan entry, a swap or an extra is made from. */
export type FoodChoice =
    | { kind: 'meal'; meal_id: string }
    | { kind: 'food'; food_item_id: string; servings: number }
    | { kind: 'note'; note: string };

export type SlotCheck = Omit<Tables<'slot_checks'>, 'slot' | 'status'> & { slot: FoodSlot; status: CheckStatus };
export type EatenEntry = Omit<Tables<'eaten_entries'>, 'slot' | 'kind' | 'reason'> & {
    slot: FoodSlot;
    kind: FoodEntryKind;
    reason: 'swap' | 'extra';
};

export type WeekTemplate = Tables<'week_templates'>;

/** Calories and protein of an entry, a meal or a day. `partial` is true when some food in it has no value. */
export type Nutrition = { kcal: number; protein_g: number; partial: boolean; any: boolean };
