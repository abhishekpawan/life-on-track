import React from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from './SpringPressable';
import { useTheme } from '../../hooks/useTheme';

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
    Icon?: React.ComponentType<{ size?: number; color?: string }>;
    accessibilityLabel?: string;
}

interface SegmentedControlProps<T extends string> {
    options: SegmentedOption<T>[];
    /** The picked option, or empty / null while nothing is picked yet. */
    value: T | '' | null;
    onChange: (value: T) => void;
}

/**
 * The app's pick-one tabs (the picker's Meals / Food items / Note, the exercise kind). The picked segment is filled with
 * `ink`, its label in `onInk`; the others are plain and muted. Use this for any new pick-one control so they all look and
 * behave the same.
 */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
    const { ink, onInk, isDarkMode, gray } = useTheme();
    const idleColor = isDarkMode ? gray[400] : gray[500];

    return (
        <View className="flex-row bg-gray-100 dark:bg-gray-800 p-0.5 rounded-xl gap-0.5">
            {options.map(({ value: optionValue, label, Icon, accessibilityLabel }) => {
                const isActive = optionValue === value;
                const color = isActive ? onInk : idleColor;
                return (
                    <SpringPressable
                        key={optionValue}
                        delayMs={0}
                        onPress={() => onChange(optionValue)}
                        className="flex-1 py-2 px-1 rounded-[10px] flex-row items-center justify-center"
                        style={isActive ? { backgroundColor: ink } : undefined}
                        accessibilityLabel={accessibilityLabel ?? label}
                        accessibilityState={{ selected: isActive }}
                    >
                        {Icon ? <Icon size={14} color={color} /> : null}
                        <Text className={`text-xs font-bold ${Icon ? 'ml-1.5' : ''}`} style={{ color }} numberOfLines={1}>
                            {label}
                        </Text>
                    </SpringPressable>
                );
            })}
        </View>
    );
}
