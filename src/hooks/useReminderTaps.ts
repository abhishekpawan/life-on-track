import { useEffect, useRef } from 'react';
import { clearLastNotificationResponseAsync, DEFAULT_ACTION_IDENTIFIER, useLastNotificationResponse } from 'expo-notifications';
import type { Overlay, Tab } from '../components/App';
import { track } from '../lib/analytics';
import type { ReminderType } from '../types/domain';

const TYPES: readonly ReminderType[] = ['slots', 'plan_week', 'workout'];

/** The reminder type a notification carries in its data (src/lib/notifications.ts sets `{ type, day }`), or null. */
function reminderType(data: unknown): ReminderType | null {
    const type = (data as { type?: unknown } | null | undefined)?.type;
    return TYPES.includes(type as ReminderType) ? (type as ReminderType) : null;
}

/**
 * A tapped reminder, whether it started the app or the app was running: closes the overlay and opens its tab (Today for
 * `slots` and `workout`, Week for `plan_week`), once per notification. Anything else (unknown data, a dismiss) is ignored.
 */
export function useReminderTaps({ setTab, setOverlay }: { setTab: (tab: Tab) => void; setOverlay: (overlay: Overlay | null) => void }): void {
    const response = useLastNotificationResponse();
    const handled = useRef(new Set<string>());

    useEffect(() => {
        if (!response || response.actionIdentifier !== DEFAULT_ACTION_IDENTIFIER) return;
        const id = response.notification.request.identifier;
        if (handled.current.has(id)) return;
        handled.current.add(id);

        const type = reminderType(response.notification.request.content.data);
        if (!type) return;
        setOverlay(null);
        setTab(type === 'plan_week' ? 'week' : 'today');
        track('reminder_opened', { type });
        // Best effort: the set above already keeps a second delivery of the same response from acting twice.
        clearLastNotificationResponseAsync().catch(() => undefined);
    }, [response]); // eslint-disable-line react-hooks/exhaustive-deps
}
