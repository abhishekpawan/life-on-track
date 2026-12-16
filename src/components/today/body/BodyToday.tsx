import React from 'react';
import { Text, View } from 'react-native';
import { WaterCard } from './WaterCard';
import { WeightCard } from './WeightCard';
import { useSettings } from '../../../hooks/data';
import type { Day } from '../../../types/domain';

/**
 * Today's Body section, after the workout section: the water card (when Profile has Water on) and the weight card (when it
 * has Weight on). Nothing at all while both are off. `onLogWeight` opens the weight sheet, which the screen renders last.
 */
export function BodyToday({ today, onLogWeight }: { today: Day; onLogWeight: () => void }) {
    const { settings } = useSettings();
    if (!settings || (!settings.track_water && !settings.track_weight)) return null;

    return (
        <View className="mt-5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 mx-1">Body</Text>
            {settings.track_water ? <WaterCard today={today} /> : null}
            {settings.track_weight ? <WeightCard today={today} onOpen={onLogWeight} /> : null}
        </View>
    );
}
