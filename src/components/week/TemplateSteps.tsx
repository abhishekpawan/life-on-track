import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Trash2 } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { ActionButton, ModeButtons } from './SheetParts';
import { useTheme } from '../../hooks/useTheme';
import { TEMPLATE_NAME_MAX } from '../../constants/limits';
import { SHEET_TILE_CLASS } from '../../constants/sheet';
import { formatWeekRange } from '../../utils/date';
import type { CopyMode, Day, WeekTemplate } from '../../types/domain';

/** Save week as template: a name; the same name overwrites that template, and the sheet says so. */
export function SaveTemplateStep({ templates, onSave }: { templates: WeekTemplate[]; onSave: (name: string) => void }) {
    const { gray, isDarkMode } = useTheme();
    const [name, setName] = useState('');
    const trimmed = name.trim();
    const clash = templates.some((t) => t.name.trim().toLowerCase() === trimmed.toLowerCase());
    return (
        <View>
            <View className="rounded-xl bg-gray-100 dark:bg-gray-800 px-3 flex-row items-center" style={{ height: 48 }}>
                <TextInput
                    value={name}
                    onChangeText={setName}
                    maxLength={TEMPLATE_NAME_MAX}
                    placeholder="Template name, e.g. Cutting week"
                    placeholderTextColor={isDarkMode ? gray[500] : gray[400]}
                    className="flex-1 text-base text-gray-900 dark:text-white py-1"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={() => trimmed && onSave(trimmed)}
                    accessibilityLabel="Template name"
                />
                <Text className="text-xs text-gray-400 dark:text-gray-500 ml-2">{name.length}/{TEMPLATE_NAME_MAX}</Text>
            </View>
            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2 mb-3">
                {clash ? 'You already have a template with this name. Saving replaces it.' : 'Saves every day of this week as a pattern you can apply to any week.'}
            </Text>
            <ActionButton label={clash ? 'Replace template' : 'Save template'} onPress={() => onSave(trimmed)} disabled={!trimmed} />
        </View>
    );
}

/** Apply template…: the saved templates, a trash icon on each. Tap one to choose Fill or Replace. */
export function TemplateListStep({ templates, onPick, onDelete }: { templates: WeekTemplate[]; onPick: (t: WeekTemplate) => void; onDelete: (t: WeekTemplate) => void }) {
    const { gray, isDarkMode } = useTheme();
    if (templates.length === 0) {
        return <Text className="text-base text-gray-500 dark:text-gray-400 text-center py-6">No templates yet. Save this week as one first.</Text>;
    }
    return (
        <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
            {templates.map((t) => (
                <View key={t.id} className={`flex-row items-center mb-2 ${SHEET_TILE_CLASS}`} style={{ height: 58 }}>
                    <SpringPressable delayMs={0} onPress={() => onPick(t)} accessibilityLabel={`Apply ${t.name}`} className="flex-1 px-4 justify-center" style={{ height: 58 }}>
                        <Text numberOfLines={1} className="text-base font-bold text-gray-900 dark:text-white">{t.name}</Text>
                    </SpringPressable>
                    <SpringPressable delayMs={0} onPress={() => onDelete(t)} accessibilityLabel={`Delete ${t.name}`} hitSlop={6} className="items-center justify-center" style={{ width: 52, height: 58 }}>
                        <Trash2 size={18} color={isDarkMode ? gray[400] : gray[500]} />
                    </SpringPressable>
                </View>
            ))}
        </ScrollView>
    );
}

/** The chosen template: Fill empty slots or Replace this week. */
export function ApplyTemplateStep({ template, monday, onApply }: { template: WeekTemplate; monday: Day; onApply: (mode: CopyMode) => void }) {
    return (
        <View>
            <Text className="text-base text-gray-700 dark:text-gray-300 mb-4 leading-6">
                Put “{template.name}” onto {formatWeekRange(monday)}.
            </Text>
            <ModeButtons replaceLabel="Replace this week" onFill={() => onApply('fill')} onReplace={() => onApply('replace')} />
        </View>
    );
}

