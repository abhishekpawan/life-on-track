import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../../ui/BottomSheet';
import { TextField } from '../../library/editorParts';
import { ActionButton } from '../../week/SheetParts';
import { useKeyboardHeight } from '../../../hooks/useKeyboardHeight';
import { useBodyActions, useWeights } from '../../../hooks/data';
import { BODY_WEIGHT_KG } from '../../../constants/limits';
import type { Day } from '../../../types/domain';
import { latestWeight, parseWeight } from '../../../utils/body';
import { addDays, formatDayLong } from '../../../utils/date';
import { cleanNumberText } from '../../../utils/parseNumber';
import { WEIGHT_LOOKBACK_DAYS } from './WeightCard';

/** The field lives in the sheet's content, which the sheet unmounts once it has slid away: each opening starts from `initial`. */
function WeightForm({ day, initial, hasToday, onDone }: { day: Day; initial: string; hasToday: boolean; onDone: () => void }) {
    const { setWeight, removeWeight } = useBodyActions();
    const [text, setText] = useState(initial);
    const [error, setError] = useState<string | undefined>();

    const save = async () => {
        const kg = parseWeight(text);
        if (kg === null) {
            setError(`Enter a weight from ${BODY_WEIGHT_KG.min} to ${BODY_WEIGHT_KG.max} kg.`);
            return;
        }
        setError(undefined);
        if (await setWeight(day, kg)) onDone();
    };

    const remove = async () => {
        if (await removeWeight(day)) onDone();
    };

    return (
        <View>
            <View className="mt-1 mb-4">
                <TextField
                    label="Weight"
                    value={text}
                    onChangeText={(t) => {
                        setText(cleanNumberText(t));
                        setError(undefined);
                    }}
                    error={error}
                    keyboardType="decimal-pad"
                    maxLength={6}
                    suffix="kg"
                    placeholder="e.g. 72.4"
                    returnKeyType="done"
                    onSubmitEditing={() => void save()}
                    last
                />
            </View>
            <ActionButton label="Save" onPress={() => void save()} />
            {hasToday ? (
                <View className="mt-2.5">
                    <ActionButton kind="quiet" label="Remove today's weight" onPress={() => void remove()} />
                </View>
            ) : null}
        </View>
    );
}

/** "Log weight" / tap on today's weight: a decimal field with Save, and Remove when today already has a weight. Render it last in the screen. */
export function WeightSheet({ visible, today, onClose }: { visible: boolean; today: Day; onClose: () => void }) {
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();
    const { weights } = useWeights(addDays(today, -WEIGHT_LOOKBACK_DAYS), today);
    const latest = latestWeight(weights, today);

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Weight"
            subtitle={formatDayLong(today)}
            backdropLabel="Close the weight form"
            style={{ maxHeight: screenHeight - keyboard - insets.top - 16, marginBottom: keyboard }}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <WeightForm day={today} initial={latest ? latest.kg.toFixed(1) : ''} hasToday={latest?.day === today} onDone={onClose} />
            </ScrollView>
        </BottomSheet>
    );
}
