import { supabase } from '../lib/supabase';
import type { Day, LastNumbers, SessionInput, SessionSet, WorkoutSession } from '../types/domain';
import { addDays } from '../utils/date';
import { readAll } from './paging';

/** Session ids per request of `lastNumbers` (keeps the URL short). */
const SESSION_CHUNK = 50;

/** `numeric` columns may arrive as text from some clients; null stays null. */
const num = (v: unknown): number | null => (v == null ? null : Number(v));

type SetRow = Record<string, unknown>;
type SessionRow = Omit<WorkoutSession, 'sets'> & { session_sets: SetRow[] | null };

function toSet(row: SetRow): SessionSet {
    return {
        exercise_id: row.exercise_id as string,
        set_no: Number(row.set_no),
        reps: num(row.reps),
        weight_kg: num(row.weight_kg),
        seconds: num(row.seconds),
        distance_m: num(row.distance_m),
    };
}

/** The one cast per service: `status` is restricted by a check constraint; `session_sets` renamed to `sets`, in order. */
function toSession({ session_sets, ...rest }: SessionRow): WorkoutSession {
    return { ...rest, sets: (session_sets ?? []).map(toSet).sort(bySetOrder) };
}

/** Exercise first (so one exercise's sets stay together), then set number. */
function bySetOrder(a: SessionSet, b: SessionSet): number {
    return a.exercise_id === b.exercise_id ? a.set_no - b.set_no : a.exercise_id < b.exercise_id ? -1 : 1;
}

const SET_COLUMNS = 'exercise_id, set_no, reps, weight_kg, seconds, distance_m';

/** The seven days starting at `monday`: every session with its sets, by day then creation. */
export async function listWeekSessions(monday: Day): Promise<WorkoutSession[]> {
    const { data, error } = await supabase
        .from('workout_sessions')
        .select(`*, session_sets(${SET_COLUMNS})`)
        .gte('day', monday)
        .lte('day', addDays(monday, 6))
        .order('day', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as unknown as SessionRow[]).map(toSession);
}

/**
 * Creates (`id` null) or updates a session and replaces its sets in one call (RPC `save_session`). A planned workout has one
 * session: saving again for the same `plan_entry_id` updates it. Returns the session id.
 */
export async function saveSession(id: string | null, input: SessionInput): Promise<string> {
    const { data, error } = await supabase.rpc('save_session', {
        p_id: id,
        p_day: input.day,
        p_plan_entry_id: input.plan_entry_id,
        p_workout_id: input.workout_id,
        p_status: input.status,
        p_duration_min: input.duration_min,
        p_note: input.note?.trim() || null,
        p_sets: input.sets.map((s) => ({
            exercise_id: s.exercise_id,
            set_no: s.set_no,
            reps: s.reps,
            weight_kg: s.weight_kg,
            seconds: s.seconds,
            distance_m: s.distance_m,
        })),
    });
    if (error) throw error;
    return data as string;
}

/** Deletes a session; its sets go with it (cascade). */
export async function removeSession(id: string): Promise<void> {
    const { error } = await supabase.from('workout_sessions').delete().eq('id', id);
    if (error) throw error;
}

/**
 * "Last time's numbers": for each exercise, its sets in the latest done or partial session before `before` that has any.
 * Two reads: the recent sessions (newest first), then the sets of the wanted exercises in them (the second one in
 * chunks of 50 sessions, each paged). An exercise with no
 * history has no entry.
 */
export async function lastNumbers(exerciseIds: string[], before: Day): Promise<LastNumbers[]> {
    if (exerciseIds.length === 0) return [];
    const sessions = await supabase
        .from('workout_sessions')
        .select('id, day')
        .lt('day', before)
        .in('status', ['done', 'partial'])
        .order('day', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(200);
    if (sessions.error) throw sessions.error;
    const recent = (sessions.data ?? []) as { id: string; day: Day }[];
    if (recent.length === 0) return [];

    // Chunked and paged: 200 ids in one URL can pass the gateway's limit, and a long history can pass 1000 rows.
    const chunks: string[][] = [];
    for (let i = 0; i < recent.length; i += SESSION_CHUNK) chunks.push(recent.slice(i, i + SESSION_CHUNK).map((s) => s.id));
    const parts = await Promise.all(
        chunks.map((ids) =>
            readAll<SetRow & { session_id: string }>((from, to) =>
                supabase
                    .from('session_sets')
                    .select(`session_id, ${SET_COLUMNS}`)
                    .in('session_id', ids)
                    .in('exercise_id', exerciseIds)
                    .order('id', { ascending: true })
                    .range(from, to)
            )
        )
    );
    const rows = parts.flat();

    const found: LastNumbers[] = [];
    for (const exerciseId of exerciseIds) {
        const mine = rows.filter((r) => r.exercise_id === exerciseId);
        const session = recent.find((s) => mine.some((r) => r.session_id === s.id));
        if (!session) continue;
        const own = mine.filter((r) => r.session_id === session.id).map(toSet).sort((a, b) => a.set_no - b.set_no);
        found.push({ exercise_id: exerciseId, day: session.day, sets: own });
    }
    return found;
}
