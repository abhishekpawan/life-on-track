import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { Minus, Plus, Trash2 } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { ActionButton } from './SheetParts';
import { WorkoutDetails } from './WorkoutDetails';
import { useSheetBack } from '../plan/useSheetBack';
import { useFoodItems, useMeals, usePlanActions, useWeekSessions, useWorkouts } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import { SERVINGS_MAX, SERVINGS_STEP } from '../../constants/limits';
import { DANGER_COLOR } from '../../constants/tokens';
import { mondayOf } from '../../utils/date';
import { choiceTitle } from '../../utils/entries';
import { formatServings } from '../../utils/format';
import type { PlanEntry } from '../../types/domain';

interface EntrySheetProps {
    visible: boolean;
    entry: PlanEntry | null;
    /** The entry's name, e.g. "2 × Roti". */
    title: string;
    /** e.g. "Lunch · Tue 16". */
    subtitle: string;
    onClose: () => void;
}

/**
 * Tap a chip on Week: its name, the servings stepper for a food item (saved with the Save button), a workout's exercises and
 * result, and Remove.
 */
export function EntrySheet({ visible, entry, title, subtitle, onClose }: EntrySheetProps) {
    useSheetBack(visible, onClose);
    return (
        <BottomSheet visible={visible} onClose={onClose} title={title} subtitle={subtitle} backdropLabel="Close entry options">
            {entry ? <EntryBody entry={entry} onClose={onClose} /> : null}
        </BottomSheet>
    );
}

function EntryBody({ entry, onClose }: { entry: PlanEntry; onClose: () => void }) {
    const { gray, isDarkMode } = useTheme();
    const foods = useFoodItems();
    const meals = useMeals();
    const workouts = useWorkouts();
    const sessions = useWeekSessions(mondayOf(entry.day));
    const actions = usePlanActions();
    const [servings, setServings] = useState(entry.servings ?? 1);
    const meal = entry.kind === 'meal' && entry.meal_id ? meals.byId.get(entry.meal_id) : undefined;
    const workout = entry.kind === 'workout' && entry.workout_id ? workouts.byId.get(entry.workout_id) : undefined;
    const session = entry.kind === 'workout' ? sessions.sessionOf(entry.id) : undefined;
    // A checked workout that leaves the plan stays in the log as an activity (a skipped one disappears).
    const keepsLog = session != null && session.status !== 'skipped';
    const changed = servings !== (entry.servings ?? 1);
    const stepColor = isDarkMode ? gray[200] : gray[800];

    const saveServings = async () => {
        if (await actions.setServings(entry.id, servings)) onClose();
    };
    const remove = async () => {
        if (await actions.remove(entry.id)) onClose();
    };

    return (
        <View>
            {meal && meal.items.length > 0 ? (
                <Text className="text-sm text-gray-600 dark:text-gray-300 leading-5 mb-4">
                    {meal.items.map((line) => choiceTitle({ kind: 'food', food_item_id: line.food_item_id, servings: line.servings }, foods.byId, meals.byId)).join(' · ')}
                </Text>
            ) : null}

            {entry.kind === 'workout' ? <WorkoutDetails workout={workout} session={session} /> : null}

            {entry.kind === 'food' ? (
                <View className="flex-row items-center justify-between rounded-2xl bg-gray-100 dark:bg-gray-800 px-4 mb-4" style={{ height: 68 }}>
                    <View>
                        <Text className="text-base font-bold text-gray-900 dark:text-white">Servings</Text>
                        <Text className="text-xs text-gray-500 dark:text-gray-400">Steps of {formatServings(SERVINGS_STEP)}</Text>
                    </View>
                    <View className="flex-row items-center" style={{ gap: 14 }}>
                        <SpringPressable
                            delayMs={0}
                            onPress={() => setServings(Math.max(SERVINGS_STEP, servings - SERVINGS_STEP))}
                            disabled={servings <= SERVINGS_STEP}
                            accessibilityLabel="Fewer servings"
                            className="w-11 h-11 rounded-full items-center justify-center bg-white dark:bg-gray-700"
                            style={{ opacity: servings <= SERVINGS_STEP ? 0.4 : 1 }}
                        >
                            <Minus size={18} color={stepColor} />
                        </SpringPressable>
                        <Text className="text-2xl font-extrabold text-gray-900 dark:text-white text-center" style={{ minWidth: 44 }}>{formatServings(servings)}</Text>
                        <SpringPressable
                            delayMs={0}
                            onPress={() => setServings(Math.min(SERVINGS_MAX, servings + SERVINGS_STEP))}
                            disabled={servings >= SERVINGS_MAX}
                            accessibilityLabel="More servings"
                            className="w-11 h-11 rounded-full items-center justify-center bg-white dark:bg-gray-700"
                            style={{ opacity: servings >= SERVINGS_MAX ? 0.4 : 1 }}
                        >
                            <Plus size={18} color={stepColor} />
                        </SpringPressable>
                    </View>
                </View>
            ) : null}

            {entry.kind === 'food' ? (
                <View className="mb-2.5">
                    <ActionButton label="Save servings" onPress={saveServings} disabled={!changed} />
                </View>
            ) : null}
            <SpringPressable
                delayMs={0}
                onPress={remove}
                accessibilityLabel="Remove from the plan"
                className="flex-row items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800"
                style={{ height: 50 }}
            >
                <Trash2 size={17} color={DANGER_COLOR} />
                <Text className="text-base font-bold ml-2" style={{ color: DANGER_COLOR }}>Remove</Text>
            </SpringPressable>
            {keepsLog ? <Text className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2.5">It stays in your log as an activity.</Text> : null}
        </View>
    );
}
