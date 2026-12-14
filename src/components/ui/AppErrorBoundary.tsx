import React, { Component, ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SpringPressable } from './SpringPressable';
import { log } from '../../lib/log';
import { trimStack } from '../../lib/crashHandlers';
import { errorReason } from '../../lib/errorText';

interface Props {
    children: ReactNode;
}

/**
 * Catches a crash while drawing any screen, logs it (`app.crash`) and shows a calm screen with "Try again" instead of a
 * blank app. It sits outside every provider, so the fallback uses no hooks from them (the `dark:` classes still work).
 */
export class AppErrorBoundary extends Component<Props, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error) {
        log.error('app.crash', errorReason(error) || 'Render error', { code: 'render', stack: trimStack(error) });
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <View className="flex-1 items-center justify-center bg-white px-8 dark:bg-gray-950">
                <Text className="mb-2 text-center text-xl font-bold text-gray-900 dark:text-gray-50">Something went wrong</Text>
                <Text className="mb-6 text-center text-base text-gray-500 dark:text-gray-400">
                    The problem has been noted. Try again, and if it keeps happening, restart the app.
                </Text>
                <SpringPressable delayMs={0} onPress={() => this.setState({ failed: false })} className="rounded-full bg-gray-900 px-8 py-3 dark:bg-gray-50">
                    <Text className="text-base font-semibold text-white dark:text-gray-900">Try again</Text>
                </SpringPressable>
            </View>
        );
    }
}
