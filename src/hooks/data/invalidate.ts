import type { QueryClient } from '@tanstack/react-query';
import type { QueryRoot } from './keys';

/** Marks every query of these roots for this user stale and waits for the active ones to refetch, so the screen is current when it returns. */
export async function invalidateRoots(client: QueryClient, uid: string, roots: readonly QueryRoot[]): Promise<void> {
    await Promise.all(roots.map((root) => client.invalidateQueries({ queryKey: [root, uid] })));
}
