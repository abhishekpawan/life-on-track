import { useSettings, useFoodItems, useMeals, useWeekPlan, useWeekChecks } from '../../hooks/data';
import type { Day, EatenEntry, FoodItem, FoodSlot, Meal, Nutrition, PlanEntry, SlotCheck, UserSettings } from '../../types/domain';
import { mondayOf } from '../../utils/date';
import { entryNutrition, eatenInSlot, plannedNutrition, sumNutrition } from '../../utils/nutrition';

/** One enabled slot of today with everything the screen shows for it. */
export type SlotData = {
    slot: FoodSlot;
    /** 'HH:MM' or 'HH:MM:SS'. */
    time: string | null;
    planned: PlanEntry[];
    check: SlotCheck | undefined;
    /** Swap entries and extras together, in the order they were added. */
    eaten: EatenEntry[];
};

export type TodayData = {
    settings: UserSettings | undefined;
    slots: SlotData[];
    foods: Map<string, FoodItem>;
    meals: Map<string, Meal>;
    /** Slots with any check. */
    doneCount: number;
    /** Nothing planned, checked or logged in any slot. */
    nothingYet: boolean;
    /** What was eaten today (checked as planned, swapped, extras). */
    nutrition: Nutrition;
    /** What today's food slots have planned, ticked or not. */
    planned: Nutrition;
    loading: boolean;
};

const TIME_KEY = { breakfast: 'breakfast_time', lunch: 'lunch_time', snacks: 'snacks_time', dinner: 'dinner_time' } as const;

/** Reads today's slice of the week's plan, checks and library and puts it together per enabled slot. */
export function useTodayData(today: Day): TodayData {
    const monday = mondayOf(today);
    const { settings, enabledSlots, isLoading: settingsLoading } = useSettings();
    const foodData = useFoodItems();
    const mealData = useMeals();
    const plan = useWeekPlan(monday);
    const checks = useWeekChecks(monday);

    const slots: SlotData[] = enabledSlots.map((slot) => ({
        slot,
        time: settings ? settings[TIME_KEY[slot]] : null,
        planned: plan.inSlot(today, slot),
        check: checks.checkOf(today, slot),
        eaten: checks.eatenIn(today, slot),
    }));

    const nutrition = sumNutrition(
        slots.flatMap((s) => eatenInSlot(s.planned, s.check, s.eaten).map((e) => entryNutrition(e, foodData.byId, mealData.byId)))
    );

    return {
        settings,
        slots,
        foods: foodData.byId,
        meals: mealData.byId,
        doneCount: slots.filter((s) => s.check).length,
        nothingYet: slots.every((s) => s.planned.length === 0 && s.eaten.length === 0 && !s.check),
        nutrition,
        planned: plannedNutrition(slots.flatMap((s) => s.planned), foodData.byId, mealData.byId),
        loading: !settings || settingsLoading || plan.isLoading || checks.isLoading || foodData.isLoading || mealData.isLoading,
    };
}
