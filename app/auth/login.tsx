import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/hooks/useAuth';
import { YinYang } from '../../src/components/ui/YinYang';
import { GoogleSignInButton } from '../../src/components/auth/GoogleSignInButton';
import { trackScreen } from '../../src/lib/analytics';

export default function LoginScreen() {
    const { signInWithGoogle, loading } = useAuth();
    const insets = useSafeAreaInsets();
    const [error, setError] = useState<string | null>(null);
    useEffect(() => trackScreen('login'), []);

    const handleSignIn = async () => {
        setError(null);
        const res = await signInWithGoogle();
        if (!res?.success && res?.error) setError(res.error);
    };

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <View className="flex-1 items-center justify-center px-8" style={{ paddingTop: insets.top }}>
                <YinYang size={96} />
                <Text className="mt-8 text-center text-3xl phone:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                    Life on Track
                </Text>
                <Text className="mt-2 text-center text-base phone:text-lg text-gray-500 dark:text-gray-400">
                    Plan your week. Stay on track.
                </Text>
            </View>

            <View className="px-5 pt-3" style={{ paddingBottom: insets.bottom + 24 }}>
                <GoogleSignInButton onPress={handleSignIn} loading={loading} />
                {error ? (
                    <Text className="mt-3 text-center text-sm text-red-500" accessibilityRole="alert">
                        {error}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}
