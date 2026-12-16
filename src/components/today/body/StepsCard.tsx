import React from 'react';
import { Text, View } from 'react-native';
import { Footprints } from '../../ui/icons';
import { SpringPressable } from '../../ui/SpringPressable';
import { useTheme } from '../../../hooks/useTheme';
import { useSettings, useStepDays } from '../../../hooks/data';
import { CARD_SHADOW } from '../../../constants/tokens';
import type { Day } from '../../../types/domain';
import { formatCount } from '../../../utils/format';

/** The goal used until settings load (the column's default). */
export const DEFAULT_STEP_GOAL = 8000;

/** Today's steps: "6,240 of 8,000 steps", a thin bar (green once the goal is met) and a Log pill; the whole card opens the steps sheet. */
export function StepsCard({ today, onOpen }: { today: Day; onOpen: () => void }) {
    const { ink, success, gray, isDarkMode } = useTheme();
    const { settings } = useSettings();
    const { stepsOn } = useStepDays(today, today);
    const steps = stepsOn(today);
    const goal = settings?.step_goal ?? DEFAULT_STEP_GOAL;
    const met = steps >= goal;
    const fill = Math.min(1, steps / goal);

    return (
        <SpringPressable
            delayMs={0}
            onPress={onOpen}
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-3 py-3 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
            accessibilityLabel={`Steps today, ${formatCount(steps)} of ${formatCount(goal)}`}
            accessibilityHint="Opens the steps form"
        >
            <View className="flex-row items-center">
                <View className="flex-1 pr-2">
                    <View className="flex-row items-center">
                        <Footprints size={16} color={met ? success : gray[500]} />
                        <Text className="text-lg font-bold text-gray-900 dark:text-white ml-1.5">Steps</Text>
                    </View>
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                        {formatCount(steps)} of {formatCount(goal)} steps
                    </Text>
                </View>
                <View className="flex-row items-center rounded-full bg-gray-100 dark:bg-gray-800 px-3.5 py-2">
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">Log</Text>
                </View>
            </View>
            <View
                className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden mt-3 mr-2"
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: goal, now: Math.min(steps, goal) }}
            >
                <View className="h-full rounded-full" style={{ width: `${fill * 100}%`, backgroundColor: met ? success : ink }} />
            </View>
        </SpringPressable>
    );
}
