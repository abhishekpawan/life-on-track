import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * Hardware Back for a sheet host: while `active` (the sheet is open) Back runs `onBack` and nothing else. `BottomSheet` has no
 * Back handling of its own, and App's handler (registered first) would send the user to Today. Registered once per opening, so a
 * full-screen editor opened later (it registers after this) still answers Back first; `onBack` may change on every render.
 */
export function useSheetBack(active: boolean, onBack: () => void): void {
    const latest = useRef(onBack);
    useEffect(() => {
        latest.current = onBack;
    });
    useEffect(() => {
        if (!active) return;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            latest.current();
            return true;
        });
        return () => subscription.remove();
    }, [active]);
}
