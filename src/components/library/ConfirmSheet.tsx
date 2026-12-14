import React from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { SHEET_BUTTON_CLASS } from '../../constants/sheet';
import { DANGER_COLOR } from '../../constants/tokens';

/**
 * A question with two answers, as a sheet (Discard changes? / Delete this?). The confirm button is red: the answer
 * destroys something. Both buttons act at once; the parent sets `visible` to false in each handler.
 */
export function ConfirmSheet({ visible, title, text, confirmLabel, cancelLabel, backdropLabel, onConfirm, onCancel }: {
    visible: boolean;
    title: string;
    text: string;
    confirmLabel: string;
    cancelLabel: string;
    backdropLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <BottomSheet visible={visible} onClose={onCancel} title={title} backdropLabel={backdropLabel}>
            <Text className="text-base text-gray-500 dark:text-gray-400 leading-6 mb-5">{text}</Text>
            <View className="gap-2.5">
                <SpringPressable
                    delayMs={0}
                    onPress={onConfirm}
                    className="h-[52px] rounded-2xl items-center justify-center"
                    style={{ backgroundColor: DANGER_COLOR }}
                    accessibilityLabel={confirmLabel}
                >
                    <Text className="text-base font-bold text-white">{confirmLabel}</Text>
                </SpringPressable>
                <SpringPressable
                    delayMs={0}
                    onPress={onCancel}
                    className={`h-[52px] rounded-2xl items-center justify-center ${SHEET_BUTTON_CLASS}`}
                    accessibilityLabel={cancelLabel}
                >
                    <Text className="text-base font-semibold text-gray-900 dark:text-white">{cancelLabel}</Text>
                </SpringPressable>
            </View>
        </BottomSheet>
    );
}
