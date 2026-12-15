import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { YinYang } from '../ui/YinYang';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';
import { SLOT_LABEL, type FoodSlot } from '../../types/domain';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 68;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const FILL_MS = 650;

/**
 * The day balance: the yin-yang inside a ring that fills as slots are ticked (ink while going, green when every slot is
 * tracked), with one line saying where the day stands.
 */
export function DayBalance({ done, total, nothingYet, nextSlot, hasWorkout = false, workoutNext = false }: {
    done: number;
    total: number;
    nothingYet: boolean;
    nextSlot: FoodSlot | null;
    /** Today has workout entries: `done` and `total` count them with the meals, and the line says "tracked" instead of "meals tracked". */
    hasWorkout?: boolean;
    /** A workout entry is still unchecked: named in the hint once every meal slot is. */
    workoutNext?: boolean;
}) {
    const { ink, success, gray, isDarkMode } = useTheme();
    const reduceMotion = useReducedMotion();
    const allDone = total > 0 && done >= total;
    const target = total > 0 ? Math.min(done / total, 1) : 0;

    const progress = useSharedValue(0);
    useEffect(() => {
        progress.value = reduceMotion ? target : withTiming(target, { duration: FILL_MS, easing: Easing.out(Easing.cubic) });
    }, [target, reduceMotion, progress]);
    const ringProps = useAnimatedProps(() => ({ strokeDashoffset: CIRCUMFERENCE * (1 - progress.value) }));

    const things = hasWorkout ? '' : ` ${total === 1 ? 'meal' : 'meals'}`;
    const title = allDone ? (hasWorkout ? 'Everything tracked' : 'All meals tracked') : nothingYet && done === 0 ? 'Nothing planned yet' : `${done} of ${total}${things} tracked`;
    const hint = allDone
        ? 'Nothing left to tick. Well done.'
        : nothingYet && done === 0
          ? 'Plan meals below or in Week.'
          : nextSlot
            ? `Next up: ${SLOT_LABEL[nextSlot]}`
            : workoutNext
              ? 'Next up: Workout'
              : '';

    return (
        <View
            className="flex-row items-center bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
            accessible
            accessibilityLabel={hint ? `${title}. ${hint}` : title}
        >
            <View style={{ width: SIZE, height: SIZE }} className="items-center justify-center mr-4">
                <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
                    <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={isDarkMode ? gray[800] : gray[200]} strokeWidth={STROKE} fill="none" />
                    <AnimatedCircle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        stroke={allDone ? success : ink}
                        strokeWidth={STROKE}
                        strokeLinecap="round"
                        strokeOpacity={done > 0 ? 1 : 0}
                        fill="none"
                        strokeDasharray={CIRCUMFERENCE}
                        animatedProps={ringProps}
                        rotation={-90}
                        origin={`${SIZE / 2}, ${SIZE / 2}`}
                    />
                </Svg>
                <YinYang size={44} />
            </View>
            <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">{title}</Text>
                {hint ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{hint}</Text> : null}
            </View>
        </View>
    );
}
