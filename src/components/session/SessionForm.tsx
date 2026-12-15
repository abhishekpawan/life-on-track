import React, { useState } from 'react';
import { Keyboard, Text } from 'react-native';
import { useSessionActions } from '../../hooks/data';
import { catalogueEntry } from '../../data/catalogue';
import { DANGER_COLOR } from '../../constants/tokens';
import type { Exercise, LastNumbers, PlanEntry, SessionInput, SessionStatus, WorkoutItem, WorkoutSession } from '../../types/domain';
import { formatDayShort } from '../../utils/date';
import { hapticSuccess } from '../../utils/haptics';
import { DemoSheet } from '../demo/DemoSheet';
import { ConfirmSheet } from '../library/ConfirmSheet';
import { EditorFrame } from '../library/EditorFrame';
import { ElapsedClock } from './ElapsedClock';
import { ExerciseSetCard } from './ExerciseSetCard';
import { FinishSheet } from './FinishSheet';
import { RestBar } from './RestBar';
import { exerciseFacts, lastLine, targetLine } from './cardText';
import {
    applyDraft, buildExercises, elapsedMinutes, hasBadTick, outcomeOf, parseMinutes, sameRows, setsToSave, type StoredDraft,
} from './sessionLogic';
import { useSessionDraft } from './useSessionDraft';
import { useSessionRows } from './useSessionRows';

export type SessionFormProps = {
    entry: PlanEntry;
    title: string;
    items: WorkoutItem[];
    exercisesById: Map<string, Exercise>;
    /** The entry's saved session, if any (a skipped one counts as none for the rows, but is still updated). */
    session: WorkoutSession | undefined;
    lastOf: (exerciseId: string) => LastNumbers | undefined;
    /** The draft found on the phone for this entry, if any. */
    stored: StoredDraft | null;
    onFinished?: (status: SessionStatus) => void;
    onClose: () => void;
};

/**
 * The session itself, mounted once everything it starts from has loaded. It keeps its own snapshot of where it started, so a
 * background refresh of the plan or the sessions cannot move the rows under the person's fingers.
 */
