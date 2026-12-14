import { log, logBeforeExit } from './log';
import { errorReason } from './errorText';

/** The first lines of a stack: enough to find the file, small enough for the log row. */
export function trimStack(error: unknown): string {
    const stack = (error as { stack?: unknown } | null)?.stack;
    return typeof stack === 'string' ? stack.split('\n').slice(0, 6).join('\n').slice(0, 300) : '';
}

function messageOf(error: unknown): string {
    return errorReason(error) || 'Unknown error';
}

let installed = false;

/** Logs uncaught JS errors and unhandled promise rejections. Safe to call twice; the old handlers keep running. */
export function installCrashHandlers(): void {
    if (installed) return;
    installed = true;

    const errorUtils = (globalThis as any).ErrorUtils;
    const previous = errorUtils?.getGlobalHandler?.();
    errorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
        const context = { code: isFatal ? 'fatal' : 'non_fatal', stack: trimStack(error) };
        if (!isFatal) {
            log.error('app.crash', messageOf(error), context);
            previous?.(error, isFatal);
            return;
        }
        // A fatal error ends the app as soon as the old handler runs: give the log line a moment to leave the phone first.
        void logBeforeExit('app.crash', messageOf(error), context).then(() => previous?.(error, isFatal));
    });

    // Hermes' own promise implementation reports rejections through this hook (React Native's JS polyfill is not used).
    (globalThis as any).HermesInternal?.enablePromiseRejectionTracker?.({
        allRejections: true,
        onUnhandled: (_id: number, error: unknown) => {
            log.error('app.unhandled_rejection', messageOf(error), { stack: trimStack(error) });
        },
    });
}
