import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';
import { EmptyState } from '../ui/EmptyState';
import { useTabBarInset } from '../nav/tabBarInset';

/** Week: the planner, a card per day (M1). Until then, an empty state. */
export default function WeekView() {
    const tabBarInset = useTabBarInset();
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950" style={{ paddingBottom: tabBarInset }}>
            <ScreenHeader title="Week" />
            <EmptyState title="Your week is empty" text="Meals and workouts you plan show up here." />
        </View>
    );
}
