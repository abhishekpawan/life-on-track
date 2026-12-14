import { useState } from 'react';

/**
 * What a sheet is about (a day, an entry) and whether it is open, kept apart: closing only sets `open` to false, so the sheet
 * keeps showing its content while it slides away instead of going blank.
 */
export function useSheetTarget<T>(): { target: T | null; open: boolean; show: (target: T) => void; hide: () => void } {
    const [target, setTarget] = useState<T | null>(null);
    const [open, setOpen] = useState(false);
    return {
        target,
        open,
        show: (next) => {
            setTarget(next);
            setOpen(true);
        },
        hide: () => setOpen(false),
    };
}
