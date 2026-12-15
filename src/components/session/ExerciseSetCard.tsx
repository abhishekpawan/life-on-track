import React from 'react';
import { Text, View } from 'react-native';
import { BookOpen, Minus, Plus } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { SESSION_SET_NO } from '../../constants/limits';
import type { Measure } from '../../types/domain';
import { EditorCard } from '../library/editorParts';
import { SetRow } from './SetRow';
import type { RowField, RowState } from './sessionLogic';

/** One exercise of the session: name, target, last time, its set rows, and add / remove set. */
export function ExerciseSetCard({ name, removed, measure, targetLine, lastLine, rows, onHowTo, onChange, onToggle, onAddSet, onRemoveSet }: {
    name: string;
    /** The exercise was removed from the library: its name is struck through, it can still be logged. */
    removed: boolean;
    measure: Measure;
    targetLine: string;
    lastLine: string;
    rows: RowState[];
    /** Opens the demo; given only when the exercise is linked to an entry that is in the catalogue. */
    onHowTo?: () => void;
    onChange: (rowIndex: number, field: RowField, text: string) => void;
    onToggle: (rowIndex: number) => void;
    onAddSet: () => void;
    onRemoveSet: () => void;
}) {
    const { gray, ink } = useTheme();
    return (
        <EditorCard>
            <View className="flex-row items-center justify-between">
                <Text className={`flex-1 mr-3 text-base font-bold ${removed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>{name}</Text>
                {onHowTo ? (
                    <SpringPressable
                        delayMs={0}
                        onPress={onHowTo}
                        hitSlop={6}
                        className="flex-row items-center h-8 px-3 rounded-full bg-gray-100 dark:bg-gray-800"
                        accessibilityLabel={`How to do ${name}`}
                    >
                        <BookOpen size={14} color={ink} />
                        <Text className="text-xs font-bold text-gray-900 dark:text-white ml-1.5">How to</Text>
                    </SpringPressable>
                ) : null}
            </View>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">{targetLine}</Text>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-2">{lastLine}</Text>
            {rows.map((row, i) => (
                <SetRow key={i} no={i + 1} row={row} measure={measure} onChange={(field, text) => onChange(i, field, text)} onToggle={() => onToggle(i)} />
            ))}
            <View className="flex-row items-center justify-between mt-1">
                {rows.length < SESSION_SET_NO.max ? (
                    <SpringPressable delayMs={0} onPress={onAddSet} hitSlop={6} className="flex-row items-center py-2" accessibilityLabel={`Add a set to ${name}`}>
                        <Plus size={16} color={ink} />
                        <Text className="text-sm font-bold text-gray-900 dark:text-white ml-1.5">Add set</Text>
                    </SpringPressable>
                ) : (
                    <View />
                )}
                {rows.length > 1 ? (
                    <SpringPressable delayMs={0} onPress={onRemoveSet} hitSlop={6} className="flex-row items-center py-2" accessibilityLabel={`Remove the last set of ${name}`}>
                        <Minus size={14} color={gray[500]} />
                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Remove set</Text>
                    </SpringPressable>
                ) : null}
            </View>
        </EditorCard>
    );
}
