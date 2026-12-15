import React from 'react';
import { Text, View } from 'react-native';
import { BookOpen, ChevronRight, type LucideIcon } from '../ui/icons';
import { SpringPressable } from '../ui/SpringPressable';
import { ExerciseDemo } from '../demo/ExerciseDemo';
import { useTheme } from '../../hooks/useTheme';
import { EditorCard, FieldLabel } from './editorParts';

/** About this tall (dp) is the looping drawing in the editor. */
const DEMO_HEIGHT = 180;

/** The editor's way into the catalogue: a card with an icon, a title, a line under it and a chevron. */
function CataloguePrompt({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
    const { ink, gray } = useTheme();
    return (
        <EditorCard>
            <SpringPressable delayMs={0} onPress={onPress} className="flex-row items-center" accessibilityLabel={`${title}. ${subtitle}`}>
                <View className="w-10 h-10 rounded-xl items-center justify-center mr-3 bg-gray-100 dark:bg-gray-800">
                    <BookOpen size={20} color={ink} />
                </View>
                <View className="flex-1 mr-2">
                    <Text className="font-semibold text-gray-900 dark:text-white">{title}</Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</Text>
                </View>
                <ChevronRight size={20} color={gray[400]} />
            </SpringPressable>
        </EditorCard>
    );
}

/** A small grey pill under the drawing. */
function PillButton({ label, Icon, onPress }: { label: string; Icon?: LucideIcon; onPress: () => void }) {
    const { ink } = useTheme();
    return (
        <SpringPressable delayMs={0} onPress={onPress} className="flex-row items-center h-10 px-4 rounded-full bg-gray-100 dark:bg-gray-800 mr-2 mb-2" accessibilityLabel={label}>
            {Icon ? <Icon size={16} color={ink} /> : null}
            <Text className={`text-sm font-bold text-gray-900 dark:text-white ${Icon ? 'ml-1.5' : ''}`}>{label}</Text>
        </SpringPressable>
    );
}

/**
 * The catalogue part of the exercise editor. No usable link: a prompt (new exercise: "Start from the catalogue"; existing one:
 * "Add a demo"). Linked: the Demo card with the looping drawings, How to do it, Change and Remove. Remove only clears the
 * link in the draft; Save still has to be pressed.
 */
export function ExerciseDemoCard({ isNew, catalogueId, catalogueSize, onOpenPicker, onHowTo, onRemove }: {
    isNew: boolean;
    /** The linked entry's id, or null when there is no link or the entry has left the catalogue. */
    catalogueId: string | null;
    catalogueSize: number;
    onOpenPicker: () => void;
    onHowTo: () => void;
    onRemove: () => void;
}) {
    if (catalogueId) {
        return (
            <EditorCard>
                <FieldLabel>Demo</FieldLabel>
                <ExerciseDemo catalogueId={catalogueId} height={DEMO_HEIGHT} />
                <View className="flex-row flex-wrap mt-3 -mb-2">
                    <PillButton label="How to do it" Icon={BookOpen} onPress={onHowTo} />
                    <PillButton label="Change" onPress={onOpenPicker} />
                    <PillButton label="Remove" onPress={onRemove} />
                </View>
            </EditorCard>
        );
    }
    if (catalogueSize === 0) return null;
    return isNew ? (
        <CataloguePrompt title="Start from the catalogue" subtitle={`${catalogueSize} exercises with drawings and steps`} onPress={onOpenPicker} />
    ) : (
        <CataloguePrompt title="Add a demo" subtitle="Link drawings and steps from the catalogue" onPress={onOpenPicker} />
    );
}
