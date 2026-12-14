import React, { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Search } from '../ui/icons';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { formatServings } from '../../utils/format';
import { MEAL_ITEMS_MAX } from '../../constants/limits';
import type { FoodItem } from '../../types/domain';
import { foodSubtitle, LIST_ROW_HEIGHT, matchesQuery, sortFavouritesFirst } from './libraryList';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

/**
 * "Add food" in the meal editor: a search over the live food items (favourites first), a "New food item" button that
 * carries the search text to the food editor, and a Done button. The sheet stays open while foods are added, so several go
 * in one visit; a food already in the meal shows its servings and one more is added on tap.
 */
export function AddFoodSheet({ visible, foods, servingsOf, full, onPick, onNew, onClose }: {
    visible: boolean;
    foods: FoodItem[];
    /** Servings of each food already in the meal. */
    servingsOf: Map<string, number>;
    /** The meal holds as many items as allowed: only foods already in it can be tapped. */
    full: boolean;
    onPick: (foodId: string) => void;
    onNew: (searchText: string) => void;
    onClose: () => void;
}) {
    const { ink, onInk, gray } = useTheme();
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();
    const [query, setQuery] = useState('');

    useEffect(() => {
        if (!visible) setQuery('');
    }, [visible]);

    const shown = sortFavouritesFirst(foods).filter((food) => matchesQuery(food.name, query));
    const text = query.trim();
    const height = Math.min(screenHeight * 0.78, screenHeight - keyboard - insets.top - 16);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Add food"
            subtitle={full ? `A meal holds up to ${MEAL_ITEMS_MAX} items` : undefined}
            backdropLabel="Close add food"
            style={{ height, marginBottom: keyboard }}
        >
            <View className="flex-row items-center rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-3 mb-2.5">
                <Search size={18} color={gray[400]} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search your foods"
                    placeholderTextColor={gray[400]}
                    returnKeyType="search"
                    autoCorrect={false}
                    className="flex-1 text-base text-gray-900 dark:text-white py-3 ml-2"
                    accessibilityLabel="Search your foods"
                />
            </View>

            <SpringPressable
                delayMs={0}
                onPress={() => onNew(text)}
                className="flex-row items-center h-12 px-3 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 mb-1"
                accessibilityLabel="New food item"
            >
                <Plus size={18} color={ink} />
                <Text className="font-semibold text-gray-900 dark:text-white ml-2" numberOfLines={1}>
                    {text ? `New food item "${text}"` : 'New food item'}
                </Text>
            </SpringPressable>

            <FlatList
                className="flex-1"
                data={shown}
                keyExtractor={(food) => food.id}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                getItemLayout={(_, index) => ({ length: LIST_ROW_HEIGHT, offset: LIST_ROW_HEIGHT * index, index })}
                ListEmptyComponent={
                    <Text className="text-center text-gray-500 dark:text-gray-400 mt-8 px-6 leading-6">
                        {foods.length === 0 ? 'No food items yet. Make your first one above.' : 'Nothing called that yet. Make it above.'}
                    </Text>
                }
                renderItem={({ item }) => {
                    const servings = servingsOf.get(item.id);
                    const blocked = full && servings == null;
                    return (
                        <SpringPressable
                            delayMs={0}
                            onPress={() => onPick(item.id)}
                            disabled={blocked}
                            className="flex-row items-center px-1"
                            style={{ height: LIST_ROW_HEIGHT, opacity: blocked ? 0.4 : 1 }}
                            accessibilityLabel={`Add ${item.name}`}
                        >
                            <View className="flex-1 mr-3">
                                <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={1}>{item.name}</Text>
                                {foodSubtitle(item) ? (
                                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{foodSubtitle(item)}</Text>
                                ) : null}
                            </View>
                            {servings != null ? (
                                <View className="h-8 min-w-8 px-2.5 rounded-full items-center justify-center" style={{ backgroundColor: ink }}>
                                    <Text className="text-sm font-bold" style={{ color: onInk }}>{`× ${formatServings(servings)}`}</Text>
                                </View>
                            ) : (
                                <View className="w-8 h-8 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800">
                                    <Plus size={16} color={ink} />
                                </View>
                            )}
                        </SpringPressable>
                    );
                }}
            />

            <SpringPressable
                delayMs={0}
                onPress={onClose}
                className="h-[52px] rounded-2xl items-center justify-center mt-3"
                style={{ backgroundColor: ink }}
                accessibilityLabel="Done"
            >
                <Text className="text-base font-bold" style={{ color: onInk }}>Done</Text>
            </SpringPressable>
        </BottomSheet>
    );
}
