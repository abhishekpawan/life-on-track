import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { TextField } from '../library/editorParts';
import { ActionButton } from '../week/SheetParts';
import { useKcalTarget } from './useKcalTarget';
import { formatCount } from '../../utils/format';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { KCAL_TARGET } from '../../constants/limits';

/** The target as whole kcal inside KCAL_TARGET, or null for empty or out-of-range text. */
function parseKcal(text: string): number | null {
    if (!/^\d+$/.test(text.trim())) return null;
    const kcal = Number(text);
    return kcal >= KCAL_TARGET.min && kcal <= KCAL_TARGET.max ? kcal : null;
}

/** The field lives in the sheet's content, which the sheet unmounts once it has slid away: each opening starts from `initial`. */
function KcalForm({ initial, onDone }: { initial: string; onDone: () => void }) {
    const { save } = useKcalTarget();
    const [text, setText] = useState(initial);
    const [error, setError] = useState<string | undefined>();

    const submit = async () => {
        const kcal = parseKcal(text);
        if (kcal === null) {
            setError(`Enter a number from ${formatCount(KCAL_TARGET.min)} to ${formatCount(KCAL_TARGET.max)} kcal.`);
            return;
        }
        setError(undefined);
        if (await save(kcal)) onDone();
    };

    return (
        <View>
            <View className="mt-1 mb-4">
                <TextField
                    label="Calories a day"
                    value={text}
                    onChangeText={(t) => {
                        setText(t.replace(/[^0-9]/g, ''));
                        setError(undefined);
                    }}
                    error={error}
                    keyboardType="number-pad"
                    maxLength={4}
                    suffix="kcal"
                    placeholder="e.g. 2000"
                    returnKeyType="done"
                    onSubmitEditing={() => void submit()}
                    last
                />
            </View>
            <ActionButton label="Save" onPress={() => void submit()} />
        </View>
    );
}

/** Tap on the target: a number field with Save, lifted above the keyboard. Render it last in the page. */
export function KcalTargetSheet({ visible, current, onClose }: { visible: boolean; current: number | null; onClose: () => void }) {
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Daily target"
            subtitle="Calories you aim to eat in a day"
            backdropLabel="Close the target form"
            style={{ maxHeight: screenHeight - keyboard - insets.top - 16, marginBottom: keyboard }}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <KcalForm initial={current === null ? '' : String(current)} onDone={onClose} />
            </ScrollView>
        </BottomSheet>
    );
}
