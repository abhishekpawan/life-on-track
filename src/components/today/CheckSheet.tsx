import React from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { SpringPressable } from '../ui/SpringPressable';
import { ArrowLeftRight, Check, Minus, RotateCcw, type LucideIcon } from '../ui/icons';
import { useTheme } from '../../hooks/useTheme';
import { SHEET_TILE_CLASS } from '../../constants/sheet';
import { SLOT_LABEL, type CheckStatus, type FoodSlot } from '../../types/domain';

type Choice = CheckStatus | 'clear';

export function Tile({ Icon, label, hint, selected, disabled, onPress }: { Icon: LucideIcon; label: string; hint?: string; selected?: boolean; disabled?: boolean; onPress: () => void }) {
    const { ink, success, gray } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            className={`${SHEET_TILE_CLASS} flex-row items-center px-4 py-3.5 mb-2.5`}
            style={disabled ? { opacity: 0.5 } : undefined}
            accessibilityHint={hint}
            accessibilityState={{ disabled: !!disabled, selected: !!selected }}
        >
            <Icon size={20} color={disabled ? gray[400] : ink} />
            <View className="flex-1 ml-3">
                <Text className="text-base font-semibold text-gray-900 dark:text-white">{label}</Text>
                {hint ? <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{hint}</Text> : null}
            </View>
            {selected ? <Check size={18} color={success} strokeWidth={3} /> : null}
        </SpringPressable>
    );
}

/** What a slot's check can be: as planned, swapped (opens the picker), skipped, or cleared. */
export function CheckSheet({ visible, slot, status, hasPlan, onChoose, onClose }: {
    visible: boolean;
    slot: FoodSlot;
    status: CheckStatus | undefined;
    hasPlan: boolean;
    onChoose: (choice: Choice) => void;
    onClose: () => void;
}) {
    return (
        <BottomSheet visible={visible} onClose={onClose} title={SLOT_LABEL[slot]} subtitle="How did it go?" backdropLabel="Close the meal choices">
            <Tile Icon={Check} label="As planned" hint={hasPlan ? undefined : 'Nothing is planned for this meal'} disabled={!hasPlan} selected={status === 'as_planned'} onPress={() => onChoose('as_planned')} />
            <Tile Icon={ArrowLeftRight} label="Swapped…" hint="Pick what you had instead" selected={status === 'swapped'} onPress={() => onChoose('swapped')} />
            <Tile Icon={Minus} label="Skipped" selected={status === 'skipped'} onPress={() => onChoose('skipped')} />
            {status ? <Tile Icon={RotateCcw} label="Clear" hint="Back to not tracked" onPress={() => onChoose('clear')} /> : null}
        </BottomSheet>
    );
}
