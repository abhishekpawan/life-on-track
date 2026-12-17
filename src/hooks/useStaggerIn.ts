import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { MOTION } from '../constants/motion';
import { fadeUp } from '../utils/motion';

/**
 * The first-show fade-up of a screen's cards. `ready` is true once the real content shows (data loaded, skeletons gone).
 * Returns `enter(index)`: the `entering` animation for the index-th card while the first show runs, otherwise `undefined`.
 * Cards that mount in the render where `ready` turns true fade up in a short stagger; for `MOTION.enterWindow` after that,
 * newly mounted cards still fade up; after it they just appear (a later week, a scrolled-in row). Hidden tabs stay mounted,
 * so this runs once per app start. Off under "remove animations".
 */
export function useStaggerIn(ready: boolean): (index: number) => ReturnType<typeof fadeUp> | undefined {
    const reduceMotion = useReducedMotion();
    const [closed, setClosed] = useState(false);

    useEffect(() => {
        if (!ready || closed) return;
        const timer = setTimeout(() => setClosed(true), MOTION.enterWindow);
        return () => clearTimeout(timer);
    }, [ready, closed]);

    return (index: number) => (reduceMotion || closed ? undefined : fadeUp(index));
}
