import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OfflineBanner } from '../ui/OfflineBanner';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';

/**
 * The top of a tab: a large title with an optional line under it, an optional control on the right (Today's profile
 * button), and the offline notice below. It sits on the page colour, with no bar or line: the title carries the screen.
 */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
    const insets = useSafeAreaInsets();
    return (
        <View>
            <View
                className="flex-row items-center justify-between pb-4"
                style={{ paddingTop: Math.max(insets.top, 16) + 8, paddingHorizontal: SCREEN_PADDING_HORIZONTAL + 4 }}
            >
                <View className="flex-1 mr-3">
                    <Text className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{title}</Text>
                    {subtitle ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</Text> : null}
                </View>
                {right}
            </View>
            <OfflineBanner />
        </View>
    );
}
