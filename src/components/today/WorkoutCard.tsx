import React from 'react';
import { Text, View } from 'react-native';
import { CircleDashed, Dumbbell, Play } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { CheckControl } from './CheckControl';
import { exerciseLines, sessionLine } from './workoutText';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';
import type { CheckStatus, Exercise, SessionStatus, Workout, WorkoutSession } from '../../types/domain';

/** A session's status on the shared round control: done is ticked, partly the dashed ring, skipped the dash. */
const CONTROL_STATUS: Record<SessionStatus, CheckStatus> = { done: 'as_planned', partial: 'swapped', skipped: 'skipped' };
const STATE_LABEL: Record<SessionStatus, string> = { done: 'done', partial: 'partly done', skipped: 'skipped' };

function checkLabel(title: string, isNote: boolean, status: SessionStatus | undefined): string {
    if (status) return `${title}: ${STATE_LABEL[status]}. Change`;
    return isNote ? `Mark ${title} as done` : `Mark ${title} as done as planned`;
}

/**
 * One workout-row entry of today: the workout's name (a note: its text in italics), the exercises with their targets, what
 * the saved session says, the round check control, and Start (not checked yet) or Edit sets (done or partly).
 */
export function WorkoutCard({ isNote, workout, exercises, session, title, removed, onCheck, onCheckLong, onStart }: {
    /** A note entry ("Rest", "Football"): no exercises, no Start. */
    isNote: boolean;
    /** The planned workout; undefined for a note, or while the library loads. */
    workout: Workout | undefined;
    exercises: Map<string, Exercise>;
    session: WorkoutSession | undefined;
    title: string;
    /** The workout was removed from the library: still shown by name, struck through, with no Start. */
    removed: boolean;
    onCheck: () => void;
    onCheckLong: () => void;
    onStart: () => void;
}) {
    const { ink, onInk, success, gray, isDarkMode } = useTheme();
    const status = session?.status;
    const { lines, more } = workout ? exerciseLines(workout, exercises) : { lines: [], more: 0 };
    const skipped = status === 'skipped';
    const canStart = !!workout && !removed && (!status || skipped);
    const canEdit = !!workout && (status === 'done' || status === 'partial');

    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-3 py-3 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
        >
            <View className="flex-row items-center">
                <Dumbbell size={20} color={removed ? gray[400] : ink} />
                <Text
                    numberOfLines={2}
                    className={`flex-1 text-lg ml-3 pr-2 ${isNote ? 'italic font-semibold' : 'font-bold'} ${
                        removed ? 'text-gray-400 dark:text-gray-500 line-through' : 'text-gray-900 dark:text-white'
                    }`}
                >
                    {title}
                </Text>
                <CheckControl
                    status={status ? CONTROL_STATUS[status] : undefined}
                    label={checkLabel(title, isNote, status)}
                    RingIcon={CircleDashed}
                    onPress={onCheck}
                    onLongPress={onCheckLong}
                />
            </View>

            {lines.length > 0 || session || canStart || canEdit ? (
                <View className="pb-2 pr-2">
                    {lines.length > 0 ? (
                        <View className="mt-1" style={skipped ? { opacity: 0.45 } : undefined}>
                            {lines.map((line, index) => (
                                <Text key={index} numberOfLines={1} className="text-sm text-gray-500 dark:text-gray-400 mb-0.5">
                                    {line}
                                </Text>
                            ))}
                            {more > 0 ? <Text className="text-sm text-gray-500 dark:text-gray-400">{`and ${more} more`}</Text> : null}
                        </View>
                    ) : null}
                    {session ? (
                        <Text className="text-sm font-semibold mt-2" style={{ color: skipped ? gray[500] : success }}>
                            {sessionLine(session, workout)}
                        </Text>
                    ) : null}
                    {canStart ? (
                        <SpringPressable
                            delayMs={0}
                            onPress={onStart}
                            accessibilityLabel={`Start ${title}`}
                            className="flex-row items-center self-start rounded-full px-4 py-2 mt-3"
                            style={{ backgroundColor: ink }}
                        >
                            <Play size={14} color={onInk} fill={onInk} />
                            <Text className="text-sm font-bold ml-1.5" style={{ color: onInk }}>Start</Text>
                        </SpringPressable>
                    ) : null}
                    {canEdit ? (
                        <SpringPressable
                            delayMs={0}
                            onPress={onStart}
                            hitSlop={8}
                            accessibilityLabel={`Edit sets of ${title}`}
                            className="self-start py-1 mt-1.5"
                        >
                            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">Edit sets</Text>
                        </SpringPressable>
                    ) : null}
                </View>
            ) : (
                <View className="pb-1" />
            )}
        </View>
    );
}
