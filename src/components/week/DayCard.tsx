import React from 'react';
import { Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { Ellipsis } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { ChipMotion } from '../plan/ChipMotion';
import { EntryChip } from '../plan/EntryChip';
import { DayRow } from './DayRow';
import { DayTotal } from './DayTotal';
import { useTheme } from '../../hooks/useTheme';
import { entryTitle, isRemoved } from '../../utils/entries';
import { formatDayLong } from '../../utils/date';
import { plannedNutrition } from '../../utils/nutrition';
import { SLOT_LABEL, type Day, type FoodItem, type FoodSlot, type Meal, type PlanEntry, type WorkoutSession, type Workout } from '../../types/domain';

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
    workouts: Map<string, Workout>;
    /** The check-off of a planned workout-row entry. */
    sessionOf: (planEntryId: string) => WorkoutSession | undefined;
    onAdd: (day: Day, slot: FoodSlot) => void;
    onAddWorkout: (day: Day) => void;
    onEntry: (entry: PlanEntry) => void;
    onMenu: (day: Day) => void;
    /** The daily calorie target (Profile), or null when not set. */
    kcalTarget: number | null;
}

/** One day on Week: its name and date, a ⋯ menu, a row per enabled slot and a Workout row, each with its entries as chips and a + to add, and the day's planned calories under them. */
export function DayCard({ day, isToday, isPast, slots, entries, foods, meals, workouts, sessionOf, onAdd, onAddWorkout, onEntry, onMenu, kcalTarget }: DayCardProps) {
    const { ink, onInk, gray, isDarkMode } = useTheme();
    const [name, date] = formatDayLong(day).split(', ');
    const muted = isDarkMode ? gray[400] : gray[500];
    const workoutEntries = entries.filter((entry) => entry.slot === 'workout');

    return (
        <View
            className="rounded-3xl bg-white dark:bg-gray-900 px-4 pt-3.5 pb-1.5 border-gray-200 dark:border-gray-800"
            style={{ borderWidth: isToday ? 2 : 1, borderColor: isToday ? ink : isDarkMode ? gray[800] : gray[200], opacity: isPast ? 0.72 : 1 }}
        >
            {/* Chips on the card when it mounts do not fade in: only chips added later do. */}
            <LayoutAnimationConfig skipEntering>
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
                        <DayRow
                            key={slot}
                            label={SLOT_LABEL[slot]}
                            first={index === 0}
                            count={inSlot.length}
                            addLabel={`Add to ${SLOT_LABEL[slot].toLowerCase()} on ${name}`}
                            onAdd={() => onAdd(day, slot)}
                        >
                            {inSlot.map((entry) => (
                                <ChipMotion key={entry.id}>
                                    <EntryChip
                                        kind={entry.kind}
                                        title={entryTitle(entry, foods, meals)}
                                        removed={isRemoved(entry, foods, meals)}
                                        onPress={() => onEntry(entry)}
                                    />
                                </ChipMotion>
                            ))}
                        </DayRow>
                    );
                })}
                <DayRow
                    label="Workout"
                    first={slots.length === 0}
                    count={workoutEntries.length}
                    emptyText={isPast ? 'Rest' : undefined}
                    addLabel={`Add a workout on ${name}`}
                    onAdd={() => onAddWorkout(day)}
                >
                    {workoutEntries.map((entry) => (
                        <ChipMotion key={entry.id}>
                            <EntryChip
                                kind={entry.kind}
                                title={entryTitle(entry, foods, meals, workouts)}
                                removed={isRemoved(entry, foods, meals, workouts)}
                                status={sessionOf(entry.id)?.status}
                                onPress={() => onEntry(entry)}
                            />
                        </ChipMotion>
                    ))}
                </DayRow>
                <DayTotal nutrition={plannedNutrition(entries, foods, meals)} target={kcalTarget} />
            </LayoutAnimationConfig>
        </View>
    );
}
