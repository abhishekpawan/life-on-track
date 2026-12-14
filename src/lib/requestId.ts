// One id per call to a server function, sent as the `x-request-id` header. The app's own log line for a failure right after
// such a call carries the same id (`app_logs.request_id`), so the two can be joined. The app has no server function yet, so
// nothing calls `rememberRequestId` and the log row's request id stays empty; the first function that is added wires it in
// (the header would be set in lib/fetchWithTimeout.ts).

const RECENT_MS = 30_000;
let last: { id: string; at: number } | null = null;

/** A random v4 UUID. Not for security, only to tell requests apart. */
export function newRequestId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
}

/** Called when a function call goes out. */
export function rememberRequestId(id: string): void {
    last = { id, at: Date.now() };
}

/** The id of the function call made in the last 30 s, or null: what the app's failure log is most likely about. */
export function recentRequestId(): string | null {
    return last && Date.now() - last.at < RECENT_MS ? last.id : null;
}
