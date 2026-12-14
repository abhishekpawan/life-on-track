import React from 'react';
import { TextInput, View } from 'react-native';
import { Search, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';

/** The search field above a library list, with a clear button once something is typed. */
export function LibrarySearch({ value, onChangeText, placeholder }: { value: string; onChangeText: (text: string) => void; placeholder: string }) {
    const { gray } = useTheme();
    return (
        <View className="flex-row items-center rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 pl-3.5 pr-1.5">
            <Search size={18} color={gray[400]} />
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={gray[400]}
                autoCorrect={false}
                returnKeyType="search"
                className="flex-1 text-base text-gray-900 dark:text-white py-3 ml-2.5"
                accessibilityLabel={placeholder}
            />
            {value ? (
                <SpringPressable delayMs={0} onPress={() => onChangeText('')} className="w-9 h-9 items-center justify-center" accessibilityLabel="Clear search">
                    <X size={16} color={gray[400]} />
                </SpringPressable>
            ) : null}
        </View>
    );
}
