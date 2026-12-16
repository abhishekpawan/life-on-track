import { useSettingsActions } from '../../hooks/data';
import { track } from '../../lib/analytics';

/**
 * Saves the daily calorie target typed, stepped or cleared on the Calories page (the helper saves its own, with its inputs).
 * `save(null)` clears it. Returns true when saved; `update` already needs a connection, shows the busy shield, logs and
 * reports a failure.
 */
export function useKcalTarget(): { save: (kcal: number | null) => Promise<boolean> } {
    const { update } = useSettingsActions();
    return {
        save: async (kcal) => {
            const saved = await update({ kcal_target: kcal });
            if (saved) track('kcal_target_set', { source: 'typed', cleared: kcal === null });
            return saved;
        },
    };
}
