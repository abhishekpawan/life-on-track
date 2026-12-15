import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useExercises, useLastNumbers, useWeekSessions, useWorkouts } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import type { PlanEntry, SessionStatus, WorkoutItem } from '../../types/domain';
import { mondayOf } from '../../utils/date';
import { EditorFrame } from '../library/EditorFrame';
import { readDraft } from './draftStorage';
import type { StoredDraft } from './sessionLogic';
import { SessionForm } from './SessionForm';

export type SessionScreenProps = {
    visible: boolean;
    /** The planned workout being done or edited (kind 'workout'); its `day` is the session's day. */
    entry: PlanEntry | null;
    /** After a successful save, with the status saved. The screen has already closed itself through `onClose`. */
    onFinished?: (status: SessionStatus) => void;
    onClose: () => void;
};

const NO_ITEMS: WorkoutItem[] = [];
/** How long the screen waits for last time's numbers before it starts without them (offline, a slow connection). */
const LAST_WAIT_MS = 3000;

/**
 * The full-screen workout session for one planned workout: tick sets as you go, then Finish. It saves the check-off itself
 * (`useSessionActions`), keeps a draft on the phone while it is open, and edits a saved session when there is one.
 * Mounted only while `visible`, so each opening starts fresh (from the draft, if one is waiting).
 */
export function SessionScreen({ visible, entry, onFinished, onClose }: SessionScreenProps) {
    if (!visible || !entry) return null;
    return <SessionBody key={entry.id} entry={entry} onFinished={onFinished} onClose={onClose} />;
}

/** Waits for the workout, exercises, the entry's session, last time's numbers and the draft; then mounts the form from them. */
function SessionBody({ entry, onFinished, onClose }: { entry: PlanEntry; onFinished?: (status: SessionStatus) => void; onClose: () => void }) {
    const { ink } = useTheme();
    const workouts = useWorkouts();
    const exercises = useExercises();
    const week = useWeekSessions(mondayOf(entry.day));
    const workout = entry.workout_id ? workouts.byId.get(entry.workout_id) : undefined;
    const items = workout?.items ?? NO_ITEMS;
    const session = week.sessionOf(entry.id);

    const ids = items.map((item) => item.exercise_id);
    for (const set of session?.sets ?? []) if (!ids.includes(set.exercise_id)) ids.push(set.exercise_id);
    const last = useLastNumbers(ids, entry.day);

    const [stored, setStored] = useState<StoredDraft | null | undefined>(undefined);
    const [lastGaveUp, setLastGaveUp] = useState(false);
    useEffect(() => {
        let alive = true;
        void readDraft(entry.id).then((draft) => alive && setStored(draft));
        const timer = setTimeout(() => setLastGaveUp(true), LAST_WAIT_MS);
        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, [entry.id]);

    const ready = !workouts.isLoading && !exercises.isLoading && !week.isLoading && stored !== undefined && (!last.isLoading || lastGaveUp);
    const title = workout?.name ?? 'Workout';

    if (!ready) {
        return (
            <EditorFrame title={title} saveLabel="Finish" canSave={false} saving={false} onSave={onClose} onBack={onClose}>
                <View className="py-16 items-center">
                    <ActivityIndicator color={ink} />
                </View>
            </EditorFrame>
        );
    }
    return (
        <SessionForm
            entry={entry}
            title={title}
            items={items}
            exercisesById={exercises.byId}
            session={session}
            lastOf={last.lastOf}
            stored={stored}
            onFinished={onFinished}
            onClose={onClose}
        />
    );
}
