import type { BodyWeight, Day } from '../../types/domain';
import { addDays, parseDay, weekDays } from '../../utils/date';

/**
 * Pure geometry and counting for the Body card on Progress (no React): where each weight sits on the line chart, the guide
 * lines and month initials, and a week's water numbers. Kept free of components so it can be tested on its own.
 */

/** The chart's x axis: the 12 weeks, this week last. */
export const CHART_WEEKS = 12;
export const CHART_DAYS = CHART_WEEKS * 7;
/** The y range is the logged min..max padded by this many kg each side. */
export const PAD_KG = 0.5;
/** A flat series would look dramatic when stretched over the whole height: the range is never narrower than this. */
export const MIN_SPAN_KG = 2;
/** Two guide labels are never closer than this (dp), so their text does not overlap. */
export const LABEL_GAP = 14;

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Whole days from `a` to `b` (negative when `b` is earlier). Rounded, so a daylight-saving change cannot add an hour's worth. */
export function daysBetween(a: Day, b: Day): number {
    return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
}

export type ChartBox = {
    /** The first day of the x axis (the Monday 11 weeks before this week's). */
    from: Day;
    /** Drawing size in dp, and the space kept free at the sides (dots and line ends are not clipped). */
    width: number;
    height: number;
    padX: number;
    padY: number;
};

export type ChartPoint = { day: Day; kg: number; x: number; y: number };
export type ChartGuide = { kg: number; y: number; labelY: number };
export type MonthTick = { x: number; label: string };

/** The x of a day: 0 at `from`, the last day of the axis at the right edge. Days outside the axis are not clamped. */
export function xOf(day: Day, box: ChartBox): number {
    return box.padX + (daysBetween(box.from, day) / (CHART_DAYS - 1)) * (box.width - 2 * box.padX);
}

/** The y range shown: min..max of the values padded by PAD_KG, widened evenly to MIN_SPAN_KG when narrower. */
export function yRange(minKg: number, maxKg: number): { lo: number; hi: number } {
    let lo = minKg - PAD_KG;
    let hi = maxKg + PAD_KG;
    if (hi - lo < MIN_SPAN_KG) {
        const mid = (hi + lo) / 2;
        lo = mid - MIN_SPAN_KG / 2;
        hi = mid + MIN_SPAN_KG / 2;
    }
    return { lo, hi };
}

/** Moves guide labels apart (from the top down) until neighbours are at least `gap` apart; returns each label's y. */
export function spreadLabels(ys: number[], gap: number): number[] {
    const out = [...ys];
    if (out.length === 2 && out[1] - out[0] < gap) {
        const shift = (gap - (out[1] - out[0])) / 2;
        out[0] -= shift;
        out[1] += shift;
    }
    return out;
}

/**
 * The points of the line (weights inside the axis only, oldest first) and the guide lines at the logged min and max (one guide
 * when they are the same value). `y` grows downwards. Empty when nothing falls on the axis.
 */
export function weightChart(weights: BodyWeight[], box: ChartBox): { points: ChartPoint[]; guides: ChartGuide[] } {
    const last = addDays(box.from, CHART_DAYS - 1);
    const inside = weights.filter((w) => w.day >= box.from && w.day <= last).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
    if (inside.length === 0) return { points: [], guides: [] };

    const minKg = Math.min(...inside.map((w) => w.kg));
    const maxKg = Math.max(...inside.map((w) => w.kg));
    const { lo, hi } = yRange(minKg, maxKg);
    const top = box.padY;
    const span = box.height - 2 * box.padY;
    const yOf = (kg: number) => top + ((hi - kg) / (hi - lo)) * span;

    const points = inside.map((w) => ({ day: w.day, kg: w.kg, x: xOf(w.day, box), y: yOf(w.kg) }));
    const flat = maxKg - minKg < 0.05;
    const guideKgs = flat ? [maxKg] : [maxKg, minKg];
    const ys = guideKgs.map(yOf);
    const labelYs = spreadLabels(ys, LABEL_GAP);
    const guides = guideKgs.map((kg, i) => ({ kg, y: ys[i], labelY: labelYs[i] }));
    return { points, guides };
}

/**
 * A month initial at the x of each 1st of the month on the axis, and one at the left edge for the month the axis starts in
 * (unless the first 1st is too close to it, `minGap` dp, for the two letters to be told apart).
 */
export function monthTicks(box: ChartBox, minGap: number): MonthTick[] {
    const ticks: MonthTick[] = [];
    for (let i = 0; i < CHART_DAYS; i++) {
        const day = addDays(box.from, i);
        const d = parseDay(day);
        if (d.getDate() === 1 || i === 0) ticks.push({ x: xOf(day, box), label: MONTH_INITIALS[d.getMonth()] });
    }
    // The start tick is dropped when a 1st follows too closely (it would sit on top of that month's initial).
    if (ticks.length > 1 && ticks[1].x - ticks[0].x < minGap && parseDay(box.from).getDate() !== 1) ticks.shift();
    return ticks;
}

export type WaterWeek = {
    /** Days counted: the week's days up to today (all seven for a past week; none for a week not yet begun). */
    days: number;
    /** Of those, the days with at least `goal` glasses. */
    goalMet: number;
    /** All glasses of the counted days. */
    glasses: number;
    /** `glasses / days`, 0 when no day counted. */
    average: number;
};

/**
 * One week's water. A day with no row counts as 0 glasses, so a day not logged lowers the average and is not a goal day.
 * `goal` is the current setting: history keeps no goal per day, so an old week is judged by today's goal.
 */
export function waterWeek(monday: Day, today: Day, goal: number, glassesOn: (day: Day) => number): WaterWeek {
    const counted = weekDays(monday).filter((d) => d <= today);
    let goalMet = 0;
    let glasses = 0;
    for (const d of counted) {
        const g = glassesOn(d);
        glasses += g;
        if (g >= goal) goalMet += 1;
    }
    return { days: counted.length, goalMet, glasses, average: counted.length === 0 ? 0 : glasses / counted.length };
}

export type StepsWeek = {
    /** Days counted: the week's days up to today (as for water). */
    days: number;
    /** Of those, the days with at least the goal's steps. */
    goalMet: number;
    /** All steps of the counted days. */
    steps: number;
    /** `steps / days`, 0 when no day counted. */
    average: number;
};

/**
 * One week's steps, counted like water: a day with no row counts as 0 steps. The goal is today's `step_goal`: history keeps no
 * goal per day, so an old week is judged by the goal set now.
 */
export function stepsWeek(monday: Day, today: Day, goal: number, stepsOn: (day: Day) => number): StepsWeek {
    const w = waterWeek(monday, today, goal, stepsOn);
    return { days: w.days, goalMet: w.goalMet, steps: w.glasses, average: w.average };
}
