import AsyncStorage from '@react-native-async-storage/async-storage';
import type PostHog from 'posthog-react-native';
import type { AnalyticsEvent, AnalyticsEvents, AnalyticsPerson, AnalyticsScreen } from '../constants/analyticsEvents';
import { log } from './log';

/**
 * Product analytics (spec: docs/analytics/analytics-spec.md), sent to PostHog Cloud EU.
 *
 * Rules: every call returns at once, never throws and is never awaited. Call it from handlers and effects, never while
 * rendering. The client starts after the first screen (`startAnalytics`), so it costs nothing at launch; calls made
 * before that wait in a short queue. Events leave the phone in batches (20 events or 30 s, and when the app goes to the
 * background). Development builds send nothing unless EXPO_PUBLIC_ANALYTICS_IN_DEV=1. "Share usage data" off means the
 * client is never created.
 */
const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const HOST = 'https://eu.i.posthog.com';
const ENABLED = !!KEY && (!__DEV__ || process.env.EXPO_PUBLIC_ANALYTICS_IN_DEV === '1');
/** Device setting, kept on sign-out (see clearLocalAccountData). */
export const ANALYTICS_OFF_KEY = 'analytics_off';
/** When this module loaded, close to the JavaScript start: `app_ready` is measured from here. */
export const analyticsStartedAt = Date.now();
const MAX_PENDING = 50;
const MAX_PER_SESSION = 300;

type Job = (client: PostHog) => void;
let client: PostHog | null = null;
/** True once the client has loaded its saved state and matches the switch; until then calls wait in `pending`. */
let ready = false;
let starting = false;
let off = false;
let pending: Job[] = [];
let sent = 0;
let dropped = 0;

function run(job: Job): void {
    if (!ENABLED || off) return;
    try {
        if (client && ready) job(client);
        else if (pending.length < MAX_PENDING) pending.push(job);
    } catch {
        // Analytics must never break the app.
    }
}

function drain(): void {
    const queued = pending;
    pending = [];
    queued.forEach((job) => {
        try {
            job(client!);
        } catch {
            // Analytics must never break the app.
        }
    });
}

/**
 * PostHog keeps its own opted-out flag on the phone and loads it after the client is created. It must match the switch
 * (our flag) before anything is sent: a phone that once switched off would otherwise stay silent for good.
 */
async function syncOptIn(): Promise<void> {
    if (!client) return;
    await client.ready();
    if (client.optedOut) await client.optIn();
    ready = true;
    drain();
}

/** Creates the client once, after the first screen is drawn. Safe to call more than once. */
export function startAnalytics(): void {
    // No key means analytics is off on purpose (the app ships without one for now): nothing to start, nothing to log.
    if (!ENABLED || client || starting) return;
    starting = true;
    AsyncStorage.getItem(ANALYTICS_OFF_KEY)
        .then(async (value) => {
            off = value === '1';
            if (off) {
                pending = [];
                return;
            }
            // Loaded here, not at the top, so the SDK's code runs only when it is needed.
            const { PostHog: Client } = require('posthog-react-native') as typeof import('posthog-react-native');
            client = new Client(KEY!, {
                host: HOST,
                flushAt: 20,
                flushInterval: 30_000,
                captureAppLifecycleEvents: true,
                enableSessionReplay: false,
                disableGeoip: true,
                personProfiles: 'identified_only',
                preloadFeatureFlags: false,
                disableRemoteConfig: true,
                disableSurveys: true,
            });
            await syncOptIn();
        })
        .catch((error: unknown) => {
            log.warn('analytics.start.failed', 'Analytics could not start', { error: error });
        })
        .finally(() => {
            starting = false;
        });
}

/** One product event. Properties are typed in src/constants/analyticsEvents.ts. */
export function track<E extends AnalyticsEvent>(
    event: E,
    ...props: AnalyticsEvents[E] extends undefined ? [] : [AnalyticsEvents[E]]
): void {
    if (sent >= MAX_PER_SESSION) {
        dropped += 1;
        return;
    }
    sent += 1;
    if (sent === MAX_PER_SESSION) {
        // The last event of a runaway session says so instead; everything after it stays on the phone.
        run((c) => c.capture('analytics_capped', { count: sent }));
        return;
    }
    run((c) => c.capture(event, props[0] as Record<string, never> | undefined));
}

/** A screen change. */
export function trackScreen(name: AnalyticsScreen, from?: string): void {
    run((c) => void c.screen(name, from ? { from } : undefined));
}

/** After sign-in: ties this phone's events to the account (the Supabase user id only). */
export function identifyUser(userId: string, person: AnalyticsPerson, signedUpAt?: string, country?: string): void {
    const once = { ...(signedUpAt ? { signed_up_at: signedUpAt } : {}), ...(country ? { country } : {}) };
    run((c) => c.identify(userId, { $set: person, ...(Object.keys(once).length ? { $set_once: once } : {}) }));
}

/** A person property changed (the appearance, ...). */
export function setPerson(person: AnalyticsPerson): void {
    run((c) => c.setPersonProperties(person));
}

/** Sign-out: the next person on this phone starts with a new anonymous id. */
export function resetAnalytics(): void {
    run((c) => c.reset());
}

/** "Share usage data". Off stops sending at once and keeps the client from starting next time. */
export async function setAnalyticsEnabled(on: boolean): Promise<void> {
    try {
        if (on) {
            off = false;
            await AsyncStorage.removeItem(ANALYTICS_OFF_KEY);
            // Queued until the client is opted in again (sent as the first event after it).
            ready = false;
            track('usage_data_changed', { on: true });
            // Started this session: opt the same client back in. Never started (it was off at launch): start it now.
            if (client) {
                await syncOptIn();
            } else {
                startAnalytics();
            }
        } else {
            track('usage_data_changed', { on: false });
            await client?.flush();
            off = true;
            pending = [];
            await AsyncStorage.setItem(ANALYTICS_OFF_KEY, '1');
            // The client stays; opted out it sends nothing, lifecycle events included.
            await client?.optOut();
        }
    } catch (e) {
        log.warn('settings.save.failed', 'Could not save the usage data setting', { which: 'analytics', error: e });
    }
}

export async function isAnalyticsEnabled(): Promise<boolean> {
    return (await AsyncStorage.getItem(ANALYTICS_OFF_KEY).catch(() => null)) !== '1';
}

/** For tests and the dev menu: how many events this session sent and dropped. */
export function analyticsStats(): { enabled: boolean; sent: number; dropped: number } {
    return { enabled: ENABLED && !off, sent, dropped };
}
