import { supabase } from '../lib/supabase';
import type { Exercise, ExerciseInput } from '../types/domain';
import { readAll } from './paging';

/** The columns a form writes, cleaned: trimmed text, empty notes as null. */
function fields(input: ExerciseInput) {
    return {
        name: input.name.trim(),
        kind: input.kind,
        measure: input.measure,
        notes: input.notes?.trim() || null,
        is_favourite: input.is_favourite,
        catalogue_id: input.catalogue_id,
    };
}

/** The one cast: `kind` and `measure` are restricted by check constraints. */
const toExercise = (row: unknown): Exercise => row as Exercise;

/** Every exercise, removed ones included (workouts and history still show their names), by name. */
export async function listExercises(): Promise<Exercise[]> {
    const rows = await readAll<unknown>((from, to) =>
        supabase.from('exercises').select('*').order('name', { ascending: true }).order('id', { ascending: true }).range(from, to)
    );
    return rows.map(toExercise);
}

export async function createExercise(input: ExerciseInput): Promise<Exercise> {
    const { data, error } = await supabase.from('exercises').insert(fields(input)).select('*').single();
    if (error) throw error;
    return toExercise(data);
}

export async function updateExercise(id: string, input: ExerciseInput): Promise<Exercise> {
    const { data, error } = await supabase.from('exercises').update(fields(input)).eq('id', id).select('*').single();
    if (error) throw error;
    return toExercise(data);
}

export async function setExerciseFavourite(id: string, on: boolean): Promise<void> {
    const { error } = await supabase.from('exercises').update({ is_favourite: on }).eq('id', id);
    if (error) throw error;
}

/** Soft delete: sets `deleted_at`. Workouts and history that use it keep it, marked as removed. */
export async function removeExercise(id: string): Promise<void> {
    const { error } = await supabase.from('exercises').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
