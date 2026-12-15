import React, { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Plus, Search } from '../ui/icons';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme } from '../../hooks/useTheme';
import { WORKOUT_EXERCISES_MAX } from '../../constants/limits';
import type { Exercise } from '../../types/domain';
import { exerciseSubtitle, LIST_ROW_HEIGHT, matchesQuery, sortFavouritesFirst } from './libraryList';

/**
 * "Add exercise" in the workout editor: a search over the live exercises (favourites first), a "New exercise" button that
 * carries the search text to the exercise editor, and a Done button. The sheet stays open while exercises are added, so
 * several go in one visit; one already in the workout shows "Added" and cannot be tapped (an exercise is in a workout once).
 */
export function AddExerciseSheet({ visible, exercises, added, full, onPick, onNew, onClose }: {
    visible: boolean;
    exercises: Exercise[];
    /** Ids of the exercises already in the workout. */
    added: Set<string>;
    /** The workout holds as many exercises as allowed: nothing more can be tapped. */
    full: boolean;
    onPick: (exercise: Exercise) => void;
    onNew: (searchText: string) => void;
    onClose: () => void;
}) {
    const { ink, onInk, gray } = useTheme();
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();
    const [query, setQuery] = useState('');

    useEffect(() => {
        if (!visible) setQuery('');
    }, [visible]);

    const shown = sortFavouritesFirst(exercises).filter((exercise) => matchesQuery(exercise.name, query));
    const text = query.trim();
    const height = Math.min(screenHeight * 0.78, screenHeight - keyboard - insets.top - 16);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Add exercise"
            subtitle={full ? `A workout holds up to ${WORKOUT_EXERCISES_MAX} exercises` : undefined}
            backdropLabel="Close add exercise"
            style={{ height, marginBottom: keyboard }}
        >
            <View className="flex-row items-center rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-3 mb-2.5">
                <Search size={18} color={gray[400]} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search your exercises"
                    placeholderTextColor={gray[400]}
                    returnKeyType="search"
                    autoCorrect={false}
                    className="flex-1 text-base text-gray-900 dark:text-white py-3 ml-2"
                    accessibilityLabel="Search your exercises"
                />
            </View>

            <SpringPressable
                delayMs={0}
                onPress={() => onNew(text)}
                disabled={full}
                className="flex-row items-center h-12 px-3 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 mb-1"
                style={{ opacity: full ? 0.4 : 1 }}
                accessibilityLabel="New exercise"
            >
                <Plus size={18} color={ink} />
                <Text className="font-semibold text-gray-900 dark:text-white ml-2" numberOfLines={1}>
                    {text ? `New exercise "${text}"` : 'New exercise'}
                </Text>
            </SpringPressable>

            <FlatList
                className="flex-1"
                data={shown}
                keyExtractor={(exercise) => exercise.id}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                getItemLayout={(_, index) => ({ length: LIST_ROW_HEIGHT, offset: LIST_ROW_HEIGHT * index, index })}
                ListEmptyComponent={
                    <Text className="text-center text-gray-500 dark:text-gray-400 mt-8 px-6 leading-6">
                        {exercises.length === 0 ? 'No exercises yet. Make your first one above.' : 'Nothing called that yet. Make it above.'}
                    </Text>
                }
                renderItem={({ item }) => {
                    const isAdded = added.has(item.id);
                    const blocked = isAdded || full;
                    return (
                        <SpringPressable
                            delayMs={0}
                            onPress={() => onPick(item)}
                            disabled={blocked}
                            className="flex-row items-center px-1"
                            style={{ height: LIST_ROW_HEIGHT, opacity: blocked && !isAdded ? 0.4 : 1 }}
                            accessibilityLabel={isAdded ? `${item.name}, already added` : `Add ${item.name}`}
                        >
                            <View className="flex-1 mr-3">
                                <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={1}>{item.name}</Text>
                                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{exerciseSubtitle(item)}</Text>
                            </View>
                            {isAdded ? (
                                <View className="h-8 px-2.5 rounded-full flex-row items-center justify-center" style={{ backgroundColor: ink }}>
                                    <Check size={14} color={onInk} />
                                    <Text className="text-sm font-bold ml-1" style={{ color: onInk }}>Added</Text>
                                </View>
                            ) : (
                                <View className="w-8 h-8 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800">
                                    <Plus size={16} color={ink} />
                                </View>
                            )}
                        </SpringPressable>
                    );
                }}
            />

            <SpringPressable
                delayMs={0}
                onPress={onClose}
                className="h-[52px] rounded-2xl items-center justify-center mt-3"
                style={{ backgroundColor: ink }}
                accessibilityLabel="Done"
            >
                <Text className="text-base font-bold" style={{ color: onInk }}>Done</Text>
            </SpringPressable>
        </BottomSheet>
    );
}
