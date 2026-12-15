import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { EXERCISE_KINDS, EXERCISE_KIND_LABEL, type ExerciseKind } from '../../types/domain';

/** "Type" of an exercise: the five kinds as wrapping chips, one picked (filled with ink). Looks like `SlotChips`. */
export function KindChips({ value, onChange }: { value: ExerciseKind; onChange: (kind: ExerciseKind) => void }) {
    const { ink, onInk } = useTheme();
    return (
        <View className="flex-row flex-wrap gap-2">
            {EXERCISE_KINDS.map((kind) => {
                const on = kind === value;
                return (
                    <SpringPressable
                        key={kind}
                        delayMs={0}
                        onPress={() => onChange(kind)}
                        className={`h-10 px-4 rounded-full items-center justify-center border ${on ? '' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                        style={on ? { backgroundColor: ink, borderColor: ink } : undefined}
                        accessibilityLabel={EXERCISE_KIND_LABEL[kind]}
                        accessibilityState={{ selected: on }}
                    >
                        <Text className={`text-sm font-semibold ${on ? '' : 'text-gray-700 dark:text-gray-200'}`} style={on ? { color: onInk } : undefined}>
                            {EXERCISE_KIND_LABEL[kind]}
                        </Text>
                    </SpringPressable>
                );
            })}
        </View>
    );
}
