import React from 'react';
import { Text } from 'react-native';
import type { Nutrition } from '../../types/domain';
import { formatKcal, formatProtein } from '../../utils/format';

/** "Today so far: 1,240 kcal · 62 g protein", a "+" after a number when some eaten food has no value. Nothing when no value is known. */
export function NutritionLine({ nutrition }: { nutrition: Nutrition }) {
    const plus = nutrition.partial ? '+' : '';
    const parts = [nutrition.kcal > 0 ? `${formatKcal(nutrition.kcal)}${plus}` : null, nutrition.protein_g > 0 ? `${formatProtein(nutrition.protein_g)}${plus}` : null].filter(
        (part): part is string => part !== null
    );
    if (!nutrition.any || parts.length === 0) return null;
    return <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2 mb-1">{`Today so far: ${parts.join(' · ')}`}</Text>;
}
