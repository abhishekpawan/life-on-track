import React from 'react';
import { Text, View } from 'react-native';
import { SettingsGroup, SettingsIconTile, SettingsSectionLabel } from '../ui/SettingsRows';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { InkSwitch } from '../library/editorParts';
import { Droplet, Minus, Plus, Scale, type LucideIcon } from '../ui/icons';
import { useSettings, useSettingsActions } from '../../hooks/data';
import { useTheme } from '../../hooks/useTheme';
import { GLASS_ML, WATER_GOAL } from '../../constants/limits';

/** The glass sizes offered (ml). A saved size outside this list shows as its own option until another is picked. */
const GLASS_SIZES = [200, 250, 300, 500];

/** An icon tile, a title with a line under it (it may wrap) and a switch. */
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

function StepButton({ Icon, label, disabled, onPress }: { Icon: LucideIcon; label: string; disabled: boolean; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            disabled={disabled}
            accessibilityLabel={label}
            className="w-9 h-9 rounded-full items-center justify-center bg-gray-100 dark:bg-gray-800"
            style={{ opacity: disabled ? 0.4 : 1 }}
        >
            <Icon size={18} color={ink} />
        </SpringPressable>
    );
}

/**
 * Profile's "Body": Water on or off and, when on, the daily goal (a - and + that save one glass per tap) and the glass size;
 * Weight on or off. What is switched on shows as a card in Today's Body section.
 */
export function BodySection() {
    const { settings } = useSettings();
    const { update } = useSettingsActions();
    if (!settings) return null;

    const goal = settings.water_goal;
    const sizes = GLASS_SIZES.includes(settings.glass_ml) ? GLASS_SIZES : [...GLASS_SIZES, settings.glass_ml].sort((a, b) => a - b);
    const sizeOptions: SegmentedOption<string>[] = sizes.map((ml) => ({ value: String(ml), label: `${ml} ml` }));

    return (
        <>
            <SettingsSectionLabel>Body</SettingsSectionLabel>
            <SettingsGroup>
                <SwitchRow Icon={Droplet} title="Water" subtitle="A glasses counter on Today" value={settings.track_water} onValueChange={(on) => void update({ track_water: on })} />
                {settings.track_water ? (
                    <View className="flex-row items-center px-4 py-3">
                        <View className="flex-1 mr-3">
                            <Text className="font-semibold text-gray-900 dark:text-white">Daily goal</Text>
                            <Text className="text-xs text-gray-500 dark:text-gray-400">Glasses a day</Text>
                        </View>
                        <StepButton Icon={Minus} label="Lower the daily goal" disabled={goal <= WATER_GOAL.min} onPress={() => void update({ water_goal: goal - 1 })} />
                        <Text className="w-10 text-center text-base font-bold text-gray-900 dark:text-white" accessibilityLabel={`${goal} glasses`}>{goal}</Text>
                        <StepButton Icon={Plus} label="Raise the daily goal" disabled={goal >= WATER_GOAL.max} onPress={() => void update({ water_goal: goal + 1 })} />
                    </View>
                ) : null}
                {settings.track_water ? (
                    <View className="px-4 py-3">
                        <Text className="font-semibold text-gray-900 dark:text-white mb-2">Glass size</Text>
                        <SegmentedControl
                            options={sizeOptions}
                            value={String(settings.glass_ml)}
                            onChange={(value) => {
                                const ml = Number(value);
                                if (ml >= GLASS_ML.min && ml <= GLASS_ML.max && ml !== settings.glass_ml) void update({ glass_ml: ml });
                            }}
                        />
                    </View>
                ) : null}
                <SwitchRow Icon={Scale} title="Weight" subtitle="Log your weight on Today" value={settings.track_weight} onValueChange={(on) => void update({ track_weight: on })} />
            </SettingsGroup>
        </>
    );
}
