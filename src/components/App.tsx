import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import Animated from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import TodayView from './views/TodayView';
import WeekView from './views/WeekView';
import ProgressView from './views/ProgressView';
import LibraryView from './views/LibraryView';
import ProfileView from './views/ProfileView';
import { TabBar } from './nav/TabBar';
import { TabPane } from './nav/TabPane';
import { OverlayProvider, SheetContainerPadContext, useOverlayOpen } from './nav/OverlayHost';
import { useAppBackHandler } from '../hooks/useAppBackHandler';
import { useScreenTracking } from '../hooks/useScreenTracking';
import { useReminderTaps } from '../hooks/useReminderTaps';
import { ReminderSync } from './reminders/ReminderSync';
import { pageEnter, pageExit } from '../utils/motion';

export type Tab = 'today' | 'week' | 'progress' | 'library';
/** A screen opened over the tabs (the tab bar included). */
export type Overlay = 'profile';

/** Stacking order of the screen area: the tab bar over the panes, the panes over the bar while a sheet or editor is open, Profile over all. */
const Z_BAR = 10;
const Z_PANES_OVER_BAR = 20;
const Z_PROFILE = 30;

/**
 * The signed-in app: four tabs and one overlay, switched by state (no navigator). All four tab views stay mounted and the
 * hidden ones are frozen (TabPane), so switching is instant and each keeps its scroll position. The panes fill the whole screen
 * and the tab bar is drawn over their bottom edge (each tab pads its content by `useTabBarInset()`). While a sheet or full-screen
 * editor is open anywhere in a pane (`useOverlayLayer`), the panes are drawn above the bar, so it covers the bar too. Profile is
 * drawn over the tabs and the tab bar (padded above the navigation bar), slides in from the right, and closes (sliding back out) with its back arrow or the Back button.
 * `ReminderSync` (renders nothing) keeps the phone's scheduled reminders in step with the data; a tapped reminder opens its tab.
 */
export const App = () => (
    <OverlayProvider>
        <AppScreens />
    </OverlayProvider>
);

function AppScreens() {
    const [tab, setTab] = useState<Tab>('today');
    const [overlay, setOverlay] = useState<null | Overlay>(null);
    const overlayOpen = useOverlayOpen();
    const pathname = usePathname();
    const insets = useSafeAreaInsets();

    useAppBackHandler({ tab, overlay, active: pathname === '/', setTab, setOverlay });
    useScreenTracking(tab, overlay);
    useReminderTaps({ setTab, setOverlay });

    return (
        <SafeAreaView edges={['left', 'right']} className="flex-1 bg-gray-50 dark:bg-gray-950">
            <View className="flex-1">
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        overlayOpen ? { zIndex: Z_PANES_OVER_BAR, elevation: Z_PANES_OVER_BAR } : { zIndex: 0, elevation: 0 },
                    ]}
                >
                    <TabPane visible={tab === 'today'}>
                        <TodayView onProfilePress={() => setOverlay('profile')} />
                    </TabPane>
                    <TabPane visible={tab === 'week'}>
                        <WeekView />
                    </TabPane>
                    <TabPane visible={tab === 'progress'}>
                        <ProgressView active={tab === 'progress'} onPlanWeek={() => setTab('week')} />
                    </TabPane>
                    <TabPane visible={tab === 'library'}>
                        <LibraryView />
                    </TabPane>
                </View>

                <TabBar tab={tab} onChange={setTab} zIndex={Z_BAR} />
                <ReminderSync />

                {overlay === 'profile' && (
                    // Slides in from the right and back out (Reanimated carries only style and the animations, the inner view the
                    // classes). Padded above the Android navigation bar, as the tab bar is, so a page (and any sheet on it) ends above it;
                    // the padding is on the inner view so its background fills it.
                    <Animated.View
                        entering={pageEnter}
                        exiting={pageExit}
                        style={[StyleSheet.absoluteFill, { zIndex: Z_PROFILE, elevation: Z_PROFILE }]}
                    >
                        <View className="flex-1 bg-gray-50 dark:bg-gray-950" style={{ paddingBottom: insets.bottom }}>
                            <SheetContainerPadContext.Provider value={insets.bottom}>
                                <ProfileView onBack={() => setOverlay(null)} />
                            </SheetContainerPadContext.Provider>
                        </View>
                    </Animated.View>
                )}
            </View>
        </SafeAreaView>
    );
}
