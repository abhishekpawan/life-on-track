import { useEffect, useRef } from 'react';
import { BackHandler, Platform, ToastAndroid } from 'react-native';
import type { Overlay, Tab } from '../components/App';

interface Args {
    tab: Tab;
    overlay: Overlay | null;
    /** Only the app's own screen (not a route like the login) answers Back. */
    active: boolean;
    setTab: (tab: Tab) => void;
    setOverlay: (overlay: Overlay | null) => void;
}

/**
 * The hardware Back button across App's screens: an open overlay (Profile) closes first, then Week, Progress and Library go back to
 * Today, and on Today "press back again to exit".
 */
export function useAppBackHandler({ tab, overlay, active, setTab, setOverlay }: Args) {
    const backPressedOnce = useRef(false);
    const backPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!active) return;

        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            if (overlay) {
                setOverlay(null);
                return true;
            }

            if (tab !== 'today') {
                setTab('today');
                return true;
            }

            if (!backPressedOnce.current) {
                backPressedOnce.current = true;
                if (Platform.OS === 'android') {
                    ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
                }
                backPressTimer.current = setTimeout(() => {
                    backPressedOnce.current = false;
                }, 2000);
                return true;
            } else {
                if (backPressTimer.current) clearTimeout(backPressTimer.current);
                BackHandler.exitApp();
                return false;
            }
        });

        return () => {
            backHandler.remove();
            if (backPressTimer.current) clearTimeout(backPressTimer.current);
        };
    }, [tab, overlay, active]); // eslint-disable-line react-hooks/exhaustive-deps
}
