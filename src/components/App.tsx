import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import TodayView from './views/TodayView';
import WeekView from './views/WeekView';
import LibraryView from './views/LibraryView';
import ProfileView from './views/ProfileView';
import { TabBar } from './nav/TabBar';
import { TabPane } from './nav/TabPane';
import { useAppBackHandler } from '../hooks/useAppBackHandler';
import { useScreenTracking } from '../hooks/useScreenTracking';

export type Tab = 'today' | 'week' | 'library';
/** A screen opened over the tabs (the tab bar included). */
export type Overlay = 'profile';

/**
 * The signed-in app: three tabs and one overlay, switched by state (no navigator). All three tab views stay mounted and the
 * hidden ones are frozen (TabPane), so switching is instant and each keeps its scroll position. Profile is drawn over the
 * tabs and the tab bar (padded above the navigation bar) and closes with its back arrow or the Back button. A bottom sheet
 * inside a tab covers that tab's area, above the tab bar.
 */
export const App = () => {
    const [tab, setTab] = useState<Tab>('today');
    const [overlay, setOverlay] = useState<null | Overlay>(null);
    const pathname = usePathname();
    const insets = useSafeAreaInsets();

    useAppBackHandler({ tab, overlay, active: pathname === '/', setTab, setOverlay });
    useScreenTracking(tab, overlay);

    return (
        <SafeAreaView edges={['left', 'right']} className="flex-1 bg-gray-50 dark:bg-gray-950">
            <View className="flex-1">
                <TabPane visible={tab === 'today'}>
                    <TodayView onProfilePress={() => setOverlay('profile')} />
                </TabPane>
                <TabPane visible={tab === 'week'}>
                    <WeekView />
                </TabPane>
                <TabPane visible={tab === 'library'}>
                    <LibraryView />
                </TabPane>
            </View>

            <TabBar tab={tab} onChange={setTab} />

            {overlay === 'profile' && (
                // Padded above the Android navigation bar, as the tab bar is, so a page (and any sheet on it) ends above it.
                <View style={[StyleSheet.absoluteFill, { paddingBottom: insets.bottom }]} className="bg-gray-50 dark:bg-gray-950">
                    <ProfileView onBack={() => setOverlay(null)} />
                </View>
            )}
        </SafeAreaView>
    );
};
