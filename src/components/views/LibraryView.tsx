import React, { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Plus } from '../ui/icons';
import { ScreenHeader } from '../nav/ScreenHeader';
import { useTabBarInset } from '../nav/tabBarInset';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { YinYang } from '../ui/YinYang';
import { FoodItemEditor } from '../library/FoodItemEditor';
import { LibraryEmpty } from '../library/LibraryEmpty';
import { LibraryRow, type LibraryRowData } from '../library/LibraryRow';
import { LibrarySearch } from '../library/LibrarySearch';
import { LIST_ROW_HEIGHT, foodSubtitle, matchesQuery, mealSubtitle, sortFavouritesFirst } from '../library/libraryList';
import { MealEditor } from '../library/MealEditor';
import { useFoodActions, useFoodItems, useMealActions, useMeals } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import { ROUND_BUTTON_PRESSED_SCALE, SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';

type Chip = 'foods' | 'meals';

/** The chips along the top. M2 adds Exercises and Workouts here, with their list and editor below. */
const CHIPS: SegmentedOption<Chip>[] = [
    { value: 'foods', label: 'Foods' },
    { value: 'meals', label: 'Meals' },
];

/** Per chip: what the empty state, the search and the new-item button say. */
const COPY: Record<Chip, { title: string; text: string; first: string; search: string; add: string; noun: string }> = {
    foods: {
        title: 'No food items yet',
        text: 'The things you eat: dal, 2 rotis, an apple.',
        first: 'Add your first food',
        search: 'Search foods',
        add: 'Add food item',
        noun: 'food item',
    },
    meals: {
        title: 'No meals yet',
        text: 'Put foods together into a meal you can plan in one tap.',
        first: 'Make your first meal',
        search: 'Search meals',
        add: 'Add meal',
        noun: 'meal',
    },
};

/** The editor that is open: which chip's, the item (null = a new one) and the name a new one starts with. */
type Editing = { chip: Chip; id: string | null; name?: string };

/** Library: your foods and meals, one chip each. M2 adds exercises and workouts. */
export default function LibraryView() {
    const tabBarInset = useTabBarInset();
    const { ink, onInk } = useTheme();
    const [chip, setChip] = useState<Chip>('foods');
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState<Editing | null>(null);

    const foods = useFoodItems();
    const meals = useMeals();
    const foodActions = useFoodActions();
    const mealActions = useMealActions();

    const rows: LibraryRowData[] =
        chip === 'foods'
            ? sortFavouritesFirst(foods.live)
                  .filter((item) => matchesQuery(item.name, query))
                  .map((item) => ({ id: item.id, name: item.name, subtitle: foodSubtitle(item), favourite: item.is_favourite }))
            : sortFavouritesFirst(meals.live)
                  .filter((meal) => matchesQuery(meal.name, query))
                  .map((meal) => ({ id: meal.id, name: meal.name, subtitle: mealSubtitle(meal, foods.byId), favourite: meal.is_favourite }));
    const total = chip === 'foods' ? foods.live.length : meals.live.length;
    const loading = chip === 'foods' ? foods.isLoading : meals.isLoading;
    const copy = COPY[chip];
    const text = query.trim();

    const changeChip = (next: Chip) => {
        setChip(next);
        setQuery('');
    };
    const toggleFavourite = (id: string, on: boolean) => {
        void (chip === 'foods' ? foodActions.setFavourite(id, on) : mealActions.setFavourite(id, on));
    };

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScreenHeader
                title="Library"
                right={
                    <SpringPressable
                        delayMs={0}
                        pressedScale={ROUND_BUTTON_PRESSED_SCALE}
                        onPress={() => setEditing({ chip, id: null })}
                        className="w-11 h-11 rounded-full items-center justify-center"
                        style={{ backgroundColor: ink }}
                        accessibilityLabel={copy.add}
                    >
                        <Plus size={22} color={onInk} />
                    </SpringPressable>
                }
            />
            <View style={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL }}>
                <SegmentedControl options={CHIPS} value={chip} onChange={changeChip} />
                {total > 0 || query ? (
                    <View className="mt-3 mb-3">
                        <LibrarySearch value={query} onChangeText={setQuery} placeholder={copy.search} />
                    </View>
                ) : (
                    <View className="h-3" />
                )}
            </View>

            {total === 0 ? (
                loading ? (
                    <View className="flex-1 items-center justify-center" style={{ paddingBottom: tabBarInset }}>
                        <YinYang size={40} spinning />
                    </View>
                ) : (
                    <LibraryEmpty
                        title={copy.title}
                        text={copy.text}
                        actionLabel={copy.first}
                        bottomInset={tabBarInset}
                        onAction={() => setEditing({ chip, id: null })}
                    />
                )
            ) : rows.length === 0 ? (
                <LibraryEmpty
                    title="No matches"
                    text={`Nothing called "${text}" in your ${chip}.`}
                    actionLabel={`New ${copy.noun}`}
                    bottomInset={tabBarInset}
                    onAction={() => setEditing({ chip, id: null, name: text })}
                />
            ) : (
                <FlatList
                    data={rows}
                    keyExtractor={(row) => row.id}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    getItemLayout={(_, index) => ({ length: LIST_ROW_HEIGHT, offset: LIST_ROW_HEIGHT * index, index })}
                    contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 4, paddingBottom: tabBarInset + 16 }}
                    renderItem={({ item }) => (
                        <LibraryRow row={item} onOpen={(id) => setEditing({ chip, id })} onToggleFavourite={toggleFavourite} />
                    )}
                    ListFooterComponent={
                        <Text className="text-center text-xs text-gray-500 dark:text-gray-400 mt-2">
                            {rows.length} {rows.length === 1 ? copy.noun : `${copy.noun}s`}
                        </Text>
                    }
                />
            )}

            <FoodItemEditor
                visible={editing?.chip === 'foods'}
                itemId={editing?.id ?? null}
                initialName={editing?.name}
                from="library"
                onClose={() => setEditing(null)}
            />
            <MealEditor
                visible={editing?.chip === 'meals'}
                mealId={editing?.id ?? null}
                initialName={editing?.name}
                from="library"
                onClose={() => setEditing(null)}
            />
        </View>
    );
}
