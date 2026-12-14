import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { addDays, parseDay, toDay } from '../utils/date';
import type { Day } from '../types/domain';

/** Milliseconds past midnight before the timer fires, so it never wakes a moment before the date has changed. */
const MIDNIGHT_SLACK_MS = 500;

/**
 * Today's local date. Re-renders when the date changes: a timer to the next local midnight (re-armed each day), and a check
 * when the app comes back to the foreground (a phone asleep overnight misses the timer).
 */
export function useToday(): Day {
    const [today, setToday] = useState<Day>(() => toDay(new Date()));

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | null = null;

        const arm = () => {
            if (timer) clearTimeout(timer);
            const now = new Date();
            const midnight = parseDay(addDays(toDay(now), 1)).getTime();
            timer = setTimeout(() => {
                setToday(toDay(new Date()));
                arm();
            }, Math.max(midnight - now.getTime(), 0) + MIDNIGHT_SLACK_MS);
        };

        arm();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state !== 'active') return;
            setToday(toDay(new Date()));
            arm();
        });
        return () => {
            if (timer) clearTimeout(timer);
            subscription.remove();
        };
    }, []);

    return today;
}
