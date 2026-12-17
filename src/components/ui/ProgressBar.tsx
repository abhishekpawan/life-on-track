import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { EASE_OUT, MOTION } from '../../constants/motion';
import { useTheme } from '../../hooks/useTheme';
import { hapticImpact } from '../../utils/haptics';

/**
 * The thin bar of Today's water, steps and calories: a grey track (`h-1.5`, rounded) and a fill that eases to its new length
 * over `MOTION.slow` when `fill` changes (the first value shows at once).
 *
 * `goalMet` (water, steps): `undefined` while the data is loading, then true or false. The first known value is the baseline;
 * a later change from false to true, when the user reaches the goal, plays one quick pulse of the bar after the fill lands,
 * with a light haptic. Calories pass nothing: staying under a target is not a goal to celebrate. Off under "remove animations".
 */
export function ProgressBar({ fill, color, goalMet, className = '', accessibilityValue }: {
    /** 0 to 1 (clamped). */
    fill: number;
    color: string;
    goalMet?: boolean;
    /** Extra classes for the track (margins), e.g. `mt-3 mr-2`. */
    className?: string;
    accessibilityValue: { min: number; max: number; now: number };
}) {
    const reduceMotion = useReducedMotion();
    const { gray, isDarkMode } = useTheme();
    const target = Math.max(0, Math.min(1, fill));
    const progress = useSharedValue(target);
    const pulse = useSharedValue(1);
    // The last known goal state (undefined until the data has loaded), read and written only in the effect.
    const metRef = useRef(goalMet);

    useEffect(() => {
        progress.value = reduceMotion ? target : withTiming(target, { duration: MOTION.slow, easing: EASE_OUT });
    }, [target, reduceMotion, progress]);

    useEffect(() => {
        const before = metRef.current;
        metRef.current = goalMet;
        if (reduceMotion || before !== false || goalMet !== true) return;
        pulse.value = withDelay(
            MOTION.slow,
            withSequence(withTiming(1.8, { duration: 120, easing: EASE_OUT }), withTiming(1, { duration: MOTION.base, easing: EASE_OUT }))
        );
        const timer = setTimeout(() => void hapticImpact(), MOTION.slow);
        return () => clearTimeout(timer);
    }, [goalMet, reduceMotion, pulse]);

    const trackStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: pulse.value }] }));
    const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

    // Margins on a plain outer view, so the pulse scales the bar itself around its own middle.
    return (
        <View className={className} accessibilityRole="progressbar" accessibilityValue={accessibilityValue}>
            <Animated.View style={[{ height: 6, borderRadius: 999, overflow: 'hidden', backgroundColor: isDarkMode ? gray[800] : gray[200] }, trackStyle]}>
                <Animated.View style={[{ height: '100%', borderRadius: 999, backgroundColor: color }, fillStyle]} />
            </Animated.View>
        </View>
    );
}
