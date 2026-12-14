import type { Exercise } from '../../types/domain';

export type ExerciseEditorProps = {
    visible: boolean;
    /** The exercise to edit, or null for a new one. */
    exerciseId: string | null;
    /** Pre-fills the name of a new exercise (a search text). */
    initialName?: string;
    from: 'library' | 'picker';
    onSaved?: (exercise: Exercise) => void;
    onClose: () => void;
};

/** M2 contract stub (docs/spec/m2-contract.md): the Library agent builds it. The props are fixed. */
export function ExerciseEditor(_props: ExerciseEditorProps) {
    return null;
}
