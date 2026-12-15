import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';

/**
 * STUB (M3 contract): the Progress tab. Owner: the Progress agent (docs/spec/m3-contract.md). Keep the props.
 * `active`: the tab is showing (refetch the ranges when it turns true). `onPlanWeek`: switch to the Week tab (empty state).
 */
export default function ProgressView({ active, onPlanWeek }: { active: boolean; onPlanWeek: () => void }) {
    void active;
    void onPlanWeek;
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScreenHeader title="Progress" />
        </View>
    );
}
