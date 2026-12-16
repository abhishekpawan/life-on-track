import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SettingsGroup, SettingsRow } from '../ui/SettingsRows';
import { SpringPressable } from '../ui/SpringPressable';
import { Activity, Minus, Plus } from '../ui/icons';
import { ProfilePage } from './ProfilePage';
import { StepButton } from './ProfileParts';
import { CalorieHelperSheet } from './CalorieHelperSheet';
import { KcalTargetSheet } from './KcalTargetSheet';
import { formatCount } from '../../utils/format';
import { useKcalTarget } from './useKcalTarget';
import { useSettings } from '../../hooks/data';
import { KCAL_TARGET } from '../../constants/limits';

/** The target moves by this much per tap on - and +, and starts here from "Not set". */
const KCAL_STEP = 50;
const KCAL_START = 2000;

/**
 * The Calories page: the daily target (a - and + that save 50 kcal per tap, or tap the number to type it, or clear it), the
 * helper that works a target out from height, age, activity and goal, and a note on steps and workouts.
 */
function CaloriesBody({ onOpenTyped, onOpenHelper }: { onOpenTyped: () => void; onOpenHelper: () => void }) {
    const { settings } = useSettings();
    const { save } = useKcalTarget();
    if (!settings) return null;

    const target = settings.kcal_target;
    const step = (direction: 1 | -1) => {
        const next = target === null ? KCAL_START : Math.min(KCAL_TARGET.max, Math.max(KCAL_TARGET.min, target + direction * KCAL_STEP));
        void save(next);
    };

    return (
        <>
            <SettingsGroup>
                <View className="flex-row items-center p-4">
                    <SpringPressable
                        delayMs={0}
                        onPress={onOpenTyped}
                        className="flex-1 mr-3"
                        accessibilityLabel={target === null ? 'Daily target, not set' : `Daily target, ${target} kilocalories a day`}
                        accessibilityHint="Opens a field to type it"
                    >
                        <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Daily target</Text>
                        {target === null ? (
                            <Text className="text-2xl font-extrabold tracking-tight text-gray-500 dark:text-gray-400">Not set</Text>
                        ) : (
                            <Text className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                                {formatCount(target)} <Text className="text-base font-semibold text-gray-500 dark:text-gray-400">kcal a day</Text>
                            </Text>
                        )}
                    </SpringPressable>
                    <StepButton Icon={Minus} label="Lower the daily target" disabled={target !== null && target <= KCAL_TARGET.min} onPress={() => step(-1)} />
                    <View className="w-2" />
                    <StepButton Icon={Plus} label="Raise the daily target" disabled={target !== null && target >= KCAL_TARGET.max} onPress={() => step(1)} />
                </View>
                {target !== null ? (
                    <SpringPressable delayMs={0} onPress={() => void save(null)} className="px-4 py-3" accessibilityLabel="Clear the daily target">
                        <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400">Clear target</Text>
                    </SpringPressable>
                ) : null}
            </SettingsGroup>

            <SettingsGroup>
                <SettingsRow Icon={Activity} title="Work it out for me" subtitle="From your height, age, activity and goal" opens="page" delayMs={0} onPress={onOpenHelper} />
            </SettingsGroup>
            <Text className="text-xs text-gray-500 dark:text-gray-400 -mt-3 mb-6 ml-2">
                Steps and workouts are not added on top: the activity level already counts them.
            </Text>
        </>
    );
}

/** The Calories page with its two sheets (typing the target, the helper), rendered last over it. */
export function CaloriesPage({ onBack }: { onBack: () => void }) {
    const { settings } = useSettings();
    const [typedOpen, setTypedOpen] = useState(false);
    const [helperOpen, setHelperOpen] = useState(false);

    return (
        <ProfilePage
            title="Calories"
            onBack={onBack}
            after={
                <>
                    <KcalTargetSheet visible={typedOpen} current={settings?.kcal_target ?? null} onClose={() => setTypedOpen(false)} />
                    {settings ? <CalorieHelperSheet visible={helperOpen} settings={settings} onClose={() => setHelperOpen(false)} /> : null}
                </>
            }
        >
            <CaloriesBody onOpenTyped={() => setTypedOpen(true)} onOpenHelper={() => setHelperOpen(true)} />
        </ProfilePage>
    );
}
