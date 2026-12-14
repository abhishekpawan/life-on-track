import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, Pressable, StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from './icons';
import { SpringPressable } from './SpringPressable';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme } from '../../hooks/useTheme';
import { useOverlayLayer, useSheetContainerPad } from '../nav/OverlayHost';
import {
    SHEET_CLASS, SHEET_CLOSE_CLASS, SHEET_CLOSE_ICON_SIZE, SHEET_HANDLE_CLASS, SHEET_SCRIM_COLOR,
    SHEET_SHADOW, SHEET_SUBTITLE_CLASS, SHEET_TITLE_CLASS,
} from '../../constants/sheet';

const OPEN_MS = 300;
const CLOSE_MS = 200;
// Space under the last row, plus whatever keeps the content clear of the navigation bar or the home indicator when the sheet
// reaches the screen's bottom edge (see `clearance` below).
const BOTTOM_PADDING = 20;

export interface BottomSheetProps {
    visible: boolean;
    /** The backdrop or the close button was pressed: called once the sheet has slid away. */
    onClose: () => void;
    title: string;
    subtitle?: string;
    /** What a screen reader says for the dimmed area behind the sheet, e.g. "Close the picker". */
    backdropLabel: string;
    /** Start fully open, without sliding up: the sheet is being returned to, not opened. */
    instant?: boolean;
    /** The sheet's height or max height. Without it the sheet is as tall as its content. */
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}

/**
 * Every bottom sheet in the app: a dimmed backdrop that closes it, the sheet sliding up from the bottom edge with the
 * shared look (constants/sheet.ts), a handle, a title row with a close button, then the sheet's own content.
 * Render it last inside a screen: it covers its parent. In a tab that is the pane, which runs to the screen's bottom edge, and
 * while the sheet is on screen it counts as an overlay layer (`useOverlayLayer`), so it covers the tab bar too. Not a native Modal on purpose: a presented Modal clashes with
 * system dialogs and pickers (the date picker) on iOS. The screen's hardware back handler closes it by setting `visible` to false,
 * which slides it away like the close button does.
 */
export function BottomSheet({ visible, onClose, title, subtitle, backdropLabel, instant = false, style, children }: BottomSheetProps) {
    const { bottom: safeBottom } = useSafeAreaInsets();
    // How much of the bottom edge the screen this sheet is in already leaves free (0 in a tab, the inset in Profile).
    const containerPad = useSheetContainerPad();
    const { gray } = useTheme();
    const reduceMotion = useReduceMotion();
    const { height: screenHeight } = useWindowDimensions();
    const shown = useRef(new Animated.Value(visible && instant ? 1 : 0)).current; // 0 = away, 1 = open
    const [mounted, setMounted] = useState(visible);
    const closing = useRef(false);
    // Covers the tab bar for as long as the sheet is mounted, the closing slide included.
    useOverlayLayer(mounted);

    // The hardware Back closes an open sheet. Registered once per opening, so it sits above the screen's own handler (React
    // Native calls the newest listener first) and a parent that registers after it (a multi-step sheet stepping back) still
    // wins. The latest onClose is read through a ref (written in an effect, not during render) so an inline onClose does not
    // re-register the listener on every render.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });
    useEffect(() => {
        if (!visible) return;
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            onCloseRef.current();
            return true;
        });
        return () => sub.remove();
    }, [visible]);

    const slide = (toValue: 0 | 1, done?: () => void) => {
        // "Remove animations": set the end state at once. A zero-length native animation may never report `finished`,
        // which left the closed sheet mounted, invisible, over the screen (found in Trex, which copied this sheet).
        if (reduceMotion) {
            shown.stopAnimation();
            shown.setValue(toValue);
            done?.();
            return;
        }
        Animated.timing(shown, {
            toValue,
            duration: toValue ? OPEN_MS : CLOSE_MS,
            easing: toValue ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
            useNativeDriver: true,
        }).start(({ finished }) => finished && done?.());
    };

    useEffect(() => {
        if (visible) setMounted(true);
    }, [visible]);

    // Slides in once mounted, and out (then unmounts) when the screen hides it.
    useEffect(() => {
        if (!mounted) return;
        if (visible) {
            closing.current = false;
            if (instant) shown.setValue(1);
            else slide(1);
        } else {
            slide(0, () => setMounted(false));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, mounted]);

    const dismiss = () => {
        if (closing.current) return;
        closing.current = true;
        slide(0, onClose);
    };

    if (!mounted) return null;

    // iPhone: the sheet always runs to the very bottom edge. Android: it stops at its container, which in a tab is the screen's
    // edge (so it clears the navigation bar itself) and in Profile is already above it.
    const clearance = Platform.OS === 'ios' ? safeBottom : Math.max(0, safeBottom - containerPad);
    const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [screenHeight, 0] });

    return (
        // On an iPhone it reaches past a padded screen's bottom padding to the edge.
        <View
            style={[StyleSheet.absoluteFill, styles.root, { bottom: Platform.OS === 'ios' ? -containerPad : 0 }]}
            accessibilityViewIsModal
            onAccessibilityEscape={dismiss}
        >
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: SHEET_SCRIM_COLOR, opacity: shown }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} accessibilityRole="button" accessibilityLabel={backdropLabel} />
            </Animated.View>

            <Animated.View
                className={SHEET_CLASS}
                style={[
                    { paddingBottom: clearance ? Math.max(clearance, BOTTOM_PADDING) + 12 : BOTTOM_PADDING, transform: [{ translateY }] },
                    SHEET_SHADOW,
                    style,
                ]}
            >
                <View className={SHEET_HANDLE_CLASS} />
                <View className="flex-row items-center justify-between mb-3.5">
                    <View className="flex-1 pr-3">
                        <Text className={SHEET_TITLE_CLASS}>{title}</Text>
                        {subtitle ? <Text className={SHEET_SUBTITLE_CLASS}>{subtitle}</Text> : null}
                    </View>
                    <SpringPressable delayMs={0} onPress={dismiss} className={SHEET_CLOSE_CLASS} accessibilityLabel="Close">
                        <X size={SHEET_CLOSE_ICON_SIZE} color={gray[500]} />
                    </SpringPressable>
                </View>
                {children}
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { zIndex: 110, justifyContent: 'flex-end' },
});
