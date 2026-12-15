import { EXERCISE_NAME_MAX, EXERCISE_NOTES_MAX } from '../../constants/limits';
import type { Exercise, ExerciseInput, ExerciseKind, Measure } from '../../types/domain';

/** What the exercise editor holds while typing. */
export type ExerciseDraft = { name: string; kind: ExerciseKind; measure: Measure; notes: string; favourite: boolean; catalogueId: string | null };

export function exerciseDraftFrom(exercise: Exercise | undefined, initialName?: string): ExerciseDraft {
    return {
        name: exercise?.name ?? initialName?.trim() ?? '',
        kind: exercise?.kind ?? 'strength',
        measure: exercise?.measure ?? 'reps',
        notes: exercise?.notes ?? '',
        favourite: exercise?.is_favourite ?? false,
        catalogueId: exercise?.catalogue_id ?? null,
    };
}

/** The input to save, or null while the draft is not valid (no name, or a text over its limit). */
export function exerciseDraftToInput(d: ExerciseDraft): ExerciseInput | null {
    const name = d.name.trim();
    const notes = d.notes.trim();
    if (!name || name.length > EXERCISE_NAME_MAX || notes.length > EXERCISE_NOTES_MAX) return null;
    return { name, kind: d.kind, measure: d.measure, notes: notes || null, is_favourite: d.favourite, catalogue_id: d.catalogueId };
}

export function sameExerciseDraft(a: ExerciseDraft, b: ExerciseDraft): boolean {
    return (
        a.name.trim() === b.name.trim() &&
        a.kind === b.kind &&
        a.measure === b.measure &&
        a.notes.trim() === b.notes.trim() &&
        a.favourite === b.favourite &&
        a.catalogueId === b.catalogueId
    );
}
