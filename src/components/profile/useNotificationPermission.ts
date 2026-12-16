import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { notificationPermission, type NotificationPermission } from '../../lib/notifications';

/**
 * The phone's notification permission: null until read, read when the screen appears and each time the app returns (the
 * phone's settings may have changed). `setPermission` lets a caller that has just asked update it at once.
 */
export function useNotificationPermission(): { permission: NotificationPermission | null; setPermission: (state: NotificationPermission) => void } {
    const [permission, setPermission] = useState<NotificationPermission | null>(null);
    useEffect(() => {
        let alive = true;
        const read = () =>
            void notificationPermission().then((state) => {
                if (alive) setPermission(state);
            });
        read();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') read();
        });
        return () => {
            alive = false;
            subscription.remove();
        };
    }, []);
    return { permission, setPermission };
}
