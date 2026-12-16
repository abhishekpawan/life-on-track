import React from 'react';
import { Text, View } from 'react-native';
import { SettingsGroup } from '../ui/SettingsRows';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { Droplet, Footprints, Scale } from '../ui/icons';
import { GoalRow, SwitchRow } from './ProfileParts';
import { formatCount } from '../../utils/format';
import { useSettings, useSettingsActions } from '../../hooks/data';
import { GLASS_ML, STEP_GOAL, WATER_GOAL } from '../../constants/limits';

/** The glass sizes offered (ml). A saved size outside this list shows as its own option until another is picked. */
const GLASS_SIZES = [200, 250, 300, 500];

/** Steps move by this much per tap on the goal's - and +. */
const STEP_GOAL_STEP = 500;

/**
 * The "Body" page: Water on or off and, when on, the daily goal (a - and + that save one glass per tap) and the glass size;
 * Steps on or off and, when on, the daily goal (500 steps per tap); Weight on or off. What is switched on shows as a card in
 * Today's Body section.
 */
export function BodySection() {
    const { settings } = useSettings();
    const { update } = useSettingsActions();
    if (!settings) return null;

    const goal = settings.water_goal;
    const stepGoal = settings.step_goal;
    const sizes = GLASS_SIZES.includes(settings.glass_ml) ? GLASS_SIZES : [...GLASS_SIZES, settings.glass_ml].sort((a, b) => a - b);
    const sizeOptions: SegmentedOption<string>[] = sizes.map((ml) => ({ value: String(ml), label: `${ml} ml` }));

    return (
        <>
            <SettingsGroup>
                <SwitchRow Icon={Droplet} title="Water" subtitle="A glasses counter on Today" value={settings.track_water} onValueChange={(on) => void update({ track_water: on })} />
                {settings.track_water ? (
                    <GoalRow
                        subtitle="Glasses a day"
                        valueText={String(goal)}
                        valueLabel={`${goal} glasses`}
                        lowerLabel="Lower the daily goal"
                        raiseLabel="Raise the daily goal"
                        canLower={goal > WATER_GOAL.min}
                        canRaise={goal < WATER_GOAL.max}
                        onLower={() => void update({ water_goal: goal - 1 })}
                        onRaise={() => void update({ water_goal: goal + 1 })}
                    />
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
                <SwitchRow Icon={Footprints} title="Steps" subtitle="Log your steps on Today" value={settings.track_steps} onValueChange={(on) => void update({ track_steps: on })} />
                {settings.track_steps ? (
                    <GoalRow
                        subtitle="Steps a day"
                        valueText={formatCount(stepGoal)}
                        valueLabel={`${stepGoal} steps`}
                        lowerLabel="Lower the daily step goal"
                        raiseLabel="Raise the daily step goal"
                        canLower={stepGoal > STEP_GOAL.min}
                        canRaise={stepGoal < STEP_GOAL.max}
                        onLower={() => void update({ step_goal: Math.max(STEP_GOAL.min, stepGoal - STEP_GOAL_STEP) })}
                        onRaise={() => void update({ step_goal: Math.min(STEP_GOAL.max, stepGoal + STEP_GOAL_STEP) })}
                    />
                ) : null}
                <SwitchRow Icon={Scale} title="Weight" subtitle="Log your weight on Today" value={settings.track_weight} onValueChange={(on) => void update({ track_weight: on })} />
            </SettingsGroup>
        </>
    );
}
