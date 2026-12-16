import React from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet } from '../ui/BottomSheet';
import { ActionButton } from '../week/SheetParts';
import { HelperInputs } from './HelperInputs';
import { HelperResult } from './HelperResult';
import { formatCount } from '../../utils/format';
import { useCalorieHelper } from './useCalorieHelper';
import { useSettingsActions } from '../../hooks/data';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { track } from '../../lib/analytics';
import type { UserSettings } from '../../types/domain';

/** The helper's content: unmounted once the sheet has slid away, so each opening starts from what is saved. */
function HelperForm({ settings, onDone }: { settings: UserSettings; onDone: () => void }) {
    const form = useCalorieHelper(settings);
    const { update } = useSettingsActions();
    const { plan, inputs } = form;

    const use = async () => {
        if (!plan || !inputs) return;
        const saved = await update({
            kcal_target: plan.target,
            height_cm: inputs.heightCm,
            birth_date: inputs.birthDate,
            sex: inputs.sex,
            activity_level: inputs.activity,
            goal_weight_kg: inputs.goalWeightKg,
            weekly_loss_kg: inputs.weeklyLossKg,
            ...(form.water ? { water_goal: plan.waterGlasses } : {}),
        });
        if (!saved) return;
        track('kcal_target_set', { source: 'helper', cleared: false });
        onDone();
    };

    return (
        <View>
            <HelperInputs form={form} />
            <HelperResult form={form} />
            <View className="mt-4">
                <ActionButton label={plan ? `Use ${formatCount(plan.target)} kcal a day` : 'Use this target'} disabled={!plan} onPress={() => void use()} />
            </View>
            <Text className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2.5">A guide, not medical advice.</Text>
        </View>
    );
}

/** "Work it out for me": inputs, the live result and "Use ... kcal a day". Render it last in the Calories page. */
export function CalorieHelperSheet({ visible, settings, onClose }: { visible: boolean; settings: UserSettings; onClose: () => void }) {
    const keyboard = useKeyboardHeight();
    const insets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    return (
        <BottomSheet
            visible={visible}
            onClose={onClose}
            title="Work it out for me"
            subtitle="A daily target from your height, age, activity and goal"
            backdropLabel="Close the calorie helper"
            style={{ maxHeight: screenHeight - keyboard - insets.top - 16, marginBottom: keyboard }}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <HelperForm settings={settings} onDone={onClose} />
            </ScrollView>
        </BottomSheet>
    );
}
