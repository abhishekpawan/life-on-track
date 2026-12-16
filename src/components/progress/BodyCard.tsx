import React from 'react';
import { Text, View } from 'react-native';
import { Droplet, Footprints, Scale } from '../ui/icons';
import { ProgressCard } from './ProgressCard';
import { WeightChart } from './WeightChart';
import { CHANGE_DAYS, useBodyProgress } from './useBodyProgress';
import { FEW_WEIGHTS_HINT, changeText, stepsLine, waterLine } from './bodyText';
import { useTheme } from '../../hooks/useTheme';
import type { Day } from '../../types/domain';
import { formatWeight } from '../../utils/body';

/**
 * Body: the weight trend of the last 12 weeks and this and last week's water and steps. A section appears only when it has
 * something to show (weights in the range; water or steps switched on or any logged); with none, the card is not drawn at all.
 */
export function BodyCard({ today, thisMonday }: { today: Day; thisMonday: Day }) {
    const { ink } = useTheme();
    const b = useBodyProgress(today, thisMonday);
    const showWeight = b.latest != null;
    if (!showWeight && !b.showWater && !b.showSteps) return null;

    const changeLine = b.change != null ? changeText(b.change, CHANGE_DAYS / 7) : null;
    const thisLine = waterLine('This week', b.thisWeek, b.glassMl);
    const lastLine = b.lastWeek.glasses > 0 ? waterLine('Last week', b.lastWeek, b.glassMl) : null;
    const stepsThis = stepsLine('This week', b.thisSteps);
    const stepsLast = b.lastSteps.steps > 0 ? stepsLine('Last week', b.lastSteps) : null;
    const spoken = [
        b.latest ? `Weight ${formatWeight(b.latest.kg)}${changeLine ? `, ${changeLine}` : ''}.` : null,
        b.showWater ? `${thisLine}.${lastLine ? ` ${lastLine}.` : ''}` : null,
        b.showSteps ? `${stepsThis}.${stepsLast ? ` ${stepsLast}.` : ''}` : null,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <ProgressCard accessibilityLabel={spoken}>
            {b.latest ? (
                <View>
                    <View className="flex-row items-center">
                        <Scale size={18} color={ink} />
                        <Text className="text-base font-bold text-gray-900 dark:text-white ml-2">Weight</Text>
                    </View>
                    <View className="flex-row items-baseline flex-wrap mt-2">
                        <Text className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">{formatWeight(b.latest.kg)}</Text>
                        {changeLine ? <Text className="text-sm text-gray-500 dark:text-gray-400 ml-2">{changeLine}</Text> : null}
                    </View>
                    {b.weights.length >= 2 ? (
                        <View className="mt-3">
                            <WeightChart weights={b.weights} from={b.from} />
                        </View>
                    ) : (
                        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">{FEW_WEIGHTS_HINT}</Text>
                    )}
                </View>
            ) : null}
            {b.showWater ? (
                <View className={b.latest ? 'mt-5' : undefined}>
                    <View className="flex-row items-center">
                        <Droplet size={18} color={ink} />
                        <Text className="text-base font-bold text-gray-900 dark:text-white ml-2">Water</Text>
                    </View>
                    <Text className="text-base font-semibold text-gray-900 dark:text-white mt-2">{thisLine}</Text>
                    {lastLine ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">{lastLine}</Text> : null}
                </View>
            ) : null}
            {b.showSteps ? (
                <View className={showWeight || b.showWater ? 'mt-5' : undefined}>
                    <View className="flex-row items-center">
                        <Footprints size={18} color={ink} />
                        <Text className="text-base font-bold text-gray-900 dark:text-white ml-2">Steps</Text>
                    </View>
                    <Text className="text-base font-semibold text-gray-900 dark:text-white mt-2">{stepsThis}</Text>
                    {stepsLast ? <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">{stepsLast}</Text> : null}
                </View>
            ) : null}
        </ProgressCard>
    );
}
