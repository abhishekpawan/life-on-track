import type { CatalogueExercise } from '../../types/domain';

/** The small texts of the catalogue screens: pure, so they can be checked without the app. */

/** "chest" -> "Chest". */
export function capitalise(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Words as one list: the first word capitalised, the rest as they are ("Chest, triceps"). */
function wordList(words: string[]): string {
    return words.map((word, i) => (i === 0 ? capitalise(word) : word)).join(', ');
}

/** "Chest, triceps · Barbell, bench": primary muscles, then secondary (no repeats), then the equipment. Empty parts are left out. */
export function demoSubtitle(entry: Pick<CatalogueExercise, 'primary' | 'secondary' | 'equipment'>): string {
    const muscles = [...entry.primary, ...entry.secondary.filter((m) => !entry.primary.includes(m))];
    return [wordList(muscles), wordList(entry.equipment)].filter(Boolean).join(' · ');
}

/** "Chest · Barbell": the first primary muscle and the first equipment word, for a picker row. */
export function pickerLine(entry: Pick<CatalogueExercise, 'primary' | 'secondary' | 'equipment'>): string {
    const muscle = entry.primary[0] ?? entry.secondary[0];
    return [muscle, entry.equipment[0]].filter((word): word is string => !!word).map(capitalise).join(' · ');
}
