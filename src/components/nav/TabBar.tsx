import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, CalendarCheck, CalendarDays, ChartColumn, type LucideIcon } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { EASE_OUT, MOTION } from '../../constants/motion';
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
    const { bottom } = useSafeAreaInsets();

    return (
        <View
            accessibilityRole="tablist"
            className="flex-row bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800"
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex, height: tabBarHeight(bottom), paddingBottom: tabBarBottomPadding(bottom) }}
        >
            {ITEMS.map(({ tab: itemTab, label, Icon }) => (
                <TabItem key={itemTab} label={label} Icon={Icon} active={itemTab === tab} onPress={() => onChange(itemTab)} />
            ))}
        </View>
    );
}

/**
 * One tab. Selecting it eases (`MOTION.fast`) a 0 to 1 `progress`: the bar above the icon grows in from its middle and fades in,
 * the icon and label lift 2 px, and the colour goes from grey to `ink` (two stacked icons crossfade, since an icon's stroke
 * width can't be animated; the same for the label). Everything is a transform or an opacity, so the bar's layout
 * never changes. The first render shows its state with no animation; "remove animations" sets the state at once.
 * Animated parts carry only `style` (no `className`); the pressable keeps its own style free of transforms.
 */
function TabItem({ label, Icon, active, onPress }: { label: string; Icon: LucideIcon; active: boolean; onPress: () => void }) {
    const { ink, gray } = useTheme();
    const reduceMotion = useReducedMotion();
    const progress = useSharedValue(active ? 1 : 0);

    useEffect(() => {
        const target = active ? 1 : 0;
        progress.value = reduceMotion ? target : withTiming(target, { duration: MOTION.fast, easing: EASE_OUT });
    }, [active, reduceMotion, progress]);

    const barStyle = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scaleX: progress.value }] }));
    const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -2 * progress.value }] }));
    const inactiveIconStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
    const activeIconStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

    return (
        <SpringPressable
            delayMs={0}
            pressedScale={0.94}
            bounceScale={0.94}
            onPress={onPress}
            className="flex-1 items-center pt-2 pb-1"
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
        >
            <Animated.View style={[{ height: 3, width: 24, borderRadius: 999, marginBottom: 6, backgroundColor: ink }, barStyle]} />
            <Animated.View style={[{ alignItems: 'center' }, liftStyle]}>
                <View style={{ width: 24, height: 24 }}>
                    <Animated.View style={inactiveIconStyle}>
                        <Icon size={24} color={gray[400]} strokeWidth={2} />
                    </Animated.View>
                    <Animated.View style={[{ position: 'absolute', top: 0, left: 0 }, activeIconStyle]}>
                        <Icon size={24} color={ink} strokeWidth={2.4} />
                    </Animated.View>
                </View>
                {/* Two labels crossfade, like the icons, so both keep the text classes. */}
                <View className="mt-1">
                    <Animated.View style={inactiveIconStyle}>
                        <Text className="text-xs font-semibold" maxFontSizeMultiplier={1.2} style={{ color: gray[400] }}>{label}</Text>
                    </Animated.View>
                    <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }, activeIconStyle]}>
                        <Text className="text-xs font-semibold" maxFontSizeMultiplier={1.2} style={{ color: ink }}>{label}</Text>
                    </Animated.View>
                </View>
            </Animated.View>
        </SpringPressable>
    );
}
