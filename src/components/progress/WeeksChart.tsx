import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ProgressCard } from './ProgressCard';
import { WeekBar } from './WeekBar';
import { weekDetail } from './text';
import { useTheme } from '../../hooks/useTheme';
import type { Day, WeekSummary } from '../../types/domain';
import { monthOf } from '../../utils/progress';

/** The weeks as columns, oldest left. Tapping a column selects it (this week to begin with) and writes its numbers above. */
export function WeeksChart({ weeks, thisMonday }: { weeks: WeekSummary[]; thisMonday: Day }) {
    const { ink, gray } = useTheme();
    const [picked, setPicked] = useState<Day | null>(null);
    const selectedMonday = picked ?? thisMonday;
    const selected = weeks.find((w) => w.monday === selectedMonday) ?? weeks[weeks.length - 1];

    return (
        <ProgressCard>
            <Text className="text-base font-bold text-gray-900 dark:text-white">{`Last ${weeks.length} weeks`}</Text>
            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4" style={{ minHeight: 40 }}>
                {selected ? weekDetail(selected) : ''}
            </Text>
            <View className="flex-row">
                {weeks.map((w, i) => (
                    <WeekBar
                        key={w.monday}
                        week={w}
                        selected={w.monday === selected?.monday}
                        showMonth={i === 0 || monthOf(w.monday) !== monthOf(weeks[i - 1].monday)}
                        onPress={() => setPicked(w.monday)}
                    />
                ))}
            </View>
            <View className="flex-row items-center mt-3">
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: ink }} />
                <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1.5 mr-4">As planned</Text>
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: gray[400] }} />
                <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1.5">Swapped</Text>
            </View>
        </ProgressCard>
    );
}
