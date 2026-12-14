import React from 'react';
import { Text, View } from 'react-native';
import { Ellipsis, Plus } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { CHIP_HEIGHT, EntryChip } from '../plan/EntryChip';
import { useTheme } from '../../hooks/useTheme';
import { entryTitle, isRemoved } from '../../utils/entries';
import { formatDayLong } from '../../utils/date';
import { SLOT_LABEL, type Day, type FoodItem, type FoodSlot, type Meal, type PlanEntry } from '../../types/domain';

const LABEL_WIDTH = 76;

interface DayCardProps {
    day: Day;
    isToday: boolean;
    /** A day before today: slightly muted, still editable. */
    isPast: boolean;
    /** The enabled slots, in day order. */
    slots: FoodSlot[];
    /** This day's plan entries (all slots). */
    entries: PlanEntry[];
    foods: Map<string, FoodItem>;
    meals: Map<string, Meal>;
    onAdd: (day: Day, slot: FoodSlot) => void;
    onEntry: (entry: PlanEntry) => void;
    onMenu: (day: Day) => void;
}

/** One day on Week: its name and date, a ⋯ menu, and a row per enabled slot with its entries as chips and a + to add. */
export function DayCard({ day, isToday, isPast, slots, entries, foods, meals, onAdd, onEntry, onMenu }: DayCardProps) {
    const { ink, onInk, gray, isDarkMode } = useTheme();
    const [name, date] = formatDayLong(day).split(', ');
    const muted = isDarkMode ? gray[400] : gray[500];

    return (
        <View
            className="rounded-3xl bg-white dark:bg-gray-900 px-4 pt-3.5 pb-1.5 border-gray-200 dark:border-gray-800"
            style={{ borderWidth: isToday ? 2 : 1, borderColor: isToday ? ink : isDarkMode ? gray[800] : gray[200], opacity: isPast ? 0.72 : 1 }}
        >
            <View className="flex-row items-center justify-between">
                <View className="flex-row items-baseline flex-1" style={{ gap: 8 }}>
                    <Text className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">{name}</Text>
                    <Text className="text-sm text-gray-500 dark:text-gray-400">{date}</Text>
                    {isToday ? (
                        <View className="rounded-full px-2 py-0.5 self-center" style={{ backgroundColor: ink }}>
                            <Text className="text-xs font-bold" style={{ color: onInk }}>Today</Text>
                        </View>
                    ) : null}
                </View>
                <SpringPressable
                    delayMs={0}
                    onPress={() => onMenu(day)}
                    hitSlop={6}
                    accessibilityLabel={`${name} menu`}
                    className="w-9 h-9 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
                >
                    <Ellipsis size={18} color={muted} />
                </SpringPressable>
            </View>

            {slots.map((slot, index) => {
                const inSlot = entries.filter((entry) => entry.slot === slot);
                return (
                    <View
                        key={slot}
                        className={`flex-row items-start py-3 border-gray-100 dark:border-gray-800 ${index === 0 ? 'mt-2.5' : ''}`}
                        style={{ borderTopWidth: index === 0 ? 0 : 1 }}
                    >
                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400" style={{ width: LABEL_WIDTH, paddingTop: 8 }}>
                            {SLOT_LABEL[slot]}
                        </Text>
                        <View className="flex-1 flex-row flex-wrap" style={{ gap: 6 }}>
                            {inSlot.map((entry) => (
                                <EntryChip
                                    key={entry.id}
                                    kind={entry.kind}
                                    title={entryTitle(entry, foods, meals)}
                                    removed={isRemoved(entry, foods, meals)}
                                    onPress={() => onEntry(entry)}
                                />
                            ))}
                            <SpringPressable
                                delayMs={0}
                                onPress={() => onAdd(day, slot)}
                                accessibilityLabel={`Add to ${SLOT_LABEL[slot].toLowerCase()} on ${name}`}
                                className="flex-row items-center justify-center rounded-full border border-dashed border-gray-300 dark:border-gray-600"
                                style={{ height: CHIP_HEIGHT, minWidth: CHIP_HEIGHT, paddingHorizontal: inSlot.length === 0 ? 12 : 0 }}
                            >
                                <Plus size={15} color={muted} />
                                {inSlot.length === 0 ? <Text className="text-sm font-medium text-gray-500 dark:text-gray-400 ml-1">Add</Text> : null}
                            </SpringPressable>
                        </View>
                    </View>
                );
            })}
        </View>
    );
}
