import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { useToday } from '../useToday';
import { listRange } from '../../services/progress';
import type { Day, DaySummary } from '../../types/domain';
import { summariseDays } from '../../utils/progress';
import { useFoodItems } from './useFood';
import { useMeals } from './useMeals';
import { keys, STALE_MS } from './keys';

const NO_DAYS: DaySummary[] = [];

/**
 * One summary per day of `from`..`to` (both included, at most 100 days), from one persisted query. Nothing invalidates it:
 * the Progress tab refetches its ranges itself when it is shown. `isLoading` is true on the first load only; `refetch` reloads
 * the range.
 */
export function useProgressRange(from: Day, to: Day): { days: DaySummary[]; isLoading: boolean; refetch: () => Promise<unknown> } {
    const { user } = useAuth();
    const uid = user?.id;
    const today = useToday();
    const foods = useFoodItems().byId;
    const meals = useMeals().byId;
    const query = useQuery({ queryKey: keys.progress(uid, from, to), queryFn: () => listRange(from, to), enabled: !!uid, staleTime: STALE_MS });
    const days = query.data ? summariseDays(query.data, from, to, today, foods, meals) : NO_DAYS;
    return { days, isLoading: !!uid && query.isPending, refetch: query.refetch };
}
