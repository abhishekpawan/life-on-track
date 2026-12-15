import React, { useRef, useState } from 'react';
import { FlatList, Image, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { Search, X } from '../ui/icons';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme } from '../../hooks/useTheme';
import { catalogueFrames, searchCatalogue } from '../../data/catalogue';
import type { CatalogueExercise } from '../../types/domain';
import { pickerLine } from './demoText';

/** Each row of the list is this tall (dp), so the list can jump to any place without measuring. */
const ROW_HEIGHT = 64;
const THUMB = 48;

/**
 * The catalogue as a sheet: a search box and every exercise with its first drawing, name, main muscle and equipment. A row
 * whose id is in `takenIds` (already linked to one of the user's exercises) says "Added" and does nothing. A pick goes to
 * `onPick`; the sheet does not close itself, the parent decides what a pick means.
 */
export function CataloguePicker({ visible, takenIds, onPick, onClose }: {
    visible: boolean;
    takenIds: ReadonlySet<string>;
    onPick: (entry: CatalogueExercise) => void;
    onClose: () => void;
}) {
    const { height: screenHeight } = useWindowDimensions();
    const { top } = useSafeAreaInsets();
    const keyboard = useKeyboardHeight();
    const lastPick = useRef(0);

    // About 75% of the screen; with the keyboard up, what is left above it.
    const height = Math.min(Math.round(screenHeight * 0.75), screenHeight - keyboard - top - 24);

    // A second tap while the sheet is still sliding away must not pick twice.
    const pick = (entry: CatalogueExercise) => {
        const now = Date.now();
        if (now - lastPick.current < 700) return;
        lastPick.current = now;
        onPick(entry);
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} title="Exercise catalogue" backdropLabel="Close the catalogue" style={{ height, marginBottom: keyboard }}>
            <PickerBody takenIds={takenIds} onPick={pick} />
        </BottomSheet>
    );
}

/** The sheet's content, mounted afresh each time the sheet opens, so the search starts empty. */
function PickerBody({ takenIds, onPick }: { takenIds: ReadonlySet<string>; onPick: (entry: CatalogueExercise) => void }) {
    const { gray, isDarkMode } = useTheme();
    const [search, setSearch] = useState('');
    const rows = searchCatalogue(search);
    const muted = isDarkMode ? gray[400] : gray[500];

    return (
        <View className="flex-1">
            <View className="flex-row items-center rounded-xl bg-gray-100 dark:bg-gray-800 px-3 mb-1" style={{ height: 44 }}>
                <Search size={16} color={muted} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search exercises"
                    placeholderTextColor={isDarkMode ? gray[500] : gray[400]}
                    className="flex-1 ml-2 text-base text-gray-900 dark:text-white py-1"
                    autoCorrect={false}
                    returnKeyType="search"
                    accessibilityLabel="Search the catalogue"
                />
                {search.length > 0 ? (
                    <SpringPressable delayMs={0} onPress={() => setSearch('')} hitSlop={8} className="p-1" accessibilityLabel="Clear search">
                        <X size={15} color={muted} />
                    </SpringPressable>
                ) : null}
            </View>
            <FlatList
                data={rows}
                keyExtractor={(entry) => entry.id}
                getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={12}
                style={{ flex: 1 }}
                renderItem={({ item }) => <CatalogueRow entry={item} taken={takenIds.has(item.id)} onPick={() => onPick(item)} />}
                ListFooterComponent={
                    rows.length > 0 ? undefined : (
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center px-6 py-6">
                            {search.trim() ? `Nothing matches “${search.trim()}”.` : 'No exercises in the catalogue.'}
                        </Text>
                    )
                }
            />
        </View>
    );
}

function CatalogueRow({ entry, taken, onPick }: { entry: CatalogueExercise; taken: boolean; onPick: () => void }) {
    const first = catalogueFrames(entry.id)[0];
    const body = (
        <>
            <View className="bg-white border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden mr-3" style={{ width: THUMB, height: THUMB }}>
                {first != null ? <Image source={first} resizeMode="contain" style={{ width: THUMB, height: THUMB }} /> : null}
            </View>
            <View className="flex-1 pr-3">
                <Text numberOfLines={1} className={`text-base font-semibold ${taken ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>{entry.name}</Text>
                <Text numberOfLines={1} className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{pickerLine(entry)}</Text>
            </View>
            {taken ? <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">Added</Text> : null}
        </>
    );
    const shell = 'flex-row items-center px-3 border-b border-gray-100 dark:border-gray-800';
    if (taken) {
        return (
            <View className={shell} style={{ height: ROW_HEIGHT }} accessible accessibilityLabel={`${entry.name}, already added`}>
                {body}
            </View>
        );
    }
    return (
        <SpringPressable delayMs={0} onPress={onPick} accessibilityLabel={`Pick ${entry.name}`} className={shell} style={{ height: ROW_HEIGHT }}>
            {body}
        </SpringPressable>
    );
}
