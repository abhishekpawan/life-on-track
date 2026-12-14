import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Freeze } from 'react-freeze';
import { HIDDEN_VIEW_STYLE } from '../../utils/hiddenView';

/**
 * One tab's view, kept mounted while another tab is shown so coming back is instant and the scroll position stays. Hidden, it
 * takes no space (`HIDDEN_VIEW_STYLE`) and, one render later, is frozen: React skips rendering it, so a change made elsewhere
 * does not re-render a screen nobody sees. It freezes one render after it is hidden so it still sees the change to hidden
 * first; it unfreezes the moment it is shown again. Nothing inside may need to keep working while hidden.
 */
export function TabPane({ visible, children }: { visible: boolean; children: React.ReactNode }) {
    const [frozen, setFrozen] = useState(false);
    useEffect(() => {
        setFrozen(!visible);
    }, [visible]);

    return (
        <View className="flex-1" style={visible ? undefined : HIDDEN_VIEW_STYLE}>
            <Freeze freeze={frozen && !visible}>{children}</Freeze>
        </View>
    );
}
