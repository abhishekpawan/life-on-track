import React from 'react';
import { Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, type LucideIcon } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { SHEET_BUTTON_CLASS, SHEET_TILE_CLASS } from '../../constants/sheet';
import { DANGER_COLOR } from '../../constants/tokens';

/** A choice on a menu sheet: an icon, a label, a quiet line under it, a chevron. */
export function MenuRow({ Icon, label, hint, danger = false, onPress }: { Icon: LucideIcon; label: string; hint?: string; danger?: boolean; onPress: () => void }) {
    const { gray, isDarkMode } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            accessibilityLabel={label}
            className={`flex-row items-center px-4 mb-2 ${SHEET_TILE_CLASS}`}
            style={{ minHeight: 60 }}
        >
            <Icon size={20} color={danger ? DANGER_COLOR : isDarkMode ? gray[200] : gray[700]} />
            <View className="flex-1 mx-3 py-2">
                <Text className="text-base font-bold text-gray-900 dark:text-white" style={danger ? { color: DANGER_COLOR } : undefined}>
                    {label}
                </Text>
                {hint ? <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{hint}</Text> : null}
            </View>
            <ChevronRight size={18} color={isDarkMode ? gray[500] : gray[400]} />
        </SpringPressable>
    );
}

interface ActionButtonProps {
    label: string;
    onPress: () => void;
    kind?: 'primary' | 'quiet' | 'danger';
    disabled?: boolean;
    /** Share a row with another button. */
    flex?: boolean;
}

/** A full-width button at the bottom of a sheet: ink (primary), grey (quiet) or red (danger). */
export function ActionButton({ label, onPress, kind = 'primary', disabled = false, flex = false }: ActionButtonProps) {
    const { ink, onInk } = useTheme();
    const style = kind === 'primary' ? { backgroundColor: ink } : kind === 'danger' ? { backgroundColor: DANGER_COLOR } : undefined;
    const textStyle = kind === 'primary' ? { color: onInk } : undefined;
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            accessibilityLabel={label}
            className={`items-center justify-center rounded-2xl px-3 ${kind === 'quiet' ? SHEET_BUTTON_CLASS : ''} ${flex ? 'flex-1' : ''}`}
            style={[{ height: 50, opacity: disabled ? 0.4 : 1 }, style]}
        >
            <Text numberOfLines={1} className={`text-base font-bold ${kind === 'quiet' ? 'text-gray-900 dark:text-white' : kind === 'danger' ? 'text-white' : ''}`} style={textStyle}>
                {label}
            </Text>
        </SpringPressable>
    );
}

/** The two ways to copy: add only where a slot is empty, or wipe the target days first. */
export function ModeButtons({ replaceLabel, disabled = false, onFill, onReplace }: { replaceLabel: string; disabled?: boolean; onFill: () => void; onReplace: () => void }) {
    return (
        <View>
            <View className="flex-row" style={{ gap: 10 }}>
                <ActionButton flex kind="quiet" label="Fill empty slots" onPress={onFill} disabled={disabled} />
                <ActionButton flex label={replaceLabel} onPress={onReplace} disabled={disabled} />
            </View>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2.5 text-center">
                Fill keeps what is already planned. Replace clears the target first.
            </Text>
        </View>
    );
}

/** A yes / no question on a sheet. */
export function ConfirmStep({ text, confirmLabel, onConfirm, onCancel }: { text: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
    return (
        <View>
            <Text className="text-base text-gray-700 dark:text-gray-300 mb-4 leading-6">{text}</Text>
            <View className="flex-row" style={{ gap: 10 }}>
                <ActionButton flex kind="quiet" label="Cancel" onPress={onCancel} />
                <ActionButton flex kind="danger" label={confirmLabel} onPress={onConfirm} />
            </View>
        </View>
    );
}

/** "‹ Back" above a sub-step of a menu sheet. */
export function StepBack({ onPress }: { onPress: () => void }) {
    const { gray, isDarkMode } = useTheme();
    return (
        <SpringPressable delayMs={0} onPress={onPress} accessibilityLabel="Back" hitSlop={8} className="flex-row items-center self-start mb-3 -ml-1">
            <ChevronLeft size={18} color={isDarkMode ? gray[400] : gray[500]} />
            <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">Back</Text>
        </SpringPressable>
    );
}
