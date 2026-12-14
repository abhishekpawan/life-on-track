import React from 'react';
import { View } from 'react-native';

/** A muted placeholder card while the week loads: the shape of a day card, so nothing jumps when the data arrives. */
export function DayCardSkeleton({ rows }: { rows: number }) {
    return (
        <View className="rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-4 pt-4 pb-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className="rounded-lg bg-gray-100 dark:bg-gray-800" style={{ height: 22, width: 140 }} />
            {Array.from({ length: rows }, (_, i) => (
                <View key={i} className="flex-row items-center" style={{ marginTop: 18 }}>
                    <View className="rounded-md bg-gray-100 dark:bg-gray-800" style={{ height: 12, width: 56, marginRight: 20 }} />
                    <View className="rounded-full bg-gray-100 dark:bg-gray-800" style={{ height: 32, width: 90 + ((i * 37) % 60) }} />
                </View>
            ))}
        </View>
    );
}
