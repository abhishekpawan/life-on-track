import type { CheckStatus, EatenEntry, FoodItem, Meal, Nutrition, PlanEntry, SlotCheck } from '../types/domain';
import { formatKcal } from './format';

/**
 * Calories and protein. Sums count the values that exist. `any` is true when at least one value was counted; `partial` is
 * true when some food that should count has no value at all (neither kcal nor protein, or the food is unknown), so a screen
 * can show "1,240 kcal+". A note has no nutrition and does not make a total partial.
 */
export const NO_NUTRITION: Nutrition = { kcal: 0, protein_g: 0, partial: false, any: false };

export function foodNutrition(item: FoodItem, servings: number): Nutrition {
    const hasKcal = item.kcal != null;
    const hasProtein = item.protein_g != null;
    return {
        kcal: (item.kcal ?? 0) * servings,
        protein_g: (item.protein_g ?? 0) * servings,
        partial: !hasKcal && !hasProtein,
        any: hasKcal || hasProtein,
    };
}

export function sumNutrition(list: Nutrition[]): Nutrition {
    return list.reduce<Nutrition>(
        (total, n) => ({
            kcal: total.kcal + n.kcal,
            protein_g: total.protein_g + n.protein_g,
            partial: total.partial || n.partial,
            any: total.any || n.any,
        }),
        NO_NUTRITION
    );
}

/** The sum of a meal's food items times their servings. An item whose food item is unknown counts as missing a value. */
export function mealNutrition(meal: Meal, foods: Map<string, FoodItem>): Nutrition {
    return sumNutrition(
        meal.items.map((line) => {
            const food = foods.get(line.food_item_id);
            return food ? foodNutrition(food, line.servings) : { ...NO_NUTRITION, partial: true };
        })
    );
}

export function entryNutrition(entry: PlanEntry | EatenEntry, foods: Map<string, FoodItem>, meals: Map<string, Meal>): Nutrition {
    if (entry.kind === 'food') {
        const food = entry.food_item_id ? foods.get(entry.food_item_id) : undefined;
        return food ? foodNutrition(food, entry.servings ?? 1) : { ...NO_NUTRITION, partial: true };
    }
    if (entry.kind === 'meal') {
        const meal = entry.meal_id ? meals.get(entry.meal_id) : undefined;
        return meal ? mealNutrition(meal, foods) : { ...NO_NUTRITION, partial: true };
    }
    return NO_NUTRITION;
}

/**
 * What counts as eaten in one food slot of one day (data-model, "Eaten in a food slot"): its plan entries when checked
 * `as_planned`; its swap entries when `swapped`; nothing from the plan when `skipped` or not checked; plus every extra.
 * `planned` and `eaten` are the slot's own entries.
 */
export function eatenInSlot(planned: PlanEntry[], check: SlotCheck | undefined, eaten: EatenEntry[]): (PlanEntry | EatenEntry)[] {
    const status: CheckStatus | undefined = check?.status;
    const main: (PlanEntry | EatenEntry)[] =
        status === 'as_planned' ? planned : status === 'swapped' ? eaten.filter((e) => e.reason === 'swap') : [];
    return [...main, ...eaten.filter((e) => e.reason === 'extra')];
}

/** The food-slot plan entries of one day summed (workout and note entries add nothing, and do not make the sum partial). */
export function plannedNutrition(entries: PlanEntry[], foods: Map<string, FoodItem>, meals: Map<string, Meal>): Nutrition {
    return sumNutrition(entries.filter((e) => e.slot !== 'workout').map((e) => entryNutrition(e, foods, meals)));
}


/** What is left of (or over) a daily target: "160 kcal left", "120 kcal over", and "On target" within 10 kcal. */
export function kcalGap(kcal: number, target: number): string {
    const gap = Math.round(target - kcal);
    if (Math.abs(gap) <= 10) return 'On target';
    return gap > 0 ? `${formatKcal(gap)} left` : `${formatKcal(-gap)} over`;
}
