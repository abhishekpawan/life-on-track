import React from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useExercises } from '../../hooks/data';
import { targetText } from '../../utils/exercise';
import { sessionLine } from './sessionLine';
import type { Workout, WorkoutSession } from '../../types/domain';

/** What the entry sheet shows for a planned workout: the session line when it was checked, then each exercise with its target, muted and compact. */
export function WorkoutDetails({ workout, session }: { workout: Workout | undefined; session: WorkoutSession | undefined }) {
    const exercises = useExercises();
    const { height } = useWindowDimensions();
    const line = session ? sessionLine(session, workout) : '';
    const items = workout?.items ?? [];

    return (
        <View className="mb-4">
            {line ? <Text className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{line}</Text> : null}
            {items.length > 0 ? (
                <ScrollView style={{ maxHeight: Math.round(height * 0.3) }} showsVerticalScrollIndicator={false}>
                    {items.map((item) => {
                        const exercise = exercises.byId.get(item.exercise_id);
                        const target = exercise ? targetText(item, exercise.measure) : '';
                        const removed = exercise?.deleted_at != null;
                        return (
                            <View key={item.exercise_id} className="flex-row items-baseline justify-between py-1">
                                <Text
                                    numberOfLines={1}
                                    className={`flex-1 text-sm ${removed ? 'text-gray-400 dark:text-gray-500 line-through' : 'text-gray-600 dark:text-gray-300'}`}
                                >
                                    {exercise?.name ?? 'Exercise'}
                                </Text>
                                {target ? <Text className="text-sm text-gray-500 dark:text-gray-400 ml-3">{target}</Text> : null}
                            </View>
                        );
                    })}
                </ScrollView>
            ) : null}
        </View>
    );
}
