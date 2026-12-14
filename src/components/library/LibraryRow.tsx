import React from 'react';
import { Text, View } from 'react-native';
import { Star } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';
import { LIST_ROW_HEIGHT } from './libraryList';

export type LibraryRowData = { id: string; name: string; subtitle: string; favourite: boolean };

/**
 * One library row, exactly `LIST_ROW_HEIGHT` tall (8 of it the gap under the card, so the list can skip measuring): a card with the name, a muted line under
 * it, and a star that toggles favourite without opening the editor.
 */
export function LibraryRow({ row, onOpen, onToggleFavourite }: {
    row: LibraryRowData;
    onOpen: (id: string) => void;
    onToggleFavourite: (id: string, on: boolean) => void;
}) {
    const { ink, gray, isDarkMode } = useTheme();
    return (
        <View style={{ height: LIST_ROW_HEIGHT, paddingBottom: 8 }}>
            <SpringPressable
                delayMs={0}
                onPress={() => onOpen(row.id)}
                className="flex-1 flex-row items-center rounded-[20px] border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 pl-4 pr-1"
                style={!isDarkMode ? CARD_SHADOW : undefined}
                accessibilityLabel={row.subtitle ? `${row.name}. ${row.subtitle}` : row.name}
                accessibilityHint="Opens the editor"
            >
                <View className="flex-1 mr-2">
                    <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={1}>{row.name}</Text>
                    {row.subtitle ? (
                        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{row.subtitle}</Text>
                    ) : null}
                </View>
                <SpringPressable
                    delayMs={0}
                    onPress={() => onToggleFavourite(row.id, !row.favourite)}
                    className="w-11 h-11 items-center justify-center"
                    accessibilityLabel={row.favourite ? 'Remove from favourites' : 'Make favourite'}
                    accessibilityState={{ selected: row.favourite }}
                >
                    <Star size={20} color={row.favourite ? ink : gray[400]} fill={row.favourite ? ink : 'none'} />
                </SpringPressable>
            </SpringPressable>
        </View>
    );
}
