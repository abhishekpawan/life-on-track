import { useEffect, useRef } from 'react';
import { getLocales } from 'expo-localization';
import { useAuth } from './useAuth';
import { useTheme } from './useTheme';
import { analyticsStartedAt, identifyUser, resetAnalytics, startAnalytics, track } from '../lib/analytics';

/** The region set on the phone ("IN"), not a location: no GPS and no IP address are involved. Empty when the phone has none. */
function phoneRegion(): string | undefined {
    try {
        const code = getLocales()[0]?.regionCode;
        return typeof code === 'string' && /^[A-Z]{2}$/.test(code) ? code : undefined;
    } catch {
        return undefined;
    }
}

/**
 * The analytics session, from the root layout: starts the client once the first real screen is drawn, ties events to the
 * signed-in account (user id only) and keeps the person's appearance current. Reads only what the app already holds; no
 * extra requests.
 */
export function useAnalyticsSession(screenShown: boolean) {
    const { user } = useAuth();
    const { isDarkMode } = useTheme();
    const userId = user?.id;
    const signedUpAt = user?.created_at;
    const lastUserId = useRef<string | undefined>(undefined);
    const appearance = isDarkMode ? 'dark' : 'light';

    useEffect(() => {
        if (!screenShown) return;
        startAnalytics();
    }, [screenShown]);

    // Once per cold start: how long until the first real screen (the app or the login screen).
    const readySent = useRef(false);
    useEffect(() => {
        if (!screenShown || readySent.current) return;
        readySent.current = true;
        track('app_ready', { ms: Date.now() - analyticsStartedAt, signed_in: !!userId });
    }, [screenShown, userId]);

    useEffect(() => {
        if (userId) {
            // A different account on the same phone is a different person: start a new one instead of merging them.
            if (lastUserId.current && lastUserId.current !== userId) resetAnalytics();
            identifyUser(userId, { appearance }, signedUpAt, phoneRegion());
        } else if (lastUserId.current) {
            resetAnalytics();
        }
        lastUserId.current = userId;
        // The appearance is sent with the identity on purpose, and again when the phone's setting changes.
    }, [userId, signedUpAt, appearance]);
}
