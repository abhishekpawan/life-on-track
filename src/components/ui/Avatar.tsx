import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { accountEmail } from '../../lib/accountIdentity';

/**
 * The signed-in account's picture (Google's), or its first letter on a grey disc when there is none or it cannot be loaded.
 * `size` is the diameter in dp.
 */
export function Avatar({ size }: { size: number }) {
    const { user } = useAuth();
    const [failed, setFailed] = useState(false);
    const avatarUrl: string | undefined = user?.user_metadata?.avatar_url;
    const fullName: string | undefined = user?.user_metadata?.full_name;
    const initial = (fullName || accountEmail(user) || 'U').trim()[0]?.toUpperCase() ?? 'U';

    return (
        <View
            className="items-center justify-center overflow-hidden bg-gray-200 dark:bg-gray-800"
            style={{ width: size, height: size, borderRadius: size / 2 }}
        >
            {avatarUrl && !failed ? (
                <Image source={{ uri: avatarUrl }} style={{ width: size, height: size }} resizeMode="cover" onError={() => setFailed(true)} />
            ) : (
                <Text className="font-bold text-gray-900 dark:text-white" style={{ fontSize: Math.round(size * 0.42) }}>{initial}</Text>
            )}
        </View>
    );
}
