import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SpringPressable } from '../ui/SpringPressable';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme } from '../../hooks/useTheme';
import { catalogueEntry, catalogueFrames } from '../../data/catalogue';

/** How long each drawing stays up, and how long the cross-fade between them takes. */
const HOLD_MS = 1200;
const FADE_MS = 300;
const DOT = 6;

/**
 * The demo of one catalogue exercise: its start and end drawings on a white panel, the end one fading in and out over the
 * start one in a loop. The drawings are black line art, so the panel stays white in dark mode too (the one deliberate
 * exception to the app's dark surfaces). With the phone's "remove animations" on, nothing loops: the start drawing shows
 * and a tap swaps start and end. Two dots under the panel show which drawing is up.
 */
export function ExerciseDemo({ catalogueId, height }: { catalogueId: string; height: number }) {
    const { ink } = useTheme();
    const reduceMotion = useReduceMotion();
    const frames = catalogueFrames(catalogueId);
    const name = catalogueEntry(catalogueId)?.name ?? 'Exercise';
    const [endShown, setEndShown] = useState(false);
    // 0 = the start drawing is up, 1 = the end drawing is.
    const end = useSharedValue(0);

    useEffect(() => {
        if (reduceMotion) {
            cancelAnimation(end);
            end.value = endShown ? 1 : 0;
            return;
        }
        end.value = 0;
        end.value = withRepeat(
            withSequence(
                withTiming(0, { duration: HOLD_MS }),
                withTiming(1, { duration: FADE_MS }),
                withTiming(1, { duration: HOLD_MS }),
                withTiming(0, { duration: FADE_MS }),
            ),
            -1,
            false,
        );
        return () => cancelAnimation(end);
    }, [reduceMotion, endShown, end]);

    const endStyle = useAnimatedStyle(() => ({ opacity: end.value }));
    const startDot = useAnimatedStyle(() => ({ opacity: 1 - 0.75 * end.value }));
    const endDot = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * end.value }));

    if (frames.length < 2) return null;

    const panel = (
        <View
            className="bg-white border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden"
            style={{ height }}
            accessible
            accessibilityLabel={`${name}, start and end position`}
        >
            <Image source={frames[0]} resizeMode="contain" style={{ position: 'absolute', top: 8, left: 8, right: 8, bottom: 8 }} />
            <Animated.Image source={frames[1]} resizeMode="contain" style={[{ position: 'absolute', top: 8, left: 8, right: 8, bottom: 8 }, endStyle]} />
        </View>
    );

    return (
        <View>
            {reduceMotion ? (
                <SpringPressable delayMs={0} onPress={() => setEndShown((shown) => !shown)} accessibilityLabel={`${name}, show the ${endShown ? 'start' : 'end'} position`}>
                    {panel}
                </SpringPressable>
            ) : (
                panel
            )}
            <View className="flex-row justify-center mt-2" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: ink, marginHorizontal: 3 }, startDot]} />
                <Animated.View style={[{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: ink, marginHorizontal: 3 }, endDot]} />
            </View>
        </View>
    );
}
