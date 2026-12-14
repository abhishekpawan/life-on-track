import React from 'react';
import { Text, View } from 'react-native';
import { ScreenHeader } from '../nav/ScreenHeader';
import { ChevronLeft, ChevronRight, Ellipsis } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';
import { formatWeekRange } from '../../utils/date';
import type { Day } from '../../types/domain';

interface WeekHeaderProps {
    monday: Day;
    isCurrentWeek: boolean;
    onPrev: () => void;
    onNext: () => void;
    onToday: () => void;
    onMenu: () => void;
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            hitSlop={6}
            accessibilityLabel={label}
            className="w-10 h-10 rounded-full items-center justify-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
        >
            {children}
        </SpringPressable>
    );
}

/** Week's top: the title with "This week" (when away from it) and the ⋯ week menu, then the week range between ‹ › arrows. */
export function WeekHeader({ monday, isCurrentWeek, onPrev, onNext, onToday, onMenu }: WeekHeaderProps) {
    const { ink, onInk, gray, isDarkMode } = useTheme();
    const icon = isDarkMode ? gray[200] : gray[700];
    return (
        <View>
            <ScreenHeader
                title="Week"
                right={
                    <View className="flex-row items-center" style={{ gap: 10 }}>
                        {isCurrentWeek ? null : (
                            <SpringPressable delayMs={0} onPress={onToday} accessibilityLabel="Back to this week" className="rounded-full px-3.5 justify-center" style={{ height: 34, backgroundColor: ink }}>
                                <Text className="text-sm font-bold" style={{ color: onInk }}>This week</Text>
                            </SpringPressable>
                        )}
                        <RoundButton label="Week menu" onPress={onMenu}>
                            <Ellipsis size={20} color={icon} />
                        </RoundButton>
                    </View>
                }
            />
            <View className="flex-row items-center pb-3" style={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL + 4, gap: 10 }}>
                <RoundButton label="Previous week" onPress={onPrev}>
                    <ChevronLeft size={20} color={icon} />
                </RoundButton>
                <Text className="text-xl font-bold text-gray-900 dark:text-white text-center" style={{ minWidth: 132 }} accessibilityLiveRegion="polite">
                    {formatWeekRange(monday)}
                </Text>
                <RoundButton label="Next week" onPress={onNext}>
                    <ChevronRight size={20} color={icon} />
                </RoundButton>
            </View>
        </View>
    );
}