export function SessionForm({ entry, title, items, exercisesById, session, lastOf, stored, onFinished, onClose }: SessionFormProps) {
    const actions = useSessionActions();
    const existing = session && session.status !== 'skipped' ? session : undefined;
    const base = session?.updated_at ?? null;
    const measureOf = (id: string) => exercisesById.get(id)?.measure ?? 'reps';

    const [seed] = useState(() => {
        const fresh = buildExercises({ items, measureOf, lastOf, saved: existing?.sets ?? [] });
        const usable = stored != null && stored.base === base ? stored : null;
        return { fresh, restored: usable ? applyDraft(fresh, usable) : fresh, startedAt: usable ? usable.startedAt : Date.now() };
    });
    const rows = useSessionRows(seed.restored, (id) => items.find((item) => item.exercise_id === id)?.rest_seconds ?? null);
    const dirty = !sameRows(rows.exercises, seed.fresh);
    const draft = useSessionDraft({ entryId: entry.id, base, startedAt: seed.startedAt, exercises: rows.exercises, dirty });

    const [finishOpen, setFinishOpen] = useState(false);
    const [discardOpen, setDiscardOpen] = useState(false);
    // The exercise whose demo is open; the id stays while the sheet slides away.
    const [demo, setDemo] = useState<{ id: string; open: boolean } | null>(null);
    const [busy, setBusy] = useState(false);
    const [duration, setDuration] = useState('');
    const [durationTouched, setDurationTouched] = useState(false);
    const [note, setNote] = useState(existing?.note ?? '');

    const outcome = outcomeOf(rows.exercises);
    const blocked = hasBadTick(rows.exercises, measureOf);

    const openFinish = () => {
        Keyboard.dismiss();
        if (!durationTouched) {
            const saved = existing ? existing.duration_min : elapsedMinutes(seed.startedAt, Date.now());
            setDuration(saved == null ? '' : String(saved));
        }
        setFinishOpen(true);
    };

    const save = async (status: SessionStatus) => {
        if (busy) return;
        const sets = status === 'skipped' ? [] : setsToSave(rows.exercises, measureOf);
        const minutes = status === 'skipped' ? { value: null, valid: true } : parseMinutes(duration);
        if (!sets || !minutes.valid) return;
        const input: SessionInput = {
            day: entry.day,
            plan_entry_id: entry.id,
            workout_id: entry.workout_id,
            status,
            duration_min: minutes.value,
            note: note.trim() === '' ? null : note.trim(),
            sets,
        };
        setBusy(true);
        const id = await actions.save(session?.id ?? null, input, 'session');
        setBusy(false);
        if (!id) return;
        draft.clear();
        void hapticSuccess();
        onClose();
        onFinished?.(status);
    };

    const discard = () => {
        draft.clear();
        onClose();
    };

    const onBack = () => {
        if (discardOpen) return setDiscardOpen(false);
        if (finishOpen) return setFinishOpen(false);
        if (dirty) {
            Keyboard.dismiss();
            return setDiscardOpen(true);
        }
        draft.clear();
        onClose();
    };

    return (
        <EditorFrame
            title={title}
            saveLabel="Finish"
            canSave={!blocked}
            saving={busy}
            onSave={openFinish}
            onBack={onBack}
            sheets={
                <>
                    {rows.restEndsAt != null ? <RestBar key={rows.restEndsAt} endsAt={rows.restEndsAt} onClose={rows.stopRest} /> : null}
                    <FinishSheet
                        visible={finishOpen}
                        outcome={outcome}
                        duration={duration}
                        onDuration={(text) => {
                            setDuration(text);
                            setDurationTouched(true);
                        }}
                        note={note}
                        onNote={setNote}
                        busy={busy}
                        onSave={() => save(outcome.status === 'none' ? 'skipped' : outcome.status)}
                        onSkip={() => save('skipped')}
                        onClose={() => setFinishOpen(false)}
                    />
                    <ConfirmSheet
                        visible={discardOpen}
                        title="Discard this workout?"
                        text="What you ticked and typed here won't be saved."
                        confirmLabel="Discard"
                        cancelLabel="Keep going"
                        backdropLabel="Keep going"
                        onConfirm={discard}
                        onCancel={() => setDiscardOpen(false)}
                    />
                    <DemoSheet visible={demo?.open ?? false} catalogueId={demo?.id ?? null} where="session" onClose={() => setDemo((d) => d && { ...d, open: false })} />
                </>
            }
        >
            {existing ? (
                <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-4 mx-1">Editing · {formatDayShort(entry.day)}</Text>
            ) : (
                <ElapsedClock startedAt={seed.startedAt} />
            )}
            {blocked ? <Text className="text-xs mb-3 mx-1" style={{ color: DANGER_COLOR }}>Fix the numbers marked in red to finish.</Text> : null}
            {rows.exercises.map((ex, exerciseIndex) => {
                const exercise = exercisesById.get(ex.exerciseId);
                const facts = exerciseFacts(exercise);
                const demoId = catalogueEntry(exercise?.catalogue_id)?.id;
                return (
                    <ExerciseSetCard
                        key={ex.exerciseId}
                        name={facts.name}
                        removed={facts.removed}
                        measure={facts.measure}
                        targetLine={targetLine(items.find((item) => item.exercise_id === ex.exerciseId), facts.measure)}
                        lastLine={lastLine(lastOf(ex.exerciseId), facts.measure)}
                        rows={ex.rows}
                        onHowTo={demoId ? () => setDemo({ id: demoId, open: true }) : undefined}
                        onChange={(rowIndex, field, text) => rows.change(exerciseIndex, rowIndex, field, text)}
                        onToggle={(rowIndex) => rows.toggle(exerciseIndex, rowIndex)}
                        onAddSet={() => rows.add(exerciseIndex)}
                        onRemoveSet={() => rows.removeLast(exerciseIndex)}
                    />
                );
            })}
        </EditorFrame>
    );
}
