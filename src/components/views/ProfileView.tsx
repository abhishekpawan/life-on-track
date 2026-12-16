import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { LogOut } from '../ui/icons';
import { Avatar } from '../ui/Avatar';
import { SettingsPage } from '../ui/SettingsPage';
import { BodySection } from '../profile/BodySection';
import { CreditsSection, CreditsSheet } from '../profile/CreditsSection';
import { MealSlotsSection } from '../profile/MealSlotsSection';
import { RemindersSection } from '../profile/RemindersSection';
import { SettingsGroup, SettingsRow, SettingsSectionLabel } from '../ui/SettingsRows';
import { useAuth } from '../../hooks/useAuth';
import { useBusy } from '../../hooks/useBusy';
import { useTheme } from '../../hooks/useTheme';
import { accountEmail } from '../../lib/accountIdentity';
import { appVersionLabel } from '../../utils/appVersion';
import { CARD_SHADOW } from '../../constants/tokens';

/**
 * Profile, opened from the avatar button on Today: who is signed in, the meal slots, the reminders, body weight and water, the credits, Sign out and the app
 * version. (Appearance follows the phone, so there is nothing to set.)
 */
export default function ProfileView({ onBack }: { onBack: () => void }) {
    const { user, signOut } = useAuth();
    const { runBusy } = useBusy();
    const { isDarkMode } = useTheme();
    const email = accountEmail(user);
    const fullName: string | undefined = user?.user_metadata?.full_name;
    const [creditsOpen, setCreditsOpen] = useState(false);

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

            <MealSlotsSection />
            <RemindersSection />
            <BodySection />
            <CreditsSection onOpen={() => setCreditsOpen(true)} />

            <SettingsSectionLabel>Account</SettingsSectionLabel>
            <SettingsGroup>
                <SettingsRow Icon={LogOut} title="Sign out" subtitle="You can sign in again any time" danger delayMs={0} onPress={handleSignOut} />
            </SettingsGroup>

            <Text className="text-center text-xs text-gray-500 dark:text-gray-400 mt-2">Life on Track {appVersionLabel()}</Text>
        </SettingsPage>
    );
}
