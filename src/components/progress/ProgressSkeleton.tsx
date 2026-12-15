import React from 'react';
import { View } from 'react-native';

const CARD = 'bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-3';
const HEIGHTS = [40, 64, 28, 80, 52, 96, 36, 72, 56];

/** Muted cards standing in for the three blocks while the first load runs. */
export function ProgressSkeleton() {
    return (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className={CARD}>
                <View className="h-10 w-32 rounded-full bg-gray-200 dark:bg-gray-800" />
                <View className="h-3 w-24 rounded-full bg-gray-100 dark:bg-gray-800 mt-3" />
                <View className="h-4 w-56 rounded-full bg-gray-100 dark:bg-gray-800 mt-4" />
            </View>
            <View className={CARD}>
                <View className="h-4 w-28 rounded-full bg-gray-200 dark:bg-gray-800" />
                <View className="flex-row items-end justify-between mt-4" style={{ height: 96 }}>
                    {HEIGHTS.map((h, i) => (
                        <View key={i} className="w-5 rounded-md bg-gray-100 dark:bg-gray-800" style={{ height: h }} />
                    ))}
                </View>
            </View>
            <View className={CARD}>
                <View className="h-4 w-36 rounded-full bg-gray-200 dark:bg-gray-800" />
                <View className="h-44 rounded-2xl bg-gray-100 dark:bg-gray-800 mt-4" />
            </View>
        </View>
    );
}
