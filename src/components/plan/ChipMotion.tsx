import React, { type ReactNode } from 'react';
import Animated from 'react-native-reanimated';
import { chipEnter, chipExit, layoutChange } from '../../utils/motion';

/**
 * Wraps one chip (or a chip with its remove button) of a flex-wrap row: it fades in when added, fades out when removed, and
 * slides when the chips around it move. Chips present when the card mounts do not fade in: the card wraps its content in
 * `<LayoutAnimationConfig skipEntering>`. Give the key to this component, not to the chip inside.
 */
export function ChipMotion({ children }: { children: ReactNode }) {
    return (
        <Animated.View entering={chipEnter} exiting={chipExit} layout={layoutChange} style={{ maxWidth: '100%' }}>
            {children}
        </Animated.View>
    );
}
