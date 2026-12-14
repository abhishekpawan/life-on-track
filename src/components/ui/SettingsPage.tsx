import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ArrowLeft } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpringPressable } from './SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { useHomeIndicatorInset } from '../../hooks/useHomeIndicatorInset';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';

/**
 * The frame of the Profile page and any later settings page: the header (back arrow and title), and a scrolling page that runs
 * under the iPhone home indicator with room under its last card. `after` renders last, over the page (a bottom sheet).
 */
export function SettingsPage({ title, onBack, children, after }: {
    title: string;
    onBack: () => void;
    children: React.ReactNode;
    after?: React.ReactNode;
}) {
    const insets = useSafeAreaInsets();
    // iPhone: the page scrolls under the home indicator instead of stopping above it (see useHomeIndicatorInset).
    const homeInset = useHomeIndicatorInset();
    const { ink } = useTheme();

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950" style={{ marginBottom: -homeInset }}>
            <View
                className="flex-row items-center pb-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 z-20"
                style={{ paddingTop: Math.max(insets.top, 16), paddingHorizontal: SCREEN_PADDING_HORIZONTAL }}
            >
                <SpringPressable onPress={onBack} className="p-2 -ml-2 rounded-full" accessibilityRole="button" accessibilityLabel="Go back">
                    <ArrowLeft size={24} color={ink} />
                </SpringPressable>
                <Text className="text-xl font-bold text-gray-900 dark:text-white ml-2">{title}</Text>
            </View>

            <ScrollView
                className="flex-1"
                // Padding on the content, not the ScrollView: on the ScrollView it never reached the end and the last card sat on the edge.
                contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 24, paddingBottom: homeInset + 24 }}
                showsVerticalScrollIndicator={false}
            >
                {children}
            </ScrollView>

            {after}
        </View>
    );
}
