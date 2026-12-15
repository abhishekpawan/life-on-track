import { supabase } from '../lib/supabase';
import { codedError } from '../lib/appError';
import type { Day, EatenEntry, PlanEntry, RangeData, SessionSummary, SlotCheck } from '../types/domain';
import { parseDay } from '../utils/date';
import { readAll } from './paging';

/** The longest range one read covers (the app asks for 63 days at most). */
const MAX_DAYS = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Everything Progress needs for `from`..`to` (both included, at most 100 days), in four parallel reads, each paged: the plan,
 * the check-offs, the eaten entries and the sessions (without their sets). Throws `range_too_long` for a longer range.
 */
export async function listRange(from: Day, to: Day): Promise<RangeData> {
    const days = Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / DAY_MS) + 1;
    if (days > MAX_DAYS) throw codedError('range_too_long', `A progress range holds at most ${MAX_DAYS} days`);

    const [entries, checks, eaten, sessions] = await Promise.all([
        readAll<PlanEntry>((a, b) =>
            supabase.from('plan_entries').select('*').gte('day', from).lte('day', to).order('day', { ascending: true }).order('id', { ascending: true }).range(a, b)
        ),
        readAll<SlotCheck>((a, b) =>
            supabase.from('slot_checks').select('*').gte('day', from).lte('day', to).order('day', { ascending: true }).order('slot', { ascending: true }).range(a, b)
        ),
        readAll<EatenEntry>((a, b) =>
            supabase.from('eaten_entries').select('*').gte('day', from).lte('day', to).order('created_at', { ascending: true }).order('id', { ascending: true }).range(a, b)
        ),
        readAll<SessionSummary>((a, b) =>
            supabase
                .from('workout_sessions')
                .select('id, day, plan_entry_id, workout_id, status')
                .gte('day', from)
                .lte('day', to)
                .order('day', { ascending: true })
                .order('id', { ascending: true })
                .range(a, b)
        ),
    ]);
    // The casts (readAll's `T`): slot, kind, status and reason are restricted by check constraints, as in the other services.
    return { entries, checks, eaten, sessions };
}
