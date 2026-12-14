import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { addExtra, removeExtra, setSlotCheck } from '../../services/checks';
import type { CheckStatus, Day, FoodChoice, FoodSlot } from '../../types/domain';
import { isPast, toDay } from '../../utils/date';
import { useAction } from './useAction';

export function useCheckActions(): {
    set: (day: Day, slot: FoodSlot, status: CheckStatus | null, swap?: FoodChoice[]) => Promise<boolean>;
    addExtra: (day: Day, slot: FoodSlot, choice: FoodChoice) => Promise<boolean>;
    removeExtra: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        // `status` null clears the check (and any swap entries). `swap` is what was eaten instead, 1 to 10 picks, for 'swapped'.
        set: async (day, slot, status, swap = []) => {
            const result = await act({
                what: 'Saving your meal check',
                roots: ['checks'],
                run: async () => {
                    await setSlotCheck(day, slot, status, swap);
                    return true;
                },
                failMessage: "Couldn't save that. Try again.",
                onError: (error) =>
                    log.error('check.save.failed', 'Saving a slot check failed', { op: status ? 'set' : 'clear', slot, error }),
                onSuccess: () =>
                    track('slot_checked', { slot, status: status ?? 'cleared', when: isPast(day, toDay(new Date())) ? 'past' : 'today' }),
            });
            return result !== null;
        },
        addExtra: async (day, slot, choice) => {
            const result = await act({
                what: 'Logging what you ate',
                roots: ['checks'],
                run: () => addExtra(day, slot, choice),
                failMessage: "Couldn't save that. Try again.",
                onError: (error) => log.error('check.save.failed', 'Adding an extra failed', { op: 'extra_add', slot, error }),
                onSuccess: () => track('extra_added', { kind: choice.kind, slot }),
            });
            return result !== null;
        },
        removeExtra: async (id) => {
            const result = await act({
                what: 'Removing an entry',
                roots: ['checks'],
                run: async () => {
                    await removeExtra(id);
                    return true;
                },
                failMessage: "Couldn't remove it. Try again.",
                onError: (error) => log.error('check.save.failed', 'Removing an extra failed', { op: 'extra_remove', error }),
            });
            return result !== null;
        },
    };
}
