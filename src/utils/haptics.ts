import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Every haptic in the app goes through here.
 *
 * Android: the phone's own haptic effects (`performAndroidHapticsAsync`, Android's `performHapticFeedback`), the short, firm
 * clicks the system back button and other apps use, tuned by the phone maker for its motor. expo-haptics' `impactAsync` and
 * friends drive the motor directly on Android instead (Light was 50 ms at 30/255 strength), which felt like a weak, long,
 * cheap buzz on the Galaxy S25 Ultra. The system effects also follow the phone's "touch feedback" setting, like other apps.
 * Some effects only exist on newer Android versions; an older phone gets the fallback.
 *
 * iOS: the usual impact feedback, unchanged.
 */
type AndroidEffect = Haptics.AndroidHaptics;

async function playAndroid(effect: AndroidEffect, fallback?: AndroidEffect): Promise<void> {
    try {
        await Haptics.performAndroidHapticsAsync(effect);
    } catch {
        if (!fallback) return;
        try {
            await Haptics.performAndroidHapticsAsync(fallback);
        } catch {
            // Haptics unsupported: stay silent.
        }
    }
}

async function playIOS(play: () => Promise<void>): Promise<void> {
    try {
        await play();
    } catch {
        // Silently ignore if haptics are unsupported or fail
    }
}

/**
 * Triggered on successful operations (e.g. a meal saved, a workout finished).
 */
export async function hapticSuccess(): Promise<void> {
    if (Platform.OS === 'android') return playAndroid(Haptics.AndroidHaptics.Confirm, Haptics.AndroidHaptics.Virtual_Key);
    return playIOS(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

/**
 * Triggered on blocking errors, validation failures, or permission denials.
 */
export async function hapticWarning(): Promise<void> {
    if (Platform.OS === 'android') return playAndroid(Haptics.AndroidHaptics.Reject, Haptics.AndroidHaptics.Long_Press);
    return playIOS(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
}

/**
 * Triggered on interactive actions (e.g. button presses, completion of a delete). On Android, Light and Soft are the
 * system's key click; Medium, Heavy and Rigid are its long-press effect (used for press-and-hold to select).
 */
export async function hapticImpact(
    style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light
): Promise<void> {
    if (Platform.OS === 'android') {
        const light = style === Haptics.ImpactFeedbackStyle.Light || style === Haptics.ImpactFeedbackStyle.Soft;
        return playAndroid(light ? Haptics.AndroidHaptics.Virtual_Key : Haptics.AndroidHaptics.Long_Press);
    }
    return playIOS(() => Haptics.impactAsync(style));
}

/**
 * Triggered on selection changes (e.g. toggle switches, which have no haptic of their own). On Android it is the same key click
 * as a button, so a switch feels like the theme and Light / Dark choices next to it (the softer segment tick felt different).
 */
export async function hapticSelection(): Promise<void> {
    if (Platform.OS === 'android') return playAndroid(Haptics.AndroidHaptics.Virtual_Key);
    return playIOS(() => Haptics.selectionAsync());
}
