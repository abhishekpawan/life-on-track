import React, { useEffect, useRef } from 'react';
import { Animated as RNAnimated, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { ArrowLeftRight, Check, Minus, type LucideIcon } from '../ui/icons';
import { useSpringPress } from '../../hooks/useSpringPress';
import { useTheme } from '../../hooks/useTheme';
import { hapticImpact } from '../../utils/haptics';
import { SLOT_LABEL, type CheckStatus, type FoodSlot } from '../../types/domain';

const CIRCLE = 34;

const STATE_LABEL: Record<CheckStatus, string> = { as_planned: 'eaten as planned', swapped: 'swapped', skipped: 'skipped' };

/** The screen-reader label of a meal slot's check control. */
export function slotCheckLabel(slot: FoodSlot, status: CheckStatus | undefined, hasPlan: boolean): string {
    const name = SLOT_LABEL[slot];
    if (status) return `${name}: ${STATE_LABEL[status]}. Change`;
    return hasPlan ? `Mark ${name.toLowerCase()} as eaten as planned` : `${name}: not tracked. Choose`;
}

/**
 * The round control on a slot card: empty, ticked as planned (green), swapped (green ring) or skipped (grey dash). A tap acts
 * (the screen decides: tick at once, or open the choices); a long press always opens the choices. It uses the app's spring press
 * through `useSpringPress` on a `Pressable`, because `SpringPressable` has no long press. Pops when its state changes. The workout
 * card reuses it: `label` is the screen-reader text, and `RingIcon` draws the middle state (swapped for a meal, partly for a workout).
 */
export function CheckControl({ status, label, RingIcon = ArrowLeftRight, onPress, onLongPress }: {
    status: CheckStatus | undefined;
    label: string;
    RingIcon?: LucideIcon;
    onPress: () => void;
    onLongPress: () => void;
}) {
    const { success, onInk, gray, isDarkMode } = useTheme();
    const reduceMotion = useReducedMotion();
    const spring = useSpringPress({ delayMs: 0, onPress });
    const pop = useSharedValue(1);
    const last = useRef(status);

    useEffect(() => {
        if (last.current === status) return;
        last.current = status;
        if (status && !reduceMotion) pop.value = withSequence(withTiming(1.22, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 220 }));
    }, [status, reduceMotion, pop]);
    const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

    const circle = { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: 'center', justifyContent: 'center' } as const;

    return (
        <Pressable
            onPressIn={spring.handlePressIn}
            onPressOut={spring.handlePressOut}
            onPress={spring.handlePress}
            onLongPress={() => {
                void hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
                onLongPress();
            }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint="Long press for more options"
        >
            <RNAnimated.View className="w-12 h-12 items-center justify-center" style={{ transform: [{ scale: spring.scaleAnim }] }}>
                <Animated.View style={popStyle}>
                    {status === 'as_planned' ? (
                        <View style={[circle, { backgroundColor: success }]}>
                            <Check size={20} color={onInk} strokeWidth={3} />
                        </View>
                    ) : status === 'swapped' ? (
                        <View style={[circle, { borderWidth: 2, borderColor: success }]}>
                            <RingIcon size={16} color={success} strokeWidth={2.5} />
                        </View>
                    ) : status === 'skipped' ? (
                        <View style={[circle, { backgroundColor: isDarkMode ? gray[800] : gray[100] }]}>
                            <Minus size={18} color={gray[500]} strokeWidth={2.5} />
                        </View>
                    ) : (
                        <View style={[circle, { borderWidth: 2, borderColor: isDarkMode ? gray[700] : gray[300] }]} />
                    )}
                </Animated.View>
            </RNAnimated.View>
        </Pressable>
    );
}
