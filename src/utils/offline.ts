import { Alert } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { hapticWarning } from './haptics';
import { track } from '../lib/analytics';

/** True when the phone has no connection to the internet (see the NetInfo wiring in lib/queryClient.ts). */
export const isOffline = () => !onlineManager.isOnline();

/** The message for a failed action: the plain "you're offline" one when that is the reason, else the usual text. */
export function failureMessage(usual: string): string {
    return isOffline() ? "You're offline. Reconnect to the internet and try again." : usual;
}

/**
 * The app is read-only offline. Call this first thing in anything that changes data: when the phone is offline it
 * says so at once and returns false, so nothing starts, no spinner or shield goes up and no half-filled form is lost.
 * `what` starts the sentence, e.g. "Deleting items".
 */
export function requireOnline(what: string): boolean {
    if (!isOffline()) return true;
    track('offline_blocked', { action: what.slice(0, 40) });
    hapticWarning();
    Alert.alert("You're offline", `${what} needs an internet connection. Reconnect and try again.`);
    return false;
}
