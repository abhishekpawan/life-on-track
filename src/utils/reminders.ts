import { addDays, mondayOf, weekDays } from './date';
import {
    FOOD_SLOTS,
    SLOT_LABEL,
    type Day,
    type FoodSlot,
    type PlanEntry,
    type PlannedReminder,
    type SlotCheck,
    type UserSettings,
    type Workout,
    type WorkoutSession,
} from '../types/domain';

/**
 * Which local notifications the app wants on the phone (docs/spec/m3-contract.md, section 3). Pure: it only reads what it is
 * given, so the reminders are re-planned from the data each time it changes and a tick cancels its reminder.
 */

export type ReminderInput = {
    settings: UserSettings;
    today: Day;
    /** This week's and next week's plan entries (every slot, the workout row included). */
    plan: PlanEntry[];
    /** This week's slot checks. */
    checks: SlotCheck[];
    /** This week's workout sessions. */
    sessions: WorkoutSession[];
    /** Every workout, removed ones included. */
    workouts: Map<string, Workout>;
};

/** How many days ahead (today included) reminders are set. */
export const REMINDER_DAYS = 7;
/** A meal check-in comes this long after the slot's time. */
const SLOT_DELAY_MIN = 90;
/** A reminder closer than this to now is dropped (it would fire before it could be scheduled). */
const MIN_LEAD_MS = 60_000;
/** The "plan next week" reminder: Sunday at this hour. */
const PLAN_WEEK_HOUR = 19;

const TIME_KEY = {
    breakfast: 'breakfast_time',
    lunch: 'lunch_time',
    snacks: 'snacks_time',
    dinner: 'dinner_time',
} as const satisfies Record<FoodSlot, keyof UserSettings>;

/** Minutes after midnight of a 'HH:MM' or 'HH:MM:SS' time. */
function minutesOf(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

/** A local moment on `day`, `minutes` after its midnight; more than a day rolls into the next day (built from date parts, so a time zone change cannot move it). */
function at(day: Day, minutes: number): Date {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d, 0, minutes, 0, 0);
}

/** "Push day", "Push day and Run", "Push day, Run +1". */
function namesText(names: string[]): string {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

function slotReminders(input: ReminderInput, days: Day[], enabled: FoodSlot[]): PlannedReminder[] {
    const checked = new Set(input.checks.map((c) => `${c.day}:${c.slot}`));
    const out: PlannedReminder[] = [];
    for (const day of days) {
        for (const slot of enabled) {
            if (checked.has(`${day}:${slot}`)) continue;
            out.push({
                id: `slot:${day}:${slot}`,
                type: 'slots',
                day,
                at: at(day, minutesOf(input.settings[TIME_KEY[slot]]) + SLOT_DELAY_MIN),
                title: `How did ${SLOT_LABEL[slot].toLowerCase()} go?`,
                body: 'Tap to tick it off.',
            });
        }
    }
    return out;
}

function workoutReminders(input: ReminderInput, days: Day[]): PlannedReminder[] {
    const sessionIds = new Set(input.sessions.map((s) => s.plan_entry_id).filter((id): id is string => id != null));
    const minutes = minutesOf(input.settings.workout_reminder_time);
    const out: PlannedReminder[] = [];
    for (const day of days) {
        const row = input.plan.filter((e) => e.day === day && e.slot === 'workout').sort((a, b) => a.position - b.position);
        if (row.length === 0) continue;
        if (day === input.today && row.every((e) => sessionIds.has(e.id))) continue;
        const names: string[] = [];
        for (const entry of row) {
            if (entry.kind === 'workout') {
                const workout = entry.workout_id ? input.workouts.get(entry.workout_id) : undefined;
                if (workout && workout.deleted_at == null && workout.name.trim()) names.push(workout.name.trim());
            } else if (entry.kind === 'note' && entry.note?.trim()) {
                names.push(entry.note.trim());
            }
        }
        if (names.length === 0) continue;
        out.push({
            id: `workout:${day}`,
            type: 'workout',
            day,
            at: at(day, minutes),
            title: `Today: ${namesText(names)}`,
            body: "Tap to start when you're ready.",
        });
    }
    return out;
}

function planWeekReminder(input: ReminderInput, enabled: FoodSlot[]): PlannedReminder[] {
    const thisMonday = mondayOf(input.today);
    const sunday = addDays(thisMonday, 6);
    const nextDays = new Set(weekDays(addDays(thisMonday, 7)));
    const planned = new Set(input.plan.filter((e) => nextDays.has(e.day) && (enabled as string[]).includes(e.slot)).map((e) => `${e.day}:${e.slot}`)).size;
    const total = enabled.length * 7;
    if (planned * 2 >= total) return [];
    return [{
        id: `plan_week:${sunday}`,
        type: 'plan_week',
        day: sunday,
        at: at(sunday, PLAN_WEEK_HOUR * 60),
        title: 'Plan next week',
        body: `${planned} of ${total} meals planned so far.`,
    }];
}

/** The reminders to schedule for the next 7 days, soonest first; only those at least a minute after `now`. */
export function planReminders(input: ReminderInput, now: Date): PlannedReminder[] {
    const { settings } = input;
    const days = Array.from({ length: REMINDER_DAYS }, (_, i) => addDays(input.today, i));
    const enabled = FOOD_SLOTS.filter((slot) => settings.slots_enabled.includes(slot));
    const all = [
        ...(settings.remind_slots ? slotReminders(input, days, enabled) : []),
        ...(settings.remind_workout ? workoutReminders(input, days) : []),
        ...(settings.remind_plan_week ? planWeekReminder(input, enabled) : []),
    ];
    const earliest = now.getTime() + MIN_LEAD_MS;
    return all
        .filter((r) => r.at.getTime() >= earliest)
        .sort((a, b) => a.at.getTime() - b.at.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Equal lists give equal strings: ids, times and texts (a renamed workout or a new "x of y planned" count is a change too). */
export function reminderSignature(list: PlannedReminder[]): string {
    return list.map((r) => `${r.id}@${r.at.getTime()}|${r.title}|${r.body}`).join('\n');
}
