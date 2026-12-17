import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { ScreenHeader } from '../nav/ScreenHeader';
import { useTabBarInset } from '../nav/tabBarInset';
import { EmptyState } from '../ui/EmptyState';
import { SpringPressable } from '../ui/SpringPressable';
import { BodyCard } from '../progress/BodyCard';
import { MonthCalendar } from '../progress/MonthCalendar';
import { ProgressSkeleton } from '../progress/ProgressSkeleton';
import { ThisWeekCard } from '../progress/ThisWeekCard';
import { WeeksChart } from '../progress/WeeksChart';
import { useProgressScreen } from '../progress/useProgressScreen';
import { useStaggerIn } from '../../hooks/useStaggerIn';
import { useTheme } from '../../hooks/useTheme';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';
import { formatWeekRange } from '../../utils/date';
import { isBlank } from '../../utils/progress';

/**
 * Progress: this week so far, the last nine weeks as bars, a month calendar of how each day went and, once logged, body weight
 * and water. `active`: the tab is showing (its ranges are refetched when it turns true). `onPlanWeek`: switch to the Week tab (the
 * empty state's button).
 */
export default function ProgressView({ active, onPlanWeek }: { active: boolean; onPlanWeek: () => void }) {
    const tabBarInset = useTabBarInset();
    const { ink, gray, isDarkMode } = useTheme();
    const s = useProgressScreen(active);
    const enter = useStaggerIn(!s.loading);
    const thisWeek = s.weeks[s.weeks.length - 1];
    const noData = !s.loading && s.weekDays.length === 0;
    const blank = !s.loading && s.weekDays.length > 0 && isBlank(s.weekDays);

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScreenHeader title="Progress" subtitle={formatWeekRange(s.thisMonday)} />
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 4, paddingBottom: tabBarInset + 16 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={s.refreshing} onRefresh={s.refresh} colors={[ink]} tintColor={ink} progressBackgroundColor={isDarkMode ? gray[800] : gray[50]} />
                }
            >
                {s.loading ? (
                    <ProgressSkeleton />
                ) : noData ? (
                    <EmptyState title="Can't show progress yet" text="Pull down to try again." />
                ) : blank ? (
                    <View className="flex-1 justify-center">
                        {/* EmptyState fills its parent and leaves room under its text (pb-16): a fixed height keeps the button just below it. */}
                        <View style={{ height: 240 }}>
                            <EmptyState title="Nothing to show yet" text="Plan your week and tick it off. Each day you follow shows up here." />
                        </View>
                        <SpringPressable
                            delayMs={0}
                            onPress={onPlanWeek}
                            className="self-center rounded-full bg-gray-900 dark:bg-white px-6 py-3"
                            style={{ marginTop: -48 }}
                        >
                            <Text className="text-base font-semibold text-white dark:text-gray-900">Plan this week</Text>
                        </SpringPressable>
                    </View>
                ) : (
                    <>
                        {thisWeek ? (
                            <Animated.View entering={enter(0)}>
                                <ThisWeekCard week={thisWeek} streak={s.streak} />
                            </Animated.View>
                        ) : null}
                        <Animated.View entering={enter(1)}>
                            <WeeksChart weeks={s.weeks} thisMonday={s.thisMonday} />
                        </Animated.View>
                        <Animated.View entering={enter(2)}>
                            <MonthCalendar month={s.month} onMonthChange={s.setMonth} days={s.monthDays} today={s.today} />
                        </Animated.View>
                        <Animated.View entering={enter(3)}>
                            <BodyCard today={s.today} thisMonday={s.thisMonday} />
                        </Animated.View>
                    </>
                )}
            </ScrollView>
        </View>
    );
}
