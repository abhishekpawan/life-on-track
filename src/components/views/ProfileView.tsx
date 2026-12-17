import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { BookOpen, Bell, Flame, LogOut, Scale, Utensils } from '../ui/icons';
import { Avatar } from '../ui/Avatar';
import { SettingsPage } from '../ui/SettingsPage';
import { CreditsSheet } from '../profile/CreditsSection';
import { ProfilePages, type ProfilePageKey } from '../profile/ProfilePages';
import { bodySummary, caloriesSummary, mealSlotsSummary, remindersOn, remindersSummary } from '../profile/summaries';
import { useNotificationPermission } from '../profile/useNotificationPermission';
import { SettingsGroup, SettingsRow, SettingsSectionLabel } from '../ui/SettingsRows';
import { useSettings } from '../../hooks/data';
import { useAuth } from '../../hooks/useAuth';
import { useBusy } from '../../hooks/useBusy';
import { useTheme } from '../../hooks/useTheme';
import { accountEmail } from '../../lib/accountIdentity';
import { appVersionLabel } from '../../utils/appVersion';
import { CARD_SHADOW } from '../../constants/tokens';
import { pageEnter, pageExit } from '../../utils/motion';

/**
 * Profile, opened from the avatar button on Today: who is signed in, then a menu of pages (meal slots, reminders, body, calories)
 * with a live one-line summary each, the credits, Sign out and the app version. A page slides in from the right over the menu (which stays
 * rendered under it, hidden from screen readers meanwhile); Back (the arrow or the phone's) slides it back out. (Appearance follows the phone, so there is nothing to set.)
 */
export default function ProfileView({ onBack }: { onBack: () => void }) {
    const { user, signOut } = useAuth();
    const { runBusy } = useBusy();
    const { isDarkMode } = useTheme();
    const email = accountEmail(user);
    const fullName: string | undefined = user?.user_metadata?.full_name;
    const [creditsOpen, setCreditsOpen] = useState(false);
    const [page, setPage] = useState<ProfilePageKey | null>(null);
    const { settings, enabledSlots } = useSettings();
    const { permission } = useNotificationPermission();
    const remindersBlocked = !!settings && remindersOn(settings) > 0 && permission !== null && permission !== 'granted';

    const handleSignOut = () => {
        Alert.alert('Sign out?', 'Your plans stay saved to your account. Sign in again any time to see them.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign out',
                onPress: async () => {
                    // signOut keeps its own errors (it returns them); the loader over the app shows the sign-out.
                    const result = await runBusy(() => signOut());
                    if (!result.success) Alert.alert("Couldn't sign you out", result.error ?? 'Please try again.');
                },
            },
        ]);
    };

    return (
        <View className="flex-1">
            <View className="flex-1" importantForAccessibility={page ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={!!page}>
                <SettingsPage title="Profile" onBack={onBack} after={<CreditsSheet visible={creditsOpen} onClose={() => setCreditsOpen(false)} />}>
                    <View
                        className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 p-4 mb-6 flex-row items-center"
                        style={!isDarkMode ? CARD_SHADOW : undefined}
                    >
                        <View className="mr-4">
                            <Avatar size={56} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white" numberOfLines={1}>{fullName || 'My account'}</Text>
                            {email ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{email}</Text> : null}
                        </View>
                    </View>

                    <SettingsGroup>
                        <SettingsRow Icon={Utensils} title="Meal slots" subtitle={settings ? mealSlotsSummary(enabledSlots) : undefined} opens="page" onPress={() => setPage('meal_slots')} />
                        <SettingsRow
                            Icon={Bell}
                            title="Reminders"
                            subtitle={settings ? remindersSummary(settings) : undefined}
                            warning={remindersBlocked ? 'Notifications are blocked on this phone' : undefined}
                            opens="page"
                            onPress={() => setPage('reminders')}
                        />
                        <SettingsRow Icon={Scale} title="Body" subtitle={settings ? bodySummary(settings) : undefined} opens="page" onPress={() => setPage('body')} />
                        <SettingsRow Icon={Flame} title="Calories" subtitle={settings ? caloriesSummary(settings) : undefined} opens="page" onPress={() => setPage('calories')} />
                        <SettingsRow Icon={BookOpen} title="Credits" subtitle="Exercise drawings and steps" opens="page" delayMs={0} onPress={() => setCreditsOpen(true)} />
                    </SettingsGroup>

                    <SettingsSectionLabel>Account</SettingsSectionLabel>
                    <SettingsGroup>
                        <SettingsRow Icon={LogOut} title="Sign out" subtitle="You can sign in again any time" danger delayMs={0} onPress={handleSignOut} />
                    </SettingsGroup>

                    <Text className="text-center text-xs text-gray-500 dark:text-gray-400 mt-2">Life on Track {appVersionLabel()}</Text>
                </SettingsPage>
            </View>

            {page && (
                // Drawn over the menu; the inner view (not the Reanimated one) carries the page's background.
                <Animated.View entering={pageEnter} exiting={pageExit} style={StyleSheet.absoluteFill}>
                    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
                        <ProfilePages page={page} onBack={() => setPage(null)} />
                    </View>
                </Animated.View>
            )}
        </View>
    );
}
