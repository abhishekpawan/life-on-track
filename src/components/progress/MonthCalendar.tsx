import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { DayCell } from './DayCell';
import { ProgressCard } from './ProgressCard';
import { useTheme } from '../../hooks/useTheme';
import type { Day, DaySummary, Month } from '../../types/domain';
import { parseDay } from '../../utils/date';
import { addMonths, dayLine, formatDayWithMonth, formatMonth, monthGrid } from '../../utils/progress';

/** How many months back the calendar goes. */
export const MONTHS_BACK = 12;
const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function cellLabel(d: DaySummary | undefined, day: Day): string {
    if (!d || d.result === 'future') return formatDayWithMonth(day);
    return dayLine(d);
}

function KeyItem({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <View className="flex-row items-center mr-4">
            {children}
            <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1.5">{label}</Text>
        </View>
    );
}

/**
 * The month calendar: round day cells coloured by how the day went, arrows to go back up to 12 months, a key, and under it
 * the line for a tapped day (up to today). `days` are the summaries of the month's grid; before they arrive the cells are plain.
 */
export function MonthCalendar({ month, onMonthChange, days, today }: { month: Month; onMonthChange: (m: Month) => void; days: DaySummary[]; today: Day }) {
    const { ink, success, gray, isDarkMode } = useTheme();
    const [tapped, setTapped] = useState<Day | null>(null);
    const current = today.slice(0, 7);
    const oldest = addMonths(current, -MONTHS_BACK);
    const canNext = month < current;
    const canPrev = month > oldest;
    const byDay = new Map(days.map((d) => [d.day, d]));
    const grid = monthGrid(month);
    const rows: Day[][] = [];
    for (let i = 0; i < grid.length; i += 7) rows.push(grid.slice(i, i + 7));
    const shown = tapped && tapped.slice(0, 7) === month ? byDay.get(tapped) : undefined;

    const go = (n: number) => {
        setTapped(null);
        onMonthChange(addMonths(month, n));
    };

    return (
        <ProgressCard>
            <View className="flex-row items-center justify-between mb-3">
                <SpringPressable
                    delayMs={0}
                    onPress={() => go(-1)}
                    disabled={!canPrev}
                    accessibilityLabel="Previous month"
                    className="w-10 h-10 items-center justify-center rounded-full"
                    style={{ opacity: canPrev ? 1 : 0.3 }}
                >
                    <ChevronLeft size={22} color={ink} />
                </SpringPressable>
                <Text className="text-base font-bold text-gray-900 dark:text-white">{formatMonth(month)}</Text>
                <SpringPressable
                    delayMs={0}
                    onPress={() => go(1)}
                    disabled={!canNext}
                    accessibilityLabel="Next month"
                    className="w-10 h-10 items-center justify-center rounded-full"
                    style={{ opacity: canNext ? 1 : 0.3 }}
                >
                    <ChevronRight size={22} color={ink} />
                </SpringPressable>
            </View>
            <View className="flex-row mb-1">
                {WEEKDAY_LETTERS.map((letter, i) => (
                    <View key={i} className="flex-1 items-center">
                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">{letter}</Text>
                    </View>
                ))}
            </View>
            {rows.map((row) => (
                <View key={row[0]} className="flex-row mb-1">
                    {row.map((day) => {
                        const d = byDay.get(day);
                        return (
                            <View key={day} className="flex-1 items-center">
                                {day.slice(0, 7) === month ? (
                                    <DayCell
                                        number={parseDay(day).getDate()}
                                        result={d?.result ?? 'empty'}
                                        isToday={day === today}
                                        label={cellLabel(d, day)}
                                        onPress={d && d.result !== 'future' ? () => setTapped(day) : null}
                                    />
                                ) : (
                                    <View style={{ width: 40, height: 40 }} />
                                )}
                            </View>
                        );
                    })}
                </View>
            ))}
            <View className="flex-row items-center mt-3">
                <KeyItem label="On track">
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: success }} />
                </KeyItem>
                <KeyItem label="Partly">
                    <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: success }} />
                </KeyItem>
                <KeyItem label="Missed">
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: isDarkMode ? gray[800] : gray[200] }} />
                </KeyItem>
            </View>
            {shown ? <Text className="text-sm font-semibold text-gray-900 dark:text-white mt-3">{dayLine(shown)}</Text> : null}
        </ProgressCard>
    );
}
