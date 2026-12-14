import type { CopyMode } from '../../types/domain';

const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

/** The line after a copy or a template: what was written. Fill that wrote nothing means the slots were already planned. */
export function copiedMessage(n: number, mode: CopyMode): string {
    if (n > 0) return mode === 'fill' ? `Added ${items(n)}` : `Copied ${items(n)}`;
    return mode === 'fill' ? 'Nothing to add: those slots already have plans' : 'Nothing to copy: there was nothing planned';
}

/** The line after clearing. */
export function removedMessage(n: number): string {
    return n > 0 ? `Removed ${items(n)}` : 'Nothing to remove';
}
