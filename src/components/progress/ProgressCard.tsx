import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';

/** The raised card every Progress block sits in (as Today's cards). */
export function ProgressCard({ children, accessibilityLabel }: { children: React.ReactNode; accessibilityLabel?: string }) {
    const { isDarkMode } = useTheme();
    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
            accessible={accessibilityLabel != null}
            accessibilityLabel={accessibilityLabel}
        >
            {children}
        </View>
    );
}
