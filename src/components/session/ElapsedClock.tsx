import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { formatClock, timeOfDay } from './sessionLogic';

/**
 * "Started 18:05 · 12:34". Ticks every second from the start timestamp, in this one small component, so nothing else on the
 * screen re-renders. Timestamp based: the time stays right after the phone slept.
 */
export function ElapsedClock({ startedAt }: { startedAt: number }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(id);
    }, []);
    return (
        <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-4 mx-1">
            Started {timeOfDay(startedAt)} · {formatClock(now - startedAt)}
        </Text>
    );
}
