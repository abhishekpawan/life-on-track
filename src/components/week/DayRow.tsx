import React, { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Plus } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { CHIP_HEIGHT } from '../plan/EntryChip';
import { useTheme } from '../../hooks/useTheme';
import { layoutChange } from '../../utils/motion';

const LABEL_WIDTH = 76;

interface DayRowProps {
    label: string;
    /** The first row of a card sits straight under the header, without the hairline. */
    first: boolean;
    /** The chips of the row. */
    children: ReactNode;
    count: number;
    /** Shown muted before the + when the row is empty (a past day's "Rest"). */
    emptyText?: string;
    addLabel: string;
    onAdd: () => void;
}

/** One row of a day card: its label, the chips, and the dashed + (with "Add" while the row is empty and has no empty text). */
export function DayRow({ label, first, children, count, emptyText, addLabel, onAdd }: DayRowProps) {
    const { gray, isDarkMode } = useTheme();
    const muted = isDarkMode ? gray[400] : gray[500];
    const showEmptyText = count === 0 && !!emptyText;
    const showAdd = count === 0 && !emptyText;
    return (
        <View
            className={`flex-row items-start py-3 border-gray-100 dark:border-gray-800 ${first ? 'mt-2.5' : ''}`}
            style={{ borderTopWidth: first ? 0 : 1 }}
        >
            <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400" style={{ width: LABEL_WIDTH, paddingTop: 8 }}>
                {label}
            </Text>
            <View className="flex-1 flex-row flex-wrap items-center" style={{ gap: 6 }}>
                {children}
                {showEmptyText ? <Text className="text-sm text-gray-400 dark:text-gray-500 mr-1">{emptyText}</Text> : null}
                {/* The + slides along when chips are added or removed before it. */}
                <Animated.View layout={layoutChange}>
                    <SpringPressable
                        delayMs={0}
                        onPress={onAdd}
                        accessibilityLabel={addLabel}
                        className="flex-row items-center justify-center rounded-full border border-dashed border-gray-300 dark:border-gray-600"
                        style={{ height: CHIP_HEIGHT, minWidth: CHIP_HEIGHT, paddingHorizontal: showAdd ? 12 : 0 }}
                    >
                        <Plus size={15} color={muted} />
                        {showAdd ? <Text className="text-sm font-medium text-gray-500 dark:text-gray-400 ml-1">Add</Text> : null}
                    </SpringPressable>
                </Animated.View>
            </View>
        </View>
    );
}
