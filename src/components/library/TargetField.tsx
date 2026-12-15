import React from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { DANGER_COLOR } from '../../constants/tokens';

/** One small number box of a workout row: a muted label over a centred field. `flex` sets its share of the line. */
export function TargetField({ label, value, onChangeText, keyboardType, maxLength, error, flex = 1 }: {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    keyboardType: TextInputProps['keyboardType'];
    maxLength: number;
    error?: boolean;
    flex?: number;
}) {
    const { gray } = useTheme();
    return (
        <View style={{ flex }}>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1 mx-1" numberOfLines={1}>{label}</Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                keyboardType={keyboardType}
                maxLength={maxLength}
                placeholder="-"
                placeholderTextColor={gray[400]}
                selectTextOnFocus
                className={`h-10 rounded-xl border bg-gray-50 dark:bg-gray-800 px-1 text-center text-base text-gray-900 dark:text-white ${error ? '' : 'border-gray-200 dark:border-gray-700'}`}
                style={[{ textAlignVertical: 'center', paddingVertical: 0 }, error ? { borderColor: DANGER_COLOR } : null]}
                accessibilityLabel={label}
            />
        </View>
    );
}
