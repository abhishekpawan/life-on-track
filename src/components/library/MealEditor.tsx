import React, { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Plus, Trash2 } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useFoodItems, useMealActions, useMeals } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import { hapticSuccess } from '../../utils/haptics';
import { MEAL_ITEMS_MAX, MEAL_NAME_MAX, MEAL_NOTES_MAX } from '../../constants/limits';
import type { FoodSlot } from '../../types/domain';
import { AddFoodSheet } from './AddFoodSheet';
import { ConfirmSheet } from './ConfirmSheet';
import { DangerButton, EditorCard, FavouriteRow, FieldLabel, TextField } from './editorParts';
import { EditorFrame } from './EditorFrame';
import { FoodItemEditor } from './FoodItemEditor';
import { totalLine } from './libraryList';
import { MealItemRows } from './MealItemRows';
import { addLine, mealDraftFrom, mealDraftToInput, sameMealDraft, stepServings, toggleSlot, type MealDraft } from './mealDraft';
import { SlotChips } from './SlotChips';

export type MealEditorProps = {
    visible: boolean;
    /** The meal to edit, or null for a new one. */
    mealId: string | null;
    /** Pre-fills the name of a new meal (the picker's search text). */
    initialName?: string;
    /** Pre-picks "Good for" on a new meal (the slot the picker was opened for). */
    initialSlots?: FoodSlot[];
    from: 'library' | 'picker';
    onSaved?: (mealId: string) => void;
    onClose: () => void;
};

/**
 * The full-screen form for one meal: name, the slots it suits, its food items with servings, notes, favourite, and Delete in
 * edit mode. "Add food" opens a searchable sheet with "New food item" inside it, so a meal can be built without leaving.
 * Mounted only while `visible`, so each opening starts from the saved meal.
 */
export function MealEditor(props: MealEditorProps) {
    if (!props.visible) return null;
    return <MealEditorBody {...props} />;
}

function MealEditorBody({ mealId, initialName, initialSlots, from, onSaved, onClose }: MealEditorProps) {
    const { gray } = useTheme();
    const { byId: meals } = useMeals();
    const { byId: foods, live: liveFoods } = useFoodItems();
    const actions = useMealActions();

    const [start] = useState(() => mealDraftFrom(mealId ? meals.get(mealId) : undefined, initialName, initialSlots));
    const [draft, setDraft] = useState<MealDraft>(start);
    const [busy, setBusy] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const [newFood, setNewFood] = useState<string | null>(null);
    const [discardOpen, setDiscardOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const set = (patch: Partial<MealDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const addFood = (foodId: string) => setDraft((d) => ({ ...d, items: addLine(d.items, foodId) }));
    const input = mealDraftToInput(draft);
    const dirty = !sameMealDraft(draft, start);
    const canSave = input != null && (mealId == null || dirty);
    const total = totalLine(draft.items, foods);
    const servingsOf = new Map(draft.items.map((line) => [line.food_item_id, line.servings]));
    const full = draft.items.length >= MEAL_ITEMS_MAX;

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
        const id = await actions.save(mealId, input, from);
        setBusy(false);
        if (!id) return;
        hapticSuccess();
        onSaved?.(id);
        onClose();
    };

    const remove = async () => {
        if (!mealId || busy) return;
        setBusy(true);
        const ok = await actions.remove(mealId);
        setBusy(false);
        if (!ok) return;
        setDeleteOpen(false);
        onClose();
    };

    const openNewFood = (text: string) => {
        Keyboard.dismiss();
        setNewFood(text);
    };

    return (
        <EditorFrame
            title={mealId ? 'Edit meal' : 'New meal'}
            canSave={canSave}
            saving={busy}
            onSave={save}
            onBack={onBack}
            sheets={
                <>
                    <AddFoodSheet
                        visible={addOpen}
                        foods={liveFoods}
                        servingsOf={servingsOf}
                        full={full}
                        onPick={addFood}
                        onNew={openNewFood}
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
                        title="Delete meal?"
                        text="It leaves your library. Plans you already made still show it."
                        confirmLabel="Delete"
                        cancelLabel="Cancel"
                        backdropLabel="Cancel delete"
                        onConfirm={remove}
                        onCancel={() => setDeleteOpen(false)}
                    />
                    <FoodItemEditor
                        visible={newFood != null}
                        itemId={null}
                        initialName={newFood ?? undefined}
                        from="picker"
                        onSaved={(item) => addFood(item.id)}
                        onClose={() => setNewFood(null)}
                    />
                </>
            }
        >
            <EditorCard>
                <TextField
                    label="Name"
                    value={draft.name}
                    onChangeText={(name) => set({ name })}
                    placeholder="Dal rice, Oats and fruit"
                    maxLength={MEAL_NAME_MAX}
                    counter
                    autoFocus={mealId == null && !initialName}
                    returnKeyType="done"
                />
                <FieldLabel>Good for</FieldLabel>
                <SlotChips value={draft.slots} onToggle={(slot) => setDraft((d) => ({ ...d, slots: toggleSlot(d.slots, slot) }))} />
            </EditorCard>

            <EditorCard>
                <FieldLabel note={draft.items.length >= MEAL_ITEMS_MAX - 6 ? `${draft.items.length}/${MEAL_ITEMS_MAX}` : undefined}>Items</FieldLabel>
                {draft.items.length === 0 ? (
                    <Text className="text-gray-500 dark:text-gray-400 mx-1 mt-1 mb-3 leading-6">Nothing here yet. Add the foods this meal is made of.</Text>
                ) : (
                    <MealItemRows
                        items={draft.items}
                        foods={foods}
                        onStep={(index, direction) =>
                            setDraft((d) => ({
                                ...d,
                                items: d.items.map((line, i) => (i === index ? { ...line, servings: stepServings(line.servings, direction) } : line)),
                            }))
                        }
                        onRemove={(index) => setDraft((d) => ({ ...d, items: d.items.filter((_, i) => i !== index) }))}
                    />
                )}
                <SpringPressable
                    delayMs={0}
                    onPress={() => setAddOpen(true)}
                    className="flex-row items-center justify-center h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 mt-1"
                    accessibilityLabel="Add food"
                >
                    <Plus size={18} color={gray[500]} />
                    <Text className="font-semibold text-gray-900 dark:text-white ml-2">Add food</Text>
                </SpringPressable>
                {total ? (
                    <View className="flex-row items-center justify-between mt-4 mx-1">
                        <Text className="text-sm text-gray-500 dark:text-gray-400">Total</Text>
                        <Text className="text-sm font-bold text-gray-900 dark:text-white">{total}</Text>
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
                    placeholder="How it's made, when you have it"
                    maxLength={MEAL_NOTES_MAX}
                    counter
                    multiline
                    last
                />
            </EditorCard>

            {mealId ? <DangerButton label="Delete meal" Icon={Trash2} onPress={() => setDeleteOpen(true)} /> : null}
        </EditorFrame>
    );
}
