import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { FOOD_SLOTS, SLOT_LABEL, type FoodSlot } from '../../types/domain';

/** "Good for": the four food slots as chips, any number picked. A picked chip is filled with ink. */
export function SlotChips({ value, onToggle }: { value: FoodSlot[]; onToggle: (slot: FoodSlot) => void }) {
    const { ink, onInk } = useTheme();
    return (
        <View className="flex-row flex-wrap gap-2">
            {FOOD_SLOTS.map((slot) => {
                const on = value.includes(slot);
                return (
                    <SpringPressable
                        key={slot}
                        delayMs={0}
                        onPress={() => onToggle(slot)}
                        className={`h-10 px-4 rounded-full items-center justify-center border ${on ? '' : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'}`}
                        style={on ? { backgroundColor: ink, borderColor: ink } : undefined}
                        accessibilityLabel={SLOT_LABEL[slot]}
                        accessibilityState={{ selected: on }}
                    >
                        <Text className={`text-sm font-semibold ${on ? '' : 'text-gray-700 dark:text-gray-200'}`} style={on ? { color: onInk } : undefined}>
                            {SLOT_LABEL[slot]}
                        </Text>
                    </SpringPressable>
                );
            })}
        </View>
    );
}
