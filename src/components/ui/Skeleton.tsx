import React from 'react';
import { Text, View } from 'react-native';
import { YinYang } from './YinYang';

type AuthTransitionLoaderMode = 'checking' | 'signing-in' | 'signing-out';

const AUTH_TRANSITION_COPY: Record<AuthTransitionLoaderMode, { title: string; subtitle: string }> = {
    checking: {
        title: 'Getting things ready',
        subtitle: 'Checking your session so we can take you to the right place.',
    },
    'signing-in': {
        title: 'Signing you in',
        subtitle: 'Setting up your week.',
    },
    'signing-out': {
        title: 'Signing you out',
        subtitle: 'Clearing your session before returning to login.',
    },
};

/** The full-screen loader laid over the app while the session is checked or a sign-in or sign-out runs: a slowly turning yin-yang. */
export function AuthTransitionLoader({ mode = 'checking' }: { mode?: AuthTransitionLoaderMode }) {
    const copy = AUTH_TRANSITION_COPY[mode];

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950 px-8 items-center justify-center">
            <View style={{ marginBottom: 32 }}>
                <YinYang size={96} spinning />
            </View>

            <Text className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white text-center mb-3">
                {copy.title}
            </Text>
            <Text className="text-base text-gray-500 dark:text-gray-400 text-center leading-6 max-w-[280px]">
                {copy.subtitle}
            </Text>
        </View>
    );
}
