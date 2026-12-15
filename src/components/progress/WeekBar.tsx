import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { weekDetail } from './text';
import { useTheme } from '../../hooks/useTheme';
import type { WeekSummary } from '../../types/domain';
import { shortMonthOf } from '../../utils/progress';
import { parseDay } from '../../utils/date';

/** The height of a column's track. */
export const TRACK_HEIGHT = 96;

/**
 * One week's column: a bar in a fixed-height track (its height is the share followed; the lower part, as planned, in ink, the
 * rest, swapped, in grey; a week with nothing counted is a thin stub), the Monday's day number, and a month name under the
 * first column and where the month changes.
 */
export function WeekBar({ week, selected, showMonth, onPress }: { week: WeekSummary; selected: boolean; showMonth: boolean; onPress: () => void }) {
    const { ink, gray } = useTheme();
    const followed = week.followedPct ?? 0;
    const onPlan = week.onPlanPct ?? 0;
    const total = Math.round((followed / 100) * TRACK_HEIGHT);
    const lower = Math.round((onPlan / 100) * TRACK_HEIGHT);
    const stub = total < 2;

    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            className="flex-1 items-center"
            accessibilityLabel={weekDetail(week)}
            accessibilityState={{ selected }}
        >
            <View style={{ height: TRACK_HEIGHT, justifyContent: 'flex-end' }}>
                {stub ? (
                    <View style={{ width: 18, height: 2, backgroundColor: gray[300] }} />
                ) : (
                    <View style={{ width: 18, height: total, borderTopLeftRadius: 5, borderTopRightRadius: 5, overflow: 'hidden', justifyContent: 'flex-end' }}>
                        <View style={{ flex: 1, backgroundColor: gray[400] }} />
                        <View style={{ height: lower, backgroundColor: ink }} />
                    </View>
                )}
            </View>
            <Text className={`text-xs mt-2 ${selected ? 'font-bold text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                {parseDay(week.monday).getDate()}
            </Text>
            <Text className="text-xs text-gray-500 dark:text-gray-400" style={{ height: 16 }} numberOfLines={1}>
                {showMonth ? shortMonthOf(week.monday) : ''}
            </Text>
        </SpringPressable>
    );
}
