import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/**
 * The on-screen keyboard's height (0 when hidden). A sheet that sits on the bottom edge lifts itself by it (`marginBottom`),
 * or the keyboard would cover its fields and buttons (the same fix as FridgeOwl's AddListSheet).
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
