import React, { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { FoodPicker } from '../picker/FoodPicker';
import { WorkoutPicker } from '../picker/WorkoutPicker';
import { DayCard } from '../week/DayCard';
import { DayCardSkeleton } from '../week/DayCardSkeleton';
import { DayMenuSheet } from '../week/DayMenuSheet';
import { EntrySheet } from '../week/EntrySheet';
import { ResultToast, type Toast } from '../week/ResultToast';
import { useSheetTarget } from '../week/useSheetTarget';
import { WeekHeader } from '../week/WeekHeader';
import { WeekMenuSheet } from '../week/WeekMenuSheet';
import { useTabBarInset } from '../nav/tabBarInset';
import { useFoodItems, useMeals, usePlanActions, useSettings, useWeekPlan, useWeekSessions, useWorkouts } from '../../hooks/data';
import { useStaggerIn } from '../../hooks/useStaggerIn';
import { useToday } from '../../hooks/useToday';
import { SCREEN_PADDING_HORIZONTAL } from '../../constants/tokens';
import { addDays, formatDayShort, isPast, mondayOf, weekDays } from '../../utils/date';
import { entryTitle } from '../../utils/entries';
import { layoutChange } from '../../utils/motion';
import { SLOT_LABEL, type Day, type FoodChoice, type FoodSlot, type PlanEntry, type WorkoutPlanChoice } from '../../types/domain';

/** Week: the planner. A card per day with a row per enabled slot and a Workout row; add with +, tap a chip to change it, ⋯ menus to copy and clear. */
export default function WeekView() {
    const tabBarInset = useTabBarInset();
    const today = useToday();
    // Weeks away from the current one (not a date), so the view follows the calendar when midnight passes.
    const [offset, setOffset] = useState(0);
    const monday = addDays(mondayOf(today), offset * 7);
    const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

    const settings = useSettings();
    const plan = useWeekPlan(monday);
    const foods = useFoodItems();
    const meals = useMeals();
    const workouts = useWorkouts();
    const sessions = useWeekSessions(monday);
    const actions = usePlanActions();

    const picker = useSheetTarget<{ day: Day; slot: FoodSlot }>();
    const workoutPicker = useSheetTarget<Day>();
    const entrySheet = useSheetTarget<PlanEntry>();
    const dayMenu = useSheetTarget<Day>();
    const [weekMenuOpen, setWeekMenuOpen] = useState(false);
    const [toast, setToast] = useState<Toast | null>(null);

    const goToWeek = (next: number) => {
        setOffset(next);
        scroll.current?.scrollTo({ y: 0, animated: false });
    };
    const showResult = (text: string) => setToast({ id: Date.now(), text });
    const pick = (choice: FoodChoice) => {
        const target = picker.target;
        picker.hide();
        if (target) void actions.add(target.day, target.slot, choice);
    };

    const pickWorkout = (choice: WorkoutPlanChoice) => {
        const day = workoutPicker.target;
        workoutPicker.hide();
        if (day) void actions.add(day, 'workout', choice);
    };

    const slots = settings.enabledSlots;
    const loading = settings.isLoading || plan.isLoading || workouts.isLoading || sessions.isLoading;
    const enter = useStaggerIn(!loading);
    const showHint = !loading && plan.entries.length === 0;
    const pickTarget = picker.target;
    const entry = entrySheet.target;

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <WeekHeader
                monday={monday}
                isCurrentWeek={offset === 0}
                onPrev={() => goToWeek(offset - 1)}
                onNext={() => goToWeek(offset + 1)}
                onToday={() => goToWeek(0)}
                onMenu={() => setWeekMenuOpen(true)}
            />
            <ScrollView
                ref={scroll}
                contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING_HORIZONTAL, paddingTop: 4, paddingBottom: tabBarInset + 16, gap: 12 }}
                showsVerticalScrollIndicator={false}
            >
                {showHint ? (
                    <Animated.View entering={enter(0)} layout={layoutChange}>
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center px-6 pb-1">Tap + to plan a meal or a workout, or copy last week.</Text>
                    </Animated.View>
                ) : null}
                {weekDays(monday).map((day, index) =>
                    loading ? (
                        <DayCardSkeleton key={day} rows={slots.length + 1} />
                    ) : (
                        // skipExiting: changing week removes the old cards at once, with their chips, instead of fading them out.
                        <LayoutAnimationConfig key={day} skipExiting>
                            <Animated.View entering={enter(index + (showHint ? 1 : 0))} layout={layoutChange}>
                                <DayCard
                                    day={day}
                                    isToday={day === today}
                                    isPast={isPast(day, today)}
                                    slots={slots}
                                    entries={plan.entries.filter((e) => e.day === day)}
                                    foods={foods.byId}
                                    meals={meals.byId}
                                    workouts={workouts.byId}
                                    sessionOf={sessions.sessionOf}
                                    onAdd={(d, slot) => picker.show({ day: d, slot })}
                                    onAddWorkout={workoutPicker.show}
                                    onEntry={entrySheet.show}
                                    onMenu={dayMenu.show}
                                    kcalTarget={settings.settings?.kcal_target ?? null}
                                />
                            </Animated.View>
                        </LayoutAnimationConfig>
                    )
                )}
            </ScrollView>

            <ResultToast toast={toast} bottom={tabBarInset + 12} />

            <FoodPicker
                visible={picker.open}
                title={pickTarget ? `${SLOT_LABEL[pickTarget.slot]} · ${formatDayShort(pickTarget.day)}` : ''}
                slot={pickTarget?.slot ?? null}
                allowNote
                onPick={pick}
                onClose={picker.hide}
            />
            <WorkoutPicker
                visible={workoutPicker.open}
                title={workoutPicker.target ? `Workout · ${formatDayShort(workoutPicker.target)}` : ''}
                mode="plan"
                onPick={pickWorkout}
                onClose={workoutPicker.hide}
            />
            <EntrySheet
                visible={entrySheet.open}
                entry={entry}
                title={entry ? entryTitle(entry, foods.byId, meals.byId, workouts.byId) : ''}
                subtitle={entry ? `${entry.slot === 'workout' ? 'Workout' : SLOT_LABEL[entry.slot]} · ${formatDayShort(entry.day)}` : ''}
                onClose={entrySheet.hide}
            />
            <DayMenuSheet
                visible={dayMenu.open}
                day={dayMenu.target}
                monday={monday}
                entryCount={plan.entries.filter((e) => e.day === dayMenu.target).length}
                onClose={dayMenu.hide}
                onResult={showResult}
            />
            <WeekMenuSheet visible={weekMenuOpen} monday={monday} entryCount={plan.entries.length} onClose={() => setWeekMenuOpen(false)} onResult={showResult} />
        </View>
    );
}
