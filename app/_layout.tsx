import { Slot, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { AuthProvider, useAuth } from '../src/hooks/useAuth';
import { ThemeProvider } from '../src/hooks/useTheme';
import { BusyProvider } from '../src/hooks/useBusy';
import { StyleSheet, View } from 'react-native';
import { AuthTransitionLoader } from '../src/components/ui/Skeleton';
import { ThemedStatusBar } from '../src/components/ui/ThemedStatusBar';
import { PERSIST_BUSTER, PERSIST_MAX_AGE_MS, queryClient, queryPersister, shouldPersistQuery } from '../src/lib/queryClient';

import { AppErrorBoundary } from '../src/components/ui/AppErrorBoundary';
import { installCrashHandlers } from '../src/lib/crashHandlers';
import { setLogScreen } from '../src/lib/log';
import { useAnalyticsSession } from '../src/hooks/useAnalyticsSession';

import '../global.css'; // NativeWind global css inject

// The start screen stays up while the app loads and until the first real screen is drawn, so the user sees one loading
// screen and nothing between it and the app (before: start screen, empty window, "Getting things ready", app).
SplashScreen.preventAutoHideAsync().catch(() => {});
installCrashHandlers();

function InitialLayout() {
    const { isAuthenticated, initializing, authTransition } = useAuth();
    const segments = useSegments();
    const router = useRouter();
    const inAuthGroup = segments[0] === 'auth';
    const screenName = segments.join('/') || 'home';
    useEffect(() => setLogScreen(screenName), [screenName]);
    const redirectingToAuth = !isAuthenticated && !inAuthGroup;
    const redirectingToApp = isAuthenticated && inAuthGroup;

    useEffect(() => {
        if (initializing) return;

        if (redirectingToAuth) {
            // Redirect to login if not authenticated and not in auth group
            router.replace('/auth/login');
        } else if (redirectingToApp) {
            // Redirect away from login to home if authenticated
            router.replace('/');
        }
    }, [initializing, redirectingToApp, redirectingToAuth, router]);

    // True once a real screen (the app or the login screen) is what gets drawn, not a loader.
    const showingLoader = initializing || authTransition !== null || redirectingToAuth || redirectingToApp;
    useEffect(() => {
        if (!showingLoader) SplashScreen.hideAsync().catch(() => {});
    }, [showingLoader]);
    useAnalyticsSession(!showingLoader);

    const loaderMode = initializing
        ? 'checking'
        : authTransition ?? (redirectingToAuth ? 'checking' : redirectingToApp ? 'signing-in' : null);

    // The screens (<Slot />) stay mounted the whole time and the loader is laid over them. Swapping
    // the Slot out for a loader (as before 2026-10-30) unmounted expo-router's navigator; expo-router then remounted the root
    // layout, which threw away the sign-in in progress: with Google's account picker open the app fell back to "Getting
    // things ready", then showed the login screen until Google answered.
    return (
        <View style={{ flex: 1 }}>
            <Slot />
            {loaderMode ? (
                <View style={StyleSheet.absoluteFill}>
                    <AuthTransitionLoader mode={loaderMode} />
                </View>
            ) : null}
        </View>
    );
}
export default function RootLayout() {
    return (
        <AppErrorBoundary>
            <PersistQueryClientProvider
                client={queryClient}
                persistOptions={{
                    persister: queryPersister,
                    maxAge: PERSIST_MAX_AGE_MS,
                    buster: PERSIST_BUSTER,
                    dehydrateOptions: {
                        shouldDehydrateQuery: (query) => shouldPersistQuery(query.queryKey, query.state.status, query.state.data),
                    },
                }}
            >
                <ThemeProvider>
                    <ThemedStatusBar />
                    <AuthProvider>
                        <BusyProvider>
                            <InitialLayout />
                        </BusyProvider>
                    </AuthProvider>
                </ThemeProvider>
            </PersistQueryClientProvider>
        </AppErrorBoundary>
    );
}
