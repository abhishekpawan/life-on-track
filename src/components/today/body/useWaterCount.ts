import { useEffect, useRef, useState } from 'react';
import { useBodyActions, useSettings, useWaterDays } from '../../../hooks/data';
import { WATER_GLASSES } from '../../../constants/limits';
import type { Day } from '../../../types/domain';
import { clampGlasses } from '../../../utils/body';

/** How long after the last tap the count is saved, so a burst of taps is one save (one busy shield). */
export const WATER_SAVE_DELAY_MS = 800;

/**
 * Today's water count for the Water card. Taps change a local count at once; `WATER_SAVE_DELAY_MS` after the last tap it is
 * saved. A failed save puts the count back to the saved value (the action already told the user). The count follows the
 * saved one whenever no taps are waiting.
 */
export function useWaterCount(today: Day): {
    count: number;
    goal: number;
    glassMl: number;
    add: (delta: number) => void;
    canRemove: boolean;
    canAdd: boolean;
    /** The saved count or the goal is still loading (the goal-reached pulse waits for both). */
    isLoading: boolean;
} {
    const { settings, isLoading: settingsLoading } = useSettings();
    const { glassesOn, isLoading: waterLoading } = useWaterDays(today, today);
    const { setGlasses } = useBodyActions();
    const saved = glassesOn(today);
    const [pending, setPending] = useState<number | null>(null);
    const count = pending ?? saved;

    // The timer and the latest values live in refs that handlers and effects read, never the render.
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestRef = useRef(saved);
    const savedRef = useRef(saved);
    const saveRef = useRef(setGlasses);
    const dayRef = useRef(today);
    useEffect(() => {
        savedRef.current = saved;
        saveRef.current = setGlasses;
        dayRef.current = today;
    });

    const flush = async () => {
        timerRef.current = null;
        const n = latestRef.current;
        if (n !== savedRef.current) await saveRef.current(dayRef.current, n);
        // Saved: the saved count is now n. Failed or unchanged: back to the saved one. Taps made meanwhile keep their count.
        if (timerRef.current === null && latestRef.current === n) setPending(null);
    };

    const add = (delta: number) => {
        const next = clampGlasses(count + delta);
        if (next === count) return;
        latestRef.current = next;
        setPending(next);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => void flush(), WATER_SAVE_DELAY_MS);
    };

    // Leaving the screen with taps waiting saves them instead of losing them.
    useEffect(
        () => () => {
            if (!timerRef.current) return;
            clearTimeout(timerRef.current);
            timerRef.current = null;
            if (latestRef.current !== savedRef.current) void saveRef.current(dayRef.current, latestRef.current);
        },
        [],
    );

    return {
        count,
        goal: settings?.water_goal ?? 8,
        glassMl: settings?.glass_ml ?? 250,
        add,
        canRemove: count > WATER_GLASSES.min,
        canAdd: count < WATER_GLASSES.max,
        isLoading: settingsLoading || waterLoading,
    };
}
