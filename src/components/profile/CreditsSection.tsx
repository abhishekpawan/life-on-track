import React from 'react';
import { Linking, Text, View } from 'react-native';
import { BottomSheet } from '../ui/BottomSheet';
import { BookOpen, ExternalLink } from '../ui/icons';
import { SettingsGroup, SettingsRow, SettingsSectionLabel } from '../ui/SettingsRows';
import { SpringPressable } from '../ui/SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { SHEET_TILE_CLASS } from '../../constants/sheet';

const SOURCE_URL = 'https://github.com/everkinetic/data';
const LICENCE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';

/** Profile's "About": one row, Credits, that opens the sheet below (rendered by the page, last, over it). */
export function CreditsSection({ onOpen }: { onOpen: () => void }) {
    return (
        <>
            <SettingsSectionLabel>About</SettingsSectionLabel>
            <SettingsGroup>
                <SettingsRow Icon={BookOpen} title="Credits" subtitle="Exercise drawings and steps" opens="page" delayMs={0} onPress={onOpen} />
            </SettingsGroup>
        </>
    );
}

/** A row that opens a web page in the phone's browser. */
function LinkRow({ title, line, url }: { title: string; line: string; url: string }) {
    const { gray } = useTheme();
    // A failure is ignored on purpose: the phone's browser could not open, nothing of the app's failed.
    const open = () => void Linking.openURL(url).catch(() => undefined);
    return (
        <SpringPressable
            delayMs={0}
            onPress={open}
            accessibilityRole="link"
            accessibilityLabel={`${title}. ${line}`}
            className={`flex-row items-center px-4 mb-2 ${SHEET_TILE_CLASS}`}
            style={{ minHeight: 60 }}
        >
            <View className="flex-1 mr-3 py-2">
                <Text className="text-base font-bold text-gray-900 dark:text-white">{title}</Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>{line}</Text>
            </View>
            <ExternalLink size={16} color={gray[400]} />
        </SpringPressable>
    );
}

/** The attribution the licence asks for: who made the drawings and steps, under which licence, what was changed. */
export function CreditsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    return (
        <BottomSheet visible={visible} onClose={onClose} title="Credits" backdropLabel="Close credits">
            <Text className="text-sm text-gray-900 dark:text-gray-100 mx-1 mb-3">
                The exercise drawings and steps come from Everkinetic, by Greg Priday, and are used under the Creative Commons
                Attribution-ShareAlike 4.0 licence (CC BY-SA 4.0).
            </Text>
            <Text className="text-sm text-gray-900 dark:text-gray-100 mx-1 mb-4">
                Changes: the drawings were converted from SVG to small PNG images, and some names and equipment words were
                lightly cleaned. The changed drawings and steps stay under CC BY-SA 4.0. The rest of the app is not covered by it.
            </Text>
            <LinkRow title="Everkinetic data" line="github.com/everkinetic/data" url={SOURCE_URL} />
            <LinkRow title="CC BY-SA 4.0 licence" line="creativecommons.org/licenses/by-sa/4.0" url={LICENCE_URL} />
        </BottomSheet>
    );
}
