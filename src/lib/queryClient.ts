import { AppState, AppStateStatus, Platform } from 'react-native';
import { focusManager, onlineManager, QueryCache, QueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { log } from './log';

function onAppStateChange(status: AppStateStatus) {
    if (Platform.OS !== 'web') {
        focusManager.setFocused(status === 'active');
    }
}

AppState.addEventListener('change', onAppStateChange);

// Tell React Query when the phone is offline: its requests then pause instead of failing slowly, and the screens reload by
// themselves when the connection returns. "Unknown" counts as online, so a slow check never blocks anything.
onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false && state.isInternetReachable !== false))
);

// The saved data never expires by age: it is shown at once on launch and refreshed in the background, so an old copy only
// shows for a moment. It goes when the user signs out, when they clear the app's data, or when PERSIST_BUSTER changes.
// gcTime must be >= maxAge or restored queries are dropped.
export const PERSIST_MAX_AGE_MS = Infinity;

// A saved copy from another app version or data shape is thrown away instead of being misread. The version changes with
// each release; bump the number when the shape of a saved query (a food item, a plan row) changes during development.
const PERSIST_SHAPE_VERSION = 2;
export const PERSIST_BUSTER = `${Constants.expoConfig?.version ?? '0'}-${PERSIST_SHAPE_VERSION}`;

export const queryClient = new QueryClient({
    // Every failed load (library, plan, checks, ...) after its one retry. The user sees stale data or a banner; this is the record.
    queryCache: new QueryCache({
        onError: (error, query) => log.warn('data.load.failed', 'A load failed', { op: String(query.queryKey[0]).slice(0, 40), error: error }),
    }),
    defaultOptions: {
        // One retry, not the default three: on a bad connection three retries kept every spinner up for 7 s or more.
        queries: { gcTime: PERSIST_MAX_AGE_MS, retry: 1 },
    },
});

// Saves the last loaded data to AsyncStorage so the next launch can show it before the network answers.
// Cleared on sign-out (see clearLocalAccountData).
export const queryPersister = createAsyncStoragePersister({
    storage: AsyncStorage,
    key: 'lifeontrack-query-cache',
    throttleTime: 1000,
});

// Past this many rows in one saved list it is skipped: it would be several MB, and Android's storage can't read back a single
// value much over 2 MB. Such a list just loads from the network on launch.
export const PERSIST_MAX_ITEMS = 3000;

// The first part of a query key (`['plan', userId, week]` -> 'plan') decides what is saved. Only these roots are: the
// library, the week plan, the check-offs, exercises, workouts, sessions, templates, settings and Progress's ranges. Anything else stays in
// memory. M1 added settings, food-items, meals, plan, checks and templates; M2 exercises, workouts and sessions; M3 progress; M5 body
// (src/hooks/data/keys.ts).
export const PERSISTED_QUERY_ROOTS = [
    'settings', 'food-items', 'meals', 'plan', 'checks', 'exercises', 'workouts', 'sessions', 'templates', 'progress', 'body',
] as const;

export function shouldPersistQuery(queryKey: readonly unknown[], status: string, data?: unknown): boolean {
    if (status !== 'success') return false;
    if (!(PERSISTED_QUERY_ROOTS as readonly unknown[]).includes(queryKey[0])) return false;
    return !Array.isArray(data) || data.length <= PERSIST_MAX_ITEMS;
}
