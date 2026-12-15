import AsyncStorage from '@react-native-async-storage/async-storage';
import { log } from '../../lib/log';
import { draftKey, parseDraft, serializeDraft, type StoredDraft } from './sessionLogic';

/**
 * The in-progress workout on the phone, one entry per planned workout (`session-draft:<entry id>`). A failure is logged as a
 * warning and the session carries on without the draft; none of these throws.
 */

/** The saved draft of an entry; null when there is none, it is damaged or older than 24 hours (a stale one is removed). */
export async function readDraft(entryId: string): Promise<StoredDraft | null> {
    let raw: string | null = null;
    try {
        raw = await AsyncStorage.getItem(draftKey(entryId));
    } catch (error) {
        log.warn('session.draft.failed', 'Reading a workout draft failed', { op: 'read', error });
        return null;
    }
    const draft = parseDraft(raw, Date.now());
    if (raw != null && draft == null) void clearDraft(entryId);
    return draft;
}

export async function writeDraft(entryId: string, draft: StoredDraft): Promise<void> {
    try {
        await AsyncStorage.setItem(draftKey(entryId), serializeDraft(draft, Date.now()));
    } catch (error) {
        log.warn('session.draft.failed', 'Writing a workout draft failed', { op: 'write', error });
    }
}

export async function clearDraft(entryId: string): Promise<void> {
    try {
        await AsyncStorage.removeItem(draftKey(entryId));
    } catch (error) {
        log.warn('session.draft.failed', 'Clearing a workout draft failed', { op: 'clear', error });
    }
}
