import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { listTemplates, listWeekPlan } from '../../services/plan';
import type { Day, PlanEntry, PlanSlot, WeekTemplate } from '../../types/domain';
import { keys, STALE_MS } from './keys';

const NO_ENTRIES: PlanEntry[] = [];
const NO_TEMPLATES: WeekTemplate[] = [];

/** The plan of the seven days starting at `monday`. `inSlot` is one day's entries in a slot, in order. */
export function useWeekPlan(monday: Day): { entries: PlanEntry[]; inSlot: (day: Day, slot: PlanSlot) => PlanEntry[]; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.plan(uid, monday), queryFn: () => listWeekPlan(monday), enabled: !!uid, staleTime: STALE_MS });
    const entries = query.data ?? NO_ENTRIES;
    const inSlot = (day: Day, slot: PlanSlot) => entries.filter((entry) => entry.day === day && entry.slot === slot);
    return { entries, inSlot, isLoading: !!uid && query.isPending };
}

/** Saved week templates, by name. */
export function useTemplates(): { templates: WeekTemplate[]; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.templates(uid), queryFn: listTemplates, enabled: !!uid, staleTime: STALE_MS });
    return { templates: query.data ?? NO_TEMPLATES, isLoading: !!uid && query.isPending };
}
