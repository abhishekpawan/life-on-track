import { BODY_WEIGHT_KG, WATER_GLASSES } from '../constants/limits';
import type { BodyWeight, Day } from '../types/domain';
import { addDays } from './date';

/**
 * Body weight and water: pure helpers (no React) shared by Today, Profile and Progress. Weights are kilograms with one
 * decimal; days are 'YYYY-MM-DD' strings, so they compare as text.
 */

/** To one decimal, halves away from zero (so a rise and a fall of the same size read alike). */
const round1 = (n: number): number => (Math.sign(n) * Math.round(Math.abs(n) * 10)) / 10;

/** The most recent weight on or before `onOrBefore`, whatever order `weights` is in; undefined when there is none. */
export function latestWeight(weights: BodyWeight[], onOrBefore: Day): BodyWeight | undefined {
    let best: BodyWeight | undefined;
    for (const w of weights) {
        if (w.day <= onOrBefore && (!best || w.day > best.day)) best = w;
    }
    return best;
}

/**
 * How much the weight moved over `days` days: the latest weight on or before `today` minus the latest on or before
 * `today - days`, rounded to 0.1. Null when either is missing, and when both are the same weigh-in (one old entry says
 * nothing about a change).
 */
export function weightChange(weights: BodyWeight[], today: Day, days: number): number | null {
    const now = latestWeight(weights, today);
    const before = latestWeight(weights, addDays(today, -days));
    if (!now || !before || now.day === before.day) return null;
    return round1(now.kg - before.kg) + 0; // + 0 turns -0 into 0
}

/** "72.4 kg". */
export function formatWeight(kg: number): string {
    return `${round1(kg).toFixed(1)} kg`;
}

/** "-0.6 kg", "+1.2 kg", or "no change" when it rounds to 0.0. */
export function formatChange(kg: number): string {
    const r = round1(kg);
    if (r === 0) return 'no change';
    return `${r > 0 ? '+' : '-'}${Math.abs(r).toFixed(1)} kg`;
}

/** What `glasses` of `glassMl` come to: "1.25 L" from 1 litre up (zeros trimmed, "2 L"), "600 ml" below it. */
export function formatLitres(glasses: number, glassMl: number): string {
    const ml = Math.round(glasses * glassMl);
    if (ml < 1000) return `${ml} ml`;
    return `${Math.round(ml / 10) / 100} L`;
}

/** "72,4" or "72.4" -> 72.4 (rounded to one decimal). Null for empty or junk text and for a value outside BODY_WEIGHT_KG. */
export function parseWeight(text: string): number | null {
    const trimmed = text.trim();
    if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return null;
    const kg = round1(Number(trimmed.replace(',', '.')));
    return Number.isFinite(kg) && kg >= BODY_WEIGHT_KG.min && kg <= BODY_WEIGHT_KG.max ? kg : null;
}

/** A glass count kept to a whole number inside the 0..40 the database allows. */
export function clampGlasses(glasses: number): number {
    return Math.min(WATER_GLASSES.max, Math.max(WATER_GLASSES.min, Math.round(glasses)));
}
