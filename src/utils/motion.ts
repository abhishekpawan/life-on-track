import { FadeIn, FadeInUp, FadeOut, LinearTransition, ReduceMotion, SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { EASE_OUT, MOTION } from '../constants/motion';

/**
 * The layout animations of M5.1 round 2, for Reanimated's `entering`, `exiting` and `layout` props. Each one follows the phone's
 * "remove animations" setting (`ReduceMotion.System`): with it on, the change happens at once.
 *
 * Put them on a Reanimated `Animated.View` that carries only `style` and the animation props (no `className`, no
 * SpringPressable): wrap the existing view instead of converting it.
 */

/** A card fading up 12 px, `index` places it in the first-show stagger (see `useStaggerIn`). */
export function fadeUp(index: number) {
    return FadeInUp.duration(MOTION.base)
        .delay(Math.min(index, MOTION.staggerMax) * MOTION.stagger)
        .easing(EASE_OUT)
        .withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
        .reduceMotion(ReduceMotion.System);
}

/** A chip or row that was just added: fades in. */
export const chipEnter = FadeIn.duration(MOTION.base).reduceMotion(ReduceMotion.System);

/** A chip or row that was just removed: fades out. */
export const chipExit = FadeOut.duration(MOTION.fast).reduceMotion(ReduceMotion.System);

/** Something whose size or position changes (a day card growing, chips sliding over a removed one). */
export const layoutChange = LinearTransition.duration(MOTION.base).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

/** A Profile page (or Profile itself) sliding in from the right. */
export const pageEnter = SlideInRight.duration(MOTION.base).easing(EASE_OUT).reduceMotion(ReduceMotion.System);

/** A Profile page (or Profile itself) sliding back out to the right. */
export const pageExit = SlideOutRight.duration(MOTION.base).easing(EASE_OUT).reduceMotion(ReduceMotion.System);
