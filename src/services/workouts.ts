import { supabase } from '../lib/supabase';
import type { Workout, WorkoutInput, WorkoutItem } from '../types/domain';
import { readAll } from './paging';

/** `numeric` columns may arrive as text from some clients; null stays null. */
const num = (v: unknown): number | null => (v == null ? null : Number(v));

type ItemRow = Record<string, unknown>;
type WorkoutRow = Omit<Workout, 'items'> & { workout_exercises: ItemRow[] | null };

function toItem(row: ItemRow): WorkoutItem {
    return {
        exercise_id: row.exercise_id as string,
        position: Number(row.position),
        target_sets: num(row.target_sets),
        target_reps: num(row.target_reps),
        target_weight_kg: num(row.target_weight_kg),
        target_seconds: num(row.target_seconds),
        target_distance_m: num(row.target_distance_m),
        rest_seconds: num(row.rest_seconds),
    };
}

/** The one cast per service: `workout_exercises` renamed to `items`, mapped and put in order. */
function toWorkout({ workout_exercises, ...rest }: WorkoutRow): Workout {
    const items = (workout_exercises ?? []).map(toItem).sort((a, b) => a.position - b.position);
    return { ...rest, items };
}

/** Every workout, removed ones included (plans still show their names), with its exercises in order. */
export async function listWorkouts(): Promise<Workout[]> {
    const rows = await readAll<WorkoutRow>((from, to) =>
        supabase
            .from('workouts')
            .select(
                '*, workout_exercises(exercise_id, position, target_sets, target_reps, target_weight_kg, target_seconds, target_distance_m, rest_seconds)'
            )
            .order('name', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to)
    );
    return rows.map(toWorkout);
}

/** Creates (`id` null) or updates a workout and replaces its exercises in one call (RPC `save_workout`). Returns the workout id. */
export async function saveWorkout(id: string | null, input: WorkoutInput): Promise<string> {
    const { data, error } = await supabase.rpc('save_workout', {
        p_id: id,
        p_name: input.name.trim(),
        p_notes: input.notes?.trim() || null,
        p_is_favourite: input.is_favourite,
        p_items: input.items.map((i) => ({
            exercise_id: i.exercise_id,
            target_sets: i.target_sets,
            target_reps: i.target_reps,
            target_weight_kg: i.target_weight_kg,
            target_seconds: i.target_seconds,
            target_distance_m: i.target_distance_m,
            rest_seconds: i.rest_seconds,
        })),
    });
    if (error) throw error;
    return data as string;
}

export async function setWorkoutFavourite(id: string, on: boolean): Promise<void> {
    const { error } = await supabase.from('workouts').update({ is_favourite: on }).eq('id', id);
    if (error) throw error;
}

/** Soft delete: sets `deleted_at`. Plans and history that use it keep it, marked as removed. */
export async function removeWorkout(id: string): Promise<void> {
    const { error } = await supabase.from('workouts').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
