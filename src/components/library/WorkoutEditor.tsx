import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Plus, Trash2 } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useExercises, useWorkoutActions, useWorkouts } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import { hapticSuccess } from '../../utils/haptics';
import { WORKOUT_EXERCISES_MAX, WORKOUT_NAME_MAX, WORKOUT_NOTES_MAX } from '../../constants/limits';
import type { Exercise, Measure } from '../../types/domain';
import { AddExerciseSheet } from './AddExerciseSheet';
import { ConfirmSheet } from './ConfirmSheet';
import { DangerButton, EditorCard, FavouriteRow, FieldLabel, TextField } from './editorParts';
import { EditorFrame } from './EditorFrame';
import { ExerciseEditor } from './ExerciseEditor';
import { addRow, moveRow, patchRow, removeRow, sameWorkoutDraft, summaryLine, workoutDraftFrom, workoutDraftToInput, type WorkoutDraft } from './workoutDraft';
import { WorkoutRows } from './WorkoutRows';

export type WorkoutEditorProps = {
    visible: boolean;
    /** The workout to edit, or null for a new one. */
    workoutId: string | null;
    /** Pre-fills the name of a new workout (a search text). */
    initialName?: string;
    from: 'library' | 'picker';
    onSaved?: (workoutId: string) => void;
    onClose: () => void;
};

/**
 * The full-screen form for one workout: name, its exercises in order with a target each (by the exercise's measure), notes,
 * favourite, and Delete in edit mode. "Add exercise" opens a searchable sheet with "New exercise" inside it, so a workout can
 * be built without leaving. Mounted only while `visible`, so each opening starts from the saved workout.
 */
export function WorkoutEditor(props: WorkoutEditorProps) {
    if (!props.visible) return null;
    return <WorkoutEditorBody {...props} />;
}

