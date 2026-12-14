import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isAuthRetryableFetchError, Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { withTimeout } from '../utils/timeout';
import { readSavedUser } from '../lib/savedLogin';
import { log } from '../lib/log';
import { AuthSetters, AuthTransition, GoogleSignInResult, signInWithGoogleFlow, signOutFlow } from '../lib/authFlows';

export type { AuthTransition } from '../lib/authFlows';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  initializing: boolean;
  authTransition: AuthTransition | null;
  signInWithGoogle: () => Promise<GoogleSignInResult>;
  signOut: () => Promise<{ success: boolean; error?: string }>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [authTransition, setAuthTransition] = useState<AuthTransition | null>(null);

  useEffect(() => {
    let isMounted = true;

    const bootstrapSession = async () => {
      // Open the app from the login saved on the phone at once. Supabase confirms it below; an expired access token
      // (they last an hour) needs a network refresh first, which used to hold the loading screen, or show login offline.
      const savedUser = await readSavedUser();
      if (!isMounted) return;
      if (savedUser) {
        setUser(savedUser);
        setInitializing(false);
      }

      try {
        // Get initial session with timeout to prevent hanging
        const { data: { session: initialSession }, error: sessionError } = await withTimeout(
          supabase.auth.getSession(),
          8000,
          'Session check timed out'
        );

        if (!isMounted) return;

        if (sessionError) {
          // A network problem is not a sign-out: stay on the saved login, Supabase keeps it and retries.
          if (savedUser && isAuthRetryableFetchError(sessionError)) return;
          log.warn('auth.session.failed', 'Session check failed', { step: 'check', error: sessionError });
          setSession(null);
          setUser(null);
          setInitializing(false);
          return;
        }

        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        // Unblock app shell as soon as session is known.
        setInitializing(false);
      } catch (sessionError: any) {
        if (!isMounted) return;
        // A slow network (timed out) is the same: keep the saved login; a late refresh arrives via onAuthStateChange.
        if (savedUser) return;

        log.warn('auth.session.failed', 'Getting the session failed', { step: 'get', error: sessionError });
        // On timeout or error, unblock the app shell so the splash screen cannot hang.
        setInitializing(false);

        // Try to get cached session if available (with shorter timeout)
        try {
          const { data: { session: cachedSession } } = await withTimeout(
            supabase.auth.getSession(),
            2000,
            'Cached session check timed out'
          );
          if (!isMounted) return;

          if (cachedSession) {
            setSession(cachedSession);
            setUser(cachedSession.user);
          }
        } catch (e) {
          // Ignore — user will need to sign in again
          if (isMounted) {
            log.warn('auth.session.failed', 'Could not retrieve the cached session', { step: 'cache', error: e });
          }
        }
      }
    };

    bootstrapSession();

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;

      setSession(session);
      setUser(session?.user ?? null);
      // Auth updates should not re-run the initial session gate.
      setInitializing(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // State setters are stable, so the flows below never change identity.
  const setters: AuthSetters = useMemo(() => ({ setSession, setUser, setAuthTransition }), []);
  const signInWithGoogle = useCallback(() => signInWithGoogleFlow(setters), [setters]);
  const signOut = useCallback(() => signOutFlow(setters), [setters]);

  const value = useMemo(
    () => ({
      session,
      user,
      loading: initializing || authTransition !== null,
      initializing,
      authTransition,
      signInWithGoogle,
      signOut,
      isAuthenticated: !!user,
    }),
    [session, user, initializing, authTransition, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
