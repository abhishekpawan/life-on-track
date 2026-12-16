import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { deleteWeight, listSteps, listWater, listWeights, upsertSteps, upsertWater, upsertWeight } from '../../services/body';
import type { BodyWeight, Day, StepDay, UserSettings, WaterDay } from '../../types/domain';
import { clampGlasses } from '../../utils/body';
import { STEPS_DAY } from '../../constants/limits';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_WEIGHTS: BodyWeight[] = [];
const NO_WATER: WaterDay[] = [];
const NO_STEPS: StepDay[] = [];

/** The weights of `from`..`to` (at most 400 days), oldest first. Key `keys.weights(uid, from, to)`. */
export function useWeights(from: Day, to: Day): { weights: BodyWeight[]; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.weights(uid, from, to), queryFn: () => listWeights(from, to), enabled: !!uid, staleTime: STALE_MS });
    return { weights: query.data ?? NO_WEIGHTS, isLoading: !!uid && query.isPending };
}

/** The water of `from`..`to`. `glassesOn(day)` is 0 for a day with no row. Key `keys.water(uid, from, to)`. */
export function useWaterDays(from: Day, to: Day): { glassesOn: (day: Day) => number; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.water(uid, from, to), queryFn: () => listWater(from, to), enabled: !!uid, staleTime: STALE_MS });
    const days = query.data ?? NO_WATER;
    return {
        glassesOn: (day) => days.find((d) => d.day === day)?.glasses ?? 0,
        isLoading: !!uid && query.isPending,
    };
}

/** The steps of `from`..`to`. `stepsOn(day)` is 0 for a day with no row. Key `keys.steps(uid, from, to)`. */
export function useStepDays(from: Day, to: Day): { stepsOn: (day: Day) => number; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.steps(uid, from, to), queryFn: () => listSteps(from, to), enabled: !!uid, staleTime: STALE_MS });
    const days = query.data ?? NO_STEPS;
    return {
        stepsOn: (day) => days.find((d) => d.day === day)?.steps ?? 0,
        isLoading: !!uid && query.isPending,
    };
}

/** Saving goes through `useAction` (root `body`); each returns true when saved. kg is rounded to one decimal, glasses to 0..40. */
export function useBodyActions(): {
    setWeight: (day: Day, kg: number) => Promise<boolean>;
    removeWeight: (day: Day) => Promise<boolean>;
    setGlasses: (day: Day, glasses: number) => Promise<boolean>;
    /** The day's total steps, rounded and kept to 0..100,000. `how`: typed as a total, or added with a quick-add button. */
    setSteps: (day: Day, steps: number, how: 'typed' | 'added') => Promise<boolean>;
} {
    const act = useAction();
    const client = useQueryClient();
    const { user } = useAuth();
    const uid = user?.id;

    return {
        setWeight: async (day, kg) => {
            const rounded = Math.round(kg * 10) / 10;
            // An edit when any cached range already has a weight for that day.
            const edit = client.getQueriesData<BodyWeight[]>({ queryKey: ['body', uid, 'weights'] }).some(([, rows]) => rows?.some((w) => w.day === day));
            const result = await act({
                what: 'Saving your weight',
                roots: ['body'],
                run: async () => {
                    await upsertWeight(day, rounded);
                    return true;
                },
                failMessage: "Couldn't save your weight. Try again.",
                onError: (error) => log.error('body.save.failed', 'Saving a body weight failed', { op: 'weight', error }),
                onSuccess: () => track('weight_logged', { op: edit ? 'edit' : 'add' }),
            });
            return result !== null;
        },
        removeWeight: async (day) => {
            const result = await act({
                what: 'Removing your weight',
                roots: ['body'],
                run: async () => {
                    await deleteWeight(day);
                    return true;
                },
                failMessage: "Couldn't remove your weight. Try again.",
                onError: (error) => log.error('body.save.failed', 'Removing a body weight failed', { op: 'weight_remove', error }),
                onSuccess: () => track('weight_logged', { op: 'remove' }),
            });
            return result !== null;
        },
        setGlasses: async (day, glasses) => {
            const count = clampGlasses(glasses);
            const result = await act({
                what: 'Saving your water',
                roots: ['body'],
                run: async () => {
                    await upsertWater(day, count);
                    return true;
                },
                failMessage: "Couldn't save your water. Try again.",
                onError: (error) => log.error('body.save.failed', 'Saving the water count failed', { op: 'water', error }),
                onSuccess: () => {
                    const goal = client.getQueryData<UserSettings>(keys.settings(uid))?.water_goal;
                    track('water_logged', { glasses: count, goal_met: goal != null && count >= goal });
                },
            });
            return result !== null;
        },
        setSteps: async (day, steps, how) => {
            const count = Math.min(STEPS_DAY.max, Math.max(STEPS_DAY.min, Math.round(steps)));
            const result = await act({
                what: 'Saving your steps',
                roots: ['body'],
                run: async () => {
                    await upsertSteps(day, count);
                    return true;
                },
                failMessage: "Couldn't save your steps. Try again.",
                onError: (error) => log.error('body.save.failed', 'Saving the step count failed', { op: 'steps', error }),
                onSuccess: () => {
                    const goal = client.getQueryData<UserSettings>(keys.settings(uid))?.step_goal;
                    track('steps_logged', { goal_met: goal != null && count >= goal, how });
                },
            });
            return result !== null;
        },
    };
}
