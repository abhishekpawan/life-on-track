import React, { useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Trash2 } from '../ui/icons';
import { useFoodActions, useFoodItems, useMeals } from '../../hooks/data';
import { hapticSuccess } from '../../utils/haptics';
import { FOOD_NAME_MAX, FOOD_NOTES_MAX, FOOD_SERVING_MAX } from '../../constants/limits';
import type { FoodItem } from '../../types/domain';
import { ConfirmSheet } from './ConfirmSheet';
import { DangerButton, EditorCard, FavouriteRow, TextField, type InputRef } from './editorParts';
import { EditorFrame } from './EditorFrame';
import { cleanNumberText } from '../../utils/parseNumber';
import { foodDraftErrors, foodDraftFrom, foodDraftToInput, sameFoodDraft, type FoodDraft } from './foodDraft';

export type FoodItemEditorProps = {
    visible: boolean;
    /** The food item to edit, or null for a new one. */
    itemId: string | null;
    /** Pre-fills the name of a new item (the picker's search text). */
    initialName?: string;
    from: 'library' | 'picker';
    onSaved?: (item: FoodItem) => void;
    onClose: () => void;
};

/**
 * The full-screen form for one food item: create (itemId null) or edit, with Delete in edit mode. It covers the tab bar,
 * keeps its own Back handling and asks before throwing away typed changes. Mounted only while `visible`, so each opening
 * starts from the saved item.
 */
export function FoodItemEditor(props: FoodItemEditorProps) {
    if (!props.visible) return null;
    return <FoodItemEditorBody {...props} />;
}

function FoodItemEditorBody({ itemId, initialName, from, onSaved, onClose }: FoodItemEditorProps) {
    const { byId } = useFoodItems();
    const { live: liveMeals } = useMeals();
    const actions = useFoodActions();
    const item = itemId ? byId.get(itemId) : undefined;

    const [start] = useState(() => foodDraftFrom(item, initialName));
    const [draft, setDraft] = useState<FoodDraft>(start);
    const [busy, setBusy] = useState(false);
    const [discardOpen, setDiscardOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const servingRef = useRef<InputRef>(null);
    const kcalRef = useRef<InputRef>(null);

    const set = (patch: Partial<FoodDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const input = foodDraftToInput(draft);
    const errors = foodDraftErrors(draft);
    const dirty = !sameFoodDraft(draft, start);
    const canSave = input != null && (itemId == null || dirty);
    const usedIn = itemId ? liveMeals.filter((meal) => meal.items.some((line) => line.food_item_id === itemId)).length : 0;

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
        const saved = await actions.save(itemId, input, from);
        setBusy(false);
        if (!saved) return;
        hapticSuccess();
        onSaved?.(saved);
        onClose();
    };

    const remove = async () => {
        if (!itemId || busy) return;
        setBusy(true);
        const ok = await actions.remove(itemId);
        setBusy(false);
        if (!ok) return;
        setDeleteOpen(false);
        onClose();
    };

    return (
        <EditorFrame
            title={itemId ? 'Edit food item' : 'New food item'}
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
                        title="Delete food item?"
                        text={
                            usedIn > 0
                                ? `Used in ${usedIn} ${usedIn === 1 ? 'meal' : 'meals'}. They keep it, marked as removed.`
                                : 'It leaves your library. Plans you already made still show it.'
                        }
                        confirmLabel="Delete"
                        cancelLabel="Cancel"
                        backdropLabel="Cancel delete"
                        onConfirm={remove}
                        onCancel={() => setDeleteOpen(false)}
                    />
                </>
            }
        >
            <EditorCard>
                <TextField
                    label="Name"
                    value={draft.name}
                    onChangeText={(name) => set({ name })}
                    placeholder="Dal, 2 rotis, Apple"
                    maxLength={FOOD_NAME_MAX}
                    counter
                    autoFocus={itemId == null}
                    returnKeyType="next"
                    onSubmitEditing={() => servingRef.current?.focus()}
                />
                <TextField
                    label="Serving (optional)"
                    inputRef={servingRef}
                    value={draft.serving}
                    onChangeText={(serving) => set({ serving })}
                    placeholder="1 bowl"
                    maxLength={FOOD_SERVING_MAX}
                    counter
                    returnKeyType="next"
                    onSubmitEditing={() => kcalRef.current?.focus()}
                />
                <View className="flex-row gap-3">
                    <View className="flex-1">
                        <TextField
                            label="Calories"
                            suffix="kcal"
                            inputRef={kcalRef}
                            value={draft.kcal}
                            onChangeText={(text) => set({ kcal: cleanNumberText(text) })}
                            placeholder="0"
                            maxLength={7}
                            keyboardType="decimal-pad"
                            error={errors.kcal}
                            last
                        />
                    </View>
                    <View className="flex-1">
                        <TextField
                            label="Protein"
                            suffix="g"
                            value={draft.protein}
                            onChangeText={(text) => set({ protein: cleanNumberText(text) })}
                            placeholder="0"
                            maxLength={7}
                            keyboardType="decimal-pad"
                            error={errors.protein}
                            last
                        />
                    </View>
                </View>
                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-3 mx-1">
                    Per serving. Leave them empty if you don't know.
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
                    placeholder="Brand, how it's made, anything to remember"
                    maxLength={FOOD_NOTES_MAX}
                    counter
                    multiline
                    last
                />
            </EditorCard>

            {itemId ? <DangerButton label="Delete food item" Icon={Trash2} onPress={() => setDeleteOpen(true)} /> : null}
        </EditorFrame>
    );
}
