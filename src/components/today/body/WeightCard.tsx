import React from 'react';
import { Text, View } from 'react-native';
import { Scale } from '../../ui/icons';
import { SpringPressable } from '../../ui/SpringPressable';
import { useTheme } from '../../../hooks/useTheme';
import { useWeights } from '../../../hooks/data';
import { CARD_SHADOW } from '../../../constants/tokens';
import type { Day } from '../../../types/domain';
import { formatChange, formatWeight, latestWeight, weightChange } from '../../../utils/body';
import { addDays, formatDayShort } from '../../../utils/date';

/** How far back "Last: ..." looks for an earlier weight. */
export const WEIGHT_LOOKBACK_DAYS = 60;

const CARD = 'bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-4 py-4 mb-3';

/** Today's weight: the number and its 7-day change (tap to change it), or "Not logged today" with a Log weight pill. */
export function WeightCard({ today, onOpen }: { today: Day; onOpen: () => void }) {
    const { ink, gray, isDarkMode } = useTheme();
    const { weights } = useWeights(addDays(today, -WEIGHT_LOOKBACK_DAYS), today);
    const latest = latestWeight(weights, today);
    const style = isDarkMode ? undefined : CARD_SHADOW;

    if (latest && latest.day === today) {
        const change = weightChange(weights, today, 7);
        const changeText = change === null ? null : change === 0 ? 'No change in 7 days' : `${formatChange(change)} in 7 days`;
        return (
            <SpringPressable
                delayMs={0}
                onPress={onOpen}
                className={CARD}
                style={style}
                accessibilityLabel={`Weight today, ${formatWeight(latest.kg)}${changeText ? `, ${changeText}` : ''}`}
                accessibilityHint="Opens the weight form"
            >
                <View className="flex-row items-center mb-1">
                    <Scale size={16} color={gray[500]} />
                    <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400 ml-1.5">Weight</Text>
                </View>
                <Text className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{formatWeight(latest.kg)}</Text>
                {changeText ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{changeText}</Text> : null}
            </SpringPressable>
        );
    }

    return (
        <View className={CARD} style={style}>
            <View className="flex-row items-center">
                <View className="flex-1 pr-2">
                    <Text className="text-lg font-bold text-gray-900 dark:text-white">Not logged today</Text>
                    {latest ? (
                        <Text className="text-sm text-gray-500 dark:text-gray-400">
                            Last: {formatWeight(latest.kg)} on {formatDayShort(latest.day)}
                        </Text>
                    ) : (
                        <Text className="text-sm text-gray-500 dark:text-gray-400">Weight</Text>
                    )}
                </View>
                <SpringPressable delayMs={0} onPress={onOpen} className="flex-row items-center rounded-full bg-gray-100 dark:bg-gray-800 px-3.5 py-2">
                    <Scale size={15} color={ink} />
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white ml-1.5">Log weight</Text>
                </SpringPressable>
            </View>
        </View>
    );
}
