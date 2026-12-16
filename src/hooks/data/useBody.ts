import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { deleteWeight, listWater, listWeights, upsertWater, upsertWeight } from '../../services/body';
import type { BodyWeight, Day, UserSettings, WaterDay } from '../../types/domain';
import { clampGlasses } from '../../utils/body';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_WEIGHTS: BodyWeight[] = [];
const NO_WATER: WaterDay[] = [];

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

/** Saving goes through `useAction` (root `body`); each returns true when saved. kg is rounded to one decimal, glasses to 0..40. */
export function useBodyActions(): {
    setWeight: (day: Day, kg: number) => Promise<boolean>;
    removeWeight: (day: Day) => Promise<boolean>;
    setGlasses: (day: Day, glasses: number) => Promise<boolean>;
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
    };
}
