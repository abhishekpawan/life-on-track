import { Platform } from 'react-native';
import { supabase } from './supabase';
import { appVersionLabel } from '../utils/appVersion';
import { recentRequestId } from './requestId';
import { errorCode, errorReason, scrubText } from './errorText';

export { errorCode, errorReason };

/**
 * The app's failure log (spec: docs/logging/logging-spec.md). Rows land in `app_logs` through the `log_event` function
 * (supabase/migrations/001_base_security_and_logs.sql), which merges repeats, caps one account at 30 rows an hour and drops every key not on its own list.
 *
 * Rules: it never throws, never waits (callers do not `await` it) and drops its own failures. Log failures only. Never put an email, a token, a food or
 * exercise name or anything the user typed into a message or the context.
 * The `event` is a stable `area.action.outcome` name; variable data goes into `context`.
 */
export type LogLevel = 'error' | 'warn' | 'info';

/** The keys the database keeps: exactly the list in `log_event` (supabase/migrations/001_base_security_and_logs.sql). */
const CONTEXT_KEYS = ['op', 'code', 'status', 'ms', 'count', 'step', 'screen', 'stack', 'which', 'reason', 'type', 'kind', 'slot', 'mode'] as const;
export type LogContext = Partial<Record<(typeof CONTEXT_KEYS)[number], string | number | boolean | null | undefined>> & {
    /** The caught error: the helper turns it into `code` and a cleaned `reason` (an explicit `code` or `reason` wins). */
    error?: unknown;
};

const MAX_TEXT = 300;
let currentScreen = '';

/** The route the user is on, added to every crash. Set from the root layout. */
export function setLogScreen(screen: string): void {
    currentScreen = screen;
}

function clean(context: LogContext | undefined): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    if (!context) return out;
    if ('error' in context) {
        const reason = errorReason(context.error);
        context = { ...context, code: context.code ?? errorCode(context.error), reason: context.reason ?? (reason || undefined) };
    }
    for (const key of CONTEXT_KEYS) {
        const value = context[key];
        if (typeof value === 'string') out[key] = key === 'reason' ? scrubText(value).slice(0, MAX_TEXT) : value.slice(0, MAX_TEXT);
        else if (typeof value === 'number' || typeof value === 'boolean') out[key] = value;
    }
    return out;
}

type LogRow = { p_level: LogLevel; p_event: string; p_message: string; p_request_id: string | null; p_app_version: string; p_platform: string; p_context: Record<string, string | number | boolean> };

// `log_event` only accepts a signed-in user (migration 001; `anon` has no rights), and the phone can be offline. A row that
// could not be sent for either reason waits here (in memory, newest 25) and goes out as soon as the app is signed in and
// reachable. This is what lets a failed sign-in or a start-up failure reach the log at all. It is written for the account
// that signs in next, which is the person who hit it.
const MAX_WAITING = 25;
const waiting: LogRow[] = [];
let flushing = false;

/** True when a failed send is worth retrying later: not signed in, or the request never reached the server. */
function shouldRetry(error: { code?: string; message?: string; status?: number } | null): boolean {
    if (!error) return false;
    return error.code === '42501' || error.status === 401 || error.status === 403 || error.status === 0 || /not authenticated|permission denied|network request failed|failed to fetch|timed out|jwt/i.test(error.message ?? '');
}

async function send(row: LogRow): Promise<boolean> {
    try {
        const { error } = await supabase.rpc('log_event', row);
        if (!error) return true;
        if (shouldRetry(error)) {
            waiting.push(row);
            if (waiting.length > MAX_WAITING) waiting.shift();
        }
    } catch {
        // A logger that throws is worse than a lost line.
    }
    return false;
}

async function flushWaiting(): Promise<void> {
    if (flushing || waiting.length === 0) return;
    flushing = true;
    try {
        const rows = waiting.splice(0, waiting.length);
        for (let i = 0; i < rows.length; i++) {
            const { error } = await supabase.rpc('log_event', rows[i]);
            if (error && shouldRetry(error)) {
                waiting.unshift(...rows.slice(i));
                break;
            }
        }
    } catch {
        // Dropped.
    } finally {
        flushing = false;
    }
}

// When a session appears, send what waited. Deferred, because supabase-js must not be called from inside this callback.
try {
    supabase.auth.onAuthStateChange((_event, session) => {
        if (session) setTimeout(() => void flushWaiting(), 0);
    });
} catch {
    // No auth client (tests): nothing to flush.
}

function write(level: LogLevel, event: string, message: string, context?: LogContext): Promise<void> {
    if (__DEV__) console[level === 'info' ? 'log' : level](`[${event}] ${message}`, context ?? '');
    try {
        const withScreen = currentScreen && level === 'error' && !context?.screen ? { ...context, screen: currentScreen } : context;
        return send({
            p_level: level,
            p_event: event,
            p_message: message.slice(0, 200),
            p_request_id: recentRequestId(),
            p_app_version: appVersionLabel(),
            p_platform: `${Platform.OS} ${Platform.Version}`.slice(0, 40),
            p_context: clean(withScreen),
        }).then((sent) => { if (sent) void flushWaiting(); });
    } catch {
        return Promise.resolve();
    }
}

/** For a fatal crash only: resolves when the row is written or after `maxMs`, so the app is not killed before the line is sent. */
export function logBeforeExit(event: string, message: string, context: LogContext, maxMs = 1500): Promise<void> {
    return Promise.race([write('error', event, message, context), new Promise<void>((resolve) => setTimeout(resolve, maxMs))]);
}

export const log = {
    error: (event: string, message: string, context?: LogContext): void => void write('error', event, message, context),
    warn: (event: string, message: string, context?: LogContext): void => void write('warn', event, message, context),
    info: (event: string, message: string, context?: LogContext): void => void write('info', event, message, context),
};
