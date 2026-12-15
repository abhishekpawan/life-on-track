import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Trash2 } from '../ui/icons';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { useExerciseActions, useExercises, useWorkouts } from '../../hooks/data';
import { catalogue, catalogueEntry } from '../../data/catalogue';
import { hapticSuccess } from '../../utils/haptics';
import { EXERCISE_NAME_MAX, EXERCISE_NOTES_MAX } from '../../constants/limits';
import type { Exercise, Measure } from '../../types/domain';
import { ConfirmSheet } from './ConfirmSheet';
import { DangerButton, EditorCard, FavouriteRow, FieldLabel, TextField } from './editorParts';
import { CataloguePicker } from '../demo/CataloguePicker';
import { DemoSheet } from '../demo/DemoSheet';
import { EditorFrame } from './EditorFrame';
import { ExerciseDemoCard } from './ExerciseDemoCard';
import {
    applyCataloguePick, exerciseDraftFrom, exerciseDraftToInput, sameExerciseDraft, takenCatalogueIds, type ExerciseDraft,
} from './exerciseDraft';
import { KindChips } from './KindChips';

export type ExerciseEditorProps = {
    visible: boolean;
    /** The exercise to edit, or null for a new one. */
    exerciseId: string | null;
    /** Pre-fills the name of a new exercise (a search text). */
    initialName?: string;
    from: 'library' | 'picker';
    onSaved?: (exercise: Exercise) => void;
    onClose: () => void;
};

/** The four ways to count, short enough to sit in one row. */
const MEASURES: SegmentedOption<Measure>[] = [
    { value: 'reps', label: 'Reps' },
    { value: 'reps_weight', label: 'Reps + kg', accessibilityLabel: 'Reps and weight' },
    { value: 'time', label: 'Time' },
    { value: 'distance', label: 'Distance' },
];

/**
 * The full-screen form for one exercise: name, type, how it is measured, favourite, notes, and Delete in edit mode. It
 * covers the tab bar, keeps its own Back handling and asks before throwing away typed changes. Mounted only while
 * `visible`, so each opening starts from the saved exercise.
 */
export function ExerciseEditor(props: ExerciseEditorProps) {
    if (!props.visible) return null;
    return <ExerciseEditorBody {...props} />;
}

function ExerciseEditorBody({ exerciseId, initialName, from, onSaved, onClose }: ExerciseEditorProps) {
    const { byId, live } = useExercises();
    const { live: liveWorkouts } = useWorkouts();
    const actions = useExerciseActions();
    const exercise = exerciseId ? byId.get(exerciseId) : undefined;

    const [start] = useState(() => exerciseDraftFrom(exercise, initialName));
    const [draft, setDraft] = useState<ExerciseDraft>(start);
    const [busy, setBusy] = useState(false);
    const [discardOpen, setDiscardOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [howOpen, setHowOpen] = useState(false);

    const set = (patch: Partial<ExerciseDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const input = exerciseDraftToInput(draft);
    const dirty = !sameExerciseDraft(draft, start);
    const canSave = input != null && (exerciseId == null || dirty);
    const usedIn = exerciseId ? liveWorkouts.filter((w) => w.items.some((item) => item.exercise_id === exerciseId)).length : 0;
    const usedText = `Used in ${usedIn} ${usedIn === 1 ? 'workout' : 'workouts'}.`;

    // A link whose entry has left the catalogue counts as no link here (the id stays until the user removes or replaces it).
    const linked = catalogueEntry(draft.catalogueId);
    const demoCard = (
        <ExerciseDemoCard
            isNew={exerciseId == null}
            catalogueId={linked?.id ?? null}
            catalogueSize={catalogue().length}
            onOpenPicker={() => setPickerOpen(true)}
            onHowTo={() => setHowOpen(true)}
            onRemove={() => set({ catalogueId: null })}
        />
    );

    const onBack = () => {
        if (deleteOpen) return setDeleteOpen(false);
        if (discardOpen) return setDiscardOpen(false);
        if (dirty) {
            Keyboard.dismiss();
            return setDiscardOpen(true);
        }
        onClose();
    };

    const save = async () => {
        if (!input || busy) return;
        setBusy(true);
        const saved = await actions.save(exerciseId, input, from);
        setBusy(false);
        if (!saved) return;
        hapticSuccess();
        onSaved?.(saved);
        onClose();
    };

    const remove = async () => {
        if (!exerciseId || busy) return;
        setBusy(true);
        const ok = await actions.remove(exerciseId);
        setBusy(false);
        if (!ok) return;
        setDeleteOpen(false);
        onClose();
    };

    return (
        <EditorFrame
            title={exerciseId ? 'Edit exercise' : 'New exercise'}
            canSave={canSave}
            saving={busy}
            onSave={save}
            onBack={onBack}
            sheets={
                <>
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
                        title="Delete exercise?"
                        text={
                            usedIn > 0
                                ? `${usedText} They keep it, marked as removed.`
                                : 'It leaves your library. Workouts and history you already have still show it.'
                        }
                        confirmLabel="Delete"
                        cancelLabel="Cancel"
                        backdropLabel="Cancel delete"
                        onConfirm={remove}
                        onCancel={() => setDeleteOpen(false)}
                    />
                    <CataloguePicker
                        visible={pickerOpen}
                        takenIds={takenCatalogueIds(live, exerciseId)}
                        onPick={(entry) => {
                            setDraft((d) => applyCataloguePick(d, entry, exerciseId == null, catalogueEntry(d.catalogueId)?.name));
                            setPickerOpen(false);
                        }}
                        onClose={() => setPickerOpen(false)}
                    />
                    <DemoSheet visible={howOpen} catalogueId={draft.catalogueId} where="editor" onClose={() => setHowOpen(false)} />
                </>
            }
        >
            {exerciseId == null ? demoCard : null}
            <EditorCard>
                <TextField
                    label="Name"
                    value={draft.name}
                    onChangeText={(name) => set({ name })}
                    placeholder="Push-up, Running, Yoga"
                    maxLength={EXERCISE_NAME_MAX}
                    counter
                    autoFocus={exerciseId == null && !initialName}
                    returnKeyType="done"
                />
                <FieldLabel>Type</FieldLabel>
                <View className="mb-4">
                    <KindChips value={draft.kind} onChange={(kind) => set({ kind })} />
                </View>
                <FieldLabel>Measured by</FieldLabel>
                <SegmentedControl options={MEASURES} value={draft.measure} onChange={(measure) => set({ measure })} />
                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-3 mx-1">
                    {usedIn > 0 ? `${usedText} ` : ''}Decides which numbers a workout asks for.
                </Text>
            </EditorCard>

            <EditorCard>
                <FavouriteRow value={draft.favourite} onValueChange={(favourite) => set({ favourite })} />
            </EditorCard>

            <EditorCard>
                <TextField
                    label="Notes (optional)"
                    value={draft.notes}
                    onChangeText={(notes) => set({ notes })}
                    placeholder="Form cues, equipment, anything to remember"
                    maxLength={EXERCISE_NOTES_MAX}
                    counter
                    multiline
                    last
                />
            </EditorCard>

            {exerciseId != null ? demoCard : null}

            {exerciseId ? <DangerButton label="Delete exercise" Icon={Trash2} onPress={() => setDeleteOpen(true)} /> : null}
        </EditorFrame>
    );
}
