import { useEffect } from 'react';
import type { Overlay, Tab } from '../components/App';
import type { AnalyticsScreen } from '../constants/analyticsEvents';
import { trackScreen } from '../lib/analytics';

/** One `$screen` event per change of what the user is looking at: the open overlay, else the tab. */
export function useScreenTracking(tab: Tab, overlay: Overlay | null) {
    const screen: AnalyticsScreen = overlay ?? tab;
    useEffect(() => {
        trackScreen(screen);
    }, [screen]);
}
