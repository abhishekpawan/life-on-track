import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { YinYang } from '../ui/YinYang';
import { useTheme } from '../../hooks/useTheme';

/** A library chip with nothing to show: the muted yin-yang, a short title and line, and one button that starts the fix. */
export function LibraryEmpty({ title, text, actionLabel, onAction, bottomInset }: {
    title: string;
    text: string;
    actionLabel: string;
    onAction: () => void;
    /** Keeps the block centred above the tab bar. */
    bottomInset: number;
}) {
    const { ink, onInk } = useTheme();
    return (
        <View className="flex-1 items-center justify-center px-10" style={{ paddingBottom: bottomInset }}>
            <View style={{ opacity: 0.35, marginBottom: 20 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <YinYang size={48} />
            </View>
            <Text className="text-xl font-bold text-gray-900 dark:text-white text-center mb-1.5">{title}</Text>
            <Text className="text-base text-gray-500 dark:text-gray-400 text-center leading-6">{text}</Text>
            <SpringPressable
                delayMs={0}
                onPress={onAction}
                className="h-12 px-6 rounded-full items-center justify-center mt-6"
                style={{ backgroundColor: ink }}
                accessibilityLabel={actionLabel}
            >
                <Text className="font-bold" style={{ color: onInk }}>{actionLabel}</Text>
            </SpringPressable>
        </View>
    );
}
