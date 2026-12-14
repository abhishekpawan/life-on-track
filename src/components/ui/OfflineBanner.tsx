import React from 'react';
import { Text, View } from 'react-native';
import { WifiOff } from './icons';
import { useIsOffline } from '../../hooks/useIsOffline';
import { useTheme } from '../../hooks/useTheme';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';

/** A slim notice under a screen's header while there is no internet. The saved data stays readable; changes need an internet connection. */
export function OfflineBanner() {
    const offline = useIsOffline();
    const { gray } = useTheme();
    if (!offline) return null;

    return (
        <View
            accessibilityRole="alert"
            className="flex-row items-center py-2 bg-gray-100 dark:bg-gray-800"
            style={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL }}
        >
            <WifiOff size={16} color={gray[500]} style={{ marginRight: 8 }} />
            <Text className="flex-1 text-xs font-semibold text-gray-600 dark:text-gray-300">
                {"You're offline. You can look at what is saved, but changes need an internet connection."}
            </Text>
        </View>
    );
}
