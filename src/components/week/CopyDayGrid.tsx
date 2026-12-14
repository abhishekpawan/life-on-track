import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { ModeButtons } from './SheetParts';
import { useTheme } from '../../hooks/useTheme';
import { addDays, formatWeekRange, parseDay, weekDays } from '../../utils/date';
import type { CopyMode, Day } from '../../types/domain';

const WEEKDAY_LETTERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Copy day to…: this week and the next as a grid of 14 days (the source greyed out), pick some, then Fill or Replace. */
export function CopyDayGrid({ from, monday, onCopy }: { from: Day; monday: Day; onCopy: (targets: Day[], mode: CopyMode) => void }) {
    const [picked, setPicked] = useState<Day[]>([]);
    const toggle = (day: Day) => setPicked(picked.includes(day) ? picked.filter((d) => d !== day) : [...picked, day]);

    return (
        <View>
            {[monday, addDays(monday, 7)].map((weekStart) => (
                <View key={weekStart} className="mb-3">
                    <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">{formatWeekRange(weekStart)}</Text>
                    <View className="flex-row" style={{ gap: 6 }}>
                        {weekDays(weekStart).map((day) => (
                            <DayCell key={day} day={day} source={day === from} selected={picked.includes(day)} onPress={() => toggle(day)} />
                        ))}
                    </View>
                </View>
            ))}
            <Text className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-center">
                {picked.length === 0 ? 'Tap the days to copy onto' : `${picked.length} ${picked.length === 1 ? 'day' : 'days'} selected`}
            </Text>
            <ModeButtons
                replaceLabel="Replace those days"
                disabled={picked.length === 0}
                onFill={() => onCopy(picked, 'fill')}
                onReplace={() => onCopy(picked, 'replace')}
            />
        </View>
    );
}

function DayCell({ day, source, selected, onPress }: { day: Day; source: boolean; selected: boolean; onPress: () => void }) {
    const { ink, onInk } = useTheme();
    const date = parseDay(day);
    const color = selected ? onInk : undefined;
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={source}
            accessibilityLabel={`${WEEKDAY_LETTERS[date.getDay()]} ${date.getDate()}${source ? ', the day being copied' : ''}`}
            accessibilityState={{ selected, disabled: source }}
            className={`flex-1 items-center justify-center rounded-xl ${selected ? '' : 'bg-gray-100 dark:bg-gray-800'} ${source ? 'border border-dashed border-gray-300 dark:border-gray-600' : ''}`}
            style={[{ height: 54, opacity: source ? 0.45 : 1 }, selected ? { backgroundColor: ink } : undefined]}
        >
            <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400" style={color ? { color, opacity: 0.8 } : undefined}>{WEEKDAY_LETTERS[date.getDay()]}</Text>
            <Text className="text-lg font-extrabold text-gray-900 dark:text-white" style={color ? { color } : undefined}>{date.getDate()}</Text>
        </SpringPressable>
    );
}
