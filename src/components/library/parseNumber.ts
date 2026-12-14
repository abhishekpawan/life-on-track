import type { Range } from '../../constants/limits';

export type ParsedNumber = { value: number | null; valid: boolean };

/** Keeps digits and one decimal mark as the user types; "," is accepted as the decimal mark (phones in many regions show it). */
export function cleanNumberText(text: string): string {
    const kept = text.replace(/[^0-9.,]/g, '');
    const mark = kept.search(/[.,]/);
    if (mark === -1) return kept;
    return kept.slice(0, mark + 1) + kept.slice(mark + 1).replace(/[.,]/g, '');
}

/**
 * An optional number field: empty is valid and means "no value"; anything else must be a number inside `range`. The database
 * keeps one decimal, so the value is rounded to it.
 */
export function parseNumber(text: string, range: Range): ParsedNumber {
    const trimmed = text.trim();
    if (trimmed === '') return { value: null, valid: true };
    const value = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(value) || value < range.min || value > range.max) return { value: null, valid: false };
    return { value: Math.round(value * 10) / 10, valid: true };
}
