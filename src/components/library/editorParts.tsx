import React from 'react';
import { Switch, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Star, type LucideIcon } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW, DANGER_COLOR } from '../../constants/tokens';

/** The small pieces both editors are built from: a card, a labelled text field, a switch row. */

/** A raised card on the gray page; the editors stack these with a gap. */
export function EditorCard({ children }: { children: React.ReactNode }) {
    const { isDarkMode } = useTheme();
    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-4"
            style={!isDarkMode ? CARD_SHADOW : undefined}
        >
            {children}
        </View>
    );
}

/** The small uppercase label over a field or a group, with an optional note on the right (a counter). */
export function FieldLabel({ children, note }: { children: string; note?: string }) {
    return (
        <View className="flex-row items-end justify-between mb-1.5 mx-1">
            <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{children}</Text>
            {note ? <Text className="text-xs text-gray-500 dark:text-gray-400">{note}</Text> : null}
        </View>
    );
}

/** What a field's `inputRef` holds: the text input's instance (for `.focus()`). */
export type InputRef = React.ComponentRef<typeof TextInput>;

type TextFieldProps = Pick<
    TextInputProps,
    'value' | 'onChangeText' | 'placeholder' | 'maxLength' | 'keyboardType' | 'returnKeyType' | 'autoFocus' | 'multiline' | 'onSubmitEditing' | 'autoCapitalize'
> & {
    label: string;
    /** Shown in red under the field. */
    error?: string;
    /** A unit or hint on the right inside the field ("kcal", "g"). */
    suffix?: string;
    inputRef?: React.Ref<InputRef>;
    /** Show "n/max" once the text is near the limit. */
    counter?: boolean;
    last?: boolean;
};

/** A labelled field in a card: grey well, rounded, with a counter near the limit and an error line. */
export function TextField({ label, error, suffix, inputRef, counter, last, multiline, maxLength, value, ...rest }: TextFieldProps) {
    const { gray } = useTheme();
    const length = value?.length ?? 0;
    const near = counter && maxLength != null && length >= Math.floor(maxLength * 0.75);
    return (
        <View className={last ? '' : 'mb-4'}>
            <FieldLabel note={near ? `${length}/${maxLength}` : undefined}>{label}</FieldLabel>
            <View
                className={`flex-row items-center rounded-2xl border bg-gray-50 dark:bg-gray-800 px-4 ${error ? '' : 'border-gray-200 dark:border-gray-700'}`}
                style={error ? { borderColor: DANGER_COLOR } : undefined}
            >
                <TextInput
                    ref={inputRef}
                    value={value}
                    maxLength={maxLength}
                    multiline={multiline}
                    placeholderTextColor={gray[400]}
                    className="flex-1 text-base text-gray-900 dark:text-white py-3"
                    style={multiline ? { minHeight: 96, textAlignVertical: 'top' } : undefined}
                    accessibilityLabel={label}
                    {...rest}
                />
                {suffix ? <Text className="text-sm text-gray-500 dark:text-gray-400 ml-2">{suffix}</Text> : null}
            </View>
            {error ? <Text className="text-xs mt-1.5 mx-1" style={{ color: DANGER_COLOR }}>{error}</Text> : null}
        </View>
    );
}

/** The app's switch look: an ink track when on, grey when off. */
export function InkSwitch({ value, onValueChange, disabled, label }: { value: boolean; onValueChange: (on: boolean) => void; disabled?: boolean; label: string }) {
    const { ink, onInk, gray, isDarkMode } = useTheme();
    return (
        <Switch
            value={value}
            onValueChange={onValueChange}
            disabled={disabled}
            trackColor={{ false: isDarkMode ? gray[700] : gray[300], true: ink }}
            thumbColor={value ? onInk : isDarkMode ? gray[400] : gray[50]}
            accessibilityLabel={label}
        />
    );
}

/** An icon tile, a title with a line under it, and a control on the right: the Favourite row. */
export function SwitchRow({ Icon, title, subtitle, value, onValueChange }: {
    Icon: LucideIcon;
    title: string;
    subtitle: string;
    value: boolean;
    onValueChange: (on: boolean) => void;
}) {
    const { ink } = useTheme();
    return (
        <View className="flex-row items-center">
            <View className="w-10 h-10 rounded-xl items-center justify-center mr-3 bg-gray-100 dark:bg-gray-800">
                <Icon size={20} color={ink} />
            </View>
            <View className="flex-1 mr-2">
                <Text className="font-semibold text-gray-900 dark:text-white">{title}</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</Text>
            </View>
            <InkSwitch value={value} onValueChange={onValueChange} label={title} />
        </View>
    );
}

/** The favourite row of both editors. */
export function FavouriteRow({ value, onValueChange }: { value: boolean; onValueChange: (on: boolean) => void }) {
    return <SwitchRow Icon={Star} title="Favourite" subtitle="Shows first in lists and pickers" value={value} onValueChange={onValueChange} />;
}

/** A quiet full-width text button (Delete). */
export function DangerButton({ label, Icon, onPress }: { label: string; Icon: LucideIcon; onPress: () => void }) {
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            className="flex-row items-center justify-center py-4 mt-2"
            accessibilityLabel={label}
        >
            <Icon size={18} color={DANGER_COLOR} />
            <Text className="font-semibold ml-2" style={{ color: DANGER_COLOR }}>{label}</Text>
        </SpringPressable>
    );
}
