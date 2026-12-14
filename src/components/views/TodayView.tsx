import React from 'react';
import { View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';
import { ProfileButton } from '../nav/ProfileButton';
import { EmptyState } from '../ui/EmptyState';
import { useTabBarInset } from '../nav/tabBarInset';
import { useToday } from '../../hooks/useToday';
import { formatDayLong } from '../../utils/date';

/** Today: the day's slots to tick off (M1). Until then, an empty state. The profile button opens Profile. */
export default function TodayView({ onProfilePress }: { onProfilePress: () => void }) {
    const today = useToday();
    const tabBarInset = useTabBarInset();
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950" style={{ paddingBottom: tabBarInset }}>
            <ScreenHeader title="Today" subtitle={formatDayLong(today)} right={<ProfileButton onPress={onProfilePress} />} />
            <EmptyState title="Nothing planned today" text="Plan meals and workouts in Week." />
        </View>
    );
}
