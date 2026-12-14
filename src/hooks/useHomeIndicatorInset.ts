import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * iPhone only: the height of the home-indicator strip at the bottom of the screen, 0 on Android.
 * App pads every screen by the bottom safe area, which on Android is the navigation bar. On an iPhone a scrolling
 * screen should run under the thin indicator instead of stopping above it, so such a screen extends by this much
 * and pads its own list end and bottom buttons by it.
 */
export function useHomeIndicatorInset(): number {
    const { bottom } = useSafeAreaInsets();
    return Platform.OS === 'ios' ? bottom : 0;
}
