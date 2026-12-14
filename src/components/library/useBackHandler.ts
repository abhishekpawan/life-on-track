import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * The hardware Back button for a full-screen editor. `handler` returns true when it dealt with the press. It is registered
 * once, when the editor opens, and always calls the latest `handler`: re-registering on every change would move this editor
 * above one opened later on top of it (the food editor opened from the meal editor), and Back would reach the wrong one.
 */
export function useBackHandler(handler: () => boolean): void {
    const latest = useRef(handler);
    useEffect(() => {
        latest.current = handler;
    });
    useEffect(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => latest.current());
        return () => subscription.remove();
    }, []);
}
