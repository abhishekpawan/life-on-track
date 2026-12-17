import React from 'react';
import { Text, View } from 'react-native';
import { Droplet, Minus, Plus } from '../../ui/icons';
import { ProgressBar } from '../../ui/ProgressBar';
import { SpringPressable } from '../../ui/SpringPressable';
import { useWaterCount } from './useWaterCount';
import { useCountUp } from '../../../hooks/useCountUp';
import { useTheme } from '../../../hooks/useTheme';
import { CARD_SHADOW } from '../../../constants/tokens';
import type { Day } from '../../../types/domain';
import { formatLitres } from '../../../utils/body';

function RoundButton({ Icon, label, disabled, onPress }: { Icon: typeof Plus; label: string; disabled: boolean; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            accessibilityLabel={label}
            hitSlop={4}
            className="w-11 h-11 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
            style={{ opacity: disabled ? 0.4 : 1 }}
        >
            <Icon size={20} color={ink} />
        </SpringPressable>
    );
}

/**
 * Today's water: "5 of 8 glasses · 1.25 L", a thin bar (green once the goal is met, with one pulse when it is reached) and
 * round - and + buttons. The glass count eases to a new value.
 */
export function WaterCard({ today }: { today: Day }) {
    const { ink, success, gray, isDarkMode } = useTheme();
    const { count, goal, glassMl, add, canRemove, canAdd, isLoading } = useWaterCount(today);
    const shown = useCountUp(count);
    const met = count >= goal;
    const fill = Math.min(1, count / goal);

    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-3 py-3 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
        >
            <View className="flex-row items-center">
                <View className="flex-1 pr-2">
                    <View className="flex-row items-center">
                        <Droplet size={16} color={met ? success : gray[500]} />
                        <Text className="text-lg font-bold text-gray-900 dark:text-white ml-1.5">Water</Text>
                    </View>
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                        {shown} of {goal} glasses · {formatLitres(count, glassMl)}
                    </Text>
                </View>
                <RoundButton Icon={Minus} label="Remove a glass" disabled={!canRemove} onPress={() => add(-1)} />
                <View className="w-2" />
                <RoundButton Icon={Plus} label="Add a glass" disabled={!canAdd} onPress={() => add(1)} />
            </View>
            <ProgressBar
                fill={fill}
                color={met ? success : ink}
                goalMet={isLoading ? undefined : met}
                className="mt-3 mr-2"
                accessibilityValue={{ min: 0, max: goal, now: Math.min(count, goal) }}
            />
        </View>
    );
}
