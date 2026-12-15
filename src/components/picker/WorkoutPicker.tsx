import React, { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { ExerciseEditor } from '../library/ExerciseEditor';
import { WorkoutEditor } from '../library/WorkoutEditor';
import { WorkoutPickerBody } from './WorkoutPickerBody';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useSheetBack } from '../plan/useSheetBack';
import type { ActivityChoice, WorkoutPlanChoice } from '../../types/domain';

type Common = {
    visible: boolean;
    /** e.g. "Workout · Tue 16", "What did you do?". */
    title: string;
    onClose: () => void;
};

/**
 * `plan`: segments Workouts / Note, for a day's workout row. `activity`: segments Workouts / Exercises, for an activity done
 * without a plan. The picker calls no action and does not close itself: the parent decides what a pick means.
 */
export type WorkoutPickerProps =
    | (Common & { mode: 'plan'; onPick: (choice: WorkoutPlanChoice) => void })
    | (Common & { mode: 'activity'; onPick: (choice: ActivityChoice) => void });

type Creating = { kind: 'workout' | 'exercise'; name: string } | null;

/**
 * The workout sheet, built like `FoodPicker`: segments, a search box and a list (favourites first, then A to Z). "New workout"
 * and "New exercise" open the full-screen editors on top and pick what was saved at once.
 */
export function WorkoutPicker(props: WorkoutPickerProps) {
    const { visible, title, mode, onClose } = props;
    const { height: screenHeight } = useWindowDimensions();
    const { top } = useSafeAreaInsets();
    const keyboard = useKeyboardHeight();
    const [creating, setCreating] = useState<Creating>(null);
    const lastPick = useRef(0);
    useSheetBack(visible, onClose);

    // About 75% of the screen; with the keyboard up, what is left above it.
    const height = Math.min(Math.round(screenHeight * 0.75), screenHeight - keyboard - top - 24);

    // A second tap while the sheet is still sliding away must not pick twice.
    const guarded = (act: () => void) => {
        const now = Date.now();
        if (now - lastPick.current < 700) return;
        lastPick.current = now;
        setCreating(null);
        act();
    };
    const pickWorkout = (workoutId: string) =>
        guarded(() => props.onPick({ kind: 'workout', workout_id: workoutId }));
    const pickExercise = (exerciseId: string) =>
        guarded(() => {
            if (props.mode === 'activity') props.onPick({ kind: 'exercise', exercise_id: exerciseId });
        });
    const pickNote = (note: string) =>
        guarded(() => {
            if (props.mode === 'plan') props.onPick({ kind: 'note', note });
        });

    return (
        <>
            <BottomSheet visible={visible} onClose={onClose} title={title} backdropLabel="Close the picker" style={{ height, marginBottom: keyboard }}>
                <WorkoutPickerBody
                    mode={mode}
                    onPickWorkout={pickWorkout}
                    onPickExercise={pickExercise}
                    onPickNote={pickNote}
                    onCreate={(kind, name) => setCreating({ kind, name })}
                />
            </BottomSheet>
            <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 120 }]}>
                <WorkoutEditor
                    visible={creating?.kind === 'workout'}
                    workoutId={null}
                    initialName={creating?.name || undefined}
                    from="picker"
                    onSaved={pickWorkout}
                    onClose={() => setCreating(null)}
                />
                <ExerciseEditor
                    visible={creating?.kind === 'exercise'}
                    exerciseId={null}
                    initialName={creating?.name || undefined}
                    from="picker"
                    onSaved={(exercise) => pickExercise(exercise.id)}
                    onClose={() => setCreating(null)}
                />
            </View>
        </>
    );
}
