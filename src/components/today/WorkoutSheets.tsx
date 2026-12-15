import React from 'react';
import { ActivitySheet } from './ActivitySheet';
import { WorkoutCheckSheet } from './WorkoutCheckSheet';
import type { TodayWorkouts } from './useTodayWorkouts';
import type { WorkoutFlow } from './useWorkoutFlow';
import { WorkoutPicker } from '../picker/WorkoutPicker';
import { SessionScreen } from '../session/SessionScreen';
import { entryTitle } from '../../utils/entries';
import { formatDayShort } from '../../utils/date';
import type { Day, FoodItem, Meal } from '../../types/domain';

/**
 * The sheets and the session screen of the workout section. Rendered last inside Today, after the meal sheets: each covers
 * the screen when open, and only one is open at a time.
 */
export function WorkoutSheets({ today, wk, flow, foods, meals }: {
    today: Day;
    wk: TodayWorkouts;
    flow: WorkoutFlow;
    foods: Map<string, FoodItem>;
    meals: Map<string, Meal>;
}) {
    const { entry, saved, choice } = flow;
    const exercise = choice?.kind === 'exercise' ? wk.exercises.get(choice.exercise_id) : undefined;
    const activityName = choice?.kind === 'workout' ? (wk.workouts.get(choice.workout_id)?.name ?? 'Workout') : (exercise?.name ?? 'Exercise');

    return (
        <>
            <WorkoutCheckSheet
                visible={flow.sheet === 'check'}
                title={entry ? entryTitle(entry, foods, meals, wk.workouts) : 'Workout'}
                isNote={entry?.kind === 'note'}
                canDoPlanned={!!entry?.workout_id && wk.workouts.has(entry.workout_id)}
                status={saved?.status}
                onChoose={flow.chooseCheck}
                onClose={flow.close}
            />
            <WorkoutPicker visible={flow.sheet === 'plan'} title={`Workout · ${formatDayShort(today)}`} mode="plan" onPick={flow.planPick} onClose={flow.close} />
            <WorkoutPicker visible={flow.sheet === 'pick'} title="What did you do?" mode="activity" onPick={flow.activityPick} onClose={flow.close} />
            <ActivitySheet
                visible={flow.sheet === 'activity'}
                day={today}
                choice={choice}
                name={activityName}
                measure={exercise?.measure ?? null}
                onSave={flow.saveActivity}
                onClose={flow.close}
            />
            <SessionScreen visible={flow.session} entry={entry} onFinished={flow.sessionFinished} onClose={flow.closeSession} />
        </>
    );
}
