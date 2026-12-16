/** Text for numbers the food screens show. Plain functions; no locale lookups, so the output is the same everywhere. */

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

/** Servings: "½", "1", "1½", "2", "2.3" (other fractions as decimals). */
export function formatServings(n: number): string {
    const rounded = Math.round(n * 100) / 100;
    const whole = Math.floor(rounded);
    const fraction = Math.round((rounded - whole) * 100) / 100;
    if (fraction === 0) return String(whole);
    const symbol = FRACTIONS[fraction];
    if (symbol) return whole === 0 ? symbol : `${whole}${symbol}`;
    return String(rounded);
}

/** A whole number with thousands commas: 1240 -> "1,240". */
export function formatCount(n: number): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
const grouped = formatCount;

/** "520 kcal", "1,240 kcal". */
export function formatKcal(n: number): string {
    return `${grouped(n)} kcal`;
}

/** "8 g protein", "8.5 g protein" (one decimal at most). */
export function formatProtein(n: number): string {
    const rounded = Math.round(n * 10) / 10;
    return `${Number.isInteger(rounded) ? grouped(rounded) : rounded.toFixed(1)} g protein`;
}
