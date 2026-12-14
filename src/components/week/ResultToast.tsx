import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Check } from '../ui/icons';
import { useTheme } from '../../hooks/useTheme';

/** A one-line result. A new object (new `id`) shows it again, even with the same text. */
export interface Toast {
    id: number;
    text: string;
}

const SHOW_MS = 2500;

/**
 * A short result line ("Added 9 items") that fades in above the tab bar and goes by itself after ~2.5 s. It takes no touches, so
 * it never covers a button for long. The parent sets a new `toast` for each result and never clears it.
 */
export function ResultToast({ toast, bottom }: { toast: Toast | null; bottom: number }) {
    const { ink, onInk } = useTheme();
    const progress = useRef(new Animated.Value(0)).current;
    const [shown, setShown] = useState<Toast | null>(null);

    useEffect(() => {
        if (!toast) return;
        setShown(toast);
        progress.setValue(0);
        Animated.timing(progress, { toValue: 1, duration: 180, useNativeDriver: true }).start();
        const timer = setTimeout(() => {
            Animated.timing(progress, { toValue: 0, duration: 220, useNativeDriver: true }).start(({ finished }) => {
                if (finished) setShown(null);
            });
        }, SHOW_MS);
        return () => clearTimeout(timer);
    }, [toast, progress]);

    if (!shown) return null;

    return (
        <Animated.View
            pointerEvents="none"
            style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom,
                alignItems: 'center',
                opacity: progress,
                transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
            }}
        >
            <View
                className="flex-row items-center rounded-full px-4 py-2.5"
                style={{ backgroundColor: ink, maxWidth: '100%', shadowColor: '#000000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}
            >
                <Check size={16} color={onInk} />
                <Text accessibilityLiveRegion="polite" className="text-sm font-bold ml-2 shrink" style={{ color: onInk }}>
                    {shown.text}
                </Text>
            </View>
        </Animated.View>
    );
}
