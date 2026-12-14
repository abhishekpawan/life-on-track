import { log } from '../../lib/log';
import { track } from '../../lib/analytics';
import {
    addPlanEntry, applyTemplate, clearDays, copyDay, copyWeek, countTemplateEntries, deleteTemplate, removePlanEntry,
    saveWeekAsTemplate, updatePlanServings,
} from '../../services/plan';
import type { CopyMode, Day, PlanChoice, PlanSlot } from '../../types/domain';
import { parseDay } from '../../utils/date';
import { useAction } from './useAction';

/** Days from `from` to `to`, both included. */
function daysBetween(from: Day, to: Day): number {
    return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000) + 1;
}

export function usePlanActions(): {
    add: (day: Day, slot: PlanSlot, choice: PlanChoice) => Promise<boolean>;
    setServings: (id: string, servings: number) => Promise<boolean>;
    remove: (id: string) => Promise<boolean>;
    copyDay: (from: Day, to: Day[], mode: CopyMode) => Promise<number | null>;
    copyWeek: (fromMonday: Day, toMonday: Day, mode: CopyMode) => Promise<number | null>;
    clearDays: (from: Day, to: Day) => Promise<number | null>;
    saveTemplate: (monday: Day, name: string) => Promise<boolean>;
    applyTemplate: (id: string, monday: Day, mode: CopyMode) => Promise<number | null>;
    deleteTemplate: (id: string) => Promise<boolean>;
} {
    const act = useAction();
    return {
        add: async (day, slot, choice) => {
            const result = await act({
                what: 'Adding to your plan',
                roots: ['plan'],
                run: () => addPlanEntry(day, slot, choice),
                failMessage: "Couldn't add it to your plan. Try again.",
                onError: (error) =>
                    log.error('plan.save.failed', 'Adding a plan entry failed', { op: 'add', slot: slot === 'workout' ? slot : undefined, error }),
                onSuccess: () => {
                    if (slot === 'workout') track('workout_planned', { kind: choice.kind === 'workout' ? 'workout' : 'note' });
                    else if (choice.kind !== 'workout') track('plan_entry_added', { kind: choice.kind, slot });
                },
            });
            return result !== null;
        },
        setServings: async (id, servings) => {
            const result = await act({
                what: 'Changing servings',
                roots: ['plan'],
                run: async () => {
                    await updatePlanServings(id, servings);
                    return true;
                },
                failMessage: "Couldn't change the servings. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Changing plan servings failed', { op: 'servings', error }),
            });
            return result !== null;
        },
        remove: async (id) => {
            const result = await act({
                what: 'Removing from your plan',
                // Deleting an entry sets its session's plan_entry_id to null, so the session list changes too.
                roots: ['plan', 'sessions'],
                // The slot it was in (null if it was already gone), for the analytics event.
                run: async () => ({ slot: await removePlanEntry(id) }),
                failMessage: "Couldn't remove it. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Removing a plan entry failed', { op: 'remove', error }),
                onSuccess: ({ slot }) => {
                    if (slot === 'workout') track('workout_unplanned');
                    else if (slot) track('plan_entry_removed', { slot });
                },
            });
            return result !== null;
        },
        copyDay: (from, to, mode) =>
            act({
                what: 'Copying the day',
                roots: ['plan', 'sessions'],
                run: () => copyDay(from, to, mode),
                failMessage: "Couldn't copy the day. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Copying a day failed', { op: 'copy_day', mode, error }),
                onSuccess: () => track('day_copied', { days: to.length, mode }),
            }),
        copyWeek: (fromMonday, toMonday, mode) =>
            act({
                what: 'Copying the week',
                roots: ['plan', 'sessions'],
                run: () => copyWeek(fromMonday, toMonday, mode),
                failMessage: "Couldn't copy the week. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Copying a week failed', { op: 'copy_week', mode, error }),
                onSuccess: (entries) => track('week_copied', { mode, entries }),
            }),
        clearDays: (from, to) =>
            act({
                what: 'Clearing the plan',
                roots: ['plan', 'sessions'],
                run: () => clearDays(from, to),
                failMessage: "Couldn't clear the plan. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Clearing plan days failed', { op: 'clear', error }),
                onSuccess: (entries) => track('days_cleared', { days: daysBetween(from, to), entries }),
            }),
        saveTemplate: async (monday, name) => {
            const result = await act({
                what: 'Saving the template',
                roots: ['templates'],
                run: async () => {
                    const id = await saveWeekAsTemplate(monday, name);
                    // Only for the analytics event: a failed count must not fail a template that was saved.
                    const entries = await countTemplateEntries(id).catch(() => 0);
                    return { id, entries };
                },
                failMessage: "Couldn't save the template. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Saving a week template failed', { op: 'template_save', error }),
                onSuccess: ({ entries }) => track('template_saved', { entries }),
            });
            return result !== null;
        },
        applyTemplate: (id, monday, mode) =>
            act({
                what: 'Applying the template',
                roots: ['plan', 'sessions'],
                run: () => applyTemplate(id, monday, mode),
                failMessage: "Couldn't apply the template. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Applying a week template failed', { op: 'template_apply', mode, error }),
                onSuccess: (entries) => track('template_applied', { mode, entries }),
            }),
        deleteTemplate: async (id) => {
            const result = await act({
                what: 'Deleting the template',
                roots: ['templates'],
                run: async () => {
                    await deleteTemplate(id);
                    return true;
                },
                failMessage: "Couldn't delete the template. Try again.",
                onError: (error) => log.error('plan.save.failed', 'Deleting a week template failed', { op: 'template_delete', error }),
                onSuccess: () => track('template_deleted'),
            });
            return result !== null;
        },
    };
}
