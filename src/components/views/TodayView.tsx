import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';
import { ProfileButton } from '../nav/ProfileButton';
import { EmptyState } from '../ui/EmptyState';

/** "Monday, 15 December". */
function todayLabel(): string {
    return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Today: the day's slots to tick off (M1). Until then, an empty state. The profile button opens Profile. */
export default function TodayView({ onProfilePress }: { onProfilePress: () => void }) {
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScreenHeader title="Today" subtitle={todayLabel()} right={<ProfileButton onPress={onProfilePress} />} />
            <EmptyState title="Nothing planned today" text="Plan meals and workouts in Week." />
        </View>
    );
}
