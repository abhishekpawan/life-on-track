import type { Day, DaySummary } from '../../types/domain';

/**
 * STUB (M3 contract): one summary per day of `from`..`to` (both included, at most 100 days), from one persisted query
 * `keys.progress(uid, from, to)`. Owner: the Progress agent (docs/spec/m3-contract.md). Keep the signature.
 */
export function useProgressRange(_from: Day, _to: Day): { days: DaySummary[]; isLoading: boolean; refetch: () => Promise<unknown> } {
    return { days: [], isLoading: false, refetch: async () => undefined };
}
