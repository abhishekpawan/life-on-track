import React from 'react';
import { View } from 'react-native';

/** A muted card standing in for a slot while Today loads. */
export function SlotPlaceholder() {
    return (
        <View className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className="flex-row items-center justify-between">
                <View>
                    <View className="h-4 w-24 rounded-full bg-gray-200 dark:bg-gray-800" />
                    <View className="h-3 w-14 rounded-full bg-gray-100 dark:bg-gray-800 mt-2" />
                </View>
                <View className="w-[34px] h-[34px] rounded-full bg-gray-100 dark:bg-gray-800" />
            </View>
            <View className="h-8 w-40 rounded-full bg-gray-100 dark:bg-gray-800 mt-4" />
        </View>
    );
}
