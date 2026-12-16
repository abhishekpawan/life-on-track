import React, { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../../ui/BottomSheet';
import { SpringPressable } from '../../ui/SpringPressable';
import { TextField } from '../../library/editorParts';
import { ActionButton } from '../../week/SheetParts';
import { useKeyboardHeight } from '../../../hooks/useKeyboardHeight';
import { useBodyActions, useStepDays } from '../../../hooks/data';
import { STEPS_DAY } from '../../../constants/limits';
import type { Day } from '../../../types/domain';
import { formatDayLong } from '../../../utils/date';
import { formatCount } from '../../../utils/format';

/** The quick-add buttons: each adds its amount to the number in the field. */
export const STEP_QUICK_ADDS = [500, 1000, 2000] as const;
/** The field never holds more digits than the limit has. */
const MAX_DIGITS = String(STEPS_DAY.max).length;

/** The field lives in the sheet's content, which the sheet unmounts once it has slid away: each opening starts from `initial`. */
function StepsForm({ day, initial, onDone }: { day: Day; initial: number; onDone: () => void }) {
    const { setSteps } = useBodyActions();
    const [text, setText] = useState(initial > 0 ? String(initial) : '');
    // 'added' when the last change to the number was a quick-add button, else 'typed'.
    const [how, setHow] = useState<'typed' | 'added'>('typed');
    const [error, setError] = useState<string | undefined>();

    const quickAdd = (amount: number) => {
        const next = Math.min(10 ** MAX_DIGITS - 1, (Number(text) || 0) + amount);
        setText(String(next));
        setHow('added');
        setError(undefined);
    };

    const save = async () => {
        const count = text === '' ? 0 : Number(text);
        if (!Number.isInteger(count) || count < STEPS_DAY.min || count > STEPS_DAY.max) {
            setError(`Enter a whole number from ${formatCount(STEPS_DAY.min)} to ${formatCount(STEPS_DAY.max)}.`);
            return;
        }
        setError(undefined);
        if (await setSteps(day, count, how)) onDone();
    };

    return (
        <View>
            <View className="mt-1 mb-3">
                <TextField
                    label="Steps today"
                    value={text}
                    onChangeText={(t) => {
                        setText(t.replace(/\D/g, ''));
                        setHow('typed');
                        setError(undefined);
                    }}
                    error={error}
                    keyboardType="number-pad"
                    maxLength={MAX_DIGITS}
                    suffix="steps"
                    placeholder="e.g. 6240"
                    returnKeyType="done"
                    onSubmitEditing={() => void save()}
                    last
                />
            </View>
            <View className="flex-row mb-4" style={{ gap: 10 }}>
                {STEP_QUICK_ADDS.map((amount) => (
                    <SpringPressable
                        key={amount}
                        delayMs={0}
                        onPress={() => quickAdd(amount)}
                        accessibilityLabel={`Add ${formatCount(amount)} steps`}
                        className="flex-1 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
                        style={{ height: 44 }}
                    >
                        <Text className="text-base font-semibold text-gray-900 dark:text-white">{`+${formatCount(amount)}`}</Text>
                    </SpringPressable>
                ))}
            </View>
            <ActionButton label="Save" onPress={() => void save()} />
        </View>
    );
}

/** "Log steps" / tap on the Steps card: a whole-number field with today's count, +500 / +1,000 / +2,000 quick adds and Save. Render it last in the screen. */
export function StepsSheet({ visible, today, onClose }: { visible: boolean; today: Day; onClose: () => void }) {
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();
    const { stepsOn } = useStepDays(today, today);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Steps"
            subtitle={formatDayLong(today)}
            backdropLabel="Close the steps form"
            style={{ maxHeight: screenHeight - keyboard - insets.top - 16, marginBottom: keyboard }}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <StepsForm day={today} initial={stepsOn(today)} onDone={onClose} />
            </ScrollView>
        </BottomSheet>
    );
}
