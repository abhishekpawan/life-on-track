import React from 'react';
import { Text, View } from 'react-native';
import { Minus, Plus, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { SERVINGS_MAX, SERVINGS_STEP } from '../../constants/limits';
import { formatKcal, formatServings } from '../../utils/format';
import { foodNutrition } from '../../utils/nutrition';
import type { FoodItem } from '../../types/domain';
import type { MealLine } from './mealDraft';

/** One round stepper button. */
function StepButton({ Icon, label, disabled, onPress }: { Icon: typeof Plus; label: string; disabled: boolean; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            className="w-9 h-9 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
            style={{ opacity: disabled ? 0.35 : 1 }}
            accessibilityLabel={label}
        >
            <Icon size={16} color={ink} />
        </SpringPressable>
    );
}

/**
 * The items of the meal being edited: food name (a removed one says so), what the line adds up to, a servings stepper in
 * steps of one half, and a remove button. At most 30 rows, so a plain list inside the form's scroll is fine.
 */
export function MealItemRows({ items, foods, onStep, onRemove }: {
    items: MealLine[];
    foods: Map<string, FoodItem>;
    onStep: (index: number, direction: 1 | -1) => void;
    onRemove: (index: number) => void;
}) {
    const { gray } = useTheme();
    return (
        <View>
            {items.map((line, index) => {
                const food = foods.get(line.food_item_id);
                const removed = !food || food.deleted_at != null;
                const nutrition = food ? foodNutrition(food, line.servings) : null;
                const detail = removed ? 'Removed from your library' : nutrition?.any ? formatKcal(nutrition.kcal) : food?.serving ?? '';
                return (
                    <View
                        key={line.food_item_id}
                        className={`flex-row items-center py-3 ${index > 0 ? 'border-t border-gray-200 dark:border-gray-800' : ''}`}
                    >
                        <View className="flex-1 mr-2">
                            <Text
                                className={`font-semibold ${removed ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}
                                numberOfLines={1}
                            >
                                {food?.name ?? 'Unknown food'}
                            </Text>
                            {detail ? <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{detail}</Text> : null}
                        </View>
                        <StepButton Icon={Minus} label="Fewer servings" disabled={line.servings <= SERVINGS_STEP} onPress={() => onStep(index, -1)} />
                        <Text className="w-10 text-center font-bold text-gray-900 dark:text-white" accessibilityLabel={`${formatServings(line.servings)} servings`}>
                            {formatServings(line.servings)}
                        </Text>
                        <StepButton Icon={Plus} label="More servings" disabled={line.servings >= SERVINGS_MAX} onPress={() => onStep(index, 1)} />
                        <SpringPressable
                            delayMs={0}
                            onPress={() => onRemove(index)}
                            className="w-9 h-9 ml-1 items-center justify-center"
                            accessibilityLabel="Remove from meal"
                        >
                            <X size={18} color={gray[400]} />
                        </SpringPressable>
                    </View>
                );
            })}
        </View>
    );
}
