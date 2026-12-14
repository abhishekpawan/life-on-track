import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { getSettings, updateSettings } from '../../services/settings';
import { FOOD_SLOTS, type FoodSlot, type SettingsPatch, type UserSettings } from '../../types/domain';
import { keys, STALE_MS } from './keys';
import { useAction } from './useAction';

const NO_SLOTS: FoodSlot[] = [];

/** The user's settings (created with the defaults on first read) and the enabled slots in day order (empty until loaded). */
export function useSettings(): { settings: UserSettings | undefined; enabledSlots: FoodSlot[]; isLoading: boolean } {
    const { user } = useAuth();
    const uid = user?.id;
    const query = useQuery({ queryKey: keys.settings(uid), queryFn: getSettings, enabled: !!uid, staleTime: STALE_MS });
    const settings = query.data;
    const enabledSlots = settings ? FOOD_SLOTS.filter((slot) => settings.slots_enabled.includes(slot)) : NO_SLOTS;
    return { settings, enabledSlots, isLoading: !!uid && query.isPending };
}

export function useSettingsActions(): { update: (patch: SettingsPatch) => Promise<boolean> } {
    const act = useAction();
    return {
        update: async (patch) => {
            const which = patch.slots_enabled ? 'slots' : 'slot_time';
            const result = await act({
                what: 'Saving your meal slots',
                roots: ['settings'],
                run: () => updateSettings(patch),
                failMessage: "Couldn't save your meal slots. Try again.",
                onError: (error) => log.error('settings.save.failed', 'Saving the meal slots failed', { which, error }),
                onSuccess: () => {
                    if (patch.slots_enabled) track('slots_changed', { enabled: patch.slots_enabled.length });
                },
            });
            return result !== null;
        },
    };
}
