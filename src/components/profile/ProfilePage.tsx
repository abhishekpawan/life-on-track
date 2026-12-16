import React, { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { SettingsPage } from '../ui/SettingsPage';

/**
 * One page under the Profile menu: the shared `SettingsPage` frame plus Android's Back button, which returns to the menu.
 * The listener is registered once, when the page opens, so it sits above App's own (which closes Profile) and below any
 * bottom sheet the page opens later (the sheet registers its own, newer one). `after` renders last, over the page (sheets).
 */
export function ProfilePage({ title, onBack, children, after }: { title: string; onBack: () => void; children: React.ReactNode; after?: React.ReactNode }) {
    // The latest onBack, read through a ref written in an effect, so an inline callback never re-registers the listener.
    const onBackRef = useRef(onBack);
    useEffect(() => {
        onBackRef.current = onBack;
    });
    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            onBackRef.current();
            return true;
        });
        return () => sub.remove();
    }, []);

    return (
        <SettingsPage title={title} onBack={onBack} after={after}>
            {children}
        </SettingsPage>
    );
}
