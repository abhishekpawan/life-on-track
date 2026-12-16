import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import { getSettings, updateSettings } from '../../services/settings';
import { FOOD_SLOTS, type FoodSlot, type ReminderType, type SettingsPatch, type UserSettings } from '../../types/domain';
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

/** What a patch changes: the failure log's `which`. */
function patchKind(patch: SettingsPatch): 'slots' | 'slot_time' | 'reminder' | 'reminder_time' | 'body' {
    if (patch.slots_enabled) return 'slots';
    if (patch.track_weight !== undefined || patch.track_water !== undefined || patch.water_goal !== undefined || patch.glass_ml !== undefined) {
        return 'body';
    }
    if (patch.remind_slots !== undefined || patch.remind_plan_week !== undefined || patch.remind_workout !== undefined) return 'reminder';
    if (patch.workout_reminder_time !== undefined) return 'reminder_time';
    return 'slot_time';
}

/** The reminder switch a patch turns on or off, if any (one switch per patch). */
function reminderSwitch(patch: SettingsPatch): { type: ReminderType; on: boolean } | null {
    if (patch.remind_slots !== undefined) return { type: 'slots', on: patch.remind_slots };
    if (patch.remind_plan_week !== undefined) return { type: 'plan_week', on: patch.remind_plan_week };
    if (patch.remind_workout !== undefined) return { type: 'workout', on: patch.remind_workout };
    return null;
}

/** Saves Profile's settings: the meal slots and their times (M1), the reminders (M3), and weight and water (M5). One kind of change per patch. */
export function useSettingsActions(): { update: (patch: SettingsPatch) => Promise<boolean> } {
    const act = useAction();
    return {
        update: async (patch) => {
            const which = patchKind(patch);
            const reminders = which === 'reminder' || which === 'reminder_time';
            const what = which === 'body' ? 'your settings' : reminders ? 'your reminders' : 'your meal slots';
            const result = await act({
                what: `Saving ${what}`,
                roots: ['settings'],
                run: () => updateSettings(patch),
                failMessage: `Couldn't save ${what}. Try again.`,
                onError: (error) => log.error('settings.save.failed', 'Saving the settings failed', { which, error }),
                onSuccess: () => {
                    if (patch.slots_enabled) track('slots_changed', { enabled: patch.slots_enabled.length });
                    const change = reminderSwitch(patch);
                    if (change) track('reminder_changed', change);
                },
            });
            return result !== null;
        },
    };
}
