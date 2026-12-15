import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import type { DayResult } from '../../types/domain';

const SIZE = 40;

/** The look of a day number by result: on track filled green, partly a green ring, missed filled grey, today an ink ring. */
const FILL: Partial<Record<DayResult, string>> = { missed: 'bg-gray-200 dark:bg-gray-800' };
const TEXT: Record<DayResult, string> = {
    on_track: 'text-white',
    partly: 'text-gray-900 dark:text-white',
    missed: 'text-gray-900 dark:text-white',
    open: 'text-gray-900 dark:text-white',
    empty: 'text-gray-500 dark:text-gray-400',
    future: 'text-gray-300 dark:text-gray-600',
};

/** One round day of the month grid. `onPress` null: not tappable (a future day, or no data yet). */
export function DayCell({ number, result, isToday, label, onPress }: {
    number: number;
    result: DayResult;
    isToday: boolean;
    label: string;
    onPress: (() => void) | null;
}) {
    const { ink, success } = useTheme();
    const ring = result === 'partly' ? success : result === 'open' ? ink : 'transparent';
    const body = (
        <View
            className={`items-center justify-center rounded-full ${FILL[result] ?? ''}`}
            style={{
                width: SIZE,
                height: SIZE,
                borderWidth: 2,
                borderColor: ring,
                backgroundColor: result === 'on_track' ? success : undefined,
            }}
        >
            <Text className={`text-sm ${isToday ? 'font-bold' : 'font-medium'} ${TEXT[result]}`}>{number}</Text>
        </View>
    );
    if (!onPress) {
        return (
            <View accessible accessibilityLabel={label}>
                {body}
            </View>
        );
    }
    return (
        <SpringPressable delayMs={0} onPress={onPress} accessibilityLabel={label}>
            {body}
        </SpringPressable>
    );
}
