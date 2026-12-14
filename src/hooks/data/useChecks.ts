import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { listWeekChecks } from '../../services/checks';
import type { Day, EatenEntry, FoodSlot, SlotCheck } from '../../types/domain';
import { keys, STALE_MS } from './keys';

const NO_CHECKS: SlotCheck[] = [];
const NO_EATEN: EatenEntry[] = [];

/**
 * The check-offs of the seven days starting at `monday`. `checkOf` is a slot's check (undefined = not checked); `eatenIn`
 * is the slot's swap entries and extras, in the order they were added.
 */
export function useWeekChecks(monday: Day): {
    checkOf: (day: Day, slot: FoodSlot) => SlotCheck | undefined;
    eatenIn: (day: Day, slot: FoodSlot) => EatenEntry[];
    isLoading: boolean;
} {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.checks(uid, monday), queryFn: () => listWeekChecks(monday), enabled: !!uid, staleTime: STALE_MS });
    const checks = query.data?.checks ?? NO_CHECKS;
    const eaten = query.data?.eaten ?? NO_EATEN;
    return {
        checkOf: (day, slot) => checks.find((c) => c.day === day && c.slot === slot),
        eatenIn: (day, slot) => eaten.filter((e) => e.day === day && e.slot === slot),
        isLoading: !!uid && query.isPending,
    };
}
