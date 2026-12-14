import { supabase } from '../lib/supabase';
import type { CheckStatus, Day, EatenEntry, FoodChoice, FoodSlot, SlotCheck } from '../types/domain';
import { addDays } from '../utils/date';
import { choiceFields } from './choice';

/** The seven days' check-offs and eaten entries (swaps and extras), the latter in the order they were added. */
export async function listWeekChecks(monday: Day): Promise<{ checks: SlotCheck[]; eaten: EatenEntry[] }> {
    const sunday = addDays(monday, 6);
    const [checks, eaten] = await Promise.all([
        supabase.from('slot_checks').select('*').gte('day', monday).lte('day', sunday).order('day', { ascending: true }),
        supabase
            .from('eaten_entries')
            .select('*')
            .gte('day', monday)
            .lte('day', sunday)
            .order('created_at', { ascending: true })
            .order('id', { ascending: true }),
    ]);
    if (checks.error) throw checks.error;
    if (eaten.error) throw eaten.error;
    // The one cast: slot, status, kind and reason are restricted by check constraints.
    return { checks: (checks.data ?? []) as SlotCheck[], eaten: (eaten.data ?? []) as EatenEntry[] };
}

/**
 * Sets, changes or clears (`status` null) a food slot's check (RPC `set_slot_check`). It replaces the slot's swap entries
 * with `swap`, which is required (1 to 10 picks) when `status` is 'swapped' and ignored otherwise.
 */
export async function setSlotCheck(day: Day, slot: FoodSlot, status: CheckStatus | null, swap: FoodChoice[]): Promise<void> {
    const { error } = await supabase.rpc('set_slot_check', {
        p_day: day,
        p_slot: slot,
        p_status: status,
        p_swap: status === 'swapped' ? swap.map(choiceFields) : [],
    });
    if (error) throw error;
}

/** Something eaten that was not planned ("also ate"). */
export async function addExtra(day: Day, slot: FoodSlot, choice: FoodChoice): Promise<EatenEntry> {
    const { data, error } = await supabase
        .from('eaten_entries')
        .insert({ day, slot, reason: 'extra', ...choiceFields(choice) })
        .select('*')
        .single();
    if (error) throw error;
    return data as EatenEntry;
}

export async function removeExtra(id: string): Promise<void> {
    const { error } = await supabase.from('eaten_entries').delete().eq('id', id).eq('reason', 'extra');
    if (error) throw error;
}
