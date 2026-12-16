import React from 'react';
import { Text } from 'react-native';
import type { Nutrition } from '../../types/domain';
import { formatKcal, formatProtein } from '../../utils/format';
import { kcalGap } from '../../utils/nutrition';

/**
 * "Planned 1,840 kcal · 92 g protein · 160 kcal left" under a day's rows ("+" after a number when some planned food has no
 * value; the last part only with a daily target and a calorie total). Nothing when no planned food has a value.
 */
export function DayTotal({ nutrition, target }: { nutrition: Nutrition; target: number | null }) {
    if (!nutrition.any) return null;
    const plus = nutrition.partial ? '+' : '';
    const parts: string[] = [];
    if (nutrition.kcal > 0) parts.push(`${formatKcal(nutrition.kcal)}${plus}`);
    if (nutrition.protein_g > 0) parts.push(`${formatProtein(nutrition.protein_g)}${plus}`);
    if (parts.length === 0) return null;
    if (target != null && nutrition.kcal > 0) parts.push(kcalGap(nutrition.kcal, target));
    return <Text className="text-xs text-gray-500 dark:text-gray-400 pb-2.5">{`Planned ${parts.join(' · ')}`}</Text>;
}
