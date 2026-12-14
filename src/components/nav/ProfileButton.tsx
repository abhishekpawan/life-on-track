import React from 'react';
import { SpringPressable } from '../ui/SpringPressable';
import { Avatar } from '../ui/Avatar';
import { ROUND_BUTTON_PRESSED_SCALE } from '../../constants/tokens';

/** The round account button at the top right of Today: the avatar, opens Profile. */
export function ProfileButton({ onPress }: { onPress: () => void }) {
    return (
        <SpringPressable
            onPress={onPress}
            pressedScale={ROUND_BUTTON_PRESSED_SCALE}
            className="shrink-0 rounded-full border-2 border-gray-200 dark:border-gray-800"
            accessibilityRole="button"
            accessibilityLabel="Open profile"
        >
            <Avatar size={44} />
        </SpringPressable>
    );
}
