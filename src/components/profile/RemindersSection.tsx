import React, { useEffect, useState } from 'react';
import { Alert, AppState, Linking, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SettingsGroup, SettingsIconTile, SettingsRow, SettingsSectionLabel } from '../ui/SettingsRows';
import { SpringPressable } from '../ui/SpringPressable';
import { InkSwitch } from '../library/editorParts';
import { Bell, BellOff, Clock, type LucideIcon } from '../ui/icons';
import { useSettings, useSettingsActions } from '../../hooks/data';
import { askNotificationPermission, notificationPermission, type NotificationPermission } from '../../lib/notifications';
import { log } from '../../lib/log';
import type { ReminderType, SettingsPatch } from '../../types/domain';

/** The settings column of each reminder switch. */
const SWITCH_KEY = {
    slots: 'remind_slots',
    plan_week: 'remind_plan_week',
    workout: 'remind_workout',
} as const satisfies Record<ReminderType, keyof SettingsPatch>;

const two = (n: number): string => String(n).padStart(2, '0');

/** "07:00:00" -> "7:00 am". */
function formatClock(time: string): string {
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 === 0 ? 12 : h % 12}:${two(m)} ${h < 12 ? 'am' : 'pm'}`;
}

function openPhoneSettings(): void {
    Linking.openSettings().catch((error) => log.warn('reminders.permission.failed', 'Opening the phone settings failed', { op: 'request', error }));
}

function explainBlocked(): void {
    Alert.alert('Notifications are off', "Allow notifications for Life on Track in the phone's settings to get reminders.", [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: openPhoneSettings },
    ]);
}

/** An icon tile, a title, a line under it (it may wrap) and a switch. */
function SwitchRow({ Icon, title, subtitle, value, onValueChange }: { Icon: LucideIcon; title: string; subtitle: string; value: boolean; onValueChange: (on: boolean) => void }) {
    return (
        <View className="flex-row items-center p-4">
            <SettingsIconTile Icon={Icon} />
            <View className="flex-1 mr-3">
                <Text className="font-semibold text-gray-900 dark:text-white">{title}</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</Text>
            </View>
            <InkSwitch value={value} onValueChange={onValueChange} label={`${title} on or off`} />
        </View>
    );
}

/**
 * Profile's "Reminders": three switches (meal check-ins, plan next week, workout days), the workout reminder time, and a row
 * that says so when the phone blocks notifications. Switching one on asks for the phone's permission first (while the phone
 * still allows asking; otherwise it explains how to allow it); switching off always saves. ReminderSync does the scheduling from what is saved here.
 */
export function RemindersSection() {
    const { settings } = useSettings();
    const { update } = useSettingsActions();
    const [permission, setPermission] = useState<NotificationPermission | null>(null);

    // Read when the section appears and each time the app returns (the phone's settings may have changed).
    useEffect(() => {
        let alive = true;
        const read = () =>
            void notificationPermission().then((state) => {
                if (alive) setPermission(state);
            });
        read();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') read();
        });
        return () => {
            alive = false;
            subscription.remove();
        };
    }, []);

    if (!settings) return null;

    const change = async (type: ReminderType, on: boolean) => {
        if (!on) {
            await update({ [SWITCH_KEY[type]]: false });
            return;
        }
        let state = await notificationPermission();
        // Android may still show its dialog after one refusal; askNotificationPermission skips it when the phone won't ask.
        if (state !== 'granted') state = (await askNotificationPermission()) ? 'granted' : 'denied';
        setPermission(state);
        if (state !== 'granted') {
            explainBlocked();
            return;
        }
        await update({ [SWITCH_KEY[type]]: true });
    };

    const pickTime = () => {
        const [h, m] = settings.workout_reminder_time.split(':').map(Number);
        const value = new Date();
        value.setHours(h, m, 0, 0);
        DateTimePickerAndroid.open({
            value,
            mode: 'time',
            is24Hour: false,
            onChange: (event, picked) => {
                if (event.type !== 'set' || !picked) return;
                void update({ workout_reminder_time: `${two(picked.getHours())}:${two(picked.getMinutes())}` });
            },
        });
    };

    const anyOn = settings.remind_slots || settings.remind_plan_week || settings.remind_workout;
    const time = formatClock(settings.workout_reminder_time);

    return (
        <>
            <SettingsSectionLabel>Reminders</SettingsSectionLabel>
            <SettingsGroup>
                {anyOn && permission !== null && permission !== 'granted' ? (
                    <SettingsRow Icon={BellOff} title="Notifications are blocked on this phone" warning="Tap to open settings" opens="outside" onPress={openPhoneSettings} delayMs={0} />
                ) : null}
                <SwitchRow
                    Icon={Bell}
                    title="Meal check-ins"
                    subtitle="90 minutes after a meal's time, if it isn't ticked"
                    value={settings.remind_slots}
                    onValueChange={(on) => void change('slots', on)}
                />
                <SwitchRow
                    Icon={Bell}
                    title="Plan next week"
                    subtitle="Sunday at 7 pm, if next week is less than half planned"
                    value={settings.remind_plan_week}
                    onValueChange={(on) => void change('plan_week', on)}
                />
                <SwitchRow
                    Icon={Bell}
                    title="Workout days"
                    subtitle="On days with a workout planned"
                    value={settings.remind_workout}
                    onValueChange={(on) => void change('workout', on)}
                />
                {settings.remind_workout ? (
                    <View className="flex-row items-center p-4">
                        <SettingsIconTile Icon={Clock} />
                        <Text className="flex-1 font-semibold text-gray-900 dark:text-white">Reminder time</Text>
                        <SpringPressable
                            delayMs={0}
                            onPress={pickTime}
                            className="h-9 px-3.5 rounded-xl items-center justify-center bg-gray-100 dark:bg-gray-800"
                            accessibilityLabel={`Workout reminder time, ${time}`}
                            accessibilityHint="Opens the time picker"
                        >
                            <Text className="text-sm font-semibold text-gray-900 dark:text-white">{time}</Text>
                        </SpringPressable>
                    </View>
                ) : null}
            </SettingsGroup>
            <Text className="text-xs text-gray-500 dark:text-gray-400 -mt-3 mb-6 ml-2">Reminders are set for the next 7 days each time you open the app.</Text>
        </>
    );
}
