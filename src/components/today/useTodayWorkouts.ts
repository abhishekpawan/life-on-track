import { useExercises, useWeekPlan, useWeekSessions, useWorkouts } from '../../hooks/data';
import type { Day, Exercise, PlanEntry, Workout, WorkoutSession } from '../../types/domain';
import { mondayOf } from '../../utils/date';

export type TodayWorkouts = {
    /** Today's workout-row entries (workouts and notes), in order. */
    entries: PlanEntry[];
    /** Every workout and exercise, removed ones included, so a removed one keeps its name. */
    workouts: Map<string, Workout>;
    exercises: Map<string, Exercise>;
    /** The check-off of a planned entry. */
    sessionOf: (planEntryId: string) => WorkoutSession | undefined;
    /** Done without a plan today, oldest first. */
    activities: WorkoutSession[];
    /** Entries with a session (done, partly or skipped). */
    checkedCount: number;
    loading: boolean;
};

/** Reads today's slice of the workout side: the workout row of the plan, the library and the week's sessions. */
export function useTodayWorkouts(today: Day): TodayWorkouts {
    const monday = mondayOf(today);
    const plan = useWeekPlan(monday);
    const workoutData = useWorkouts();
    const exerciseData = useExercises();
    const sessions = useWeekSessions(monday);

    const entries = plan.inSlot(today, 'workout');
    return {
        entries,
        workouts: workoutData.byId,
        exercises: exerciseData.byId,
        sessionOf: sessions.sessionOf,
        activities: sessions.activitiesOn(today),
        checkedCount: entries.filter((e) => sessions.sessionOf(e.id)).length,
        loading: workoutData.isLoading || exerciseData.isLoading || sessions.isLoading,
    };
}
