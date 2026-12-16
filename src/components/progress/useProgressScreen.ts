import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { useToday } from '../../hooks/useToday';
import { useProgressRange } from '../../hooks/data';
import type { Day, DaySummary, Month, WeekSummary } from '../../types/domain';
import { addDays, mondayOf } from '../../utils/date';
import { monthGrid, monthOf, recentWeeks, streak as streakOf } from '../../utils/progress';

/** Weeks the chart shows; the first of them starts this many weeks (minus one) before this week. */
export const WEEKS_SHOWN = 9;

/**
 * Everything the Progress tab shows: the nine weeks (63 days) for the card, the chart and the streak, the shown month's grid
 * for the calendar. Both ranges are refetched when the tab turns active (unless already loading) and on pull to refresh.
 */
export function useProgressScreen(active: boolean): {
    today: Day;
    thisMonday: Day;
    loading: boolean;
    refreshing: boolean;
    refresh: () => Promise<void>;
    weekDays: DaySummary[];
    weeks: WeekSummary[];
    streak: { days: number; sinceStart: boolean };
    month: Month;
    setMonth: (m: Month) => void;
    monthDays: DaySummary[];
} {
    const { user } = useAuth();
    const uid = user?.id;
    const queryClient = useQueryClient();
    const today = useToday();
    const thisMonday = mondayOf(today);
    const [month, setMonth] = useState<Month>(() => monthOf(today));
    const [refreshing, setRefreshing] = useState(false);

    const weeksFrom = addDays(thisMonday, -(WEEKS_SHOWN - 1) * 7);
    const weeksTo = addDays(thisMonday, 6);
    const grid = monthGrid(month);
    const gridFrom = grid[0];
    const gridTo = grid[grid.length - 1];
    const weekRange = useProgressRange(weeksFrom, weeksTo);
    const monthRange = useProgressRange(gridFrom, gridTo);

    // Nothing invalidates `progress`, so the tab reloads its ranges (the two on screen) each time it is shown; one already loading is left.
    useEffect(() => {
        if (!active || !uid) return;
        void queryClient.refetchQueries({ queryKey: ['progress', uid], type: 'active' }, { cancelRefetch: false });
    }, [active, uid, queryClient]);

    const refresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                weekRange.refetch(),
                monthRange.refetch(),
                queryClient.invalidateQueries({ queryKey: ['food-items'] }),
                queryClient.invalidateQueries({ queryKey: ['meals'] }),
                queryClient.invalidateQueries({ queryKey: ['body'] }),
            ]);
        } finally {
            setRefreshing(false);
        }
    };

    return {
        today,
        thisMonday,
        loading: weekRange.isLoading,
        refreshing,
        refresh,
        weekDays: weekRange.days,
        weeks: recentWeeks(weekRange.days, thisMonday, today, WEEKS_SHOWN),
        streak: streakOf(weekRange.days, today),
        month,
        setMonth,
        monthDays: monthRange.days,
    };
}
