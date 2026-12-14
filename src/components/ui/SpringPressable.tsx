import React, { ReactNode } from 'react';
import {
    Animated,
    StyleProp,
    ViewStyle,
    TouchableWithoutFeedback,
    AccessibilityRole,
    AccessibilityState,
    Insets,
} from 'react-native';
import { useSpringPress, UseSpringPressOptions } from '../../hooks/useSpringPress';

export interface SpringPressableProps extends UseSpringPressOptions {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    className?: string;
    accessibilityRole?: AccessibilityRole;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    accessibilityState?: AccessibilityState;
    hitSlop?: Insets | number;
    testID?: string;
}

/**
 * The app's button: the tactile scale spring on touch and press, plus a light haptic (so callers never add their
 * own press haptic). Use it for every tappable control; outcome haptics (success, warning) still belong to the
 * caller. The action runs `delayMs` after the press (120 by default, so the bounce is seen before a screen swap):
 * pass `delayMs={0}` for anything that should act at once, such as a server action behind `runBusy` or a toggle.
 */
export function SpringPressable({
    children,
    style,
    className,
    disabled = false,
    accessibilityRole = 'button',
    accessibilityLabel,
    accessibilityHint,
    accessibilityState,
    hitSlop,
    testID,
    ...springOptions
}: SpringPressableProps) {
    const { scaleAnim, handlePressIn, handlePressOut, handlePress } = useSpringPress({
        disabled,
        ...springOptions,
    });

    return (
        <TouchableWithoutFeedback
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            disabled={disabled}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityState={accessibilityState ?? (disabled ? { disabled: true } : undefined)}
            hitSlop={hitSlop}
            testID={testID}
        >
            <Animated.View
                style={[{ transform: [{ scale: scaleAnim }] }, style]}
                className={className}
            >
                {children}
            </Animated.View>
        </TouchableWithoutFeedback>
    );
}
