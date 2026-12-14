import React from 'react';
import { Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SettingsGroup, SettingsSectionLabel } from '../ui/SettingsRows';
import { SpringPressable } from '../ui/SpringPressable';
import { InkSwitch } from '../library/editorParts';
import { useSettings, useSettingsActions } from '../../hooks/data';
import { FOOD_SLOTS, SLOT_LABEL, type FoodSlot, type SettingsPatch, type UserSettings } from '../../types/domain';

/** The settings column that holds each slot's time. */
const TIME_KEY = {
    breakfast: 'breakfast_time',
    lunch: 'lunch_time',
    snacks: 'snacks_time',
    dinner: 'dinner_time',
} as const satisfies Record<FoodSlot, keyof UserSettings & keyof SettingsPatch>;

/** The database gives 'HH:MM:SS'; the picker and the save use 'HH:MM'. */
function minutesOf(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

/** "13:30:00" -> "1:30 pm". */
function formatClock(time: string): string {
    const minutes = minutesOf(time);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * Profile's "Meal slots": Breakfast, Lunch, Snacks and Dinner, each with the time it is eaten (opens the system time picker)
 * and a switch. Only the switched-on slots show in Week and Today; the last one on cannot be switched off.
 */
export function MealSlotsSection() {
    const { settings, enabledSlots } = useSettings();
    const { update } = useSettingsActions();
    if (!settings) return null;

    const toggle = (slot: FoodSlot, on: boolean) => {
        const next = FOOD_SLOTS.filter((s) => (s === slot ? on : enabledSlots.includes(s)));
        if (next.length === 0) return;
        void update({ slots_enabled: next });
    };

    const pickTime = (slot: FoodSlot) => {
        const current = minutesOf(settings[TIME_KEY[slot]]);
        const value = new Date();
        value.setHours(Math.floor(current / 60), current % 60, 0, 0);
        DateTimePickerAndroid.open({
            value,
            mode: 'time',
            is24Hour: false,
            onChange: (event, picked) => {
                if (event.type !== 'set' || !picked) return;
                void update({ [TIME_KEY[slot]]: `${two(picked.getHours())}:${two(picked.getMinutes())}` });
            },
        });
    };

    return (
        <>
            <SettingsSectionLabel>Meal slots</SettingsSectionLabel>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mb-2 ml-2">Only these show in Week and Today.</Text>
            <SettingsGroup>
                {FOOD_SLOTS.map((slot) => {
                    const on = enabledSlots.includes(slot);
                    const label = SLOT_LABEL[slot];
                    const time = formatClock(settings[TIME_KEY[slot]]);
                    return (
                        <View key={slot} className="flex-row items-center px-4 py-3">
                            <Text className={`flex-1 font-semibold ${on ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>{label}</Text>
                            <SpringPressable
                                delayMs={0}
                                onPress={() => pickTime(slot)}
                                className="h-9 px-3.5 rounded-xl items-center justify-center bg-gray-100 dark:bg-gray-800 mr-3"
                                style={{ opacity: on ? 1 : 0.5 }}
                                accessibilityLabel={`${label} time, ${time}`}
                                accessibilityHint="Opens the time picker"
                            >
                                <Text className="text-sm font-semibold text-gray-900 dark:text-white">{time}</Text>
                            </SpringPressable>
                            <InkSwitch
                                value={on}
                                onValueChange={(next) => toggle(slot, next)}
                                disabled={on && enabledSlots.length === 1}
                                label={`${label} on or off`}
                            />
                        </View>
                    );
                })}
            </SettingsGroup>
        </>
    );
}
