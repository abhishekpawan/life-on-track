import { useState } from 'react';
import type { FoodSlot } from '../../types/domain';

/** What the food picker is for: swap what was eaten, plan the slot, or log something extra. */
export type PickMode = 'swap' | 'plan' | 'extra';
type Sheet = 'check' | 'slot' | 'pick' | null;

/**
 * Where Today's one open sheet is: the check sheet of a slot, the slot choice of "Add something I ate", or the food picker
 * (with the slot and the mode it is for). Only one is open at a time. `slot` and `mode` keep their last value after a close, so
 * a sheet that is sliding away still shows the right title.
 */
export function useTodayFlow() {
    const [sheet, setSheet] = useState<Sheet>(null);
    const [slot, setSlot] = useState<FoodSlot>('breakfast');
    const [mode, setMode] = useState<PickMode>('extra');

    return {
        sheet,
        slot,
        mode,
        setSlot,
        close: () => setSheet(null),
        openCheck: (s: FoodSlot) => {
            setSlot(s);
            setSheet('check');
        },
        startPick: (s: FoodSlot, m: PickMode) => {
            setSlot(s);
            setMode(m);
            setSheet('pick');
        },
        openSlotChoice: (initial: FoodSlot) => {
            setSlot(initial);
            setSheet('slot');
        },
        continueFromSlotChoice: () => {
            setMode('extra');
            setSheet('pick');
        },
    };
}
