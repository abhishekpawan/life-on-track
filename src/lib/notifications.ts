import * as Notifications from 'expo-notifications';
import { track } from './analytics';
import { log } from './log';
import type { PlannedReminder } from '../types/domain';

/**
 * The app's local reminders (docs/spec/m3-contract.md, section 3). With `src/hooks/useReminderTaps.ts`, the only code that
 * imports `expo-notifications`. Nothing here is remote: the phone schedules one-off notifications at fixed times.
 */

/** The Android channel every reminder uses. */
const CHANNEL_ID = 'reminders';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

/** A scheduling step that failed: `op` says which, `cause` is the error the phone gave (for the failure log). */
export class ReminderStepError extends Error {
    readonly op: 'cancel' | 'schedule';
    readonly cause: unknown;
    constructor(op: 'cancel' | 'schedule', cause: unknown) {
        super(`Reminder step failed: ${op}`);
        this.op = op;
        this.cause = cause;
    }
}

let handlerSet = false;

/** Once, when ReminderSync loads: a reminder that arrives while the app is open shows as a banner, with no sound and no badge. */
export function setupNotifications(): void {
    if (handlerSet) return;
    handlerSet = true;
    Notifications.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
}

/** Creates the Android channel (Android 13 needs one before it will ask for the permission). Safe to call again. Throws on failure. */
export async function ensureReminderChannel(): Promise<void> {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH });
}

/** The phone's "allow notifications" state. A failed read counts as 'denied' (not granted). */
export async function notificationPermission(): Promise<NotificationPermission> {
    try {
        const status = await Notifications.getPermissionsAsync();
        if (status.granted) return 'granted';
        return status.status === 'undetermined' ? 'undetermined' : 'denied';
    } catch (error) {
        log.warn('reminders.permission.failed', 'Reading the notification permission failed', { op: 'read', error });
        return 'denied';
    }
}

/**
 * Asks the phone for the notification permission; true when it is granted. The system dialog is only shown when the phone
 * still allows asking (then `notification_permission` is tracked); a failure counts as not granted.
 */
export async function askNotificationPermission(): Promise<boolean> {
    try {
        // Android 13 shows no dialog unless a channel exists. A failure here is not the permission's: the reminders retry it.
        await ensureReminderChannel().catch((error) => log.error('reminders.sync.failed', 'Creating the reminders channel failed', { op: 'channel', error }));
        const current = await Notifications.getPermissionsAsync();
        if (current.granted) return true;
        if (current.status !== 'undetermined' && !current.canAskAgain) return false;
        const answer = await Notifications.requestPermissionsAsync();
        track('notification_permission', { granted: answer.granted });
        return answer.granted;
    } catch (error) {
        log.warn('reminders.permission.failed', 'Asking for the notification permission failed', { op: 'request', error });
        return false;
    }
}

// Cancel-then-schedule runs one at a time, so two syncs in a row can never interleave and leave stale notifications behind.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>): Promise<T> {
    const run = queue.then(job, job);
    queue = run.catch(() => undefined);
    return run;
}

/** Cancels every scheduled notification of the app. Throws on failure. */
export function cancelReminders(): Promise<void> {
    return inTurn(() => Notifications.cancelAllScheduledNotificationsAsync());
}

/**
 * Cancels every scheduled notification of the app, then schedules the list (one-off, at each `at`). The notification's data
 * is `{ type, day }`, which `useReminderTaps` reads. Throws a `ReminderStepError`; a reminder that fails to schedule does not
 * stop the others, and the first failure is thrown at the end.
 */
export function replaceReminders(list: PlannedReminder[]): Promise<void> {
    return inTurn(async () => {
        try {
            await Notifications.cancelAllScheduledNotificationsAsync();
        } catch (error) {
            throw new ReminderStepError('cancel', error);
        }
        let failed = false;
        let firstError: unknown;
        for (const reminder of list) {
            try {
                await Notifications.scheduleNotificationAsync({
                    identifier: reminder.id,
                    content: { title: reminder.title, body: reminder.body, data: { type: reminder.type, day: reminder.day } },
                    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.at, channelId: CHANNEL_ID },
                });
            } catch (error) {
                if (!failed) firstError = error;
                failed = true;
            }
        }
        if (failed) throw new ReminderStepError('schedule', firstError);
    });
}
