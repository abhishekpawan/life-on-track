import React from 'react';
import { Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { CalendarPlus, Utensils, X } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { ChipMotion } from '../plan/ChipMotion';
import { EntryChip } from '../plan/EntryChip';
import { CheckControl, slotCheckLabel } from './CheckControl';
import { formatClock } from './clock';
import type { SlotData } from './useTodayData';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW } from '../../constants/tokens';
import { SLOT_LABEL, type EatenEntry, type FoodItem, type Meal, type PlanEntry } from '../../types/domain';
import { entryTitle, isRemoved } from '../../utils/entries';

type Foods = Map<string, FoodItem>;
type Meals = Map<string, Meal>;

type SlotCardProps = {
    data: SlotData;
    foods: Foods;
    meals: Meals;
    onCheck: () => void;
    onCheckLong: () => void;
    onPlan: () => void;
    onLog: () => void;
    onRemoveExtra: (id: string) => void;
};

const SUB_LABEL = 'text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5';

function Chips({ entries, foods, meals }: { entries: (PlanEntry | EatenEntry)[]; foods: Foods; meals: Meals }) {
    return (
        <View className="flex-row flex-wrap gap-2">
            {entries.map((entry) => (
                <ChipMotion key={entry.id}>
                    <EntryChip title={entryTitle(entry, foods, meals)} removed={isRemoved(entry, foods, meals)} kind={entry.kind} />
                </ChipMotion>
            ))}
        </View>
    );
}

function SmallButton({ Icon, label, onPress }: { Icon: typeof Utensils; label: string; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable delayMs={0} onPress={onPress} className="flex-row items-center rounded-full bg-gray-100 dark:bg-gray-800 px-3.5 py-2">
            <Icon size={15} color={ink} />
            <Text className="text-sm font-semibold text-gray-900 dark:text-white ml-1.5">{label}</Text>
        </SpringPressable>
    );
}

/** One slot of today: label and time, the plan, what was eaten instead or on top, and the round check control. */
export function SlotCard({ data, foods, meals, onCheck, onCheckLong, onPlan, onLog, onRemoveExtra }: SlotCardProps) {
    const { gray, isDarkMode } = useTheme();
    const { slot, time, planned, check, eaten } = data;
    const status = check?.status;
    const swaps = eaten.filter((e) => e.reason === 'swap');
    const extras = eaten.filter((e) => e.reason === 'extra');
    const notEaten = status === 'swapped' || status === 'skipped';
    const empty = planned.length === 0 && eaten.length === 0 && !check;

    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 pl-5 pr-3 py-3 mb-3"
            style={isDarkMode ? undefined : CARD_SHADOW}
        >
            {/* Chips on the card when it mounts do not fade in: only chips added later do. */}
            <LayoutAnimationConfig skipEntering>
                <View className="flex-row items-center">
                    <View className="flex-1 pr-2">
                        <Text className="text-lg font-bold text-gray-900 dark:text-white">{SLOT_LABEL[slot]}</Text>
                        {time ? <Text className="text-sm text-gray-500 dark:text-gray-400">{formatClock(time)}</Text> : null}
                    </View>
                    <CheckControl status={status} label={slotCheckLabel(slot, status, planned.length > 0)} onPress={onCheck} onLongPress={onCheckLong} />
                </View>

                {empty ? (
                    <View className="pb-2 pr-2">
                        <Text className="text-base text-gray-500 dark:text-gray-400 mb-3">Nothing planned</Text>
                        <View className="flex-row flex-wrap gap-2">
                            <SmallButton Icon={CalendarPlus} label="Plan it" onPress={onPlan} />
                            <SmallButton Icon={Utensils} label="Log what I ate" onPress={onLog} />
                        </View>
                    </View>
                ) : (
                    <View className="pb-2 pr-2">
                        {planned.length > 0 ? (
                            <View className="mt-1" style={notEaten ? { opacity: 0.45 } : undefined} pointerEvents="none">
                                <Chips entries={planned} foods={foods} meals={meals} />
                            </View>
                        ) : status === 'skipped' || !check ? null : (
                            <Text className="text-base text-gray-500 dark:text-gray-400">Nothing planned</Text>
                        )}
                        {status === 'skipped' ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">Skipped</Text> : null}
                        {swaps.length > 0 ? (
                            <View className="mt-3">
                                <Text className={SUB_LABEL}>Had instead:</Text>
                                <Chips entries={swaps} foods={foods} meals={meals} />
                            </View>
                        ) : null}
                        {extras.length > 0 ? (
                            <View className="mt-3">
                                <Text className={SUB_LABEL}>Also had:</Text>
                                <View className="flex-row flex-wrap gap-2">
                                    {extras.map((entry) => (
                                        <ChipMotion key={entry.id}>
                                            <View className="flex-row items-center">
                                                <EntryChip title={entryTitle(entry, foods, meals)} removed={isRemoved(entry, foods, meals)} kind={entry.kind} />
                                                <SpringPressable
                                                    delayMs={0}
                                                    onPress={() => onRemoveExtra(entry.id)}
                                                    hitSlop={8}
                                                    className="w-6 h-6 ml-1 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
                                                    accessibilityLabel={`Remove ${entryTitle(entry, foods, meals)}`}
                                                >
                                                    <X size={13} color={gray[500]} />
                                                </SpringPressable>
                                            </View>
                                        </ChipMotion>
                                    ))}
                                </View>
                            </View>
                        ) : null}
                    </View>
                )}
            </LayoutAnimationConfig>
        </View>
    );
}
