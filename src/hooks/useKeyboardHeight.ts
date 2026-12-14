import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/**
 * The on-screen keyboard's height (0 when hidden). Android runs edge-to-edge here, so the window does not resize for the
 * keyboard: a sheet at the bottom edge lifts itself by this much (the same way FridgeOwl's "Type a list" sheet does).
 */
export function useKeyboardHeight(): number {
    const [height, setHeight] = useState(0);
    useEffect(() => {
        const shown = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
        const hidden = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, []);
    return height;
}
