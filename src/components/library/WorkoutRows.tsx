import React from 'react';
import { Text, View } from 'react-native';
import { ArrowDown, ArrowUp, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { DANGER_COLOR } from '../../constants/tokens';
import { cleanNumberText } from '../../utils/parseNumber';
import { EXERCISE_KIND_LABEL, MEASURE_LABEL, type Exercise } from '../../types/domain';
import { TargetField } from './TargetField';
import { FIELDS_OF, firstError, hasRest, rowErrors, type WorkoutRow } from './workoutDraft';

/** One small round-ish icon button of a row (move, remove). */
function RowButton({ Icon, label, disabled, onPress }: { Icon: typeof X; label: string; disabled?: boolean; onPress: () => void }) {
    const { gray } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            className="w-9 h-9 items-center justify-center"
            style={{ opacity: disabled ? 0.3 : 1 }}
            accessibilityLabel={label}
        >
            <Icon size={18} color={gray[500]} />
        </SpringPressable>
    );
}

/**
 * The exercises of the workout being edited, in order. Each row: the name (struck through when the exercise was removed), up,
 * down and remove, then its target in one line of small fields by measure (Sets, Reps, kg, Time or km) and Rest, and an
 * inline message under it when a number would be refused. At most 30 rows, so a plain list inside the form's scroll is fine.
 */
export function WorkoutRows({ rows, exercises, onChange, onMove, onRemove }: {
    rows: WorkoutRow[];
    exercises: Map<string, Exercise>;
    onChange: (index: number, patch: Partial<WorkoutRow>) => void;
    onMove: (index: number, direction: 1 | -1) => void;
    onRemove: (index: number) => void;
}) {
    return (
        <View>
            {rows.map((row, index) => {
                const exercise = exercises.get(row.exercise_id);
                const removed = !exercise || exercise.deleted_at != null;
                const measure = exercise?.measure ?? 'reps';
                const uses = FIELDS_OF[measure];
                const errors = rowErrors(row, measure);
                const message = firstError(errors);
                const detail = exercise ? `${EXERCISE_KIND_LABEL[exercise.kind]} · ${MEASURE_LABEL[measure]}` : '';
                return (
                    <View key={row.exercise_id} className={`py-3 ${index > 0 ? 'border-t border-gray-200 dark:border-gray-800' : ''}`}>
                        <View className="flex-row items-center">
                            <View className="flex-1 mr-1">
                                <Text
                                    className={`font-semibold ${removed ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}
                                    numberOfLines={1}
                                    accessibilityLabel={removed ? `${exercise?.name ?? 'Unknown exercise'}, removed` : undefined}
                                >
                                    {exercise?.name ?? 'Unknown exercise'}
                                </Text>
                                {detail ? <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{detail}</Text> : null}
                            </View>
                            <RowButton Icon={ArrowUp} label="Move up" disabled={index === 0} onPress={() => onMove(index, -1)} />
                            <RowButton Icon={ArrowDown} label="Move down" disabled={index === rows.length - 1} onPress={() => onMove(index, 1)} />
                            <RowButton Icon={X} label="Remove from workout" onPress={() => onRemove(index)} />
                        </View>
                        <View className="flex-row gap-2 mt-2">
                            {uses.includes('sets') ? (
                                <TargetField label="Sets" value={row.sets} onChangeText={(t) => onChange(index, { sets: digits(t) })} keyboardType="number-pad" maxLength={2} error={!!errors.sets} />
                            ) : null}
                            {uses.includes('reps') ? (
                                <TargetField label="Reps" value={row.reps} onChangeText={(t) => onChange(index, { reps: digits(t) })} keyboardType="number-pad" maxLength={3} error={!!errors.reps} />
                            ) : null}
                            {uses.includes('kg') ? (
                                <TargetField label="kg" value={row.kg} onChangeText={(t) => onChange(index, { kg: cleanNumberText(t) })} keyboardType="decimal-pad" maxLength={5} error={!!errors.kg} flex={1.2} />
                            ) : null}
                            {uses.includes('time') ? (
                                <TargetField label="Time (m:ss)" value={row.time} onChangeText={(t) => onChange(index, { time: clock(t) })} keyboardType="numbers-and-punctuation" maxLength={8} error={!!errors.time} flex={1.6} />
                            ) : null}
                            {uses.includes('km') ? (
                                <TargetField label="Distance (km)" value={row.km} onChangeText={(t) => onChange(index, { km: cleanNumberText(t) })} keyboardType="decimal-pad" maxLength={7} error={!!errors.km} />
                            ) : null}
                            {hasRest(measure) ? (
                                <TargetField label="Rest (s)" value={row.rest} onChangeText={(t) => onChange(index, { rest: digits(t) })} keyboardType="number-pad" maxLength={3} error={!!errors.rest} flex={1.2} />
                            ) : null}
                        </View>
                        {message ? <Text className="text-xs mt-1.5 mx-1" style={{ color: DANGER_COLOR }}>{message}</Text> : null}
                    </View>
                );
            })}
        </View>
    );
}

/** Keeps digits only. */
const digits = (text: string): string => text.replace(/\D/g, '');
/** Keeps digits and colons: "90", "1:30", "1:05:00". */
const clock = (text: string): string => text.replace(/[^0-9:]/g, '');
