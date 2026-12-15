import React from 'react';
import { Text, View } from 'react-native';
import { Plus, Star } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { formatKcal, formatProtein } from '../../utils/format';
import { mealNutrition } from '../../utils/nutrition';
import { PICKER_ROW_HEIGHT } from './pickerList';
import { SLOT_LABEL, type FoodItem, type FoodSlot, type Meal } from '../../types/domain';

export function RowShell({ title, favourite, line, onPress, label }: { title: string; favourite: boolean; line: string; onPress: () => void; label: string }) {
    const { ink, gray, isDarkMode } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            accessibilityLabel={label}
            className="flex-row items-center px-3 border-b border-gray-100 dark:border-gray-800"
            style={{ height: PICKER_ROW_HEIGHT }}
        >
            <View className="flex-1 pr-3">
                <View className="flex-row items-center">
                    {favourite ? <Star size={13} color={ink} fill={ink} style={{ marginRight: 6 }} /> : null}
                    <Text numberOfLines={1} className="text-base font-semibold text-gray-900 dark:text-white shrink">{title}</Text>
                </View>
                {line ? <Text numberOfLines={1} className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{line}</Text> : null}
            </View>
            <Plus size={18} color={isDarkMode ? gray[500] : gray[400]} />
        </SpringPressable>
    );
}

/** A meal: "Good for lunch · 3 items · 520 kcal" (the hint only when it suits the slot being planned). */
export function MealPickRow({ meal, foods, slot, onPick }: { meal: Meal; foods: Map<string, FoodItem>; slot: FoodSlot | null; onPick: () => void }) {
    const nutrition = mealNutrition(meal, foods);
    const parts = [
        slot != null && meal.slots.includes(slot) ? `Good for ${SLOT_LABEL[slot].toLowerCase()}` : null,
        `${meal.items.length} ${meal.items.length === 1 ? 'item' : 'items'}`,
        nutrition.any ? `${formatKcal(nutrition.kcal)}${nutrition.partial ? '+' : ''}` : null,
    ];
    return <RowShell title={meal.name} favourite={meal.is_favourite} line={parts.filter(Boolean).join(' · ')} onPress={onPick} label={`Add ${meal.name}`} />;
}

/** A food item: "1 bowl · 120 kcal · 8 g protein". */
export function FoodPickRow({ food, onPick }: { food: FoodItem; onPick: () => void }) {
    const parts = [
        food.serving,
        food.kcal != null ? formatKcal(food.kcal) : null,
        food.protein_g != null ? formatProtein(food.protein_g) : null,
    ];
    return <RowShell title={food.name} favourite={food.is_favourite} line={parts.filter(Boolean).join(' · ')} onPress={onPick} label={`Add ${food.name}`} />;
}

/** The "+ New meal" / "+ New food item" / "+ New workout" / "+ New exercise" row at the top of a list; it carries what was typed in the search box. */
export function NewPickRow({ what, typed, onPress }: { what: 'meal' | 'food item' | 'workout' | 'exercise'; typed: string; onPress: () => void }) {
    const { onInk, ink } = useTheme();
    const name = typed.trim();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            accessibilityLabel={`New ${what}`}
            className="flex-row items-center px-3 border-b border-gray-100 dark:border-gray-800"
            style={{ height: PICKER_ROW_HEIGHT }}
        >
            <View className="items-center justify-center rounded-full mr-3" style={{ width: 28, height: 28, backgroundColor: ink }}>
                <Plus size={16} color={onInk} />
            </View>
            <Text numberOfLines={1} className="flex-1 text-base font-bold text-gray-900 dark:text-white">
                {name ? `New ${what} “${name}”` : `New ${what}`}
            </Text>
        </SpringPressable>
    );
}
