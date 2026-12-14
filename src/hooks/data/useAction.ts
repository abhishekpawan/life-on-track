import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../useAuth';
import { useBusy } from '../useBusy';
import { errorCode } from '../../lib/errorText';
import { failureMessage, requireOnline } from '../../utils/offline';
import { showError } from '../../utils/feedback';
import { invalidateRoots } from './invalidate';
import type { QueryRoot } from './keys';

/** One user action that changes data. See `useAction`. */
export type ActionSpec<T> = {
    /** Starts the "needs an internet connection" sentence and is the `offline_blocked` label, e.g. "Saving a meal". */
    what: string;
    /** The query roots the change affects. */
    roots: readonly QueryRoot[];
    /** The server call. */
    run: () => Promise<T>;
    /** What the user reads when it fails, e.g. "Couldn't save the meal. Try again." */
    failMessage: string;
    /** Records the failure: the caller writes the literal `log.error(...)`. Not called for a name that already exists. */
    onError: (error: unknown) => void;
    /** Analytics after success. */
    onSuccess?: (result: T) => void;
};

/**
 * The shared flow of every data action: needs a signed-in user and a connection (`requireOnline`), runs the call behind the
 * busy shield (`runBusy`), invalidates the affected query roots and waits for the active ones to refetch (still behind the
 * shield, so the screen is current when it lifts), then tracks. A failure logs through `onError`, tells the user and returns
 * null; a name that already exists (Postgres 23505) only tells the user. Never throws.
 */
export function useAction() {
    const { user } = useAuth();
    const { runBusy } = useBusy();
    const client = useQueryClient();
    const uid = user?.id;

    return async function act<T>(spec: ActionSpec<T>): Promise<T | null> {
        if (!uid) return null;
        if (!requireOnline(spec.what)) return null;
        let result: T;
        try {
            result = await runBusy(async () => {
                const value = await spec.run();
                await invalidateRoots(client, uid, spec.roots);
                return value;
            });
        } catch (error) {
            if (errorCode(error) === '23505') {
                showError('You already have one called that.');
                return null;
            }
            spec.onError(error);
            showError(failureMessage(spec.failMessage));
            return null;
        }
        spec.onSuccess?.(result);
        return result;
    };
}
