import React from 'react';
import { Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { SESSION_DURATION_MIN, SESSION_NOTE_MAX } from '../../constants/limits';
import { TextField } from '../library/editorParts';
import { ActionButton } from '../week/SheetParts';
import { outcomeText, parseMinutes, type Outcome } from './sessionLogic';

/**
 * Finish: the outcome from the ticks, the duration (minutes) and a note, then Save. Nothing ticked: Save as skipped, or Keep
 * going. The duration and note live in the screen, so they survive Keep going.
 */
export function FinishSheet({ visible, outcome, duration, onDuration, note, onNote, busy, onSave, onSkip, onClose }: {
    visible: boolean;
    outcome: Outcome;
    duration: string;
    onDuration: (text: string) => void;
    note: string;
    onNote: (text: string) => void;
    busy: boolean;
    onSave: () => void;
    onSkip: () => void;
    onClose: () => void;
}) {
    const keyboard = useKeyboardHeight();
    const none = outcome.status === 'none';
    const durationOk = parseMinutes(duration).valid;
    return (
        <BottomSheet visible={visible} onClose={onClose} title="Finish workout" backdropLabel="Keep going" style={{ marginBottom: keyboard }}>
            <Text className="text-base font-bold text-gray-900 dark:text-white mb-4 mx-1">{outcomeText(outcome)}</Text>
            {none ? null : (
                <TextField
                    label="Duration (min)"
                    value={duration}
                    onChangeText={(text) => onDuration(text.replace(/\D/g, '').slice(0, 3))}
                    keyboardType="number-pad"
                    maxLength={3}
                    suffix="min"
                    error={durationOk ? undefined : `${SESSION_DURATION_MIN.min} to ${SESSION_DURATION_MIN.max} minutes`}
                />
            )}
            <TextField label="Note (optional)" value={note} onChangeText={onNote} maxLength={SESSION_NOTE_MAX} counter last />
            <View className="mt-5" style={{ gap: 10 }}>
                {none ? (
                    <ActionButton label="Save as skipped" onPress={onSkip} disabled={busy} />
                ) : (
                    <ActionButton label="Save" onPress={onSave} disabled={busy || !durationOk} />
                )}
                <ActionButton kind="quiet" label="Keep going" onPress={onClose} />
            </View>
        </BottomSheet>
    );
}
