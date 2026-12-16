import React from 'react';
import { Text, View } from 'react-native';
import { Dumbbell, Flame } from '../ui/icons';
import { ProgressCard } from './ProgressCard';
import { averageLine, streakText, workoutsText } from './text';
import { useSettings } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import type { WeekSummary } from '../../types/domain';

/** This week so far: % followed and on plan, workouts done, the streak and the daily averages. */
export function ThisWeekCard({ week, streak }: { week: WeekSummary; streak: { days: number; sinceStart: boolean } }) {
    const { ink } = useTheme();
    const { settings } = useSettings();
    const nothing = week.slotsPlanned === 0 && week.workoutsPlanned === 0;
    const average = averageLine(week, settings?.kcal_target ?? null);
    const workouts = workoutsText(week);
    const streakLabel = streakText(streak);
    const headline =
        week.followedPct != null && week.onPlanPct != null
            ? `This week: ${week.followedPct}% followed, ${week.onPlanPct}% on plan.`
            : nothing
              ? 'Nothing to count yet this week.'
              : 'No meals counted yet this week.';

    return (
        <ProgressCard accessibilityLabel={`${headline} ${workouts}. ${streakLabel}.${average ? ` ${average}.` : ''}`}>
            {week.followedPct != null && week.onPlanPct != null ? (
                <View>
                    <View className="flex-row items-baseline">
                        <Text className="text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">{`${week.followedPct}%`}</Text>
                        <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">followed</Text>
                    </View>
                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{`${week.onPlanPct}% on plan`}</Text>
                </View>
            ) : (
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    {nothing ? 'Nothing to count yet this week.' : 'No meals counted yet this week.'}
                </Text>
            )}
            <View className="flex-row items-center mt-4">
                <View className="flex-row items-center mr-6">
                    <Dumbbell size={18} color={ink} />
                    <Text className="text-base font-semibold text-gray-900 dark:text-white ml-2">{workouts}</Text>
                </View>
                <View className="flex-row items-center">
                    <Flame size={18} color={ink} />
                    <Text className="text-base font-semibold text-gray-900 dark:text-white ml-2">{streakLabel}</Text>
                </View>
            </View>
            {average ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-3">{average}</Text> : null}
        </ProgressCard>
    );
}
