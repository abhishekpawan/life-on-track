// React Native's network layer has no time limit of its own. On a network that is up but cannot reach the server (a
// Wi-Fi without internet, a dead signal), a request can hang for minutes, and everything waiting on it with it: the
// busy shield and spinner after an action, the pull-to-refresh spinner. Every Supabase request goes through this.
import { codedError } from './appError';

/** Ordinary requests: the database, auth. */
export const REQUEST_TIMEOUT_MS = 15_000;
/** Storage uploads: legitimately slower. */
export const LONG_REQUEST_TIMEOUT_MS = 90_000;

const LONG_PATH = /\/storage\/v1\//;

function urlOf(input: RequestInfo | URL): string {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.href;
    return input.url;
}

/**
 * Wraps `fetch` so a request that has not finished in time is cancelled and fails with a plain message. The message
 * deliberately avoids the word "timeout" so nothing retries it and triples the wait.
 */
export function createFetchWithTimeout(
    base: typeof fetch,
    limits: { normal: number; long: number } = { normal: REQUEST_TIMEOUT_MS, long: LONG_REQUEST_TIMEOUT_MS }
): typeof fetch {
    return async (input, init) => {
        const controller = new AbortController();
        const limit = LONG_PATH.test(urlOf(input)) ? limits.long : limits.normal;
        let tooSlow = false;
        const timer = setTimeout(() => {
            tooSlow = true;
            controller.abort();
        }, limit);

        // A cancel from the caller still works.
        const outer = init?.signal;
        if (outer) {
            if (outer.aborted) controller.abort();
            else outer.addEventListener('abort', () => controller.abort(), { once: true });
        }

        try {
            return await base(input, { ...init, signal: controller.signal });
        } catch (error) {
            if (tooSlow) throw codedError('timeout', 'The server took too long to answer. Please check your connection and try again.');
            throw error;
        } finally {
            clearTimeout(timer);
        }
    };
}
