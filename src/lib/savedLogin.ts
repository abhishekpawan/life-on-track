import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

// supabase-js keeps the login under `sb-<project>-auth-token` (see SupabaseClient.ts: the first part of the project host).
function savedLoginKey(): string | null {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    if (!url) return null;
    try {
        return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
    } catch {
        return null;
    }
}

/**
 * The user from the login saved on the phone, read straight from local storage with no network call, or null when
 * there is none (signed out, or nothing readable). It only decides whether to open the app or the login screen at
 * once. It proves nothing to the server: every request still carries a token Supabase has checked or refreshed, and
 * row level security decides what that token may read. If the saved login turns out to be dead (a revoked refresh
 * token), Supabase reports a sign-out and the app goes back to the login screen.
 */
export async function readSavedUser(): Promise<User | null> {
    const key = savedLoginKey();
    if (!key) return null;
    try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) return null;
        const saved = JSON.parse(raw);
        return saved?.refresh_token && saved?.user?.id ? (saved.user as User) : null;
    } catch {
        return null;
    }
}
