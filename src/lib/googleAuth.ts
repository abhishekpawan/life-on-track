import { log } from './log';
import { codedError } from './appError';
// The Google Sign-In native module and everything the app does with it. No React state and no Supabase in here:
// `hooks/useAuth.tsx` owns those and calls these functions.

// Loaded dynamically so the app still starts in Expo Go, where the native module does not exist.
let GoogleSignin: any = null;
let statusCodes: any = null;
let isGoogleSignInAvailable = false;

try {
  const googleSignInModule = require('@react-native-google-signin/google-signin');
  GoogleSignin = googleSignInModule.GoogleSignin;
  statusCodes = googleSignInModule.statusCodes;
  isGoogleSignInAvailable = true;

  // Configure Google Sign-In once at module load
  GoogleSignin.configure({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });
} catch (error) {
  // Native module not available (e.g., running in Expo Go)
}

/** False in Expo Go, where there is no native module. */
export function googleSignInAvailable(): boolean {
  return isGoogleSignInAvailable && !!GoogleSignin;
}

/** What a failed Google sign-in means, for the errors the app words itself; null for anything else. */
export type GoogleErrorKind = 'cancelled' | 'in-progress' | 'play-services';

export function googleErrorKind(err: any): GoogleErrorKind | null {
  if (!statusCodes) return null;
  if (err.code === statusCodes.SIGN_IN_CANCELLED) return 'cancelled';
  if (err.code === statusCodes.IN_PROGRESS) return 'in-progress';
  if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'play-services';
  return null;
}

export type GoogleSignInResult = { cancelled: true } | { cancelled: false; idToken: string };

/**
 * Runs Google's account picker and returns the ID token. Throws on a real failure (no Play Services, no token, ...).
 * Closing the picker is not a failure: it resolves with `cancelled: true`.
 */
export async function requestGoogleIdToken(): Promise<GoogleSignInResult> {
  // Check if Google Play Services are available (Android)
  await GoogleSignin.hasPlayServices();

  // IMPORTANT: Ensure we're signed out from Google Sign-In before signing in.
  // This forces the account picker to show instead of auto-selecting a cached account.
  try {
    try {
      const cachedUser = await GoogleSignin.signInSilently();
      if (cachedUser && cachedUser.data) {
        // There's a cached account - revoke and sign out to clear it
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
        // Small delay to ensure native state is cleared
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (silentSignInErr: any) {
      // No cached account or signInSilently failed - check if signed in normally
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (isSignedIn) {
        // Revoke access FIRST (must be called while signed in)
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  } catch (googleSignOutErr) {
    // If sign out fails, try to continue anyway - might not be signed in
    log.warn('auth.signin.failed', 'Clearing the previous Google account failed', { step: 'google_reset', error: googleSignOutErr });
  }

  // Trigger Google Sign-In — should now show the native account picker
  const userInfo = await GoogleSignin.signIn();

  // Closing the account picker does not throw in this version of the library: it resolves with type 'cancelled'.
  if (userInfo?.type === 'cancelled') {
    return { cancelled: true };
  }

  const idToken = userInfo.data?.idToken;

  if (!idToken) {
    throw codedError('no_id_token', 'No ID token received from Google');
  }

  return { cancelled: false, idToken };
}

/**
 * Signs out of Google and revokes access, so the next sign-in shows the account picker. Never throws: Google errors
 * must not stop the Supabase sign-out that follows.
 */
export async function signOutOfGoogle(): Promise<void> {
  if (!googleSignInAvailable()) return;

  try {
    try {
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (isSignedIn) {
        // Revoke access FIRST to clear cached account selection
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
      } else {
        // Even if not signed in, try to revoke to clear any cached state
        try {
          await GoogleSignin.revokeAccess();
        } catch (revokeErr) {
          // Ignore if revoke fails when not signed in
        }
      }
    } catch (checkErr) {
      // If isSignedIn check fails, still try to revoke and sign out
      try {
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
      } catch (fallbackErr) {
        log.warn('auth.signout.failed', 'Google sign-out fallback failed', { step: 'google_fallback', error: fallbackErr });
      }
    }
  } catch (googleErr) {
    // Ignore Google sign-out errors - proceed with Supabase sign out
    log.warn('auth.signout.failed', 'Google sign-out/revoke failed', { step: 'google', error: googleErr });
  }
}
