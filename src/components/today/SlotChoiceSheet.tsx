import React from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { Check } from '../ui/icons';
import { useTheme } from '../../hooks/useTheme';
import { SHEET_TILE_CLASS } from '../../constants/sheet';
import { SLOT_LABEL, type FoodSlot } from '../../types/domain';
import { formatClock } from './clock';

/** The first step of "Add something I ate": which meal it belongs to. The suggested one is selected; Continue opens the picker. */
export function SlotChoiceSheet({ visible, slots, times, selected, onSelect, onContinue, onClose }: {
    visible: boolean;
    slots: FoodSlot[];
    times: Partial<Record<FoodSlot, string>>;
    selected: FoodSlot;
    onSelect: (slot: FoodSlot) => void;
    onContinue: () => void;
    onClose: () => void;
}) {
    const { ink } = useTheme();
    return (
        <BottomSheet visible={visible} onClose={onClose} title="Which meal was it?" backdropLabel="Close the meal choice">
            {slots.map((slot) => {
                const on = slot === selected;
                const time = times[slot];
                return (
                    <SpringPressable
                        key={slot}
                        delayMs={0}
                        onPress={() => onSelect(slot)}
                        className={`${SHEET_TILE_CLASS} flex-row items-center px-4 py-3.5 mb-2.5`}
                        style={on ? { borderColor: ink, borderWidth: 2 } : undefined}
                        accessibilityState={{ selected: on }}
                    >
                        <Text className="flex-1 text-base font-semibold text-gray-900 dark:text-white">{SLOT_LABEL[slot]}</Text>
                        {time ? <Text className="text-sm text-gray-500 dark:text-gray-400 mr-2">{formatClock(time)}</Text> : null}
                        <View style={{ width: 18 }}>{on ? <Check size={18} color={ink} strokeWidth={3} /> : null}</View>
                    </SpringPressable>
                );
            })}
            <SpringPressable delayMs={0} onPress={onContinue} className="bg-gray-900 dark:bg-white rounded-full py-3.5 items-center mt-1">
                <Text className="text-base font-bold text-white dark:text-gray-900">Choose food</Text>
            </SpringPressable>
        </BottomSheet>
    );
}
