import { FOOD_SLOTS, type Day, type FoodSlot, type UserSettings } from '../types/domain';

/**
 * Days are the user's own local calendar dates as 'YYYY-MM-DD' (never UTC, never a time). Weeks start on Monday.
 * Pure functions: a Day is always built from local date parts, so a time zone or daylight-saving change cannot move it.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const two = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** The local date of a moment, 'YYYY-MM-DD'. */
export function toDay(d: Date): Day {
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Local midnight at the start of a day. */
export function parseDay(day: Day): Date {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
}

export function addDays(day: Day, n: number): Day {
    const d = parseDay(day);
    d.setDate(d.getDate() + n);
    return toDay(d);
}

/** The Monday of the week a day is in (a Monday is its own Monday; a Sunday belongs to the week before it). */
export function mondayOf(day: Day): Day {
    const sinceMonday = (parseDay(day).getDay() + 6) % 7;
    return addDays(day, -sinceMonday);
}

/** The seven days of the week starting at `monday`. */
export function weekDays(monday: Day): Day[] {
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** True for a day strictly before today (ISO dates compare as text). */
export function isPast(day: Day, today: Day): boolean {
    return day < today;
}

/** "Monday, 15 December". */
export function formatDayLong(day: Day): string {
    const d = parseDay(day);
    return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Mon 15". */
export function formatDayShort(day: Day): string {
    const d = parseDay(day);
    return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()}`;
}

/** "15 – 21 Dec" inside one month, "29 Dec – 4 Jan" across two. */
export function formatWeekRange(monday: Day): string {
    const from = parseDay(monday);
    const to = parseDay(addDays(monday, 6));
    const month = (d: Date) => MONTHS[d.getMonth()].slice(0, 3);
    if (from.getMonth() === to.getMonth()) return `${from.getDate()} – ${to.getDate()} ${month(to)}`;
    return `${from.getDate()} ${month(from)} – ${to.getDate()} ${month(to)}`;
}

const TIME_OF: Record<FoodSlot, 'breakfast_time' | 'lunch_time' | 'snacks_time' | 'dinner_time'> = {
    breakfast: 'breakfast_time',
    lunch: 'lunch_time',
    snacks: 'snacks_time',
    dinner: 'dinner_time',
};

/** Minutes after midnight of a 'HH:MM' or 'HH:MM:SS' time. */
function minutesOf(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

/**
 * The slot the user is probably in now: among the enabled slots, the one whose time is nearest before `now`; before the first
 * slot's time of the day, the first enabled slot (in breakfast to dinner order).
 */
export function currentSlot(settings: UserSettings, now: Date): FoodSlot {
    const enabled = FOOD_SLOTS.filter((s) => settings.slots_enabled.includes(s));
    if (enabled.length === 0) return FOOD_SLOTS[0];
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    let best: FoodSlot | null = null;
    let bestMinutes = -1;
    for (const slot of enabled) {
        const at = minutesOf(settings[TIME_OF[slot]]);
        if (at <= nowMinutes && at >= bestMinutes) {
            best = slot;
            bestMinutes = at;
        }
    }
    return best ?? enabled[0];
}
