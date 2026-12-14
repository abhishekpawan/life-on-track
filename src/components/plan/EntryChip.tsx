import React from 'react';
import { Text, View } from 'react-native';
import { StickyNote, Utensils } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import type { PlanEntryKind } from '../../types/domain';

export const CHIP_HEIGHT = 32;

interface EntryChipProps {
    title: string;
    /** The meal or food item behind it was removed: still shown by name, muted and struck through. */
    removed?: boolean;
    kind: PlanEntryKind;
    onPress?: () => void;
}

/**
 * One planned or eaten entry as a compact chip (Week's cards, Today's slot cards). A meal is semibold with a small utensils
 * icon, a food item plain, a note italic with a sticky note. Pressable only when `onPress` is given. A fixed height, so rows of
 * chips wrap evenly in a flex-wrap row.
 */
export function EntryChip({ title, removed = false, kind, onPress }: EntryChipProps) {
    const { gray, isDarkMode } = useTheme();
    const iconColor = removed ? gray[400] : isDarkMode ? gray[300] : gray[600];
    const Icon = kind === 'meal' ? Utensils : kind === 'note' ? StickyNote : null;
    const weight = kind === 'meal' ? 'font-semibold' : 'font-medium';

    const body = (
        <View
            className="flex-row items-center rounded-full bg-gray-100 dark:bg-gray-800 px-3"
            style={{ height: CHIP_HEIGHT, maxWidth: '100%' }}
        >
            {Icon ? <Icon size={13} color={iconColor} style={{ marginRight: 6 }} /> : null}
            <Text
                numberOfLines={1}
                className={`text-sm shrink ${weight} ${kind === 'note' ? 'italic' : ''} ${
                    removed ? 'text-gray-400 dark:text-gray-500 line-through' : 'text-gray-800 dark:text-gray-100'
                }`}
            >
                {title}
            </Text>
        </View>
    );

    if (!onPress) return body;
    return (
        <SpringPressable delayMs={0} onPress={onPress} style={{ maxWidth: '100%' }} accessibilityLabel={removed ? `${title}, removed` : title}>
            {body}
        </SpringPressable>
    );
}
