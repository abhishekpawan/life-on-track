import { EXERCISE_NAME_MAX, EXERCISE_NOTES_MAX } from '../../constants/limits';
import type { CatalogueExercise, Exercise, ExerciseInput, ExerciseKind, Measure } from '../../types/domain';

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

/**
 * What picking a catalogue entry changes in the draft. An existing exercise only gets the link (its name, type and measure
 * are the user's). A new one takes the entry's name, type and measure too, unless it is linked already and its name was typed
 * by hand (it is not empty and differs from the linked entry's name): then only the link changes. `linkedName` is the name of
 * the entry the draft is linked to now, or undefined when there is no link (or the entry left the catalogue).
 */
export function applyCataloguePick(draft: ExerciseDraft, entry: CatalogueExercise, isNew: boolean, linkedName: string | undefined): ExerciseDraft {
    if (!isNew) return { ...draft, catalogueId: entry.id };
    const name = draft.name.trim();
    const typedByHand = linkedName != null && name !== '' && name !== linkedName;
    if (typedByHand) return { ...draft, catalogueId: entry.id };
    return { ...draft, name: entry.name, kind: entry.kind, measure: entry.measure, catalogueId: entry.id };
}

/** The catalogue ids already linked to a live exercise other than `exerciseId` (the picker marks those "Added"). */
export function takenCatalogueIds(live: Exercise[], exerciseId: string | null): Set<string> {
    const taken = new Set<string>();
    for (const exercise of live) if (exercise.id !== exerciseId && exercise.catalogue_id) taken.add(exercise.catalogue_id);
    return taken;
}