function WorkoutEditorBody({ workoutId, initialName, from, onSaved, onClose }: WorkoutEditorProps) {
    const { gray } = useTheme();
    const { byId: workouts } = useWorkouts();
    const { byId: exercises, live: liveExercises } = useExercises();
    const actions = useWorkoutActions();

    const [start] = useState(() => workoutDraftFrom(workoutId ? workouts.get(workoutId) : undefined, initialName));
    const [draft, setDraft] = useState<WorkoutDraft>(start);
    const [busy, setBusy] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const [newExercise, setNewExercise] = useState<string | null>(null);
    const [discardOpen, setDiscardOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const measureOf = (exerciseId: string): Measure => exercises.get(exerciseId)?.measure ?? 'reps';
    const set = (patch: Partial<WorkoutDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const addExercise = (exercise: Exercise) => setDraft((d) => ({ ...d, rows: addRow(d.rows, exercise.id, exercise.measure) }));
    const input = workoutDraftToInput(draft, measureOf);
    const dirty = !sameWorkoutDraft(draft, start);
    const canSave = input != null && (workoutId == null || dirty);
    const added = new Set(draft.rows.map((row) => row.exercise_id));
    const full = draft.rows.length >= WORKOUT_EXERCISES_MAX;
    const summary = summaryLine(draft.rows, measureOf);

    const onBack = () => {
        if (deleteOpen) return setDeleteOpen(false);
        if (discardOpen) return setDiscardOpen(false);
        if (addOpen) return setAddOpen(false);
        if (dirty) {
            Keyboard.dismiss();
            return setDiscardOpen(true);
        }
        onClose();
    };

    const save = async () => {
        if (!input || busy) return;
        setBusy(true);
        const id = await actions.save(workoutId, input, from);
        setBusy(false);
        if (!id) return;
        hapticSuccess();
        onSaved?.(id);
        onClose();
    };

    const remove = async () => {
        if (!workoutId || busy) return;
        setBusy(true);
        const ok = await actions.remove(workoutId);
        setBusy(false);
        if (!ok) return;
        setDeleteOpen(false);
        onClose();
    };

    const openNewExercise = (text: string) => {
        Keyboard.dismiss();
        setNewExercise(text);
    };

    return (
        <EditorFrame
            title={workoutId ? 'Edit workout' : 'New workout'}
            canSave={canSave}
            saving={busy}
            onSave={save}
            onBack={onBack}
            sheets={
                <>
                    <AddExerciseSheet
                        visible={addOpen}
                        exercises={liveExercises}
                        added={added}
                        full={full}
                        onPick={addExercise}
                        onNew={openNewExercise}
                        onClose={() => setAddOpen(false)}
                    />
                    <ConfirmSheet
                        visible={discardOpen}
                        title="Discard changes?"
                        text="What you typed here won't be saved."
                        confirmLabel="Discard"
                        cancelLabel="Keep editing"
                        backdropLabel="Keep editing"
                        onConfirm={onClose}
                        onCancel={() => setDiscardOpen(false)}
                    />
                    <ConfirmSheet
                        visible={deleteOpen}
                        title="Delete workout?"
                        text="It leaves your library. Plans that use it keep it, marked as removed."
                        confirmLabel="Delete"
                        cancelLabel="Cancel"
                        backdropLabel="Cancel delete"
                        onConfirm={remove}
                        onCancel={() => setDeleteOpen(false)}
                    />
                    <ExerciseEditor
                        visible={newExercise != null}
                        exerciseId={null}
                        initialName={newExercise ?? undefined}
                        from="picker"
                        onSaved={addExercise}
                        onClose={() => setNewExercise(null)}
                    />
                </>
            }
        >
            <EditorCard>
                <TextField
                    label="Name"
                    value={draft.name}
                    onChangeText={(name) => set({ name })}
                    placeholder="Push day, Morning run"
                    maxLength={WORKOUT_NAME_MAX}
                    counter
                    autoFocus={workoutId == null && !initialName}
                    returnKeyType="done"
                    last
                />
            </EditorCard>

            <EditorCard>
                <FieldLabel note={draft.rows.length >= WORKOUT_EXERCISES_MAX - 6 ? `${draft.rows.length}/${WORKOUT_EXERCISES_MAX}` : undefined}>
                    Exercises
                </FieldLabel>
                {draft.rows.length === 0 ? (
                    <Text className="text-gray-500 dark:text-gray-400 mx-1 mt-1 mb-3 leading-6">Nothing here yet. Add the exercises of this workout.</Text>
                ) : (
                    <WorkoutRows
                        rows={draft.rows}
                        exercises={exercises}
                        onChange={(index, patch) => setDraft((d) => ({ ...d, rows: patchRow(d.rows, index, patch) }))}
                        onMove={(index, direction) => setDraft((d) => ({ ...d, rows: moveRow(d.rows, index, direction) }))}
                        onRemove={(index) => setDraft((d) => ({ ...d, rows: removeRow(d.rows, index) }))}
                    />
                )}
                <SpringPressable
                    delayMs={0}
                    onPress={() => setAddOpen(true)}
                    className="flex-row items-center justify-center h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 mt-1"
                    accessibilityLabel="Add exercise"
                >
                    <Plus size={18} color={gray[500]} />
                    <Text className="font-semibold text-gray-900 dark:text-white ml-2">Add exercise</Text>
                </SpringPressable>
                {summary ? (
                    <View className="mt-4 mx-1">
                        <Text className="text-sm text-gray-500 dark:text-gray-400">{summary}</Text>
                    </View>
                ) : null}
            </EditorCard>

            <EditorCard>
                <FavouriteRow value={draft.favourite} onValueChange={(favourite) => set({ favourite })} />
            </EditorCard>

            <EditorCard>
                <TextField
                    label="Notes (optional)"
                    value={draft.notes}
                    onChangeText={(notes) => set({ notes })}
                    placeholder="Where, with whom, anything to remember"
                    maxLength={WORKOUT_NOTES_MAX}
                    counter
                    multiline
                    last
                />
            </EditorCard>

            {workoutId ? <DangerButton label="Delete workout" Icon={Trash2} onPress={() => setDeleteOpen(true)} /> : null}
        </EditorFrame>
    );
}
