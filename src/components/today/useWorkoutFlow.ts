import { useState } from 'react';
import { usePlanActions, useSessionActions } from '../../hooks/data';
import type { ActivityChoice, Day, PlanEntry, SessionInput, SessionStatus, WorkoutPlanChoice } from '../../types/domain';
import { hapticSuccess } from '../../utils/haptics';
import { workoutPlannedSets } from '../../utils/exercise';
import type { TodayWorkouts } from './useTodayWorkouts';
import type { WorkoutCheckChoice } from './WorkoutCheckSheet';

type Sheet = 'check' | 'plan' | 'pick' | 'activity' | null;

/**
 * Everything Today's workout section does: which sheet is open (the check choices of one entry, the workout picker to plan or
 * to log an activity, the activity form), the session screen, and the saves behind them. One tap on an unchecked card is
 * "done as planned" at once; the sheet, Partly… and Edit sets go through the session screen. `onFirstUse` lets the screen
 * retire the one-time check hint.
 */
export function useWorkoutFlow(today: Day, wk: TodayWorkouts, onFirstUse: () => void) {
    const sessions = useSessionActions();
    const plan = usePlanActions();
    const [sheet, setSheet] = useState<Sheet>(null);
    const [session, setSession] = useState(false);
    // Kept after a close, so a sheet or the screen that is sliding away still shows the right entry.
    const [entryId, setEntryId] = useState<string | null>(null);
    const [choice, setChoice] = useState<ActivityChoice | null>(null);

    const entry = wk.entries.find((e) => e.id === entryId) ?? null;
    const saved = entry ? wk.sessionOf(entry.id) : undefined;

    const saveCheck = (e: PlanEntry, status: SessionStatus, how: 'one_tap' | 'sheet') => {
        const workout = e.workout_id ? wk.workouts.get(e.workout_id) : undefined;
        if (e.workout_id && !workout) return;
        const sets = status === 'done' && workout ? workoutPlannedSets(workout) : [];
        const input: SessionInput = { day: e.day, plan_entry_id: e.id, workout_id: e.workout_id, status, duration_min: null, note: null, sets };
        void sessions.save(wk.sessionOf(e.id)?.id ?? null, input, how);
    };

    const openSession = (e: PlanEntry) => {
        onFirstUse();
        setEntryId(e.id);
        setSheet(null);
        setSession(true);
    };

    return {
        sheet,
        session,
        entry,
        saved,
        choice,
        close: () => setSheet(null),
        closeSession: () => setSession(false),

        /** The round control: unchecked is done as planned at once; checked (or a workout not loaded yet) opens the choices. */
        tapCheck: (e: PlanEntry) => {
            onFirstUse();
            if (wk.sessionOf(e.id) || (e.workout_id && !wk.workouts.has(e.workout_id))) {
                setEntryId(e.id);
                setSheet('check');
                return;
            }
            saveCheck(e, 'done', 'one_tap');
        },
        longCheck: (e: PlanEntry) => {
            onFirstUse();
            setEntryId(e.id);
            setSheet('check');
        },
        /** Start, and Edit sets. */
        openSession,
        chooseCheck: (picked: WorkoutCheckChoice) => {
            if (!entry) return;
            if (picked === 'partial') {
                openSession(entry);
                return;
            }
            setSheet(null);
            if (picked === 'clear') {
                if (saved) void sessions.remove(saved.id, 'check');
                return;
            }
            saveCheck(entry, picked, 'sheet');
        },
        sessionFinished: () => void hapticSuccess(),

        startPlan: () => setSheet('plan'),
        planPick: (picked: WorkoutPlanChoice) => {
            setSheet(null);
            void plan.add(today, 'workout', picked);
        },

        startActivity: () => setSheet('pick'),
        activityPick: (picked: ActivityChoice) => {
            setChoice(picked);
            setSheet('activity');
        },
        /** Closes the form once it is saved; a failed save keeps what was typed. */
        saveActivity: async (input: SessionInput) => {
            if ((await sessions.save(null, input, 'activity')) !== null) setSheet(null);
        },
        removeActivity: (id: string) => void sessions.remove(id, 'activity'),
    };
}

export type WorkoutFlow = ReturnType<typeof useWorkoutFlow>;
