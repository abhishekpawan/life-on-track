import { supabase } from '../lib/supabase';
import { codedError } from '../lib/appError';
import type { FoodSlot, SettingsPatch, UserSettings } from '../types/domain';

async function currentUserId(): Promise<string> {
    // Reads the saved session (no network); row level security still enforces ownership on the server.
    const { data } = await supabase.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw codedError('no_user', 'User not authenticated');
    return id;
}

/** The one cast: the database restricts `slots_enabled` to the four food slots. */
const toSettings = (row: unknown): UserSettings => {
    const r = row as Omit<UserSettings, 'slots_enabled'> & { slots_enabled: string[] };
    return { ...r, slots_enabled: r.slots_enabled as FoodSlot[] };
};

async function selectSettings(): Promise<UserSettings | null> {
    const { data, error } = await supabase.from('user_settings').select('*').maybeSingle();
    if (error) throw error;
    return data ? toSettings(data) : null;
}

/** The user's settings. The first time there is no row: it is created with the defaults (two concurrent creates make one). */
export async function getSettings(): Promise<UserSettings> {
    const existing = await selectSettings();
    if (existing) return existing;

    const userId = await currentUserId();
    const { error } = await supabase.from('user_settings').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (error) throw error;
    const created = await selectSettings();
    if (!created) throw codedError('settings_missing', 'Settings row was not created');
    return created;
}

/** Changes the given columns (times as 'HH:MM' or 'HH:MM:SS') and returns the whole row. */
export async function updateSettings(patch: SettingsPatch): Promise<UserSettings> {
    const userId = await currentUserId();
    const { data, error } = await supabase
        .from('user_settings')
        .upsert({ user_id: userId, ...patch }, { onConflict: 'user_id' })
        .select('*')
        .single();
    if (error) throw error;
    return toSettings(data);
}
