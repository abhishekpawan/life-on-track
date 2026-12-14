import React, { createContext, useContext, useEffect } from 'react';
import { Platform, useColorScheme as useSystemColorScheme, View } from 'react-native';
import { useColorScheme } from 'nativewind';
import { NavigationBar } from 'expo-navigation-bar';

/** Tailwind's `neutral` ramp as hex: the same values as the `gray-*` classes (tailwind.config.js). */
export type GrayRamp = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;
const GRAY: GrayRamp = {
    50: '#fafafa', 100: '#f5f5f5', 200: '#e5e5e5', 300: '#d4d4d4', 400: '#a3a3a3',
    500: '#737373', 600: '#525252', 700: '#404040', 800: '#262626', 900: '#171717', 950: '#0a0a0a',
};

type ThemeContextType = {
    isDarkMode: boolean;
    /** The primary foreground and button colour: black on light, white on dark. */
    ink: string;
    /** The colour on top of `ink` (a primary button's label, a tick in an ink circle). */
    onInk: string;
    /** The gray ramp as hex, for the places a class can't reach (icon colours, borders drawn in JS, placeholders). */
    gray: GrayRamp;
    /** Status green ("on track", done). Never a brand colour. */
    success: string;
};

const LIGHT: ThemeContextType = { isDarkMode: false, ink: '#0A0A0A', onInk: '#FFFFFF', gray: GRAY, success: '#16A34A' };
const DARK: ThemeContextType = { isDarkMode: true, ink: '#FAFAFA', onInk: '#0A0A0A', gray: GRAY, success: '#22C55E' };

const ThemeContext = createContext<ThemeContextType>(LIGHT);

/**
 * There are no themes: the app follows the phone's light or dark setting. NativeWind gets the same setting (so the `dark:`
 * classes switch) and Android's navigation bar buttons are drawn to match. Nothing is saved.
 */
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const { setColorScheme } = useColorScheme();
    const isDarkMode = useSystemColorScheme() === 'dark';

    useEffect(() => {
        setColorScheme('system');
    }, [setColorScheme]);

    useEffect(() => {
        if (Platform.OS !== 'android') return;
        // The style names the buttons (the native code maps 'dark' to dark buttons on a light bar), despite the type's comment.
        NavigationBar.setStyle(isDarkMode ? 'light' : 'dark');
    }, [isDarkMode]);

    return (
        <ThemeContext.Provider value={isDarkMode ? DARK : LIGHT}>
            <View style={{ flex: 1 }}>{children}</View>
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
