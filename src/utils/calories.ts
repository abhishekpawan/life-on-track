import { KCAL_TARGET, WATER_GOAL } from '../constants/limits';
import type { ActivityLevel, Day, Sex } from '../types/domain';
import { addDays } from './date';

/**
 * The calorie helper's arithmetic (Profile -> Calories -> "Work it out for me"): pure functions, no React. Mifflin-St Jeor for
 * the resting need, an activity factor for the day's burn, 7,700 kcal per kg of body weight for the pace. A guide, not medical
 * advice. The rules are written out in docs/spec/m5-1-contract.md, 2.5.
 */

/** The activity factor each level multiplies the resting need by. */
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
};

/** The lowest daily target the helper suggests (or the person's whole burn, when that is lower still). */
export const KCAL_FLOOR: Record<Sex, number> = { female: 1200, male: 1500 };

/** Energy in one kilogram of body weight, as a rule of thumb. */
export const KCAL_PER_KG = 7700;

/** WHO bands: under 18.5, healthy below 25, over below 30, obese from 30. */
export type BmiBand = 'under' | 'healthy' | 'over' | 'obese';

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Full years lived on `today` ('YYYY-MM-DD' strings; a 29 February birthday counts from 1 March in other years). */
export function ageOn(birthDate: Day, today: Day): number {
    const [by, bm, bd] = birthDate.split('-').map(Number);
    const [ty, tm, td] = today.split('-').map(Number);
    const birthdayPassed = tm > bm || (tm === bm && td >= bd);
    return ty - by - (birthdayPassed ? 0 : 1);
}

/** Body mass index, one decimal. */
export function bmi(kg: number, heightCm: number): number {
    const m = heightCm / 100;
    return round1(kg / (m * m));
}

export function bmiBand(value: number): BmiBand {
    if (value < 18.5) return 'under';
    if (value < 25) return 'healthy';
    if (value < 30) return 'over';
    return 'obese';
}

/** The weights at BMI 18.5 and 24.9 for a height, one decimal each. */
export function healthyWeightRange(heightCm: number): { min: number; max: number } {
    const m2 = (heightCm / 100) ** 2;
    return { min: round1(18.5 * m2), max: round1(24.9 * m2) };
}

export type CalorieInputs = {
    sex: Sex;
    birthDate: Day;
    heightCm: number;
    weightKg: number;
    activity: ActivityLevel;
    goalWeightKg: number;
    /** The pace the person picked, kg a week. */
    weeklyLossKg: number;
    glassMl: number;
    today: Day;
};

export type CaloriePlan = {
    age: number;
    bmi: number;
    band: BmiBand;
    healthy: { min: number; max: number };
    /** Resting need and the day's burn (with activity), kcal. */
    bmr: number;
    burn: number;
    /** The daily target, rounded to 10 and inside KCAL_TARGET. */
    target: number;
    /** The pace the target really gives, kg a week, to 0.05 (0 at goal). */
    paceKg: number;
    /** When the goal weight is reached at that pace; null at goal or with no pace. */
    goalDate: Day | null;
    /** The target was raised to the floor, so the pace is slower than picked. */
    floored: boolean;
    /** The pace was lowered to 1 % of the body weight a week. */
    capped: boolean;
    /** Weight is at or under the goal: the target keeps it there. */
    atGoal: boolean;
    goalUnderHealthy: boolean;
    waterGlasses: number;
};

const roundTo10 = (n: number): number => Math.round(n / 10) * 10;
const inTargetRange = (n: number): number => Math.min(KCAL_TARGET.max, Math.max(KCAL_TARGET.min, n));

export function workOutCalories(i: CalorieInputs): CaloriePlan {
    const age = ageOn(i.birthDate, i.today);
    const bmiNow = bmi(i.weightKg, i.heightCm);
    const bmr = Math.round(10 * i.weightKg + 6.25 * i.heightCm - 5 * age + (i.sex === 'male' ? 5 : -161));
    const burn = Math.round(bmr * ACTIVITY_FACTOR[i.activity]);
    const waterGlasses = Math.min(WATER_GOAL.max, Math.max(WATER_GOAL.min, Math.round((i.weightKg * 35) / i.glassMl)));
    const base = {
        age,
        bmi: bmiNow,
        band: bmiBand(bmiNow),
        healthy: healthyWeightRange(i.heightCm),
        bmr,
        burn,
        goalUnderHealthy: bmi(i.goalWeightKg, i.heightCm) < 18.5,
        waterGlasses,
    };

    if (i.weightKg <= i.goalWeightKg) {
        return { ...base, target: inTargetRange(roundTo10(burn)), paceKg: 0, goalDate: null, floored: false, capped: false, atGoal: true };
    }

    const cap = i.weightKg / 100;
    const capped = i.weeklyLossKg > cap;
    const pace = Math.min(i.weeklyLossKg, cap);
    const raw = burn - (pace * KCAL_PER_KG) / 7;
    const floor = Math.min(KCAL_FLOOR[i.sex], burn);
    const floored = raw < floor;
    const target = inTargetRange(roundTo10(floored ? floor : raw));
    const effectivePace = floored ? Math.max(0, ((burn - target) * 7) / KCAL_PER_KG) : pace;
    const paceKg = Math.round(effectivePace * 20) / 20;
    const goalDate = paceKg > 0 ? addDays(i.today, Math.ceil(((i.weightKg - i.goalWeightKg) / paceKg) * 7)) : null;
    return { ...base, target, paceKg, goalDate, floored, capped, atGoal: false };
}
