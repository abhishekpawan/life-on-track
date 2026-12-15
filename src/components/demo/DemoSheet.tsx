import React, { useEffect } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { track } from '../../lib/analytics';
import { CATALOGUE_CREDIT, catalogueEntry } from '../../data/catalogue';
import { ExerciseDemo } from './ExerciseDemo';
import { demoSubtitle } from './demoText';

/** About this tall (dp) is the looping drawing in the sheet. */
const DEMO_HEIGHT = 240;

/**
 * The demo of one catalogue exercise in a sheet: its name, the looping drawings, the muscles and equipment, the numbered
 * steps and the licence credit. Render it last in its screen. `catalogueId` may be null or unknown while the sheet is
 * closed; the parent keeps the id it opened with until the sheet has slid away.
 */
export function DemoSheet({ visible, catalogueId, where, onClose }: {
    visible: boolean;
    catalogueId: string | null;
    where: 'editor' | 'session';
    onClose: () => void;
}) {
    const { height: screenHeight } = useWindowDimensions();
    const entry = catalogueEntry(catalogueId);

    useEffect(() => {
        if (visible) track('demo_opened', { where });
    }, [visible, where]);

    return (
        <BottomSheet visible={visible} onClose={onClose} title={entry?.name ?? 'Demo'} backdropLabel="Close the demo" style={{ maxHeight: Math.round(screenHeight * 0.9) }}>
            {entry ? (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                    <ExerciseDemo catalogueId={entry.id} height={DEMO_HEIGHT} />
                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-3 mx-1">{demoSubtitle(entry)}</Text>
                    {entry.steps.length > 0 ? (
                        <>
                            <Text className="text-base font-bold text-gray-900 dark:text-white mt-5 mb-2 mx-1">How to do it</Text>
                            {entry.steps.map((step, i) => (
                                <View key={i} className="flex-row mb-2.5 mx-1">
                                    <Text className="w-6 text-sm font-bold text-gray-500 dark:text-gray-400">{i + 1}.</Text>
                                    <Text className="flex-1 text-sm text-gray-900 dark:text-gray-100">{step}</Text>
                                </View>
                            ))}
                        </>
                    ) : null}
                    <Text className="text-xs text-gray-500 dark:text-gray-400 mt-3 mx-1">{CATALOGUE_CREDIT}</Text>
                </ScrollView>
            ) : null}
        </BottomSheet>
    );
}
