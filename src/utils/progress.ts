import {
    FOOD_SLOTS,
    type Day,
    type DayResult,
    type DaySummary,
    type EatenEntry,
    type FoodItem,
    type Meal,
    type Month,
    type Nutrition,
    type PlanEntry,
    type RangeData,
    type SessionSummary,
    type SlotCheck,
    type WeekSummary,
} from '../types/domain';
import { addDays, formatDayShort, mondayOf, parseDay } from './date';
import { entryNutrition, eatenInSlot, sumNutrition } from './nutrition';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** The entries (or rows) of a list grouped by a key, in their original order. */
function groupBy<T>(list: T[], key: (item: T) => string): Map<string, T[]> {
    const map = new Map<string, T[]>();
    for (const item of list) {
        const k = key(item);
        const bucket = map.get(k);
        if (bucket) bucket.push(item);
        else map.set(k, [item]);
    }
    return map;
}

const NONE: never[] = [];

/** How a day went, from its counts (see `DayResult`). */
function resultOf(day: Day, today: Day, planned: number, followed: number): DayResult {
    if (day > today) return 'future';
    if (planned === 0) return 'empty';
    if (followed === planned) return 'on_track';
    if (day === today) return 'open';
    return followed > 0 ? 'partly' : 'missed';
}

/**
 * One summary per day of `from`..`to`, in order. A food slot is planned when it has at least one plan entry; its check counts
 * in asPlanned, swapped or skipped (a check on an unplanned slot counts nothing). Each workout-row plan entry counts as a
 * planned workout; its session (done or partial: done; skipped: skipped). Activities are sessions with no plan entry that
 * were not skipped. Nutrition is what was eaten in every food slot (`eatenInSlot`).
 */
export function summariseDays(
    data: RangeData,
    from: Day,
    to: Day,
    today: Day,
    foods: Map<string, FoodItem>,
    meals: Map<string, Meal>
): DaySummary[] {
    const entriesByDay = groupBy<PlanEntry>(data.entries, (e) => e.day);
    const checkByKey = new Map<string, SlotCheck>(data.checks.map((c) => [`${c.day}|${c.slot}`, c]));
    const eatenByKey = groupBy<EatenEntry>(data.eaten, (e) => `${e.day}|${e.slot}`);
    const sessionByEntry = new Map<string, SessionSummary>();
    for (const s of data.sessions) if (s.plan_entry_id) sessionByEntry.set(s.plan_entry_id, s);
    const activitiesByDay = new Map<string, number>();
    for (const s of data.sessions) {
        if (s.plan_entry_id == null && s.status !== 'skipped') activitiesByDay.set(s.day, (activitiesByDay.get(s.day) ?? 0) + 1);
    }

    const out: DaySummary[] = [];
    for (let day = from; day <= to; day = addDays(day, 1)) {
        const dayEntries = entriesByDay.get(day) ?? NONE;
        let slotsPlanned = 0;
        let asPlanned = 0;
        let swapped = 0;
        let skipped = 0;
        const eatenNutrition: Nutrition[] = [];
        for (const slot of FOOD_SLOTS) {
            const planned = dayEntries.filter((e) => e.slot === slot);
            const check = checkByKey.get(`${day}|${slot}`);
            const eaten = eatenByKey.get(`${day}|${slot}`) ?? NONE;
            if (planned.length > 0) {
                slotsPlanned++;
                if (check?.status === 'as_planned') asPlanned++;
                else if (check?.status === 'swapped') swapped++;
                else if (check?.status === 'skipped') skipped++;
            }
            for (const entry of eatenInSlot(planned, check, eaten)) eatenNutrition.push(entryNutrition(entry, foods, meals));
        }

        const workoutEntries = dayEntries.filter((e) => e.slot === 'workout');
        let workoutsDone = 0;
        let workoutsSkipped = 0;
        for (const entry of workoutEntries) {
            const status = sessionByEntry.get(entry.id)?.status;
            if (status === 'done' || status === 'partial') workoutsDone++;
            else if (status === 'skipped') workoutsSkipped++;
        }
        const workoutsPlanned = workoutEntries.length;

        out.push({
            day,
            slotsPlanned,
            asPlanned,
            swapped,
            skipped,
            workoutsPlanned,
            workoutsDone,
            workoutsSkipped,
            activities: activitiesByDay.get(day) ?? 0,
            nutrition: sumNutrition(eatenNutrition),
            result: resultOf(day, today, slotsPlanned + workoutsPlanned, asPlanned + swapped + workoutsDone),
        });
    }
    return out;
}

const pct = (part: number, whole: number): number | null => (whole === 0 ? null : Math.round((part / whole) * 100));

/**
 * The week starting at `monday` from the days of it that are in `days`. Days before today count in full; today counts a food
 * slot once it is checked (any status) and a workout once it has a session (any status), so an unchecked item never lowers the
 * week; future days count nothing. The kcal and protein averages are over the days before today that have any value.
 */
