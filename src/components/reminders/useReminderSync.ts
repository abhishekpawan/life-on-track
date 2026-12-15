import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { useToday } from '../../hooks/useToday';
import { keys, useSettings, useWeekChecks, useWeekPlan, useWeekSessions, useWorkouts } from '../../hooks/data';
import { log } from '../../lib/log';
import {
    cancelReminders,
    ensureReminderChannel,
    notificationPermission,
    replaceReminders,
    ReminderStepError,
} from '../../lib/notifications';
import { addDays, mondayOf, weekDays } from '../../utils/date';
import { planReminders, reminderSignature } from '../../utils/reminders';
import { FOOD_SLOTS, type SlotCheck } from '../../types/domain';

/** How long the inputs must stay unchanged before the phone's reminders are re-planned (a burst of ticks is one sync). */
const SETTLE_MS = 1000;
/** What was last scheduled when no reminder is switched on. */
const NONE = 'none';

/**
 * Keeps the phone's scheduled reminders in step with the settings and the data (docs/spec/m3-contract.md, section 3). About a
 * second after the inputs settle, and when the app comes back to the foreground: no switch on -> everything is cancelled
 * (once); permission not granted -> nothing is touched; otherwise the next 7 days are planned and, when the plan differs from
 * what this run of the app scheduled last, put on the phone. It never plans from data that has not loaded, and a failure is
 * only logged: the next change tries again.
 */
export function useReminderSync(): void {
    const { user } = useAuth();
    const uid = user?.id;
    const queryClient = useQueryClient();
    const today = useToday();
    const thisMonday = mondayOf(today);
    const nextMonday = addDays(thisMonday, 7);

    const { settings } = useSettings();
    const thisWeek = useWeekPlan(thisMonday);
    const nextWeek = useWeekPlan(nextMonday);
    const { checkOf } = useWeekChecks(thisMonday);
    const { sessions } = useWeekSessions(thisMonday);
    const workouts = useWorkouts();
    const [wakes, setWakes] = useState(0);
    const lastScheduled = useRef<string | null>(null);

    // The foreground check: the clock has moved, the permission may have changed in the phone's settings.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') setWakes((n) => n + 1);
        });
        return () => subscription.remove();
    }, []);

    // The checks as a short text: the effect below re-runs when a slot gets or loses its check, not on every render.
    const checkedSlots = weekDays(thisMonday).flatMap((day) => FOOD_SLOTS.filter((slot) => checkOf(day, slot)).map((slot) => `${day}:${slot}`)).join(',');

    useEffect(() => {
        if (!uid || !settings) return;
        let stale = false;

        const sync = async () => {
            // The reads that could not load leave no data: never plan from those (an error is not "nothing planned").
            const loaded = [keys.settings(uid), keys.plan(uid, thisMonday), keys.plan(uid, nextMonday), keys.checks(uid, thisMonday), keys.sessions(uid, thisMonday), keys.workouts(uid)]
                .every((key) => queryClient.getQueryData(key) !== undefined);
            if (!loaded) return;

            if (!settings.remind_slots && !settings.remind_plan_week && !settings.remind_workout) {
                if (lastScheduled.current === NONE) return;
                try {
                    await cancelReminders();
                    lastScheduled.current = NONE;
                } catch (error) {
                    log.error('reminders.sync.failed', 'Cancelling the reminders failed', { op: 'cancel', count: 0, error });
                }
                return;
            }

            if ((await notificationPermission()) !== 'granted' || stale) return;

            const checks = weekDays(thisMonday).flatMap((day) => FOOD_SLOTS.map((slot) => checkOf(day, slot)).filter((c): c is SlotCheck => c != null));
            const list = planReminders(
                { settings, today, plan: [...thisWeek.entries, ...nextWeek.entries], checks, sessions, workouts: workouts.byId },
                new Date(),
            );
            const signature = reminderSignature(list);
            if (signature === lastScheduled.current) return;

            try {
                await ensureReminderChannel();
            } catch (error) {
                log.error('reminders.sync.failed', 'Creating the reminders channel failed', { op: 'channel', count: list.length, error });
                return;
            }
            try {
                await replaceReminders(list);
                lastScheduled.current = signature;
            } catch (error) {
                const step = error instanceof ReminderStepError ? error : null;
                log.error('reminders.sync.failed', 'Scheduling the reminders failed', { op: step?.op ?? 'schedule', count: list.length, error: step ? step.cause : error });
            }
        };

        const timer = setTimeout(() => void sync(), SETTLE_MS);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
        // The inputs are the data below; `checkedSlots` stands for the checks (a new array on every render).
    }, [uid, settings, today, thisWeek.entries, nextWeek.entries, checkedSlots, sessions, workouts.all, wakes]); // eslint-disable-line react-hooks/exhaustive-deps
}
