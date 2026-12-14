/** The API returns at most this many rows per request (the project's "Max rows"). */
const PAGE_SIZE = 1000;
/** Safety stop so a misbehaving server cannot loop forever. */
const MAX_PAGES = 50;

type Page = PromiseLike<{ data: unknown[] | null; error: unknown }>;

/**
 * Reads a whole table in pages of 1000. `page(from, to)` builds one ranged request, ordered so pages do not overlap
 * (always end the order with `id`). Throws the Supabase error as it comes, so the log records its real code.
 */
export async function readAll<T>(page: (from: number, to: number) => Page): Promise<T[]> {
    const rows: T[] = [];
    for (let i = 0; i < MAX_PAGES; i++) {
        const { data, error } = await page(i * PAGE_SIZE, (i + 1) * PAGE_SIZE - 1);
        if (error) throw error;
        const batch = (data ?? []) as T[];
        rows.push(...batch);
        if (batch.length < PAGE_SIZE) break;
    }
    return rows;
}
