import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useOverlayLayer } from '../nav/OverlayHost';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme } from '../../hooks/useTheme';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';
import { useBackHandler } from './useBackHandler';

/** Above a BottomSheet (110), so an editor opened from a sheet's button covers that sheet. */
const EDITOR_Z = 120;
const SLIDE_PX = 28;

/**
 * The frame of a full-screen editor: it fills the pane it is rendered in and covers the tab bar (`useOverlayLayer`), eases
 * in, and has the header (Back, title, Save) over a scrolling form that stays clear of the keyboard. The editor passes what
 * Back does (`onBack` returns nothing: it closes sheets, asks about unsaved changes or closes) and any sheets as `sheets`,
 * which sit over the whole editor.
 */
export function EditorFrame({ title, saveLabel = 'Save', canSave, saving, onSave, onBack, children, sheets }: {
    title: string;
    /** The header button's word: "Save" for editors, "Finish" for the workout session. */
    saveLabel?: string;
    canSave: boolean;
    saving: boolean;
    onSave: () => void;
    onBack: () => void;
    children: React.ReactNode;
    sheets?: React.ReactNode;
}) {
    const insets = useSafeAreaInsets();
    const { ink, onInk } = useTheme();
    const reduceMotion = useReduceMotion();
    const shown = useRef(new Animated.Value(0)).current;

    useOverlayLayer(true);
    useBackHandler(() => {
        onBack();
        return true;
    });

    useEffect(() => {
        if (reduceMotion) {
            shown.setValue(1);
            return;
        }
        Animated.timing(shown, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, [shown, reduceMotion]);

    const active = canSave && !saving;
    return (
        <Animated.View
            className="bg-gray-50 dark:bg-gray-950"
            style={[
                StyleSheet.absoluteFill,
                { zIndex: EDITOR_Z, elevation: EDITOR_Z, opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [SLIDE_PX, 0] }) }] },
            ]}
        >
            <KeyboardAvoidingView className="flex-1" behavior="padding">
                <View
                    className="flex-row items-center justify-between pb-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800"
                    style={{ paddingTop: Math.max(insets.top, 16), paddingHorizontal: SCREEN_PADDING_HORIZONTAL }}
                >
                    <View className="flex-row items-center flex-1 mr-3">
                        <SpringPressable delayMs={0} onPress={onBack} className="p-2 -ml-2 rounded-full" accessibilityLabel="Go back">
                            <ArrowLeft size={24} color={ink} />
                        </SpringPressable>
                        <Text className="text-xl font-bold text-gray-900 dark:text-white ml-2" numberOfLines={1}>{title}</Text>
                    </View>
                    <SpringPressable
                        delayMs={0}
                        onPress={onSave}
                        disabled={!active}
                        className="h-10 px-5 rounded-full items-center justify-center"
                        style={{ backgroundColor: ink, opacity: active ? 1 : 0.3 }}
                        accessibilityLabel={saveLabel}
                    >
                        {saving ? <ActivityIndicator size="small" color={onInk} /> : <Text className="font-bold" style={{ color: onInk }}>{saveLabel}</Text>}
                    </SpringPressable>
                </View>

                <ScrollView
                    className="flex-1"
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 16) + 32 }}
                >
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
            {sheets}
        </Animated.View>
    );
}
