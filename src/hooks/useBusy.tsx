import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { useTheme } from './useTheme';

/**
 * One place for "the app is talking to the server, hold on".
 *
 * Wrap the server call of any user action in `runBusy`:
 *
 *     const { runBusy } = useBusy();
 *     await runBusy(() => signOut());
 *
 * While a task runs, a full-screen shield swallows every touch (and the Android back button), so the user can't
 * start a second action by accident. If the task is still running after SPINNER_DELAY_MS, a spinner appears over
 * a dimmed screen, so the app never looks stuck. Once shown, the spinner stays at least SPINNER_MIN_VISIBLE_MS so
 * it doesn't flicker. Errors are re-thrown untouched: keep your own try/catch.
 *
 * When an action starts before its server call does (a swipe animates the card away first), raise the shield at
 * the moment the action begins with `hold()` and call the returned function when the whole action is over. The
 * spinner delay only counts from the server call, so a hold on its own never shows a spinner:
 *
 *     const release = hold();
 *     try { await animateAway(); await runBusy(() => deleteFood(id)); } finally { release(); }
 *
 * Don't use it where a screen already has its own progress UI (a form's own save button), and don't wrap reads or background refreshes; those must not block the screen.
 */
export const SPINNER_DELAY_MS = 120;
export const SPINNER_MIN_VISIBLE_MS = 400;

type Phase = 'idle' | 'shield' | 'spinner';

interface BusyContextValue {
    /** Runs `task` behind the shield and returns its result. Re-throws whatever `task` throws. */
    runBusy: <T>(task: () => Promise<T>) => Promise<T>;
    /** Raises the shield now, without a spinner. Call the returned function once the action is over. */
    hold: () => () => void;
}

const BusyContext = createContext<BusyContextValue>({
    // Outside a provider (a test, a screen rendered on its own) there is nothing to show; just run the task.
    runBusy: (task) => task(),
    hold: () => () => {},
});

export function BusyProvider({ children }: { children: React.ReactNode }) {
    const { ink } = useTheme();
    const [phase, setPhase] = useState<Phase>('idle');

    // Holds and tasks can overlap (two swipes in quick succession): the shield stays up while either is active,
    // and the spinner only counts running tasks.
    const shieldCountRef = useRef(0);
    const taskCountRef = useRef(0);
    const phaseRef = useRef<Phase>('idle');
    const spinnerShownAtRef = useRef(0);
    const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const changePhase = useCallback((next: Phase) => {
        phaseRef.current = next;
        setPhase(next);
    }, []);

    const clearDelayTimer = useCallback(() => {
        if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
    }, []);

    const clearHideTimer = useCallback(() => {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
    }, []);

    const raiseShield = useCallback(() => {
        shieldCountRef.current += 1;
        if (shieldCountRef.current > 1) return;

        // A spinner still on screen from an action that just ended stays and carries on.
        clearHideTimer();
        if (phaseRef.current === 'idle') changePhase('shield');
    }, [changePhase, clearHideTimer]);

    const lowerShield = useCallback(() => {
        shieldCountRef.current = Math.max(0, shieldCountRef.current - 1);
        if (shieldCountRef.current > 0) return;

        clearDelayTimer();
        clearHideTimer();
        if (phaseRef.current === 'spinner') {
            const visibleFor = Date.now() - spinnerShownAtRef.current;
            hideTimerRef.current = setTimeout(() => {
                hideTimerRef.current = null;
                changePhase('idle');
            }, Math.max(0, SPINNER_MIN_VISIBLE_MS - visibleFor));
        } else {
            changePhase('idle');
        }
    }, [changePhase, clearDelayTimer, clearHideTimer]);

    const startTask = useCallback(() => {
        taskCountRef.current += 1;
        if (taskCountRef.current > 1 || phaseRef.current === 'spinner') return;

        delayTimerRef.current = setTimeout(() => {
            delayTimerRef.current = null;
            if (taskCountRef.current === 0) return;
            spinnerShownAtRef.current = Date.now();
            changePhase('spinner');
        }, SPINNER_DELAY_MS);
    }, [changePhase]);

    const endTask = useCallback(() => {
        taskCountRef.current = Math.max(0, taskCountRef.current - 1);
        if (taskCountRef.current === 0) clearDelayTimer();
    }, [clearDelayTimer]);

    const runBusy = useCallback(
        async <T,>(task: () => Promise<T>): Promise<T> => {
            raiseShield();
            startTask();
            try {
                return await task();
            } finally {
                endTask();
                lowerShield();
            }
        },
        [raiseShield, startTask, endTask, lowerShield]
    );

    const hold = useCallback(() => {
        raiseShield();
        let released = false;
        return () => {
            if (released) return;
            released = true;
            lowerShield();
        };
    }, [raiseShield, lowerShield]);

    useEffect(
        () => () => {
            clearDelayTimer();
            clearHideTimer();
        },
        [clearDelayTimer, clearHideTimer]
    );

    // Swallow the Android back button while the shield is up. The listener is added when the shield rises, so
    // it is the newest one and runs before the screens' own back handlers.
    const active = phase !== 'idle';
    useEffect(() => {
        if (!active) return;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
        return () => subscription.remove();
    }, [active]);

    const value = useMemo(() => ({ runBusy, hold }), [runBusy, hold]);

    return (
        <BusyContext.Provider value={value}>
            <View style={{ flex: 1 }}>
                {children}
                {active && (
                    // Always full screen and above the app, so every touch lands here instead of on the screen below.
                    <View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                zIndex: 1000,
                                elevation: 1000,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: phase === 'spinner' ? 'rgba(0,0,0,0.25)' : 'transparent',
                            },
                        ]}
                        accessibilityViewIsModal
                    >
                        {phase === 'spinner' && (
                            <View
                                className="items-center justify-center bg-white dark:bg-gray-800"
                                style={{ width: 72, height: 72, borderRadius: 20 }}
                                accessible
                                accessibilityLabel="Working"
                                accessibilityLiveRegion="polite"
                            >
                                <ActivityIndicator size="large" color={ink} />
                            </View>
                        )}
                    </View>
                )}
            </View>
        </BusyContext.Provider>
    );
}

export function useBusy(): BusyContextValue {
    return useContext(BusyContext);
}
