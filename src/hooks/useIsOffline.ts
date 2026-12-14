import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

const subscribe = (listener: () => void) => onlineManager.subscribe(listener);
const getSnapshot = () => !onlineManager.isOnline();

/** True while the phone has no internet. The same signal React Query uses to pause its requests. */
export function useIsOffline(): boolean {
    return useSyncExternalStore(subscribe, getSnapshot);
}
