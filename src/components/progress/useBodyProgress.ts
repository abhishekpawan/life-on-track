import { useSettings, useStepDays, useWaterDays, useWeights } from '../../hooks/data';
import type { BodyWeight, Day } from '../../types/domain';
import { addDays } from '../../utils/date';
import { latestWeight, weightChange } from '../../utils/body';
import { CHART_WEEKS, stepsWeek, waterWeek, type StepsWeek, type WaterWeek } from './bodyMath';

/** Days the headline change looks back over ("in 4 weeks"). */
export const CHANGE_DAYS = 28;

/** The numbers behind the Body card: weights over the 12 weeks, and this and last week's water and steps. Reads only. */
export function useBodyProgress(today: Day, thisMonday: Day): {
    /** The first day of the chart's x axis. */
    from: Day;
    weights: BodyWeight[];
    latest: BodyWeight | undefined;
    change: number | null;
    showWater: boolean;
    thisWeek: WaterWeek;
    lastWeek: WaterWeek;
    goal: number;
    glassMl: number;
    showSteps: boolean;
    thisSteps: StepsWeek;
    lastSteps: StepsWeek;
} {
    const { settings } = useSettings();
    const from = addDays(thisMonday, -(CHART_WEEKS - 1) * 7);
    const lastMonday = addDays(thisMonday, -7);
    const { weights } = useWeights(from, today);
    const { glassesOn } = useWaterDays(lastMonday, addDays(thisMonday, 6));
    const { stepsOn } = useStepDays(lastMonday, addDays(thisMonday, 6));

    // History keeps no goal per day, so both weeks are judged by the goal set now.
    const goal = settings?.water_goal ?? 8;
    const glassMl = settings?.glass_ml ?? 250;
    const thisWeek = waterWeek(thisMonday, today, goal, glassesOn);
    const lastWeek = waterWeek(lastMonday, today, goal, glassesOn);
    const anyWater = thisWeek.glasses > 0 || lastWeek.glasses > 0;
    // The same for steps: the goal is today's step_goal, because history keeps no goal per day.
    const stepGoal = settings?.step_goal ?? 8000;
    const thisSteps = stepsWeek(thisMonday, today, stepGoal, stepsOn);
    const lastSteps = stepsWeek(lastMonday, today, stepGoal, stepsOn);
    const anySteps = thisSteps.steps > 0 || lastSteps.steps > 0;

    return {
        from,
        weights,
        latest: latestWeight(weights, today),
        change: weightChange(weights, today, CHANGE_DAYS),
        showWater: settings?.track_water === true || anyWater,
        thisWeek,
        lastWeek,
        goal,
        glassMl,
        showSteps: settings?.track_steps === true || anySteps,
        thisSteps,
        lastSteps,
    };
}
