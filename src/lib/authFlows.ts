import { Alert } from 'react-native';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { clearLocalAccountData } from './clearLocalAccountData';
import { googleErrorKind, googleSignInAvailable, requestGoogleIdToken, signOutOfGoogle } from './googleAuth';
import { failureMessage } from '../utils/offline';
import { log } from './log';
import { track } from './analytics';

// The sign-in and sign-out flows. `hooks/useAuth.tsx` owns the React state and passes its setters in.

export type AuthTransition = 'signing-in' | 'signing-out';

export interface AuthSetters {
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setAuthTransition: (transition: AuthTransition | null) => void;
}

export type GoogleSignInResult = {
  success: boolean;
  error?: string;
  /** The user closed the Google account picker. Not a failure: there is no error to show. */
  cancelled?: boolean;
  data?: any;
};

const SIGN_IN_FAILED = 'Something went wrong signing you in with Google. Please try again.';

/** Mirrors a new session at once, so the route guard can move without a login-screen flash. */
export function applySession(s: AuthSetters, session: Session | null | undefined): void {
  if (!session) return;
  s.setSession(session);
  s.setUser(session.user);
}

export async function signInWithGoogleFlow(s: AuthSetters): Promise<GoogleSignInResult> {
  if (!googleSignInAvailable()) {
    Alert.alert(
      'Development Build Required',
      'Google Sign-In requires a development build and is not available in Expo Go.\n\nRun: npm run android',
      [{ text: 'OK' }]
    );
    return { success: false, error: 'Google Sign-In not available in Expo Go' };
  }

  try {
    s.setAuthTransition('signing-in');
    track('signin_started');

    const google = await requestGoogleIdToken();
    if (google.cancelled) {
      track('signin_failed', { reason: 'cancelled' });
      s.setAuthTransition(null);
      return { success: false, cancelled: true };
    }

    // Sign in with Supabase using the Google ID token
    const { data, error: signInError } = await supabase.auth.signInWithIdToken({ provider: 'google', token: google.idToken });

    if (signInError) {
      log.warn('auth.signin.failed', 'Supabase rejected the Google sign-in', { error: signInError });
      track('signin_failed', { reason: 'error' });
      s.setAuthTransition(null);
      return { success: false, error: failureMessage(SIGN_IN_FAILED) };
    }

    if (data.session) {
      applySession(s, data.session);
      const createdAt = Date.parse(data.session.user.created_at);
      track('signin_completed', { new_user: Date.now() - createdAt < 120_000 });
    }

    // The auth listener will still receive the same session update.
    s.setAuthTransition(null);
    return { success: true, data };
  } catch (err: any) {
    const kind = googleErrorKind(err);

    // Older versions of the library throw on cancel; same quiet result as above.
    if (kind === 'cancelled') {
      track('signin_failed', { reason: 'cancelled' });
      s.setAuthTransition(null);
      return { success: false, cancelled: true };
    }

    // A second tap while the first sign-in is still open: nothing to tell the user.
    if (kind === 'in-progress') return { success: false };

    // The user sees plain words; the technical reason goes to the log only.
    log.warn('auth.signin.failed', 'Google sign-in failed', { error: err });
    track('signin_failed', { reason: 'error' });
    s.setAuthTransition(null);
    const errorMessage = kind === 'play-services' ? "Google sign-in isn't available on this phone." : failureMessage(SIGN_IN_FAILED);
    return { success: false, error: errorMessage };
  }
}

/** Sign out: clears all authentication state and cached data. */
export async function signOutFlow(s: AuthSetters): Promise<{ success: boolean; error?: string }> {
  try {
    s.setAuthTransition('signing-out');

    // Sign out and revoke access from Google, so the next sign-in lets the user choose a different account
    await signOutOfGoogle();

    // Sign out from Supabase (this clears Supabase session)
    // Only this phone: the default (scope 'global') ends the account's sessions on every device, so signing out on one
    // phone logged the others out at their next token refresh with "Refresh Token Not Found".
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });

    if (signOutError) {
      s.setAuthTransition(null);
      return { success: false, error: signOutError.message };
    }

    track('signed_out');
    await clearLocalAccountData();

    s.setSession(null);
    s.setUser(null);
    s.setAuthTransition(null);

    return { success: true };
  } catch (err) {
    log.warn('auth.signout.failed', 'Sign-out failed', { step: 'signout', error: err });
    const errorMessage = err instanceof Error ? err.message : 'Failed to sign out';
    s.setAuthTransition(null);
    return { success: false, error: errorMessage };
  }
}
