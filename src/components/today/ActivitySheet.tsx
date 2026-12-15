import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { TextField } from '../library/editorParts';
import { ActionButton } from '../week/SheetParts';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { SESSION_NOTE_MAX } from '../../constants/limits';
import type { ActivityChoice, Day, Measure, SessionInput } from '../../types/domain';
import { cleanNumberText } from '../../utils/parseNumber';
import { buildActivity, EMPTY_ACTIVITY, type ActivityErrors } from './activity';

/** The fields live in the sheet's content, which the sheet unmounts once it has slid away: each opening starts empty. */
function ActivityForm({ day, choice, measure, onSave }: {
    day: Day;
    choice: ActivityChoice;
    measure: Measure | null;
    onSave: (input: SessionInput) => void;
}) {
    const [fields, setFields] = useState(EMPTY_ACTIVITY);
    const [errors, setErrors] = useState<ActivityErrors>({});
    const set = (key: keyof typeof EMPTY_ACTIVITY, value: string) => {
        setFields((f) => ({ ...f, [key]: value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };
    const measured = measure === 'reps' || measure === 'reps_weight' || measure === 'distance';
    const number = (key: keyof typeof EMPTY_ACTIVITY) => (text: string) => set(key, cleanNumberText(text));

    const save = () => {
        const result = buildActivity(day, choice, measure, fields);
        setErrors(result.errors);
        if (result.input) onSave(result.input);
    };

    return (
        <View>
            <View className="mt-1">
                <TextField label="Duration (min)" value={fields.duration} onChangeText={number('duration')} error={errors.duration} keyboardType="number-pad" maxLength={3} placeholder="Optional" suffix="min" last={!measured} />
                {measure === 'reps' || measure === 'reps_weight' ? (
                    <View className="flex-row" style={{ gap: 12 }}>
                        <View className="flex-1">
                            <TextField label="Reps" value={fields.reps} onChangeText={number('reps')} error={errors.reps} keyboardType="number-pad" maxLength={4} placeholder="Optional" last />
                        </View>
                        {measure === 'reps_weight' ? (
                            <View className="flex-1">
                                <TextField label="Weight" value={fields.kg} onChangeText={number('kg')} error={errors.kg} keyboardType="decimal-pad" maxLength={5} placeholder="Optional" suffix="kg" last />
                            </View>
                        ) : null}
                    </View>
                ) : null}
                {measure === 'distance' ? (
                    <TextField label="Distance" value={fields.km} onChangeText={number('km')} error={errors.km} keyboardType="decimal-pad" maxLength={7} placeholder="Optional" suffix="km" last />
                ) : null}
            </View>
            <View className="mt-4 mb-4">
                <TextField label="Note" value={fields.note} onChangeText={(t) => set('note', t)} maxLength={SESSION_NOTE_MAX} counter placeholder="Optional" returnKeyType="done" last />
            </View>
            <ActionButton label="Save" onPress={save} />
        </View>
    );
}

/**
 * "+ Log activity", second step: what was picked (a workout or one exercise) with its duration, one line by the exercise's
 * measure (reps; reps and kg; km; none for time, the duration is it) and a note. Save hands back the session to write.
 */
export function ActivitySheet({ visible, day, choice, name, measure, onSave, onClose }: {
    visible: boolean;
    day: Day;
    choice: ActivityChoice | null;
    name: string;
    /** The exercise's measure; null for a workout. */
    measure: Measure | null;
    onSave: (input: SessionInput) => void;
    onClose: () => void;
}) {
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();
    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title={name}
            subtitle="Log an activity"
            backdropLabel="Close the activity form"
            style={{ maxHeight: screenHeight - keyboard - insets.top - 16, marginBottom: keyboard }}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {choice ? <ActivityForm day={day} choice={choice} measure={measure} onSave={onSave} /> : null}
            </ScrollView>
        </BottomSheet>
    );
}
