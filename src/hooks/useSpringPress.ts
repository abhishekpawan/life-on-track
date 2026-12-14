import { useCallback, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { hapticImpact } from '../utils/haptics';
import {
    SPRING_ANIMATION_CONFIG,
    SpringAnimationOptions,
    animatePressIn,
    animatePressOut,
    animateBounce,
} from '../utils/springAnimation';

export interface UseSpringPressOptions extends SpringAnimationOptions {
    onPress?: () => void;
    onPressIn?: () => void;
    onPressOut?: () => void;
    disabled?: boolean;
    delayMs?: number;
    haptic?: boolean;
    hapticStyle?: Haptics.ImpactFeedbackStyle;
    scaleAnim?: Animated.Value;
    beforePressIn?: () => boolean | void;
    beforePressOut?: () => boolean | void;
    beforePress?: () => boolean | void;
}

export interface UseSpringPressReturn {
    scaleAnim: Animated.Value;
    animatedStyle: { transform: [{ scale: Animated.Value }] };
    handlePressIn: () => void;
    handlePressOut: () => void;
    handlePress: () => void;
    pressHandlers: {
        onPressIn: () => void;
        onPressOut: () => void;
        onPress: () => void;
    };
    reset: () => void;
}

/**
 * Reusable hook providing physical spring and tactile haptic feedback
 * on press/touch, the app's one press feel (cards, buttons, tabs).
 */
export function useSpringPress(options: UseSpringPressOptions = {}): UseSpringPressReturn {
    const internalScaleAnim = useRef(new Animated.Value(1)).current;
    const scaleAnim = options.scaleAnim ?? internalScaleAnim;

    const currentScaleRef = useRef(1);
    const isNavigatingRef = useRef(false);
    const navTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Keep options in a ref to avoid stale closures in setTimeout
    const optionsRef = useRef(options);
    optionsRef.current = options;

    useEffect(() => {
        const id = scaleAnim.addListener(({ value }) => {
            currentScaleRef.current = value;
        });

        return () => {
            scaleAnim.removeListener(id);
            if (navTimeoutRef.current) {
                clearTimeout(navTimeoutRef.current);
            }
        };
    }, [scaleAnim]);

    const handlePressIn = useCallback(() => {
        const opts = optionsRef.current;
        if (opts.disabled) return;
        if (opts.beforePressIn && opts.beforePressIn() === false) return;

        opts.onPressIn?.();
        animatePressIn(scaleAnim, opts).start();
    }, [scaleAnim]);

    const handlePressOut = useCallback(() => {
        const opts = optionsRef.current;
        if (opts.disabled) return;
        if (opts.beforePressOut && opts.beforePressOut() === false) return;

        opts.onPressOut?.();
        animatePressOut(scaleAnim, opts).start();
    }, [scaleAnim]);

    const handlePress = useCallback(() => {
        const opts = optionsRef.current;
        if (opts.disabled) return;
        if (opts.beforePress && opts.beforePress() === false) return;

        if (isNavigatingRef.current) return;
        isNavigatingRef.current = true;

        // Instant tactile haptic feedback
        if (opts.haptic !== false) {
            hapticImpact(opts.hapticStyle);
        }

        // Tactile bounce spring animation
        const currentScale = (scaleAnim as any)._value ?? currentScaleRef.current;
        animateBounce(scaleAnim, currentScale, opts).start();

        const delay = opts.delayMs ?? SPRING_ANIMATION_CONFIG.defaultPressDelayMs;

        if (opts.onPress) {
            if (delay > 0) {
                navTimeoutRef.current = setTimeout(() => {
                    isNavigatingRef.current = false;
                    optionsRef.current.onPress?.();
                }, delay);
            } else {
                isNavigatingRef.current = false;
                opts.onPress();
            }
        } else {
            isNavigatingRef.current = false;
        }
    }, [scaleAnim]);

    const reset = useCallback(() => {
        if (navTimeoutRef.current) {
            clearTimeout(navTimeoutRef.current);
        }
        isNavigatingRef.current = false;
        scaleAnim.setValue(1);
        currentScaleRef.current = 1;
    }, [scaleAnim]);

    const animatedStyle = {
        transform: [{ scale: scaleAnim }] as [{ scale: Animated.Value }],
    };

    return {
        scaleAnim,
        animatedStyle,
        handlePressIn,
        handlePressOut,
        handlePress,
        pressHandlers: {
            onPressIn: handlePressIn,
            onPressOut: handlePressOut,
            onPress: handlePress,
        },
        reset,
    };
}
