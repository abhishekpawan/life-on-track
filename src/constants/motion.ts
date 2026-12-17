import { Easing } from 'react-native-reanimated';

/**
 * The app's motion timings (M5.1 round 2). Every animation added for "subtle motion" uses these, so the whole app moves at one
 * pace: short (150 to 350 ms), easing out, nothing looping. All of it is skipped when the phone's "remove animations" is on.
 */
export const MOTION = {
    /** Colour and small lifts (the selected tab). */
    fast: 150,
    /** Fades, chips, cards growing, pages sliding. */
    base: 250,
    /** Bars and numbers easing to a new value. */
    slow: 350,
    /** Delay between cards fading up on a screen's first show. */
    stagger: 40,
    /** Cards after this index fade up together with it (a long list never waits). */
    staggerMax: 6,
    /** How long after a screen's content first shows that newly mounted cards still fade up (then they just appear). */
    enterWindow: 900,
} as const;

/** The easing of every timed animation: fast start, soft landing. */
export const EASE_OUT = Easing.out(Easing.cubic);
