/**
 * What the failure log (src/lib/log.ts) records about an error: a short code and the start of its message, cleaned of
 * anything personal. Pure functions, no imports, so they are safe to call from any failure path.
 */

/** Removes what must never reach the log from an error message: emails, tokens, URL queries and quoted values. */
export function scrubText(text: string): string {
    return text
        .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
        .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[token]')
        .replace(/\bsk-[\w-]+/gi, '[token]')
        .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/gi, '$1')
        // Postgres puts the offending value after a colon ("invalid input syntax for type integer: "abc"") or in
        // "Key (name)=(milk)": keep the sentence, drop the value.
        .replace(/(invalid input[^:]*|malformed[^:]*|value too long[^:]*|out of range[^:]*):.*/i, '$1')
        .replace(/=\([^)]*\)/g, '=([value])')
        .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[token]')
        .replace(/\s+/g, ' ')
        .trim();
}

function usable(value: unknown): string | null {
    if (typeof value === 'string') return value.trim() ? value.trim().slice(0, 60) : null;
    // A status of 0 means the request never reached the server: not a cause.
    if (typeof value === 'number' && value > 0) return String(value);
    return null;
}

/** A short, data-free code for an error: a Supabase / Postgres code, an HTTP status, or the error's class name. */
export function errorCode(error: unknown): string {
    const e = error as { code?: unknown; status?: unknown; context?: { status?: unknown }; name?: unknown } | null | undefined;
    const text = usable(e?.code) ?? usable(e?.context?.status) ?? usable(e?.status) ?? usable(e?.name) ?? 'unknown';
    // A dropped connection reaches the app as a bare TypeError("Network request failed"): name it, or every offline failure
    // looks like a code bug in the log.
    const message = (error as { message?: unknown } | null | undefined)?.message;
    if ((text === 'TypeError' || text === 'unknown' || text === 'Error') && typeof message === 'string' && /network request failed|failed to fetch|network error/i.test(message)) return 'network';
    return text;
}

/** The first 200 characters of an error's message, cleaned. Empty when the error has no message. */
export function errorReason(error: unknown): string {
    const message = typeof error === 'string' ? error : (error as { message?: unknown } | null | undefined)?.message;
    return typeof message === 'string' ? scrubText(message).slice(0, 200) : '';
}
