export type WorkoutEditorProps = {
    visible: boolean;
    /** The workout to edit, or null for a new one. */
    workoutId: string | null;
    /** Pre-fills the name of a new workout (a search text). */
    initialName?: string;
    from: 'library' | 'picker';
    onSaved?: (workoutId: string) => void;
    onClose: () => void;
};

/** M2 contract stub (docs/spec/m2-contract.md): the Library agent builds it. The props are fixed. */
export function WorkoutEditor(_props: WorkoutEditorProps) {
    return null;
}
