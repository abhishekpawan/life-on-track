import React, { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Plus } from '../ui/icons';
import { ScreenHeader } from '../nav/ScreenHeader';
import { useTabBarInset } from '../nav/tabBarInset';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { YinYang } from '../ui/YinYang';
import { ExerciseEditor } from '../library/ExerciseEditor';
import { FoodItemEditor } from '../library/FoodItemEditor';
import { LibraryEmpty } from '../library/LibraryEmpty';
import { LibraryRow } from '../library/LibraryRow';
import { LibrarySearch } from '../library/LibrarySearch';
import { CHIPS, COPY, type Chip, type Editing } from '../library/libraryChips';
import { LIST_ROW_HEIGHT } from '../library/libraryList';
import { MealEditor } from '../library/MealEditor';
import { useLibraryList } from '../library/useLibraryList';
import { WorkoutEditor } from '../library/WorkoutEditor';
import { useStaggerIn } from '../../hooks/useStaggerIn';
import { useTheme } from '../../hooks/useTheme';
import { ROUND_BUTTON_PRESSED_SCALE, SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';

/** Library: your foods, meals, exercises and workouts, one chip each. */
export default function LibraryView() {
    const tabBarInset = useTabBarInset();
    const { ink, onInk } = useTheme();
    const [chip, setChip] = useState<Chip>('foods');
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState<Editing | null>(null);

    const { rows, total, loading, setFavourite } = useLibraryList(chip, query);
    const enter = useStaggerIn(!loading);
    const copy = COPY[chip];
    const text = query.trim();

    const changeChip = (next: Chip) => {
        setChip(next);
        setQuery('');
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
                    renderItem={({ item, index }) => (
                        <Animated.View entering={enter(index)}>
                            <LibraryRow row={item} onOpen={(id) => setEditing({ chip, id })} onToggleFavourite={setFavourite} />
                        </Animated.View>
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
            <ExerciseEditor
                visible={editing?.chip === 'exercises'}
                exerciseId={editing?.id ?? null}
                initialName={editing?.name}
                from="library"
                onClose={() => setEditing(null)}
            />
            <WorkoutEditor
                visible={editing?.chip === 'workouts'}
                workoutId={editing?.id ?? null}
                initialName={editing?.name}
                from="library"
                onClose={() => setEditing(null)}
            />
        </View>
    );
}
