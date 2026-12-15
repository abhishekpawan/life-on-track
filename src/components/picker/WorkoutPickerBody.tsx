import React, { useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { Search, X } from '../ui/icons';
import { NoteForm } from './NoteForm';
import { NewPickRow } from './PickerRows';
import { ExercisePickRow, WorkoutPickRow } from './WorkoutPickRows';
import { PICKER_ROW_HEIGHT, pickerExercises, pickerWorkouts } from './pickerList';
import { useExercises, useWorkouts } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import type { Exercise, Workout } from '../../types/domain';

type Segment = 'workouts' | 'exercises' | 'note';
type Row = { type: 'new' } | { type: 'workout'; workout: Workout } | { type: 'exercise'; exercise: Exercise };

interface BodyProps {
    mode: 'plan' | 'activity';
    onPickWorkout: (workoutId: string) => void;
    onPickExercise: (exerciseId: string) => void;
    onPickNote: (note: string) => void;
    onCreate: (kind: 'workout' | 'exercise', name: string) => void;
}

/** The sheet's content. It is mounted afresh each time the sheet opens, so the search and the segment start clean. */
export function WorkoutPickerBody({ mode, onPickWorkout, onPickExercise, onPickNote, onCreate }: BodyProps) {
    const { gray, isDarkMode } = useTheme();
    const workouts = useWorkouts();
    const exercises = useExercises();
    const [segment, setSegment] = useState<Segment>('workouts');
    const [search, setSearch] = useState('');

    const options: SegmentedOption<Segment>[] = [
        { value: 'workouts', label: 'Workouts' },
        mode === 'plan' ? { value: 'note', label: 'Note' } : { value: 'exercises', label: 'Exercises' },
    ];
    const isWorkouts = segment === 'workouts';
    const rows: Row[] = isWorkouts
        ? [{ type: 'new' }, ...pickerWorkouts(workouts.live, search).map((workout): Row => ({ type: 'workout', workout }))]
        : [{ type: 'new' }, ...pickerExercises(exercises.live, search).map((exercise): Row => ({ type: 'exercise', exercise }))];
    const hasMatches = rows.length > 1;
    const loading = isWorkouts ? workouts.isLoading : exercises.isLoading;
    const what = isWorkouts ? 'workouts' : 'exercises';
    const muted = isDarkMode ? gray[400] : gray[500];

    return (
        <View className="flex-1">
            <SegmentedControl options={options} value={segment} onChange={setSegment} />
            {segment === 'note' ? (
                <View className="mt-3">
                    <NoteForm onAdd={onPickNote} placeholder="Rest, football, travelling…" />
                </View>
            ) : (
                <>
                    <View className="flex-row items-center rounded-xl bg-gray-100 dark:bg-gray-800 px-3 mt-3 mb-1" style={{ height: 44 }}>
                        <Search size={16} color={muted} />
                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder={`Search ${what}`}
                            placeholderTextColor={isDarkMode ? gray[500] : gray[400]}
                            className="flex-1 ml-2 text-base text-gray-900 dark:text-white py-1"
                            autoCorrect={false}
                            returnKeyType="search"
                            accessibilityLabel={`Search ${what}`}
                        />
                        {search.length > 0 ? (
                            <SpringPressable delayMs={0} onPress={() => setSearch('')} hitSlop={8} className="p-1" accessibilityLabel="Clear search">
                                <X size={15} color={muted} />
                            </SpringPressable>
                        ) : null}
                    </View>
                    <FlatList
                        data={rows}
                        keyExtractor={(row) => (row.type === 'new' ? 'new' : row.type === 'workout' ? row.workout.id : row.exercise.id)}
                        getItemLayout={(_, index) => ({ length: PICKER_ROW_HEIGHT, offset: PICKER_ROW_HEIGHT * index, index })}
                        keyboardShouldPersistTaps="handled"
                        initialNumToRender={12}
                        style={{ flex: 1 }}
                        renderItem={({ item }) => {
                            if (item.type === 'new') {
                                const kind = isWorkouts ? 'workout' : 'exercise';
                                return <NewPickRow what={kind} typed={search} onPress={() => onCreate(kind, search.trim())} />;
                            }
                            if (item.type === 'workout') return <WorkoutPickRow workout={item.workout} onPick={() => onPickWorkout(item.workout.id)} />;
                            return <ExercisePickRow exercise={item.exercise} onPick={() => onPickExercise(item.exercise.id)} />;
                        }}
                        ListFooterComponent={
                            hasMatches || loading ? undefined : (
                                <Text className="text-sm text-gray-500 dark:text-gray-400 text-center px-6 py-6">
                                    {search.trim() ? `No ${what} match “${search.trim()}”.` : `No ${what} yet. Add your first one above.`}
                                </Text>
                            )
                        }
                    />
                </>
            )}
        </View>
    );
}
