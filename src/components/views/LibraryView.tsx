import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';
import { EmptyState } from '../ui/EmptyState';
import { useTabBarInset } from '../nav/tabBarInset';

/** Library: foods, meals, exercises and workouts (M1 and M2). Until then, an empty state. */
export default function LibraryView() {
    const tabBarInset = useTabBarInset();
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950" style={{ paddingBottom: tabBarInset }}>
            <ScreenHeader title="Library" />
            <EmptyState title="Your library is empty" text="Foods, meals and exercises you add live here." />
        </View>
    );
}
