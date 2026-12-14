import { Animated } from 'react-native';

/**
 * Standard spring and bounce animation parameters matching the tactile
 * feel of every pressable card and button.
 */
export const SPRING_ANIMATION_CONFIG = {
    pressedScale: 0.965,
    bounceScale: 0.955,
    pressInDuration: 80,
    pressOutTension: 200,
    pressOutFriction: 7,
    bounceDuration: 60,
    bounceTension: 220,
    bounceFriction: 6,
    defaultPressDelayMs: 120,
} as const;

export interface SpringAnimationOptions {
    useNativeDriver?: boolean;
    pressedScale?: number;
    bounceScale?: number;
    pressInDuration?: number;
    pressOutTension?: number;
    pressOutFriction?: number;
    bounceDuration?: number;
    bounceTension?: number;
    bounceFriction?: number;
}

/**
 * Animate scale down when user presses in on an active card/element.
 */
export function animatePressIn(
    scaleAnim: Animated.Value,
    options?: SpringAnimationOptions
): Animated.CompositeAnimation {
    const toValue = options?.pressedScale ?? SPRING_ANIMATION_CONFIG.pressedScale;
    const duration = options?.pressInDuration ?? SPRING_ANIMATION_CONFIG.pressInDuration;
    const useNativeDriver = options?.useNativeDriver ?? true;

    return Animated.timing(scaleAnim, {
        toValue,
        duration,
        useNativeDriver,
    });
}

/**
 * Animate spring back to 1.0 when user releases touch without a full press completion.
 */
export function animatePressOut(
    scaleAnim: Animated.Value,
    options?: SpringAnimationOptions
): Animated.CompositeAnimation {
    const tension = options?.pressOutTension ?? SPRING_ANIMATION_CONFIG.pressOutTension;
    const friction = options?.pressOutFriction ?? SPRING_ANIMATION_CONFIG.pressOutFriction;
    const useNativeDriver = options?.useNativeDriver ?? true;

    return Animated.spring(scaleAnim, {
        toValue: 1,
        tension,
        friction,
        useNativeDriver,
    });
}

/**
 * Animate tactile click bounce: snappy dip to bounceScale and crisp spring back to 1.0.
 */
export function animateBounce(
    scaleAnim: Animated.Value,
    currentScale: number = 1,
    options?: SpringAnimationOptions
): Animated.CompositeAnimation {
    const bounceScale = options?.bounceScale ?? SPRING_ANIMATION_CONFIG.bounceScale;
    const bounceDuration = options?.bounceDuration ?? SPRING_ANIMATION_CONFIG.bounceDuration;
    const bounceTension = options?.bounceTension ?? SPRING_ANIMATION_CONFIG.bounceTension;
    const bounceFriction = options?.bounceFriction ?? SPRING_ANIMATION_CONFIG.bounceFriction;
    const useNativeDriver = options?.useNativeDriver ?? true;

    if (currentScale > 0.98) {
        return Animated.sequence([
            Animated.timing(scaleAnim, {
                toValue: bounceScale,
                duration: bounceDuration,
                useNativeDriver,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: bounceTension,
                friction: bounceFriction,
                useNativeDriver,
            }),
        ]);
    }

    return Animated.spring(scaleAnim, {
        toValue: 1,
        tension: bounceTension,
        friction: bounceFriction,
        useNativeDriver,
    });
}
