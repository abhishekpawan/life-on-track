import React from 'react';
import { Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SegmentedControl, type SegmentedOption } from '../ui/SegmentedControl';
import { SpringPressable } from '../ui/SpringPressable';
import { Check } from '../ui/icons';
import { FieldLabel, TextField } from '../library/editorParts';
import { PACES, type CalorieHelper, type Pace } from './useCalorieHelper';
import { formatDate } from './summaries';
import { useTheme } from '../../hooks/useTheme';
import { BIRTH_DATE_MIN } from '../../constants/limits';
import { SHEET_TILE_CLASS } from '../../constants/sheet';
import { ACTIVITY_LEVELS, type ActivityLevel, type Sex } from '../../types/domain';
import { parseDay, toDay } from '../../utils/date';
import { cleanNumberText } from '../../utils/parseNumber';

const SEX_OPTIONS: SegmentedOption<Sex>[] = [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
];

const PACE_OPTIONS: SegmentedOption<Pace>[] = PACES.map((p) => ({ value: p, label: `${p} kg` }));

const ACTIVITY_TEXT: Record<ActivityLevel, { label: string; hint: string }> = {
    sedentary: { label: 'Sedentary', hint: 'Desk job, little exercise' },
    light: { label: 'Light', hint: 'Exercise 1–3 days a week' },
    moderate: { label: 'Moderate', hint: 'Exercise 3–5 days a week' },
    active: { label: 'Active', hint: 'Hard exercise 6–7 days a week' },
    very_active: { label: 'Very active', hint: 'Physical job or training twice a day' },
};

/** The system date picker, from `BIRTH_DATE_MIN` to today; the person starts near 30 years back when none is saved. */
function pickBirthDate(form: CalorieHelper) {
    const today = parseDay(form.today);
    const start = form.birth ? parseDay(form.birth) : new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
    DateTimePickerAndroid.open({
        value: start,
        mode: 'date',
        minimumDate: parseDay(BIRTH_DATE_MIN),
        maximumDate: today,
        onChange: (event, picked) => {
            if (event.type !== 'set' || !picked) return;
            form.setBirth(toDay(picked));
        },
    });
}

function ActivityRow({ level, selected, onPress }: { level: ActivityLevel; selected: boolean; onPress: () => void }) {
    const { ink } = useTheme();
    const { label, hint } = ACTIVITY_TEXT[level];
    return (
        <SpringPressable
            delayMs={0}
            onPress={onPress}
            accessibilityLabel={`${label}. ${hint}`}
            accessibilityState={{ selected }}
            className={`flex-row items-center px-4 mb-2 ${SHEET_TILE_CLASS}`}
            style={[{ minHeight: 56 }, selected ? { borderColor: ink } : undefined]}
        >
            <View className="flex-1 py-2 mr-3">
                <Text className="text-base font-bold text-gray-900 dark:text-white">{label}</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">{hint}</Text>
            </View>
            {selected ? <Check size={18} color={ink} /> : null}
        </SpringPressable>
    );
}

/** The helper's seven inputs: sex, birth date, height, current weight, activity, target weight and pace. */
export function HelperInputs({ form }: { form: CalorieHelper }) {
    return (
        <View>
            <View className="mb-4">
                <FieldLabel>Sex</FieldLabel>
                <SegmentedControl options={SEX_OPTIONS} value={form.sex} onChange={form.setSex} />
            </View>

            <View className="mb-4">
                <FieldLabel>Birth date</FieldLabel>
                <SpringPressable
                    delayMs={0}
                    onPress={() => pickBirthDate(form)}
                    accessibilityLabel={form.birth ? `Birth date, ${formatDate(form.birth)}` : 'Birth date, not set'}
                    accessibilityHint="Opens the date picker"
                    className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 justify-center"
                    style={{ minHeight: 50 }}
                >
                    <Text className={`text-base ${form.birth ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                        {form.birth ? formatDate(form.birth) : 'Pick a date'}
                    </Text>
                </SpringPressable>
            </View>

            <View className="flex-row" style={{ gap: 12 }}>
                <View className="flex-1">
                    <TextField label="Height" value={form.height} onChangeText={(t) => form.setHeight(cleanNumberText(t))} keyboardType="decimal-pad" maxLength={5} suffix="cm" placeholder="e.g. 175" />
                </View>
                <View className="flex-1">
                    <TextField label="Current weight" value={form.weight} onChangeText={(t) => form.setWeight(cleanNumberText(t))} keyboardType="decimal-pad" maxLength={6} suffix="kg" placeholder="e.g. 72.4" />
                </View>
            </View>

            <FieldLabel>Activity</FieldLabel>
            {ACTIVITY_LEVELS.map((level) => (
                <ActivityRow key={level} level={level} selected={form.activity === level} onPress={() => form.setActivity(level)} />
            ))}

            <View className="mt-2">
                <TextField label="Target weight" value={form.goal} onChangeText={(t) => form.setGoal(cleanNumberText(t))} keyboardType="decimal-pad" maxLength={6} suffix="kg" placeholder="e.g. 70" />
            </View>

            <View className="mb-4">
                <FieldLabel>Pace, kg a week</FieldLabel>
                <SegmentedControl options={PACE_OPTIONS} value={form.pace} onChange={form.setPace} />
            </View>
        </View>
    );
}
