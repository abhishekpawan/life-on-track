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

/** M2 contract stub (docs/spec/m2-contract.md): the Week agent builds it. The props are fixed. */
export function WorkoutPicker(_props: WorkoutPickerProps) {
    return null;
}
