import React, { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import Animated from 'react-native-reanimated';
import { ScreenHeader } from '../nav/ScreenHeader';
import { ProfileButton } from '../nav/ProfileButton';
import { useTabBarInset } from '../nav/tabBarInset';
import { Plus } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { FoodPicker } from '../picker/FoodPicker';
import { BodyToday } from '../today/body/BodyToday';
import { StepsSheet } from '../today/body/StepsSheet';
import { WeightSheet } from '../today/body/WeightSheet';
import { CheckSheet } from '../today/CheckSheet';
import { DayBalance } from '../today/DayBalance';
import { NutritionLine } from '../today/NutritionLine';
import { SlotCard } from '../today/SlotCard';
import { SlotChoiceSheet } from '../today/SlotChoiceSheet';
import { SlotPlaceholder } from '../today/SlotPlaceholder';
import { WorkoutSection } from '../today/WorkoutSection';
import { WorkoutSheets } from '../today/WorkoutSheets';
import { useTodayData, type SlotData } from '../today/useTodayData';
import { useTodayWorkouts } from '../today/useTodayWorkouts';
import { useWorkoutFlow } from '../today/useWorkoutFlow';
import { useCheckHint } from '../today/useCheckHint';
import { useTodayFlow } from '../today/useTodayFlow';
import { useCheckActions, usePlanActions } from '../../hooks/data';
import { useStaggerIn } from '../../hooks/useStaggerIn';
import { layoutChange } from '../../utils/motion';
import { useToday } from '../../hooks/useToday';
import { useTheme } from '../../hooks/useTheme';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';
import { SLOT_LABEL, type CheckStatus, type FoodChoice, type FoodSlot } from '../../types/domain';
import { currentSlot, formatDayShort, formatDayLong } from '../../utils/date';

const REFRESH_ROOTS = ['settings', 'food-items', 'meals', 'plan', 'checks', 'exercises', 'workouts', 'sessions', 'body'] as const;

/** Today: the day's meal slots and workout to tick off, with the day's balance on top. The profile button opens Profile. */
export default function TodayView({ onProfilePress }: { onProfilePress: () => void }) {
    const today = useToday();
    const tabBarInset = useTabBarInset();
    const { ink, gray, isDarkMode } = useTheme();
    const queryClient = useQueryClient();
    const data = useTodayData(today);
    const flow = useTodayFlow();
    const wk = useTodayWorkouts(today);
    const checks = useCheckActions();
    const plan = usePlanActions();
    const checkHint = useCheckHint();
    const [refreshing, setRefreshing] = useState(false);
    const [weightOpen, setWeightOpen] = useState(false);
    const [stepsOpen, setStepsOpen] = useState(false);
    const workoutFlow = useWorkoutFlow(today, wk, checkHint.dismiss);
    const hintAt = data.slots.findIndex((s) => s.planned.length > 0 && !s.check);
    // The one-time check hint sits under the first meal that can be ticked, else under the first workout that can.
    const hintEntryId = checkHint.show && hintAt < 0 ? (wk.entries.find((e) => e.workout_id && !wk.sessionOf(e.id))?.id ?? null) : null;
    const loading = data.loading || wk.loading;
    const enter = useStaggerIn(!loading);
    // Index of the first card after the slot cards (DayBalance is 0, the slots follow).
    const after = data.slots.length + 1;

    const refresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all(REFRESH_ROOTS.map((root) => queryClient.invalidateQueries({ queryKey: [root] })));
        } finally {
            setRefreshing(false);
        }
    };

    const slotData = data.slots.find((s) => s.slot === flow.slot);
    const times = Object.fromEntries(data.slots.map((s) => [s.slot, s.time ?? ''])) as Partial<Record<FoodSlot, string>>;
    const nextSlot = data.slots.find((s) => !s.check)?.slot ?? null;

    // One tap on an unchecked slot with a plan ticks it as planned at once; anything else opens the choices.
    const tapCheck = (s: SlotData) => {
        if (s.check || s.planned.length === 0) {
            flow.openCheck(s.slot);
            return;
        }
        checkHint.dismiss();
        void checks.set(today, s.slot, 'as_planned');
    };

    const choose = (choice: CheckStatus | 'clear') => {
        checkHint.dismiss();
        if (choice === 'swapped') {
            flow.startPick(flow.slot, 'swap');
            return;
        }
        flow.close();
        void checks.set(today, flow.slot, choice === 'clear' ? null : choice);
    };

    const pick = (choice: FoodChoice) => {
        flow.close();
        if (flow.mode === 'swap') void checks.set(today, flow.slot, 'swapped', [choice]);
        else if (flow.mode === 'plan') void plan.add(today, flow.slot, choice);
        else void checks.addExtra(today, flow.slot, choice);
    };

    const pickTitle =
        flow.mode === 'swap' ? 'What did you have instead?' : flow.mode === 'plan' ? `${SLOT_LABEL[flow.slot]} · ${formatDayShort(today)}` : 'What did you have?';

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScreenHeader title="Today" subtitle={formatDayLong(today)} right={<ProfileButton onPress={onProfilePress} />} />
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 4, paddingBottom: tabBarInset + 16 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ink]} tintColor={ink} progressBackgroundColor={isDarkMode ? gray[800] : gray[50]} />
                }
            >
                {loading ? (
                    <>
                        <SlotPlaceholder />
                        <SlotPlaceholder />
                        <SlotPlaceholder />
                    </>
                ) : (
                    <>
                        <Animated.View entering={enter(0)} layout={layoutChange}>
                            <DayBalance
                                done={data.doneCount + wk.checkedCount}
                                total={data.slots.length + wk.entries.length}
                                nothingYet={data.nothingYet && wk.entries.length === 0}
                                nextSlot={nextSlot}
                                hasWorkout={wk.entries.length > 0}
                                workoutNext={wk.checkedCount < wk.entries.length}
                            />
                        </Animated.View>
                        {data.slots.map((s, index) => (
                            <Animated.View key={s.slot} entering={enter(index + 1)} layout={layoutChange}>
                                <SlotCard
                                    data={s}
                                    foods={data.foods}
                                    meals={data.meals}
                                    onCheck={() => tapCheck(s)}
                                    onCheckLong={() => flow.openCheck(s.slot)}
                                    onPlan={() => flow.startPick(s.slot, 'plan')}
                                    onLog={() => flow.startPick(s.slot, 'extra')}
                                    onRemoveExtra={(id) => void checks.removeExtra(id)}
                                />
                                {checkHint.show && index === hintAt ? (
                                    <Text className="text-xs text-gray-500 dark:text-gray-400 text-center px-6 -mt-1 mb-3">
                                        Tap the circle when you've eaten. Long press for swapped or skipped.
                                    </Text>
                                ) : null}
                            </Animated.View>
                        ))}
                        <Animated.View entering={enter(after)} layout={layoutChange}>
                            <NutritionLine eaten={data.nutrition} planned={data.planned} target={data.settings?.kcal_target ?? null} />
                        </Animated.View>
                        <Animated.View entering={enter(after + 1)} layout={layoutChange}>
                            <SpringPressable
                                delayMs={0}
                                onPress={() => data.settings && flow.openSlotChoice(currentSlot(data.settings, new Date()))}
                                className="flex-row items-center justify-center self-center rounded-full border border-gray-300 dark:border-gray-700 px-5 py-3 mt-3"
                            >
                                <Plus size={18} color={ink} />
                                <Text className="text-base font-semibold text-gray-900 dark:text-white ml-2">Add something I ate</Text>
                            </SpringPressable>
                        </Animated.View>
                        <Animated.View entering={enter(after + 2)} layout={layoutChange}>
                            <WorkoutSection wk={wk} flow={workoutFlow} foods={data.foods} meals={data.meals} hintEntryId={hintEntryId} />
                        </Animated.View>
                        <Animated.View entering={enter(after + 3)} layout={layoutChange}>
                            <BodyToday today={today} onLogWeight={() => setWeightOpen(true)} onLogSteps={() => setStepsOpen(true)} />
                        </Animated.View>
                    </>
                )}
            </ScrollView>

            <CheckSheet visible={flow.sheet === 'check'} slot={flow.slot} status={slotData?.check?.status} hasPlan={(slotData?.planned.length ?? 0) > 0} onChoose={choose} onClose={flow.close} />
            <SlotChoiceSheet
                visible={flow.sheet === 'slot'}
                slots={data.slots.map((s) => s.slot)}
                times={times}
                selected={flow.slot}
                onSelect={flow.setSlot}
                onContinue={flow.continueFromSlotChoice}
                onClose={flow.close}
            />
            <FoodPicker visible={flow.sheet === 'pick'} title={pickTitle} slot={flow.slot} allowNote onPick={pick} onClose={flow.close} />
            <WorkoutSheets today={today} wk={wk} flow={workoutFlow} foods={data.foods} meals={data.meals} />
            <WeightSheet visible={weightOpen} today={today} onClose={() => setWeightOpen(false)} />
            <StepsSheet visible={stepsOpen} today={today} onClose={() => setStepsOpen(false)} />
        </View>
    );
}
