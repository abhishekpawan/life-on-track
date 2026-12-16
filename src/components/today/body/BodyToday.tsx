import React from 'react';
import { Text, View } from 'react-native';
import { StepsCard } from './StepsCard';
import { WaterCard } from './WaterCard';
import { WeightCard } from './WeightCard';
import { useSettings } from '../../../hooks/data';
import type { Day } from '../../../types/domain';

/**
 * Today's Body section, after the workout section: the water, steps and weight cards, each when Profile has it on. Nothing at
 * all while all three are off. `onLogSteps` and `onLogWeight` open the sheets, which the screen renders last.
 */
export function BodyToday({ today, onLogWeight, onLogSteps }: { today: Day; onLogWeight: () => void; onLogSteps: () => void }) {
    const { settings } = useSettings();
    if (!settings || (!settings.track_water && !settings.track_steps && !settings.track_weight)) return null;

    return (
        <View className="mt-5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 mx-1">Body</Text>
            {settings.track_water ? <WaterCard today={today} /> : null}
            {settings.track_steps ? <StepsCard today={today} onOpen={onLogSteps} /> : null}
            {settings.track_weight ? <WeightCard today={today} onOpen={onLogWeight} /> : null}
        </View>
    );
}
