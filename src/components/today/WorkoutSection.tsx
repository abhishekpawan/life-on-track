import React from 'react';
import { Text, View } from 'react-native';
import { Activity, CalendarPlus, Plus, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { WorkoutCard } from './WorkoutCard';
import { activityLine } from './workoutText';
import type { TodayWorkouts } from './useTodayWorkouts';
import type { WorkoutFlow } from './useWorkoutFlow';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';
import { entryTitle, isRemoved } from '../../utils/entries';
import type { FoodItem, Meal } from '../../types/domain';

const HINT = "Tap the circle when you've done it. Long press for partly or skipped.";

/**
 * Today's Workout section, under the meals: a card per workout-row entry, or a quiet "Rest day" card, then the activities done
 * without a plan and "+ Log activity". `hintEntryId` is the card that carries the one-time check hint (the screen picks it
 * only when the meal hint is not showing).
 */
export function WorkoutSection({ wk, flow, foods, meals, hintEntryId }: {
    wk: TodayWorkouts;
    flow: WorkoutFlow;
    foods: Map<string, FoodItem>;
    meals: Map<string, Meal>;
    hintEntryId: string | null;
}) {
    const { ink, gray, isDarkMode } = useTheme();

    return (
        <View className="mt-5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 mx-1">Workout</Text>

            {wk.entries.length === 0 ? (
                <View
                    className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-4 py-4 mb-3"
                    style={isDarkMode ? undefined : CARD_SHADOW}
                >
                    <Text className="text-lg font-bold text-gray-900 dark:text-white">Rest day</Text>
                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 mb-3">No workout planned.</Text>
                    <SpringPressable delayMs={0} onPress={flow.startPlan} className="flex-row items-center self-start rounded-full bg-gray-100 dark:bg-gray-800 px-3.5 py-2">
                        <CalendarPlus size={15} color={ink} />
                        <Text className="text-sm font-semibold text-gray-900 dark:text-white ml-1.5">Plan a workout</Text>
                    </SpringPressable>
                </View>
            ) : (
                wk.entries.map((entry) => (
                    <React.Fragment key={entry.id}>
                        <WorkoutCard
                            isNote={entry.kind === 'note'}
                            workout={entry.workout_id ? wk.workouts.get(entry.workout_id) : undefined}
                            exercises={wk.exercises}
                            session={wk.sessionOf(entry.id)}
                            title={entryTitle(entry, foods, meals, wk.workouts)}
                            removed={isRemoved(entry, foods, meals, wk.workouts)}
                            onCheck={() => flow.tapCheck(entry)}
                            onCheckLong={() => flow.longCheck(entry)}
                            onStart={() => flow.openSession(entry)}
                        />
                        {hintEntryId === entry.id ? <Text className="text-xs text-gray-500 dark:text-gray-400 text-center px-6 -mt-1 mb-3">{HINT}</Text> : null}
                    </React.Fragment>
                ))
            )}

            {wk.activities.map((session) => (
                <View
                    key={session.id}
                    className="flex-row items-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 pl-4 pr-2 py-2 mb-2"
                >
                    <Activity size={16} color={gray[500]} />
                    <Text numberOfLines={1} className="flex-1 text-base text-gray-900 dark:text-white mx-3">
                        {activityLine(session, wk.workouts, wk.exercises)}
                    </Text>
                    <SpringPressable
                        delayMs={0}
                        onPress={() => flow.removeActivity(session.id)}
                        hitSlop={8}
                        className="w-7 h-7 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
                        accessibilityLabel={`Remove ${activityLine(session, wk.workouts, wk.exercises)}`}
                    >
                        <X size={14} color={gray[500]} />
                    </SpringPressable>
                </View>
            ))}

            <SpringPressable
                delayMs={0}
                onPress={flow.startActivity}
                className="flex-row items-center justify-center self-center rounded-full border border-gray-300 dark:border-gray-700 px-5 py-3 mt-1"
            >
                <Plus size={18} color={ink} />
                <Text className="text-base font-semibold text-gray-900 dark:text-white ml-2">Log activity</Text>
            </SpringPressable>
        </View>
    );
}
