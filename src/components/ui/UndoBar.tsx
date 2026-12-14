import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Check, Trash2, Undo2 } from './icons';
import { SpringPressable } from './SpringPressable';
import { useTheme } from '../../hooks/useTheme';

/** What the bar says after an action, and what its icon shows. The feature that made the change passes it in. */
export interface UndoOffer {
    kind?: 'done' | 'removed' | 'restored';
    message: string;
    detail?: string;
}

const ICONS = { done: Check, removed: Trash2, restored: Undo2 } as const;
// A little overshoot (a spring), so the bar arrives with a bounce and is hard to miss.
const SLIDE_DISTANCE = 32;

interface UndoBarProps {
    /** What to offer Undo for, or null for nothing (the bar slides away). */
    offer: UndoOffer | null;
    onUndo: () => void;
    /** Distance from the bottom of the screen (above the tab bar). */
    bottom: number;
}

/**
 * The bar that follows an action ("Meal removed", Undo). It is the opposite of the page (white on the dark theme, black on
 * the light theme) so it can't blend into the cards, slides up from the bottom when an action happens and slides back down
 * when it goes.
 */
export function UndoBar({ offer, onUndo, bottom }: UndoBarProps) {
    const { ink, onInk, gray, isDarkMode } = useTheme();
    // The last offer, kept while the bar slides out (the parent has already cleared it by then).
    const [shown, setShown] = useState<UndoOffer | null>(offer);
    const progress = useRef(new Animated.Value(offer ? 1 : 0)).current;

    useEffect(() => {
        if (offer) {
            setShown(offer);
            Animated.spring(progress, { toValue: 1, tension: 140, friction: 9, useNativeDriver: true }).start();
        } else {
            Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start(({ finished }) => {
                if (finished) setShown(null);
            });
        }
    }, [offer, progress]);

    if (!shown) return null;

    const Icon = ICONS[shown.kind ?? 'done'];
    const subtext = isDarkMode ? gray[600] : gray[300];

    return (
        <Animated.View
            pointerEvents={offer ? 'box-none' : 'none'}
            style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom,
                opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [SLIDE_DISTANCE, 0] }) }],
            }}
        >
            <View
                className="flex-row items-center rounded-2xl px-3.5 py-3"
                style={{
                    backgroundColor: ink,
                    gap: 12,
                    shadowColor: '#000000',
                    shadowOpacity: 0.3,
                    shadowRadius: 14,
                    shadowOffset: { width: 0, height: 6 },
                    elevation: 8,
                }}
            >
                <View
                    className="items-center justify-center"
                    style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: `${onInk}24` }}
                >
                    <Icon size={17} color={onInk} />
                </View>

                <View className="flex-1">
                    <Text
                        accessibilityLiveRegion="polite"
                        className="text-sm font-bold"
                        style={{ color: onInk }}
                        numberOfLines={1}
                    >
                        {shown.message}
                    </Text>
                    {shown.detail ? (
                        <Text className="text-xs mt-0.5" style={{ color: subtext }} numberOfLines={1}>
                            {shown.detail}
                        </Text>
                    ) : null}
                </View>

                <SpringPressable
                    delayMs={0}
                    onPress={onUndo}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Undo: ${shown.message}`}
                    className="px-1.5 py-2"
                >
                    <Text className="text-sm font-extrabold underline" style={{ color: onInk }}>Undo</Text>
                </SpringPressable>
            </View>
        </Animated.View>
    );
}
