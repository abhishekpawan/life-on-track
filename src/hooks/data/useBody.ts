import type { BodyWeight, Day } from '../../types/domain';

/**
 * STUB (M5 contract): body weight and water. Owner: the Body agent (docs/spec/m5-contract.md). Keep every export and
 * signature.
 */

/** The weights of `from`..`to`, oldest first. Key `keys.weights(uid, from, to)`. */
export function useWeights(_from: Day, _to: Day): { weights: BodyWeight[]; isLoading: boolean } {
    return { weights: [], isLoading: false };
}

/** The water of `from`..`to`. `glassesOn(day)` is 0 for a day with no row. Key `keys.water(uid, from, to)`. */
export function useWaterDays(_from: Day, _to: Day): { glassesOn: (day: Day) => number; isLoading: boolean } {
    return { glassesOn: () => 0, isLoading: false };
}

/** Saving goes through `useAction` (root `body`); each returns true when saved. */
export function useBodyActions(): {
    setWeight: (day: Day, kg: number) => Promise<boolean>;
    removeWeight: (day: Day) => Promise<boolean>;
    setGlasses: (day: Day, glasses: number) => Promise<boolean>;
} {
    return { setWeight: async () => false, removeWeight: async () => false, setGlasses: async () => false };
}
