import { useEffect, useRef } from 'react';
import { clearDraft, writeDraft } from './draftStorage';
import type { ExerciseRows } from './sessionLogic';

const WRITE_DELAY_MS = 1000;

/**
 * Keeps the draft of the open session on the phone: about 1 s after each change it writes the rows and the start time, but only
 * while there is something that differs from where the screen started (`dirty`). `clear` removes it (on save and on discard)
 * and stops any write still waiting.
 */
export function useSessionDraft(args: { entryId: string; base: string | null; startedAt: number; exercises: ExerciseRows[]; dirty: boolean }): { clear: () => void } {
    const { entryId, base, startedAt, exercises, dirty } = args;
    const stopped = useRef(false);

    useEffect(() => {
        if (!dirty) return;
        const timer = setTimeout(() => {
            if (!stopped.current) void writeDraft(entryId, { startedAt, base, exercises });
        }, WRITE_DELAY_MS);
        return () => clearTimeout(timer);
    }, [entryId, base, startedAt, exercises, dirty]);

    const clear = () => {
        stopped.current = true;
        void clearDraft(entryId);
    };
    return { clear };
}
