import type { Exercise, Workout, WorkoutSession } from '../../types/domain';
import { targetText, setText, workoutPlannedSets } from '../../utils/exercise';

/** Exercises a workout card lists before "and N more". */
export const CARD_EXERCISES_MAX = 4;

const setsOf = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}`;

/** The exercises of a workout, one muted line each ("Push-up · 3 × 12", just the name when no target is set), and how many were left out. */
export function exerciseLines(workout: Workout, exercises: Map<string, Exercise>): { lines: string[]; more: number } {
    const lines = workout.items.slice(0, CARD_EXERCISES_MAX).map((item) => {
        const exercise = exercises.get(item.exercise_id);
        const target = exercise ? targetText(item, exercise.measure) : '';
        const name = exercise?.name ?? 'Exercise';
        return target ? `${name} · ${target}` : name;
    });
    return { lines, more: Math.max(0, workout.items.length - CARD_EXERCISES_MAX) };
}

/** What a saved session says on its card: "Done · 45 min · 12 sets", "Partly · 8 of 12 sets", "Skipped". */
export function sessionLine(session: WorkoutSession, workout: Workout | undefined): string {
    if (session.status === 'skipped') return 'Skipped';
    const duration = session.duration_min != null ? `${session.duration_min} min` : null;
    const count = session.sets.length;
    if (session.status === 'done') return ['Done', duration, count > 0 ? setsOf(count) : null].filter(Boolean).join(' · ');
    const planned = workout ? workoutPlannedSets(workout).length : 0;
    const sets = count === 0 ? null : planned > count ? `${count} of ${planned} sets` : setsOf(count);
    return ['Partly', sets, duration].filter(Boolean).join(' · ');
}

/** One activity row: "Running · 30 min", "Push day · 45 min"; a single exercise also shows what was done ("Push-up · 20 · 5 min"). */
export function activityLine(session: WorkoutSession, workouts: Map<string, Workout>, exercises: Map<string, Exercise>): string {
    const duration = session.duration_min != null ? `${session.duration_min} min` : null;
    if (session.workout_id) return [workouts.get(session.workout_id)?.name ?? 'Workout', duration].filter(Boolean).join(' · ');
    const first = session.sets[0];
    const exercise = first ? exercises.get(first.exercise_id) : undefined;
    // A timed exercise's one set is the duration itself, so it is not said twice.
    const done = first && exercise && exercise.measure !== 'time' ? setText(first, exercise.measure) : null;
    return [exercise?.name ?? 'Activity', done && done !== 'Done' ? done : null, duration].filter(Boolean).join(' · ');
}
