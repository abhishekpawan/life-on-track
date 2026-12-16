import { supabase } from '../lib/supabase';
import { codedError } from '../lib/appError';
import type { BodyWeight, Day, StepDay, WaterDay } from '../types/domain';
import { addDays } from '../utils/date';

/** The longest range one read may ask for (days). */
const MAX_RANGE_DAYS = 400;

async function currentUserId(): Promise<string> {
    // Reads the saved session (no network); row level security still enforces ownership on the server.
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw codedError('no_user', 'User not authenticated');
    return id;
}

function checkRange(from: Day, to: Day): void {
    if (to < from || addDays(from, MAX_RANGE_DAYS) < to) throw codedError('bad_range', 'The date range is not valid');
}

/** The weights of `from`..`to`, oldest first. */
export async function listWeights(from: Day, to: Day): Promise<BodyWeight[]> {
    checkRange(from, to);
    const { data, error } = await supabase.from('body_weights').select('day, kg').gte('day', from).lte('day', to).order('day', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) => ({ day: row.day, kg: Number(row.kg) }));
}

/** Sets the day's weight (one per day). */
export async function upsertWeight(day: Day, kg: number): Promise<void> {
    const userId = await currentUserId();
    const { error } = await supabase.from('body_weights').upsert({ user_id: userId, day, kg }, { onConflict: 'user_id,day' });
    if (error) throw error;
}

export async function deleteWeight(day: Day): Promise<void> {
    const { error } = await supabase.from('body_weights').delete().eq('day', day);
    if (error) throw error;
}

/** The days with a water count in `from`..`to` (a day with no row is 0 glasses), oldest first. */
export async function listWater(from: Day, to: Day): Promise<WaterDay[]> {
    checkRange(from, to);
    const { data, error } = await supabase.from('water_days').select('day, glasses').gte('day', from).lte('day', to).order('day', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) => ({ day: row.day, glasses: row.glasses }));
}

/** Sets the day's glass count (0 to 40; one row per day). */
export async function upsertWater(day: Day, glasses: number): Promise<void> {
    const userId = await currentUserId();
    const { error } = await supabase.from('water_days').upsert({ user_id: userId, day, glasses }, { onConflict: 'user_id,day' });
    if (error) throw error;
}

/** The days with steps typed in `from`..`to` (a day with no row is 0 steps), oldest first. */
export async function listSteps(from: Day, to: Day): Promise<StepDay[]> {
    checkRange(from, to);
    const { data, error } = await supabase.from('step_days').select('day, steps').gte('day', from).lte('day', to).order('day', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) => ({ day: row.day, steps: row.steps }));
}

/** Sets the day's step count (0 to 100,000; one row per day). */
export async function upsertSteps(day: Day, steps: number): Promise<void> {
    const userId = await currentUserId();
    const { error } = await supabase.from('step_days').upsert({ user_id: userId, day, steps }, { onConflict: 'user_id,day' });
    if (error) throw error;
}
