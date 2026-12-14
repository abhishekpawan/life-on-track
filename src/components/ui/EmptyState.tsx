import React from 'react';
import { Text, View } from 'react-native';
import { YinYang } from './YinYang';

/** A tab with nothing in it yet: a small, muted yin-yang, a short title and one line that says what will appear here. */
export function EmptyState({ title, text }: { title: string; text: string }) {
    return (
        <View className="flex-1 items-center justify-center px-10 pb-16">
            <View style={{ opacity: 0.35, marginBottom: 20 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <YinYang size={48} />
            </View>
            <Text className="text-xl font-bold text-gray-900 dark:text-white text-center mb-1.5">{title}</Text>
            <Text className="text-base text-gray-500 dark:text-gray-400 text-center leading-6">{text}</Text>
        </View>
    );
}
