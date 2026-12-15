import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Timer, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme } from '../../hooks/useTheme';
import { hapticSuccess } from '../../utils/haptics';
import { secondsText } from './sessionLogic';

/**
 * The rest timer: a small bar above the bottom inset counting down to `endsAt` (a timestamp). A tap dismisses it; at zero it
 * gives a haptic and goes. No notification. The screen mounts it with `key={endsAt}`, so a new rest starts a fresh bar.
 */
export function RestBar({ endsAt, onClose }: { endsAt: number; onClose: () => void }) {
    const { ink, onInk } = useTheme();
    const insets = useSafeAreaInsets();
    const keyboard = useKeyboardHeight();
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(id);
    }, []);

    const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
    useEffect(() => {
        if (now < endsAt) return;
        void hapticSuccess();
        onClose();
    }, [now, endsAt, onClose]);

    return (
        <View pointerEvents="box-none" className="absolute left-0 right-0 items-center" style={{ bottom: Math.max(insets.bottom, keyboard, 16) + 8 }}>
            <SpringPressable
                delayMs={0}
                onPress={onClose}
                className="flex-row items-center h-12 pl-4 pr-3 rounded-full"
                style={{ backgroundColor: ink }}
                accessibilityLabel={`Rest, ${left} seconds left. Tap to dismiss`}
            >
                <Timer size={18} color={onInk} />
                <Text className="font-bold ml-2 mr-3" style={{ color: onInk }}>Rest {secondsText(left)}</Text>
                <X size={16} color={onInk} />
            </SpringPressable>
        </View>
    );
}
