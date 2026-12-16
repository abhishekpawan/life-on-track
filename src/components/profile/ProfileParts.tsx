import React from 'react';
import { Text, View } from 'react-native';
import { SettingsIconTile } from '../ui/SettingsRows';
import { SpringPressable } from '../ui/SpringPressable';
import { InkSwitch } from '../library/editorParts';
import { Minus, Plus, type LucideIcon } from '../ui/icons';
import { useTheme } from '../../hooks/useTheme';

/** The small pieces the Profile pages share: a switch row, round - and + buttons, and a goal row with the two. */

/** An icon tile, a title with a line under it (it may wrap) and a switch. */
export function SwitchRow({ Icon, title, subtitle, value, onValueChange }: { Icon: LucideIcon; title: string; subtitle: string; value: boolean; onValueChange: (on: boolean) => void }) {
    return (
        <View className="flex-row items-center p-4">
            <SettingsIconTile Icon={Icon} />
            <View className="flex-1 mr-3">
                <Text className="font-semibold text-gray-900 dark:text-white">{title}</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</Text>
            </View>
            <InkSwitch value={value} onValueChange={onValueChange} label={`${title} on or off`} />
        </View>
    );
}

export function StepButton({ Icon, label, disabled, onPress }: { Icon: LucideIcon; label: string; disabled: boolean; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            accessibilityLabel={label}
            className="w-9 h-9 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
            style={{ opacity: disabled ? 0.4 : 1 }}
        >
            <Icon size={18} color={ink} />
        </SpringPressable>
    );
}

/** "Daily goal" with a line under it and a - value + stepper on the right; one save per tap. */
export function GoalRow({ subtitle, valueText, valueLabel, lowerLabel, raiseLabel, canLower, canRaise, onLower, onRaise }: {
    subtitle: string;
    valueText: string;
    valueLabel: string;
    lowerLabel: string;
    raiseLabel: string;
    canLower: boolean;
    canRaise: boolean;
    onLower: () => void;
    onRaise: () => void;
}) {
    return (
        <View className="flex-row items-center px-4 py-3">
            <View className="flex-1 mr-3">
                <Text className="font-semibold text-gray-900 dark:text-white">Daily goal</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</Text>
            </View>
            <StepButton Icon={Minus} label={lowerLabel} disabled={!canLower} onPress={onLower} />
            <Text className="w-14 text-center text-base font-bold text-gray-900 dark:text-white" accessibilityLabel={valueLabel}>{valueText}</Text>
            <StepButton Icon={Plus} label={raiseLabel} disabled={!canRaise} onPress={onRaise} />
        </View>
    );
}
