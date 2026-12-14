import { KCAL, PROTEIN_G } from '../../constants/limits';
import type { FoodItem, FoodItemInput } from '../../types/domain';
import { parseNumber } from '../../utils/parseNumber';

/** What the food editor's fields hold while typing: text for everything, so a half-typed number is never lost. */
export type FoodDraft = { name: string; serving: string; kcal: string; protein: string; notes: string; favourite: boolean };

const asText = (n: number | null): string => (n == null ? '' : String(n));

export function foodDraftFrom(item: FoodItem | undefined, initialName?: string): FoodDraft {
    return {
        name: item?.name ?? initialName?.trim() ?? '',
        serving: item?.serving ?? '',
        kcal: asText(item?.kcal ?? null),
        protein: asText(item?.protein_g ?? null),
        notes: item?.notes ?? '',
        favourite: item?.is_favourite ?? false,
    };
}

/** A message for each number field that holds something the database would refuse. */
export function foodDraftErrors(d: FoodDraft): { kcal?: string; protein?: string } {
    return {
        kcal: parseNumber(d.kcal, KCAL).valid ? undefined : `Use a number from ${KCAL.min} to ${KCAL.max}`,
        protein: parseNumber(d.protein, PROTEIN_G).valid ? undefined : `Use a number from ${PROTEIN_G.min} to ${PROTEIN_G.max}`,
    };
}

/** The input to save, or null while the draft is not valid (no name, or a number out of range). */
export function foodDraftToInput(d: FoodDraft): FoodItemInput | null {
    const name = d.name.trim();
    const kcal = parseNumber(d.kcal, KCAL);
    const protein = parseNumber(d.protein, PROTEIN_G);
    if (!name || !kcal.valid || !protein.valid) return null;
    return {
        name,
        serving: d.serving.trim() || null,
        kcal: kcal.value,
        protein_g: protein.value,
        notes: d.notes.trim() || null,
        is_favourite: d.favourite,
    };
}

export function sameFoodDraft(a: FoodDraft, b: FoodDraft): boolean {
    return (
        a.name.trim() === b.name.trim() &&
        a.serving.trim() === b.serving.trim() &&
        a.kcal.trim() === b.kcal.trim() &&
        a.protein.trim() === b.protein.trim() &&
        a.notes.trim() === b.notes.trim() &&
        a.favourite === b.favourite
    );
}
