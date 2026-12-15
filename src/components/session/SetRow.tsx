import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { Check } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { DANGER_COLOR } from '../../constants/tokens';
import type { Measure } from '../../types/domain';
import { checkRow, cleanField, FIELDS_BY_MEASURE, type RowField, type RowState } from './sessionLogic';

const CIRCLE = 34;

const FIELD_UI: Record<RowField, { unit: string; keyboard: 'number-pad' | 'decimal-pad' | 'numbers-and-punctuation'; label: string }> = {
    reps: { unit: 'reps', keyboard: 'number-pad', label: 'Reps' },
    kg: { unit: 'kg', keyboard: 'decimal-pad', label: 'Weight in kilograms' },
    time: { unit: 'm:ss', keyboard: 'numbers-and-punctuation', label: 'Time, minutes and seconds' },
    km: { unit: 'km', keyboard: 'decimal-pad', label: 'Distance in kilometres' },
};

/** One set: its number, the fields of the exercise's measure, and the round tick on the right. */
export function SetRow({ no, row, measure, onChange, onToggle }: {
    no: number;
    row: RowState;
    measure: Measure;
    onChange: (field: RowField, text: string) => void;
    onToggle: () => void;
}) {
    const { success, onInk, gray, isDarkMode } = useTheme();
    const { bad } = checkRow(row, measure);
    return (
        <View className="flex-row items-center py-1">
            <Text className="w-7 text-sm font-bold text-gray-500 dark:text-gray-400">{no}</Text>
            <View className="flex-1 flex-row" style={{ gap: 8 }}>
                {FIELDS_BY_MEASURE[measure].map((field) => (
                    <View
                        key={field}
                        className={`flex-1 flex-row items-center rounded-xl border bg-gray-50 dark:bg-gray-800 px-3 ${bad.includes(field) ? '' : 'border-gray-200 dark:border-gray-700'}`}
                        style={bad.includes(field) ? { borderColor: DANGER_COLOR } : undefined}
                    >
                        <TextInput
                            value={row[field]}
                            onChangeText={(text) => onChange(field, cleanField(field, text))}
                            keyboardType={FIELD_UI[field].keyboard}
                            selectTextOnFocus
                            maxLength={8}
                            placeholder="–"
                            placeholderTextColor={gray[400]}
                            className="flex-1 text-base text-gray-900 dark:text-white py-2"
                            accessibilityLabel={`Set ${no}: ${FIELD_UI[field].label}`}
                        />
                        <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1">{FIELD_UI[field].unit}</Text>
                    </View>
                ))}
            </View>
            <SpringPressable
                delayMs={0}
                onPress={onToggle}
                hitSlop={6}
                className="w-12 h-12 items-center justify-center"
                accessibilityLabel={row.ticked ? `Set ${no} done. Untick` : `Tick set ${no}`}
                accessibilityState={{ checked: row.ticked }}
            >
                {row.ticked ? (
                    <View style={{ width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: success }}>
                        <Check size={20} color={onInk} strokeWidth={3} />
                    </View>
                ) : (
                    <View style={{ width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, borderWidth: 2, borderColor: isDarkMode ? gray[700] : gray[300] }} />
                )}
            </SpringPressable>
        </View>
    );
}
