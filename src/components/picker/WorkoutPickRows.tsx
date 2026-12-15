import React from 'react';
import { EXERCISE_KIND_LABEL, MEASURE_LABEL, type Exercise, type Workout } from '../../types/domain';
import { RowShell } from './PickerRows';

/** A workout: "5 exercises" (removed exercises still count). */
export function WorkoutPickRow({ workout, onPick }: { workout: Workout; onPick: () => void }) {
    const n = workout.items.length;
    return <RowShell title={workout.name} favourite={workout.is_favourite} line={`${n} ${n === 1 ? 'exercise' : 'exercises'}`} onPress={onPick} label={`Add ${workout.name}`} />;
}

/** An exercise: "Strength · Reps". */
export function ExercisePickRow({ exercise, onPick }: { exercise: Exercise; onPick: () => void }) {
    const line = `${EXERCISE_KIND_LABEL[exercise.kind]} · ${MEASURE_LABEL[exercise.measure]}`;
    return <RowShell title={exercise.name} favourite={exercise.is_favourite} line={line} onPress={onPick} label={`Add ${exercise.name}`} />;
}
