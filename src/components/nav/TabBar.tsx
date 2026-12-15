import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, CalendarCheck, CalendarDays, ChartColumn, type LucideIcon } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { tabBarBottomPadding, tabBarHeight } from './tabBarInset';
import type { Tab } from '../App';

const ITEMS: { tab: Tab; label: string; Icon: LucideIcon }[] = [
    { tab: 'today', label: 'Today', Icon: CalendarCheck },
    { tab: 'week', label: 'Week', Icon: CalendarDays },
    { tab: 'progress', label: 'Progress', Icon: ChartColumn },
    { tab: 'library', label: 'Library', Icon: BookOpen },
];

/**
 * The bottom tab bar: Today, Week, Progress, Library. The active item is drawn in `ink` with a short bar above its icon; the others
 * are muted grey. The bar is drawn over the bottom edge of the tab panes (absolute, `zIndex` above them until a sheet or editor
 * is open, see App.tsx), exactly `tabBarHeight(inset)` tall, and pads itself by the bottom safe-area inset (the Android
 * navigation bar, an iPhone's home indicator). Each tab pads its content by `useTabBarInset()`. Tapping acts at once
 * (`delayMs={0}`), with SpringPressable's haptic.
 */
export function TabBar({ tab, onChange, zIndex }: { tab: Tab; onChange: (tab: Tab) => void; zIndex: number }) {
    const { ink, gray } = useTheme();
    const { bottom } = useSafeAreaInsets();

    return (
        <View
            accessibilityRole="tablist"
            className="flex-row bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800"
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex, height: tabBarHeight(bottom), paddingBottom: tabBarBottomPadding(bottom) }}
        >
            {ITEMS.map(({ tab: itemTab, label, Icon }) => {
                const active = itemTab === tab;
                const color = active ? ink : gray[400];
                return (
                    <SpringPressable
                        key={itemTab}
                        delayMs={0}
                        pressedScale={0.94}
                        bounceScale={0.94}
                        onPress={() => onChange(itemTab)}
                        className="flex-1 items-center pt-2 pb-1"
                        accessibilityRole="tab"
                        accessibilityLabel={label}
                        accessibilityState={{ selected: active }}
                    >
                        <View className="h-[3px] w-6 rounded-full mb-1.5" style={{ backgroundColor: active ? ink : 'transparent' }} />
                        <Icon size={24} color={color} strokeWidth={active ? 2.4 : 2} />
                        <Text className="text-xs font-semibold mt-1" maxFontSizeMultiplier={1.2} style={{ color }}>{label}</Text>
                    </SpringPressable>
                );
            })}
        </View>
    );
}
