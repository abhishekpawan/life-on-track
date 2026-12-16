import { formatCount, formatKcal } from '../../utils/format';
import { SLOT_LABEL, type FoodSlot, type UserSettings } from '../../types/domain';

/** The one-line summaries under each row of the Profile menu. Pure: they read the saved settings only. */

/** "Lunch, Dinner". */
export function mealSlotsSummary(enabledSlots: FoodSlot[]): string {
    return enabledSlots.map((slot) => SLOT_LABEL[slot]).join(', ');
}

export function remindersOn(settings: UserSettings): number {
    return [settings.remind_slots, settings.remind_plan_week, settings.remind_workout].filter(Boolean).length;
}

/** "2 on" or "Off". */
export function remindersSummary(settings: UserSettings): string {
    const count = remindersOn(settings);
    return count === 0 ? 'Off' : `${count} on`;
}

/** "Water 8 glasses · Steps 8,000 · Weight", or "Off" when none is switched on. */
export function bodySummary(settings: UserSettings): string {
    const parts: string[] = [];
    if (settings.track_water) parts.push(`Water ${settings.water_goal} glasses`);
    if (settings.track_steps) parts.push(`Steps ${formatCount(settings.step_goal)}`);
    if (settings.track_weight) parts.push('Weight');
    return parts.length === 0 ? 'Off' : parts.join(' · ');
}

/** "2,000 kcal a day" or "Not set". */
export function caloriesSummary(settings: UserSettings): string {
    return settings.kcal_target == null ? 'Not set' : `${formatKcal(settings.kcal_target)} a day`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "12 Mar 2027" from 'YYYY-MM-DD'. */
export function formatDate(day: string): string {
    const [y, m, d] = day.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}
