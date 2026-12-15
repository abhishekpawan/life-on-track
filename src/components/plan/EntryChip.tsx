import React from 'react';
import { Text, View } from 'react-native';
import { Check, CircleDashed, Dumbbell, StickyNote, Utensils } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import type { PlanEntryKind, SessionStatus } from '../../types/domain';

export const CHIP_HEIGHT = 32;

const STATUS_WORD: Record<SessionStatus, string> = { done: 'done', partial: 'partly done', skipped: 'skipped' };

interface EntryChipProps {
    title: string;
    /** The meal, food item or workout behind it was removed: still shown by name, muted and struck through. */
    removed?: boolean;
    kind: PlanEntryKind;
    /** A planned workout's check-off (Week): done a check before the title, partial a dashed circle, skipped a muted title. */
    status?: SessionStatus;
    onPress?: () => void;
}

/**
 * One planned or eaten entry as a compact chip (Week's cards, Today's slot cards). A meal is semibold with a small utensils
 * icon, a workout semibold with a dumbbell, a food item plain, a note italic with a sticky note. Pressable only when `onPress`
 * is given. A fixed height, so rows of chips wrap evenly in a flex-wrap row.
 */
export function EntryChip({ title, removed = false, kind, status, onPress }: EntryChipProps) {
    const { gray, isDarkMode, success } = useTheme();
    const muted = removed || status === 'skipped';
    const iconColor = muted ? gray[400] : isDarkMode ? gray[300] : gray[600];
    const Icon = kind === 'meal' ? Utensils : kind === 'workout' ? Dumbbell : kind === 'note' ? StickyNote : null;
    const weight = kind === 'meal' || kind === 'workout' ? 'font-semibold' : 'font-medium';

    const body = (
        <View
            className="flex-row items-center rounded-full bg-gray-100 dark:bg-gray-800 px-3"
            style={{ height: CHIP_HEIGHT, maxWidth: '100%' }}
        >
            {status === 'done' ? <Check size={14} color={success} strokeWidth={3} style={{ marginRight: 5 }} /> : null}
            {status === 'partial' ? <CircleDashed size={14} color={success} strokeWidth={2.5} style={{ marginRight: 5 }} /> : null}
            {Icon ? <Icon size={13} color={iconColor} style={{ marginRight: 6 }} /> : null}
            <Text
                numberOfLines={1}
                className={`text-sm shrink ${weight} ${kind === 'note' ? 'italic' : ''} ${
                    muted ? 'text-gray-400 dark:text-gray-500' : 'text-gray-800 dark:text-gray-100'
                } ${removed ? 'line-through' : ''}`}
            >
                {title}
            </Text>
        </View>
    );

    if (!onPress) return body;
    const label = removed ? `${title}, removed` : status ? `${title}, ${STATUS_WORD[status]}` : title;
    return (
        <SpringPressable delayMs={0} onPress={onPress} style={{ maxWidth: '100%' }} accessibilityLabel={label}>
            {body}
        </SpringPressable>
    );
}