export function summariseWeek(days: DaySummary[], monday: Day, today: Day): WeekSummary {
    const end = addDays(monday, 6);
    const week = days.filter((d) => d.day >= monday && d.day <= end);
    let slotsPlanned = 0;
    let asPlanned = 0;
    let swapped = 0;
    let workoutsPlanned = 0;
    let workoutsDone = 0;
    let daysOnTrack = 0;
    let kcal = 0;
    let protein = 0;
    let nutritionDays = 0;
    let nutritionPartial = false;
    for (const d of week) {
        if (d.result === 'on_track') daysOnTrack++;
        if (d.day > today) continue;
        if (d.day < today) {
            slotsPlanned += d.slotsPlanned;
            workoutsPlanned += d.workoutsPlanned;
            if (d.nutrition.any) {
                kcal += d.nutrition.kcal;
                protein += d.nutrition.protein_g;
                nutritionDays++;
                if (d.nutrition.partial) nutritionPartial = true;
            }
        } else {
            slotsPlanned += d.asPlanned + d.swapped + d.skipped;
            workoutsPlanned += d.workoutsDone + d.workoutsSkipped;
        }
        asPlanned += d.asPlanned;
        swapped += d.swapped;
        workoutsDone += d.workoutsDone;
    }
    return {
        monday,
        slotsPlanned,
        asPlanned,
        swapped,
        workoutsPlanned,
        workoutsDone,
        followedPct: pct(asPlanned + swapped, slotsPlanned),
        onPlanPct: pct(asPlanned, slotsPlanned),
        daysOnTrack,
        kcalAvg: nutritionDays > 0 ? Math.round(kcal / nutritionDays) : null,
        proteinAvg: nutritionDays > 0 ? Math.round(protein / nutritionDays) : null,
        nutritionDays,
        nutritionPartial,
    };
}

/** The `count` weeks ending with the week of `thisMonday`, oldest first. */
export function recentWeeks(days: DaySummary[], thisMonday: Day, today: Day, count: number): WeekSummary[] {
    return Array.from({ length: count }, (_, i) => summariseWeek(days, addDays(thisMonday, (i - count + 1) * 7), today));
}

/**
 * Consecutive `on_track` days ending yesterday, plus today when today is `on_track` (an unfinished today does not break the
 * run); any other result, an `empty` day too, ends it. `sinceStart`: the run reaches the first day of `days`.
 */
export function streak(days: DaySummary[], today: Day): { days: number; sinceStart: boolean } {
    let count = 0;
    let reachedStart = true;
    for (let i = days.length - 1; i >= 0; i--) {
        const d = days[i];
        if (d.day > today) continue;
        if (d.result === 'on_track') {
            count++;
            continue;
        }
        if (d.day === today) continue;
        reachedStart = false;
        break;
    }
    return { days: count, sinceStart: count > 0 && reachedStart };
}

/** The month a day is in, 'YYYY-MM'. */
export function monthOf(day: Day): Month {
    return day.slice(0, 7);
}

/** `n` months after (before, when negative) a month. */
export function addMonths(month: Month, n: number): Month {
    const [y, m] = month.split('-').map(Number);
    const index = y * 12 + (m - 1) + n;
    return `${Math.floor(index / 12)}-${two((index % 12) + 1)}`;
}

/** Every day shown for a month: from the Monday of the week of the 1st to the Sunday of the week of the last day (28 to 42 days). */
export function monthGrid(month: Month): Day[] {
    const first = `${month}-01`;
    const last = addDays(`${addMonths(month, 1)}-01`, -1);
    const start = mondayOf(first);
    const end = addDays(mondayOf(last), 6);
    const grid: Day[] = [];
    for (let day = start; day <= end; day = addDays(day, 1)) grid.push(day);
    return grid;
}

/** "December 2026". */
export function formatMonth(month: Month): string {
    const [y, m] = month.split('-').map(Number);
    return `${MONTHS[m - 1]} ${y}`;
}

/** "Dec": the short name of the month a day is in. */
export function shortMonthOf(day: Day): string {
    return MONTHS[parseDay(day).getMonth()].slice(0, 3);
}

/** "8 Dec": a week's Monday. */
export function formatWeekStart(monday: Day): string {
    return `${parseDay(monday).getDate()} ${shortMonthOf(monday)}`;
}

/** "Mon 8 Dec". */
export function formatDayWithMonth(day: Day): string {
    return `${formatDayShort(day)} ${shortMonthOf(day)}`;
}

/** True when the days hold nothing planned and no activity (the whole range is blank). */
export function isBlank(days: DaySummary[]): boolean {
    return days.every((d) => d.slotsPlanned === 0 && d.workoutsPlanned === 0 && d.activities === 0);
}

/** The line under the calendar for a tapped day: "Mon 8 Dec · 3 of 4 followed · 1 activity". */
export function dayLine(d: DaySummary): string {
    const planned = d.slotsPlanned + d.workoutsPlanned;
    const head = formatDayWithMonth(d.day);
    const activity = d.activities > 0 ? ` · ${d.activities} ${d.activities === 1 ? 'activity' : 'activities'}` : '';
    if (planned === 0) return `${head} · Nothing planned${activity}`;
    return `${head} · ${d.asPlanned + d.swapped + d.workoutsDone} of ${planned} followed${activity}`;
}
