import { setupNotifications } from '../../lib/notifications';
import { useReminderSync } from './useReminderSync';

setupNotifications();

/** Keeps the phone's scheduled reminders in step with settings and data (`useReminderSync`). Renders nothing. */
export function ReminderSync(): null {
    useReminderSync();
    return null;
}
