import React from 'react';
import { Text, View } from 'react-native';
import { InkSwitch } from '../library/editorParts';
import { formatDate } from './summaries';
import { formatCount } from '../../utils/format';
import type { CalorieHelper } from './useCalorieHelper';
import type { BmiBand, CaloriePlan } from '../../utils/calories';
import { formatLitres } from '../../utils/body';

const BAND_LABEL: Record<BmiBand, string> = { under: 'Underweight', healthy: 'Healthy weight', over: 'Overweight', obese: 'Obese' };

/** "75" or "72.5": a weight as typed, without a trailing ".0". */
const plain = (kg: number): string => String(Math.round(kg * 10) / 10);

function Note({ children }: { children: string }) {
    return <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">{children}</Text>;
}

/** The notes that apply to this plan, in the order they matter. */
function Notes({ plan }: { plan: CaloriePlan }) {
    return (
        <>
            {plan.atGoal ? <Note>You are at your target weight: this keeps you there</Note> : null}
            {plan.floored && plan.paceKg > 0 ? (
                <Note>{`This is the lowest we suggest, so the pace is slower: about ${plan.paceKg} kg a week`}</Note>
            ) : null}
            {plan.floored && plan.paceKg === 0 ? <Note>This is the lowest we suggest, so there is no safe pace for losing weight.</Note> : null}
            {plan.capped && !plan.floored ? <Note>Pace kept to 1 % of your weight a week</Note> : null}
            {plan.goalUnderHealthy ? <Note>Your target weight is under the healthy range for your height</Note> : null}
        </>
    );
}

/**
 * What the helper worked out, as plain text rows, and the water suggestion with its switch. Until every input is valid there
 * is nothing to show but a hint.
 */
export function HelperResult({ form }: { form: CalorieHelper }) {
    const { plan, inputs } = form;
    if (!plan || !inputs) {
        return <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-2 mx-1">Fill in everything above to see your target.</Text>;
    }

    return (
        <View className="mt-1">
            <Text className="text-sm font-semibold text-gray-900 dark:text-white mx-1">{`BMI ${plan.bmi.toFixed(1)} · ${BAND_LABEL[plan.band]}`}</Text>
            <Text className="text-sm text-gray-500 dark:text-gray-400 mx-1 mt-0.5">
                {`Healthy weight for your height: ${plan.healthy.min.toFixed(1)} – ${plan.healthy.max.toFixed(1)} kg`}
            </Text>
            <Text className="text-sm text-gray-500 dark:text-gray-400 mx-1 mt-0.5">{`You burn about ${formatCount(plan.burn)} kcal a day`}</Text>

            <Text className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white mx-1 mt-3">{`Target: ${formatCount(plan.target)} kcal a day`}</Text>
            <View className="mx-1">
                {plan.goalDate ? (
                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {`At ${plan.paceKg} kg a week you reach ${plain(inputs.goalWeightKg)} kg around ${formatDate(plan.goalDate)}`}
                    </Text>
                ) : null}
                <Notes plan={plan} />
            </View>

            <View className="flex-row items-center mx-1 mt-4">
                <View className="flex-1 mr-3">
                    <Text className="text-sm font-semibold text-gray-900 dark:text-white">Also set my water goal</Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                        {`Suggested water: ${plan.waterGlasses} glasses (${formatLitres(plan.waterGlasses, inputs.glassMl)})`}
                    </Text>
                </View>
                <InkSwitch value={form.water} onValueChange={form.setWater} label="Also set my water goal" />
            </View>
        </View>
    );
}
