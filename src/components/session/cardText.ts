import type { Exercise, LastNumbers, Measure, WorkoutItem } from '../../types/domain';
import { formatDayShort } from '../../utils/date';
import { formatDuration, setsSummary, targetText } from '../../utils/exercise';

/** The lines under an exercise's name on its card. */

/** "Target 3 × 10 × 40 kg · rest 90 s"; "No target" when the workout sets none (or no longer lists the exercise). */
export function targetLine(item: WorkoutItem | undefined, measure: Measure): string {
    const target = item ? targetText(item, measure) : '';
    const parts = [target ? `Target ${target}` : 'No target'];
    if (item?.rest_seconds != null && item.rest_seconds > 0) parts.push(`rest ${formatDuration(item.rest_seconds)}`);
    return parts.join(' · ');
}

/** "Last time (Mon 8): 3 × 10 × 40 kg", or "First time". */
export function lastLine(last: LastNumbers | undefined, measure: Measure): string {
    if (!last || last.sets.length === 0) return 'First time';
    return `Last time (${formatDayShort(last.day)}): ${setsSummary(last.sets, measure)}`;
}

/** What a card shows for an exercise id the library no longer has at all (it should not happen): a plain name, reps. */
export function exerciseFacts(exercise: Exercise | undefined): { name: string; removed: boolean; measure: Measure } {
    return { name: exercise?.name ?? 'Exercise', removed: exercise?.deleted_at != null, measure: exercise?.measure ?? 'reps' };
}
