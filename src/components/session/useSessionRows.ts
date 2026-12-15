import { useState } from 'react';
import { addSet, patchRow, removeLastSet, type ExerciseRows, type RowField } from './sessionLogic';

/**
 * The rows being edited and the rest timer. `restOf` gives the rest (seconds) of an exercise; ticking one of its sets starts the
 * timer (`restEndsAt`, a timestamp), which the screen shows as the rest bar until `stopRest`.
 */
export function useSessionRows(initial: ExerciseRows[], restOf: (exerciseId: string) => number | null) {
    const [exercises, setExercises] = useState(initial);
    const [restEndsAt, setRestEndsAt] = useState<number | null>(null);

    const change = (exerciseIndex: number, rowIndex: number, field: RowField, text: string) =>
        setExercises((all) => patchRow(all, exerciseIndex, rowIndex, { [field]: text }));

    const toggle = (exerciseIndex: number, rowIndex: number) => {
        const row = exercises[exerciseIndex].rows[rowIndex];
        setExercises((all) => patchRow(all, exerciseIndex, rowIndex, { ticked: !row.ticked }));
        const rest = restOf(exercises[exerciseIndex].exerciseId);
        if (!row.ticked && rest != null && rest > 0) setRestEndsAt(Date.now() + rest * 1000);
    };

    return {
        exercises,
        restEndsAt,
        change,
        toggle,
        add: (exerciseIndex: number) => setExercises((all) => addSet(all, exerciseIndex)),
        removeLast: (exerciseIndex: number) => setExercises((all) => removeLastSet(all, exerciseIndex)),
        stopRest: () => setRestEndsAt(null),
    };
}
