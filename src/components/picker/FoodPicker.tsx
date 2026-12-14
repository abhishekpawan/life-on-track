import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { Search, X } from '../ui/icons';
import { FoodItemEditor } from '../library/FoodItemEditor';
import { MealEditor } from '../library/MealEditor';
import { NoteForm } from './NoteForm';
import { FoodPickRow, MealPickRow, NewPickRow } from './PickerRows';
import { PICKER_ROW_HEIGHT, pickerFoods, pickerMeals } from './pickerList';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useSheetBack } from '../plan/useSheetBack';
import { useFoodItems, useMeals } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import type { FoodChoice, FoodItem, FoodSlot, Meal } from '../../types/domain';

type Segment = 'meals' | 'foods' | 'note';
type Row = { type: 'new' } | { type: 'meal'; meal: Meal } | { type: 'food'; food: FoodItem };
type Creating = { kind: 'meal' | 'food'; name: string } | null;

export interface FoodPickerProps {
    visible: boolean;
    /** e.g. "Lunch · Tue 16". */
    title: string;
    /** The slot being planned: meals suited to it come first and the new meal starts with it. Null when there is none. */
    slot: FoodSlot | null;
    allowNote: boolean;
    /** What was picked. The picker calls no action itself and does not close itself: the parent decides what a pick means. */
    onPick: (choice: FoodChoice) => void;
    onClose: () => void;
}

/**
 * The add sheet: Meals / Food items / Note, a search box and a list (favourites first, then the meals that suit the slot, then
 * A to Z). "New meal" and "New food item" open the full-screen editors on top and pick what was saved at once.
 */
export function FoodPicker({ visible, title, slot, allowNote, onPick, onClose }: FoodPickerProps) {
    const { height: screenHeight } = useWindowDimensions();
    const { top } = useSafeAreaInsets();
    const keyboard = useKeyboardHeight();
    const [creating, setCreating] = useState<Creating>(null);
    const lastPick = useRef(0);
    useSheetBack(visible, onClose);

    // About 75% of the screen; with the keyboard up, what is left above it.
    const height = Math.min(Math.round(screenHeight * 0.75), screenHeight - keyboard - top - 24);

    // A second tap while the sheet is still sliding away must not add twice.
    const pick = (choice: FoodChoice) => {
        const now = Date.now();
        if (now - lastPick.current < 700) return;
        lastPick.current = now;
        setCreating(null);
        onPick(choice);
    };

    return (
        <>
            <BottomSheet visible={visible} onClose={onClose} title={title} backdropLabel="Close the picker" style={{ height, marginBottom: keyboard }}>
                <PickerBody slot={slot} allowNote={allowNote} onPick={pick} onCreate={(kind, name) => setCreating({ kind, name })} />
            </BottomSheet>
            <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 120 }]}>
                <MealEditor
                    visible={creating?.kind === 'meal'}
                    mealId={null}
                    initialName={creating?.name || undefined}
                    initialSlots={slot ? [slot] : undefined}
                    from="picker"
                    onSaved={(mealId) => pick({ kind: 'meal', meal_id: mealId })}
                    onClose={() => setCreating(null)}
                />
                <FoodItemEditor
                    visible={creating?.kind === 'food'}
                    itemId={null}
                    initialName={creating?.name || undefined}
                    from="picker"
                    onSaved={(item) => pick({ kind: 'food', food_item_id: item.id, servings: 1 })}
                    onClose={() => setCreating(null)}
                />
            </View>
        </>
    );
}

/** The sheet's content. It is mounted afresh each time the sheet opens, so the search and the segment start clean. */
function PickerBody({ slot, allowNote, onPick, onCreate }: {
    slot: FoodSlot | null;
    allowNote: boolean;
    onPick: (choice: FoodChoice) => void;
    onCreate: (kind: 'meal' | 'food', name: string) => void;
}) {
    const { gray, isDarkMode } = useTheme();
    const meals = useMeals();
    const foods = useFoodItems();
    const [segment, setSegment] = useState<Segment>('meals');
    const [search, setSearch] = useState('');

    const options: SegmentedOption<Segment>[] = [
        { value: 'meals', label: 'Meals' },
        { value: 'foods', label: 'Food items' },
        ...(allowNote ? [{ value: 'note' as const, label: 'Note' }] : []),
    ];
    const isMeals = segment === 'meals';
    const rows: Row[] = isMeals
        ? [{ type: 'new' }, ...pickerMeals(meals.live, slot, search).map((meal): Row => ({ type: 'meal', meal }))]
        : [{ type: 'new' }, ...pickerFoods(foods.live, search).map((food): Row => ({ type: 'food', food }))];
    const hasMatches = rows.length > 1;
    const loading = isMeals ? meals.isLoading : foods.isLoading;
    const what = isMeals ? 'meals' : 'food items';
    const muted = isDarkMode ? gray[400] : gray[500];

    return (
        <View className="flex-1">
            <SegmentedControl options={options} value={segment} onChange={setSegment} />
            {segment === 'note' ? (
                <View className="mt-3">
                    <NoteForm onAdd={(note) => onPick({ kind: 'note', note })} />
                </View>
            ) : (
                <>
                    <View className="flex-row items-center rounded-xl bg-gray-100 dark:bg-gray-800 px-3 mt-3 mb-1" style={{ height: 44 }}>
                        <Search size={16} color={muted} />
                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder={`Search ${what}`}
                            placeholderTextColor={isDarkMode ? gray[500] : gray[400]}
                            className="flex-1 ml-2 text-base text-gray-900 dark:text-white py-1"
                            autoCorrect={false}
                            returnKeyType="search"
                            accessibilityLabel={`Search ${what}`}
                        />
                        {search.length > 0 ? (
                            <SpringPressable delayMs={0} onPress={() => setSearch('')} hitSlop={8} className="p-1" accessibilityLabel="Clear search">
                                <X size={15} color={muted} />
                            </SpringPressable>
                        ) : null}
                    </View>
                    <FlatList
                        data={rows}
                        keyExtractor={(row) => (row.type === 'new' ? 'new' : row.type === 'meal' ? row.meal.id : row.food.id)}
                        getItemLayout={(_, index) => ({ length: PICKER_ROW_HEIGHT, offset: PICKER_ROW_HEIGHT * index, index })}
                        keyboardShouldPersistTaps="handled"
                        initialNumToRender={12}
                        style={{ flex: 1 }}
                        renderItem={({ item }) => {
                            if (item.type === 'new') {
                                return <NewPickRow what={isMeals ? 'meal' : 'food item'} typed={search} onPress={() => onCreate(isMeals ? 'meal' : 'food', search.trim())} />;
                            }
                            if (item.type === 'meal') {
                                return <MealPickRow meal={item.meal} foods={foods.byId} slot={slot} onPick={() => onPick({ kind: 'meal', meal_id: item.meal.id })} />;
                            }
                            return <FoodPickRow food={item.food} onPick={() => onPick({ kind: 'food', food_item_id: item.food.id, servings: 1 })} />;
                        }}
                        ListFooterComponent={
                            hasMatches || loading ? undefined : (
                                <Text className="text-sm text-gray-500 dark:text-gray-400 text-center px-6 py-6">
                                    {search.trim() ? `No ${what} match “${search.trim()}”.` : `No ${what} yet. Add your first one above.`}
                                </Text>
                            )
                        }
                    />
                </>
            )}
        </View>
    );
}
