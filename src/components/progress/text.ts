import type { WeekSummary } from '../../types/domain';
import { formatWeekRange } from '../../utils/date';
import { formatKcal, formatProtein } from '../../utils/format';
import { formatCount } from '../../utils/format';

/** "Workouts 3 of 4", or "No workouts planned". */
export function workoutsText(w: WeekSummary): string {
    return w.workoutsPlanned === 0 ? 'No workouts planned' : `Workouts ${w.workoutsDone} of ${w.workoutsPlanned}`;
}

/** "5-day streak", "No streak yet", "63+ days" (the run reaches the start of what was read). */
export function streakText(streak: { days: number; sinceStart: boolean }): string {
    if (streak.days === 0) return 'No streak yet';
    return streak.sinceStart ? `${streak.days}+ days` : `${streak.days}-day streak`;
}

/**
 * "About 1,850 kcal · target 2,000 · 92 g protein a day" ("kcal+" when some food had no value; the target part only when one
 * is set); null when there is no average.
 */
export function averageLine(w: WeekSummary, kcalTarget: number | null = null): string | null {
    const parts: string[] = [];
    if (w.kcalAvg != null && w.kcalAvg > 0) {
        parts.push(`${formatKcal(w.kcalAvg)}${w.nutritionPartial ? '+' : ''}`);
        if (kcalTarget != null) parts.push(`target ${formatCount(kcalTarget)}`);
    }
    if (w.proteinAvg != null && w.proteinAvg > 0) parts.push(formatProtein(w.proteinAvg));
    return parts.length === 0 ? null : `About ${parts.join(' · ')} a day`;
}

/** "8 – 14 Dec · 85% followed · 70% on plan · workouts 3 of 4 · 1,850 kcal · 92 g a day": the line for a chosen week. */
export function weekDetail(w: WeekSummary): string {
    const parts = [formatWeekRange(w.monday)];
    if (w.followedPct != null && w.onPlanPct != null) parts.push(`${w.followedPct}% followed`, `${w.onPlanPct}% on plan`);
    else parts.push('no meals counted');
    if (w.workoutsPlanned > 0) parts.push(`workouts ${w.workoutsDone} of ${w.workoutsPlanned}`);
    if (w.kcalAvg != null && w.kcalAvg > 0) parts.push(`${formatKcal(w.kcalAvg)}${w.nutritionPartial ? '+' : ''}`);
    if (w.proteinAvg != null && w.proteinAvg > 0) parts.push(`${w.proteinAvg} g a day`);
    return parts.join(' · ');
}
