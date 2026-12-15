import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { PLAN_NOTE_MAX } from '../../constants/limits';

/** The picker's Note segment: a short text such as "Eating out", at most `PLAN_NOTE_MAX` characters. `placeholder` is the example shown while empty. */
export function NoteForm({ onAdd, placeholder = 'Eating out, leftovers, fasting…' }: { onAdd: (note: string) => void; placeholder?: string }) {
    const { gray, ink, onInk, isDarkMode } = useTheme();
    const [text, setText] = useState('');
    const note = text.trim();
    const submit = () => {
        if (note) onAdd(note);
    };

    return (
        <View>
            <View className="rounded-xl bg-gray-100 dark:bg-gray-800 px-3 flex-row items-center" style={{ height: 48 }}>
                <TextInput
                    value={text}
                    onChangeText={setText}
                    maxLength={PLAN_NOTE_MAX}
                    placeholder={placeholder}
                    placeholderTextColor={isDarkMode ? gray[500] : gray[400]}
                    className="flex-1 text-base text-gray-900 dark:text-white py-1"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    accessibilityLabel="Note"
                />
                <Text className="text-xs text-gray-400 dark:text-gray-500 ml-2">{text.length}/{PLAN_NOTE_MAX}</Text>
            </View>
            <SpringPressable
                delayMs={0}
                onPress={submit}
                disabled={!note}
                accessibilityLabel="Add note"
                className="items-center justify-center rounded-2xl mt-3"
                style={{ height: 50, backgroundColor: ink, opacity: note ? 1 : 0.4 }}
            >
                <Text className="text-base font-bold" style={{ color: onInk }}>Add</Text>
            </SpringPressable>
        </View>
    );
}
