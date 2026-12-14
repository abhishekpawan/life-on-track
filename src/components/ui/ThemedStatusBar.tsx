import React from 'react';
import { StatusBar } from 'react-native';
import { useTheme } from '../../hooks/useTheme';

/**
 * The status bar icons (time, signal, battery) are dark on the light page and light on the dark page. The app draws the page
 * behind them (edge to edge), so they follow the app's look, which is the phone's light or dark setting. One of these at the
 * root covers every screen, the login screen included.
 */
export function ThemedStatusBar() {
    const { isDarkMode } = useTheme();
    return <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />;
}
