import { useState } from 'react';
import { useWeights } from '../../hooks/data';
import { useToday } from '../../hooks/useToday';
import { HEIGHT_CM } from '../../constants/limits';
import type { ActivityLevel, Day, Sex, UserSettings } from '../../types/domain';
import { latestWeight, parseWeight } from '../../utils/body';
import { workOutCalories, type CalorieInputs, type CaloriePlan } from '../../utils/calories';
import { addDays } from '../../utils/date';
import { parseNumber } from '../../utils/parseNumber';

/** The paces offered, kg a week, as the text the segmented control holds. */
export const PACES = ['0.25', '0.5', '0.75', '1'] as const;
export type Pace = (typeof PACES)[number];

/** How far back the current weight is looked up (as Today's weight card does). */
const WEIGHT_LOOKBACK_DAYS = 60;

function parseHeight(text: string): number | null {
    const parsed = parseNumber(text, HEIGHT_CM);
    return parsed.valid ? parsed.value : null;
}

export type CalorieHelper = {
    today: Day;
    sex: Sex | null;
    setSex: (sex: Sex) => void;
    birth: Day | null;
    setBirth: (day: Day) => void;
    height: string;
    setHeight: (text: string) => void;
    weight: string;
    setWeight: (text: string) => void;
    activity: ActivityLevel | null;
    setActivity: (level: ActivityLevel) => void;
    goal: string;
    setGoal: (text: string) => void;
    pace: Pace;
    setPace: (pace: Pace) => void;
    water: boolean;
    setWater: (on: boolean) => void;
    /** The numbers once every input is valid, and the plan worked out from them; both null until then. */
    inputs: CalorieInputs | null;
    plan: CaloriePlan | null;
};

/**
 * The helper sheet's form: every input starts from the saved settings (the current weight from the latest weigh-in of the last
 * 60 days; it is editable here and is not written to the weight log) and the plan is worked out live once all of them are valid.
 * Used inside the sheet's content, which is mounted only while the sheet is open, so each opening starts from what is saved.
 */
export function useCalorieHelper(settings: UserSettings): CalorieHelper {
    const today = useToday();
    const { weights } = useWeights(addDays(today, -WEIGHT_LOOKBACK_DAYS), today);
    const latest = latestWeight(weights, today);

    const [sex, setSex] = useState<Sex | null>(settings.sex);
    const [birth, setBirth] = useState<Day | null>(settings.birth_date);
    const [height, setHeight] = useState(settings.height_cm == null ? '' : String(settings.height_cm));
    // null = not edited yet: shows the latest weigh-in, which may arrive after the sheet opened.
    const [weightEdit, setWeight] = useState<string | null>(null);
    const [activity, setActivity] = useState<ActivityLevel | null>(settings.activity_level);
    const [goal, setGoal] = useState(settings.goal_weight_kg == null ? '' : String(settings.goal_weight_kg));
    const [pace, setPace] = useState<Pace>(PACES.find((p) => Number(p) === settings.weekly_loss_kg) ?? '0.5');
    const [water, setWater] = useState(false);

    const weight = weightEdit ?? (latest ? latest.kg.toFixed(1) : '');
    const heightCm = parseHeight(height);
    const weightKg = parseWeight(weight);
    const goalWeightKg = parseWeight(goal);

    const inputs: CalorieInputs | null =
        sex && birth && heightCm !== null && weightKg !== null && activity && goalWeightKg !== null
            ? { sex, birthDate: birth, heightCm, weightKg, activity, goalWeightKg, weeklyLossKg: Number(pace), glassMl: settings.glass_ml, today }
            : null;

    return {
        today, sex, setSex, birth, setBirth, height, setHeight, weight, setWeight, activity, setActivity, goal, setGoal, pace, setPace, water, setWater,
        inputs,
        plan: inputs ? workOutCalories(inputs) : null,
    };
}
