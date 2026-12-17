import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { MOTION } from '../constants/motion';

/**
 * A whole number that eases to its new value over `MOTION.slow` when it changes (Today's water, steps and calories), for
 * display only: accessibility labels and maths keep the real value. The first value shows at once. Off under "remove
 * animations".
 */
export function useCountUp(value: number): number {
    const reduceMotion = useReducedMotion();
    const [shown, setShown] = useState(value);
    // The number on screen right now, for the next change to start from (written only in the effect).
    const shownRef = useRef(value);

    useEffect(() => {
        const from = shownRef.current;
        if (reduceMotion || from === value) {
            // Keep the state in step too, so turning "remove animations" off later never shows an old number.
            shownRef.current = value;
            setShown(value);
            return;
        }
        const start = Date.now();
        let frame = requestAnimationFrame(function step() {
            const t = Math.min(1, (Date.now() - start) / MOTION.slow);
            const eased = 1 - Math.pow(1 - t, 3);
            const next = Math.round(from + (value - from) * eased);
            shownRef.current = next;
            setShown(next);
            if (t < 1) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [value, reduceMotion]);

    return reduceMotion ? value : shown;
}
