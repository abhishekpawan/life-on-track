import React from 'react';
import { Text, View } from 'react-native';
import type { Nutrition } from '../../types/domain';
import { formatKcal, formatProtein } from '../../utils/format';
import { formatCount } from '../../utils/format';
import { kcalGap } from '../../utils/nutrition';
import { useCountUp } from '../../hooks/useCountUp';
import { useTheme } from '../../hooks/useTheme';
import { ProgressBar } from '../ui/ProgressBar';

/**
 * The day's calories under the slot cards. Eaten: "Eaten 1,240 of 2,000 kcal · 62 g protein" with a thin ink bar (capped
 * full, never green: being under a calorie target is not a goal met), or "Eaten 1,240 kcal · 62 g protein" without a target.
 * Planned, muted under it: "Planned 1,840 kcal · 160 kcal left" ("Planned 1,840 kcal" without a target). A "+" follows a number
 * when some food has no value. Each line is left out when it has no value to show. The eaten kcal eases to a new value and the
 * bar eases to its new length (no goal pulse).
 */
export function NutritionLine({ eaten, planned, target }: { eaten: Nutrition; planned: Nutrition; target: number | null }) {
    const { ink } = useTheme();
    const eatenKcal = useCountUp(Math.round(eaten.kcal));
    const eatenPlus = eaten.partial ? '+' : '';
    const eatenParts: string[] = [];
    if (target != null) eatenParts.push(`${formatCount(eatenKcal)}${eatenPlus} of ${formatKcal(target)}`);
    else if (eaten.kcal > 0) eatenParts.push(`${formatKcal(eatenKcal)}${eatenPlus}`);
    if (eaten.protein_g > 0) eatenParts.push(`${formatProtein(eaten.protein_g)}${eatenPlus}`);
    const showEaten = eaten.any && eatenParts.length > 0;

    const plannedParts: string[] = [];
    if (planned.any && planned.kcal > 0) {
        plannedParts.push(`${formatKcal(planned.kcal)}${planned.partial ? '+' : ''}`);
        if (target != null) plannedParts.push(kcalGap(planned.kcal, target));
    }
    if (!showEaten && plannedParts.length === 0) return null;

    const fill = target != null && target > 0 ? Math.min(1, eaten.kcal / target) : 0;
    return (
        <View className="mt-2 mb-1">
            {showEaten ? <Text className="text-sm text-gray-500 dark:text-gray-400 text-center">{`Eaten ${eatenParts.join(' · ')}`}</Text> : null}
            {showEaten && target != null ? (
                <ProgressBar
                    fill={fill}
                    color={ink}
                    className="mt-2 mx-1"
                    accessibilityValue={{ min: 0, max: target, now: Math.min(Math.round(eaten.kcal), target) }}
                />
            ) : null}
            {plannedParts.length > 0 ? (
                <Text className={`text-xs text-gray-500 dark:text-gray-400 text-center ${showEaten ? 'mt-1.5' : ''}`}>{`Planned ${plannedParts.join(' · ')}`}</Text>
            ) : null}
        </View>
    );
}
