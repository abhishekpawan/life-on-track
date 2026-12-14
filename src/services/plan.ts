import { supabase } from '../lib/supabase';
import { codedError } from '../lib/appError';
import { PLAN_ENTRIES_PER_SLOT_MAX } from '../constants/limits';
import type { CopyMode, Day, PlanChoice, PlanEntry, PlanSlot, WeekTemplate } from '../types/domain';
import { FOOD_SLOTS } from '../types/domain';
import { addDays } from '../utils/date';
import { planChoiceFields } from './choice';

const SLOT_ORDER: readonly PlanSlot[] = [...FOOD_SLOTS, 'workout'];

/** The one cast: `slot` and `kind` are restricted by check constraints. */
const toEntry = (row: unknown): PlanEntry => row as PlanEntry;

/** The seven days starting at `monday`, in order of day, slot (breakfast to dinner, then workout), position. */
export async function listWeekPlan(monday: Day): Promise<PlanEntry[]> {
    const { data, error } = await supabase
        .from('plan_entries')
        .select('*')
        .gte('day', monday)
        .lte('day', addDays(monday, 6))
        .order('day', { ascending: true })
        .order('position', { ascending: true })
        .order('id', { ascending: true });
    if (error) throw error;
    const rank = (e: PlanEntry) => SLOT_ORDER.indexOf(e.slot);
    return (data ?? []).map(toEntry).sort((a, b) => (a.day === b.day ? rank(a) - rank(b) || a.position - b.position : a.day < b.day ? -1 : 1));
}

/** Adds an entry at the end of its day and slot (position = the highest there + 1). */
export async function addPlanEntry(day: Day, slot: PlanSlot, choice: PlanChoice): Promise<PlanEntry> {
    const last = await supabase
        .from('plan_entries')
        .select('position')
        .eq('day', day)
        .eq('slot', slot)
        .order('position', { ascending: false })
        .limit(1);
    if (last.error) throw last.error;
    const position = last.data && last.data.length > 0 ? (last.data[0].position as number) + 1 : 0;
    if (position >= PLAN_ENTRIES_PER_SLOT_MAX) throw codedError('slot_full', 'A slot holds at most 20 entries');

    const { data, error } = await supabase
        .from('plan_entries')
        .insert({ day, slot, position, ...planChoiceFields(choice) })
        .select('*')
        .single();
    if (error) throw error;
    return toEntry(data);
}

export async function updatePlanServings(id: string, servings: number): Promise<void> {
    const { error } = await supabase.from('plan_entries').update({ servings }).eq('id', id).eq('kind', 'food');
    if (error) throw error;
}

/** Deletes an entry and returns the slot it was in (null when it was already gone). */
export async function removePlanEntry(id: string): Promise<PlanSlot | null> {
    const { data, error } = await supabase.from('plan_entries').delete().eq('id', id).select('slot');
    if (error) throw error;
    return data && data.length > 0 ? (data[0].slot as PlanSlot) : null;
}

/** Copies one day's plan onto 1 to 14 other days. Returns the number of entries written. */
export async function copyDay(from: Day, to: Day[], mode: CopyMode): Promise<number> {
    const { data, error } = await supabase.rpc('copy_day', { p_from: from, p_to: to, p_mode: mode });
    if (error) throw error;
    return Number(data);
}

export async function copyWeek(fromMonday: Day, toMonday: Day, mode: CopyMode): Promise<number> {
    const { data, error } = await supabase.rpc('copy_week', { p_from_monday: fromMonday, p_to_monday: toMonday, p_mode: mode });
    if (error) throw error;
    return Number(data);
}

/** Removes every plan entry from `from` to `to` (at most 31 days). Check-offs stay. Returns the number removed. */
export async function clearDays(from: Day, to: Day): Promise<number> {
    const { data, error } = await supabase.rpc('clear_days', { p_from: from, p_to: to });
    if (error) throw error;
    return Number(data);
}

export async function listTemplates(): Promise<WeekTemplate[]> {
    const { data, error } = await supabase.from('week_templates').select('*').order('name', { ascending: true });
    if (error) throw error;
    return (data ?? []) as WeekTemplate[];
}

/** Saves the week as a template (a template with the same name is overwritten). Returns its id. */
export async function saveWeekAsTemplate(monday: Day, name: string): Promise<string> {
    const { data, error } = await supabase.rpc('save_week_as_template', { p_monday: monday, p_name: name.trim() });
    if (error) throw error;
    return data as string;
}

/** How many entries a template holds (for the analytics event; the save function returns only the id). */
export async function countTemplateEntries(id: string): Promise<number> {
    const { count, error } = await supabase.from('template_entries').select('id', { count: 'exact', head: true }).eq('template_id', id);
    if (error) throw error;
    return count ?? 0;
}

export async function applyTemplate(id: string, monday: Day, mode: CopyMode): Promise<number> {
    const { data, error } = await supabase.rpc('apply_template', { p_template_id: id, p_monday: monday, p_mode: mode });
    if (error) throw error;
    return Number(data);
}

export async function deleteTemplate(id: string): Promise<void> {
    const { error } = await supabase.from('week_templates').delete().eq('id', id);
    if (error) throw error;
}
