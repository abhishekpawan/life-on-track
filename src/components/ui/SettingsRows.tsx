import React from 'react';
import { Text, View } from 'react-native';
import { ChevronRight, ExternalLink, type LucideIcon } from './icons';
import { SpringPressable } from './SpringPressable';
import { useTheme } from '../../hooks/useTheme';
import { CARD_SHADOW, DANGER_COLOR } from '../../constants/tokens';

/**
 * The building blocks of the Profile page and any later settings page: a small uppercase label over each group, a card
 * that holds the group's rows with a line between them, and the row itself (icon tile, title, one line under it, and a
 * chevron, an "opens outside" arrow or a control on the right). Use these for any new setting so every settings page
 * keeps one look.
 */

export function SettingsSectionLabel({ children }: { children: string }) {
    return (
        <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 ml-2">{children}</Text>
    );
}

/**
 * A raised card holding rows; each row after the first gets a hairline above it. `dimmed` fades the card itself (fading a
 * wrapper around it drew a grey box round the card's shadow on Android).
 */
export function SettingsGroup({ children, dimmed }: { children: React.ReactNode; dimmed?: boolean }) {
    const { isDarkMode } = useTheme();
    const rows = React.Children.toArray(children);
    return (
        <View
            className="bg-white dark:bg-gray-900 rounded-[24px] border border-gray-200 dark:border-gray-800 overflow-hidden mb-6"
            style={[!isDarkMode ? CARD_SHADOW : undefined, dimmed ? { opacity: 0.5 } : undefined]}
        >
            {rows.map((row, index) => (
                <View key={index} className={index > 0 ? 'border-t border-gray-200 dark:border-gray-800' : ''}>{row}</View>
            ))}
        </View>
    );
}

/** The 40 dp tile every settings row starts with: a quiet grey square behind the icon (in `ink`, or red for a danger row). */
export function SettingsIconTile({ Icon, danger }: { Icon: LucideIcon; danger?: boolean }) {
    const { ink } = useTheme();
    return (
        <View className="w-10 h-10 rounded-xl items-center justify-center mr-3 bg-gray-100 dark:bg-gray-800">
            <Icon size={20} color={danger ? DANGER_COLOR : ink} />
        </View>
    );
}

interface SettingsRowProps {
    Icon: LucideIcon;
    title: string;
    subtitle?: string;
    /** Shown instead of the subtitle, in amber: something needs the user (reminders blocked, from M3). */
    warning?: string;
    /** Red title and icon (Sign out). */
    danger?: boolean;
    /** Opens a page in the app (chevron) or something outside it, a web page or the store (arrow). */
    opens?: 'page' | 'outside';
    /** A control on the right instead of the chevron (a switch). The row is then not pressable itself. */
    right?: React.ReactNode;
    onPress?: () => void;
    /** Pages wait for the 120 ms bounce; actions (an alert, the store, a browser) start at once. */
    delayMs?: number;
}

export function SettingsRow({ Icon, title, subtitle, warning, danger, opens, right, onPress, delayMs }: SettingsRowProps) {
    const { gray } = useTheme();
    const body = (
        <>
            <SettingsIconTile Icon={Icon} danger={danger} />
            <View className="flex-1 mr-2">
                <Text className={`font-semibold ${danger ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>{title}</Text>
                {warning ? (
                    <Text className="text-xs font-semibold text-amber-600 dark:text-amber-500" numberOfLines={1}>{warning}</Text>
                ) : subtitle ? (
                    <Text className="text-xs text-gray-500 dark:text-gray-400" numberOfLines={1}>{subtitle}</Text>
                ) : null}
            </View>
            {right ?? (opens === 'outside' ? <ExternalLink size={16} color={gray[400]} /> : opens === 'page' ? <ChevronRight size={20} color={gray[400]} /> : null)}
        </>
    );
    if (!onPress) return <View className="flex-row items-center p-4">{body}</View>;
    return (
        <SpringPressable
            onPress={onPress}
            delayMs={delayMs}
            className="flex-row items-center p-4"
            accessibilityRole={opens === 'outside' ? 'link' : 'button'}
            accessibilityLabel={[title, warning ?? subtitle].filter(Boolean).join('. ')}
        >
            {body}
        </SpringPressable>
    );
}
