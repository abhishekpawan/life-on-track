import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The tab bar's height above its bottom padding: the top border, the indicator, the icon and a label that may grow to 1.2 x. */
export const TAB_BAR_CONTENT_HEIGHT = 70;
/** The least padding under the labels, for a phone with no navigation-bar inset. */
export const TAB_BAR_MIN_BOTTOM_PADDING = 8;

/** The padding under the tab bar's labels for a bottom safe-area inset (the Android navigation bar, an iPhone's home indicator). */
export function tabBarBottomPadding(bottomInset: number): number {
    return Math.max(bottomInset, TAB_BAR_MIN_BOTTOM_PADDING);
}

/** The whole tab bar's height, bottom inset included. `TabBar` is exactly this tall. */
export function tabBarHeight(bottomInset: number): number {
    return TAB_BAR_CONTENT_HEIGHT + tabBarBottomPadding(bottomInset);
}

/**
 * The room a tab's scrolling content needs at the bottom so nothing hides under the tab bar. The bar is drawn over the tab
 * panes (App.tsx), so each tab adds this to the bottom padding of its list or page (and to the root of an empty state, so it
 * stays centred above the bar).
 */
export function useTabBarInset(): number {
    const { bottom } = useSafeAreaInsets();
    return tabBarHeight(bottom);
}
