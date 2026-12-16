import { formatChange, formatLitres } from '../../utils/body';
import { formatCount } from '../../utils/format';
import type { StepsWeek, WaterWeek } from './bodyMath';

/** "Log a few more days to see the trend." when fewer than two weights are logged. */
export const FEW_WEIGHTS_HINT = 'Log a few more days to see the trend.';

/** "-0.6 kg in 4 weeks" ("no change in 4 weeks"). */
export function changeText(kg: number, weeks: number): string {
    return `${formatChange(kg)} in ${weeks} weeks`;
}

/** "This week: goal met 4 of 6 days · 1.6 L a day"; "This week: no water logged" when no glass was counted. */
export function waterLine(label: string, w: WaterWeek, glassMl: number): string {
    if (w.glasses === 0) return `${label}: no water logged`;
    const days = `${w.days} ${w.days === 1 ? 'day' : 'days'}`;
    // The average is rounded to one glass first, so "a day" is a number of glasses the user can pour.
    return `${label}: goal met ${w.goalMet} of ${days} · ${formatLitres(Math.round(w.average), glassMl)} a day`;
}

/** "This week: goal met 3 of 4 days · 7,420 steps a day"; "This week: no steps logged" when no step was counted. */
export function stepsLine(label: string, w: StepsWeek): string {
    if (w.steps === 0) return `${label}: no steps logged`;
    const days = `${w.days} ${w.days === 1 ? 'day' : 'days'}`;
    return `${label}: goal met ${w.goalMet} of ${days} · ${formatCount(w.average)} steps a day`;
}
