import { workoutPlannedSets } from '../../utils/exercise';
import type { Workout, WorkoutSession } from '../../types/domain';

const sets = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}`;

/**
 * The one-line result of a checked workout: "Done · 45 min · 12 sets", "Partly · 45 min · 8 of 12 sets", "Skipped". Parts that
 * are not known (no duration, no sets, a note entry) are left out.
 */
export function sessionLine(session: WorkoutSession, workout: Workout | undefined): string {
    if (session.status === 'skipped') return 'Skipped';
    const done = session.sets.length;
    const planned = workout ? workoutPlannedSets(workout).length : 0;
    let setsPart = '';
    if (done > 0) setsPart = session.status === 'partial' && planned > done ? `${done} of ${sets(planned)}` : sets(done);
    return [session.status === 'done' ? 'Done' : 'Partly', session.duration_min != null ? `${session.duration_min} min` : '', setsPart]
        .filter(Boolean)
        .join(' · ');
}
